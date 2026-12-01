/**
 * 서버 간 상태 관리 API — `/api/status/manage/*` (계약 v1, 사람용 설명은 SCLS docs/ops/status-page-setup.md).
 *
 * 평소 장애·공지 관리는 Backstage에서 한다: Backstage 화면 → SCLS API 관리자 엔드포인트(스태프 로그인·권한)
 * → 이 API(`Authorization: Bearer <STATUS_ADMIN_SECRET>`) → D1. 브라우저에는 비밀키를 두지 않는다.
 * 비상용 /status/admin(Cloudflare Access)과 같은 검사 규칙(admin-forms.ts)·같은 D1 함수(status-core)를 쓴다.
 *
 * - 비밀키가 없거나 32자보다 짧으면 503 not_configured, 틀리면 401 unauthorized (본문 검사보다 먼저)
 * - CORS 헤더를 붙이지 않는다(서버 간 전용 — 브라우저는 미리 확인 요청에서 막힌다)
 * - 본문은 JSON(16 KB까지), 시각은 ISO 8601. 바꾼 뒤에는 공개 데이터 재사용(15초)을 비운다
 */
import {
	COMPONENT_KEYS,
	INCIDENT_IMPACTS,
	INCIDENT_STATUSES,
	NOTICE_KINDS,
	addIncidentUpdate,
	createIncident,
	createNotice,
	deleteDraftIncident,
	deleteNotice,
	endNotice,
	loadAllNotices,
	loadIncident,
	loadIncidents,
	loadNotice,
	setIncidentPublished,
	updateIncidentMeta,
	updateNotice,
	type Incident,
	type Notice
} from 'status-core';
import {
	BODY_MAX,
	TITLE_MAX,
	jsonFields,
	parseIdText,
	validateIncidentMeta,
	validateIncidentUpdate,
	validateNewIncident,
	validateNotice
} from './admin-forms';
import { clearPublicStatusCache, getPublicStatus } from './public.server';

export const MANAGE_PREFIX = '/api/status/manage';
/** 비밀키로 쓸 수 있는 최소 길이. 이보다 짧은 설정값은 설정 안 한 것으로 본다 */
export const MIN_SECRET_LENGTH = 32;
export const MAX_BODY_BYTES = 16 * 1024;

type ErrorCode =
	| 'not_configured'
	| 'unauthorized'
	| 'not_found'
	| 'method_not_allowed'
	| 'unsupported_media_type'
	| 'payload_too_large'
	| 'invalid_json'
	| 'invalid_body'
	| 'published'
	| 'already_ended';

function json(status: number, body: unknown, headers: Record<string, string> = {}) {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			'content-type': 'application/json; charset=utf-8',
			'cache-control': 'no-store',
			'x-robots-tag': 'noindex, nofollow',
			...headers
		}
	});
}

const fail = (status: number, error: ErrorCode, issues?: string[]) =>
	json(status, issues ? { error, issues } : { error });

/* ── 비밀키 ─────────────────────────────────────────────────── */

export function bearerToken(header: string | null): string | null {
	if (!header) return null;
	const match = /^Bearer[ ]+(\S+)\s*$/i.exec(header);
	return match ? match[1] : null;
}

async function sha256(value: string): Promise<Uint8Array> {
	return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)));
}

/** 받은 값이 설정한 비밀키와 같은지 — 길이·내용에 따라 걸리는 시간이 달라지지 않게 해시를 끝까지 비교 */
export async function secretMatches(received: string | null, expected: string) {
	if (received === null) return false;
	const [a, b] = await Promise.all([sha256(received), sha256(expected)]);
	let diff = 0;
	for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
	return diff === 0;
}

/* ── 응답 모양 (시각은 ISO 8601) ─────────────────────────────── */

const iso = (ms: number) => new Date(ms).toISOString();
const isoOrNull = (ms: number | null) => (ms === null ? null : iso(ms));

export function toManageIncident(i: Incident) {
	return {
		id: i.id,
		title: i.title,
		components: i.components,
		impact: i.impact,
		status: i.status,
		published: i.published,
		auto: i.auto,
		startedAt: iso(i.startedAt),
		resolvedAt: isoOrNull(i.resolvedAt),
		createdAt: iso(i.createdAt),
		updatedAt: iso(i.updatedAt),
		/** 오래된 것부터. body는 쓴 글 그대로(서식 글자 포함) */
		updates: i.updates.map((u) => ({
			id: u.id,
			status: u.status,
			body: u.body,
			createdAt: iso(u.createdAt)
		}))
	};
}

export function toManageNotice(n: Notice, now: number) {
	return {
		id: n.id,
		kind: n.kind,
		title: n.title,
		body: n.body,
		startsAt: iso(n.startsAt),
		endsAt: isoOrNull(n.endsAt),
		createdAt: iso(n.createdAt),
		/** 지금 공개 페이지에 보이는지 */
		active: n.startsAt <= now && (n.endsAt === null || n.endsAt > now)
	};
}

/* ── 요청 처리 ──────────────────────────────────────────────── */

async function readBody(
	request: Request
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: Response }> {
	const type = request.headers.get('content-type') ?? '';
	if (!/^application\/json\b/i.test(type)) {
		return { ok: false, response: fail(415, 'unsupported_media_type') };
	}
	const declared = Number(request.headers.get('content-length') ?? 0);
	if (declared > MAX_BODY_BYTES) return { ok: false, response: fail(413, 'payload_too_large') };
	const text = await request.text();
	if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
		return { ok: false, response: fail(413, 'payload_too_large') };
	}
	let value: unknown;
	try {
		value = JSON.parse(text);
	} catch {
		return { ok: false, response: fail(400, 'invalid_json') };
	}
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return { ok: false, response: fail(400, 'invalid_body', ['본문은 JSON 객체여야 해요.']) };
	}
	return { ok: true, body: value as Record<string, unknown> };
}

const INCIDENT_META_KEYS = ['title', 'impact', 'components', 'startedAt'] as const;
const NOTICE_KEYS = ['kind', 'title', 'body', 'startsAt', 'endsAt'] as const;

function pick(body: Record<string, unknown>, keys: readonly string[]) {
	return Object.fromEntries(keys.filter((k) => Object.hasOwn(body, k)).map((k) => [k, body[k]]));
}

type Context = { db: D1Database; now: number };

async function overview({ db, now }: Context) {
	const [status, incidents, notices] = await Promise.all([
		getPublicStatus(db, now),
		loadIncidents(db, { publishedOnly: false, limit: 100 }),
		loadAllNotices(db, 50)
	]);
	return json(200, {
		schemaVersion: 1,
		generatedAt: iso(now),
		overall: status.overall,
		lastCheckAt: isoOrNull(status.lastCheckAt),
		checkerFresh: status.checkerFresh,
		components: status.components.map((c) => ({
			key: c.key,
			state: c.state,
			responseMs: c.responseMs
		})),
		/** 최신(시작 시각)부터, 초안 포함 */
		incidents: incidents.map(toManageIncident),
		/** 표시 시작이 늦은 것부터, 끝난 것 포함 */
		notices: notices.map((n) => toManageNotice(n, now)),
		/** Backstage 입력 화면이 쓰는 값 */
		options: {
			components: COMPONENT_KEYS,
			impacts: INCIDENT_IMPACTS,
			statuses: INCIDENT_STATUSES,
			noticeKinds: NOTICE_KINDS,
			titleMax: TITLE_MAX,
			bodyMax: BODY_MAX
		}
	});
}

async function incidentResponse(db: D1Database, id: number, status = 200) {
	const incident = await loadIncident(db, id);
	return incident ? json(status, { incident: toManageIncident(incident) }) : fail(404, 'not_found');
}

async function noticeResponse(db: D1Database, id: number, now: number, status = 200) {
	const notice = await loadNotice(db, id);
	return notice ? json(status, { notice: toManageNotice(notice, now) }) : fail(404, 'not_found');
}

async function route(request: Request, segments: string[], ctx: Context): Promise<Response> {
	const { db, now } = ctx;
	const method = request.method.toUpperCase();
	const allow = (methods: string[]) =>
		methods.includes(method)
			? null
			: json(405, { error: 'method_not_allowed' }, { allow: methods.join(', ') });
	const body = async () => readBody(request);

	// GET /api/status/manage
	if (segments.length === 0) return allow(['GET']) ?? overview(ctx);

	const [collection, rawId, action, ...rest] = segments;
	if (rest.length > 0) return fail(404, 'not_found');

	if (collection === 'incidents') {
		// POST /incidents
		if (rawId === undefined) {
			const denied = allow(['POST']);
			if (denied) return denied;
			const read = await body();
			if (!read.ok) return read.response;
			const parsed = validateNewIncident(
				jsonFields({ ...read.body, publish: read.body.published }),
				now
			);
			if (!parsed.ok) return fail(400, 'invalid_body', parsed.errors);
			const id = await createIncident(db, { ...parsed.value, now });
			clearPublicStatusCache();
			return incidentResponse(db, id, 201);
		}

		const id = parseIdText(rawId);
		if (id === null) return fail(404, 'not_found');

		// POST /incidents/{id}/updates — 진행 글 덧붙이기(상태도 그 글의 상태로, resolved = 해결)
		if (action === 'updates') {
			const denied = allow(['POST']);
			if (denied) return denied;
			const read = await body();
			if (!read.ok) return read.response;
			const parsed = validateIncidentUpdate(jsonFields(read.body));
			if (!parsed.ok) return fail(400, 'invalid_body', parsed.errors);
			if (!(await addIncidentUpdate(db, { incidentId: id, ...parsed.value, now }))) {
				return fail(404, 'not_found');
			}
			clearPublicStatusCache();
			return incidentResponse(db, id, 201);
		}
		if (action !== undefined) return fail(404, 'not_found');

		const denied = allow(['PATCH', 'DELETE']);
		if (denied) return denied;
		const existing = await loadIncident(db, id);
		if (!existing) return fail(404, 'not_found');

		// DELETE /incidents/{id} — 초안만
		if (method === 'DELETE') {
			if (existing.published) return fail(409, 'published');
			await deleteDraftIncident(db, id);
			clearPublicStatusCache();
			return json(200, { deleted: id });
		}

		// PATCH /incidents/{id} — 제목·영향도·영향 구성 요소·시작 시각 / 공개 전환 (보낸 칸만)
		const read = await body();
		if (!read.ok) return read.response;
		const meta = pick(read.body, INCIDENT_META_KEYS);
		const hasPublished = Object.hasOwn(read.body, 'published');
		if (Object.keys(meta).length === 0 && !hasPublished) {
			return fail(400, 'invalid_body', [
				`바꿀 칸이 없어요 (${[...INCIDENT_META_KEYS, 'published'].join(', ')}).`
			]);
		}
		if (hasPublished && typeof read.body.published !== 'boolean') {
			return fail(400, 'invalid_body', ['published는 true 또는 false예요.']);
		}
		let update: Parameters<typeof updateIncidentMeta>[2] | null = null;
		if (Object.keys(meta).length > 0) {
			const parsed = validateIncidentMeta(
				jsonFields({
					title: existing.title,
					impact: existing.impact,
					components: existing.components,
					startedAt: iso(existing.startedAt),
					...meta
				}),
				now
			);
			if (!parsed.ok) return fail(400, 'invalid_body', parsed.errors);
			update = { ...parsed.value, now };
		}
		if (update) await updateIncidentMeta(db, id, update);
		if (hasPublished) await setIncidentPublished(db, id, read.body.published === true, now);
		clearPublicStatusCache();
		return incidentResponse(db, id);
	}

	if (collection === 'notices') {
		// POST /notices
		if (rawId === undefined) {
			const denied = allow(['POST']);
			if (denied) return denied;
			const read = await body();
			if (!read.ok) return read.response;
			const parsed = validateNotice(jsonFields(read.body), now);
			if (!parsed.ok) return fail(400, 'invalid_body', parsed.errors);
			const id = await createNotice(db, { ...parsed.value, now });
			clearPublicStatusCache();
			return noticeResponse(db, id, now, 201);
		}

		const id = parseIdText(rawId);
		if (id === null) return fail(404, 'not_found');

		// POST /notices/{id}/end — 지금 내리기(표시 끝 = 지금)
		if (action === 'end') {
			const denied = allow(['POST']);
			if (denied) return denied;
			if (!(await loadNotice(db, id))) return fail(404, 'not_found');
			if (!(await endNotice(db, id, now))) return fail(409, 'already_ended');
			clearPublicStatusCache();
			return noticeResponse(db, id, now);
		}
		if (action !== undefined) return fail(404, 'not_found');

		const denied = allow(['PATCH', 'DELETE']);
		if (denied) return denied;
		const existing = await loadNotice(db, id);
		if (!existing) return fail(404, 'not_found');

		if (method === 'DELETE') {
			await deleteNotice(db, id);
			clearPublicStatusCache();
			return json(200, { deleted: id });
		}

		// PATCH /notices/{id} — 보낸 칸만 바꾼다(endsAt: null = 내릴 때까지)
		const read = await body();
		if (!read.ok) return read.response;
		const changes = pick(read.body, NOTICE_KEYS);
		if (Object.keys(changes).length === 0) {
			return fail(400, 'invalid_body', [`바꿀 칸이 없어요 (${NOTICE_KEYS.join(', ')}).`]);
		}
		const parsed = validateNotice(
			jsonFields({
				kind: existing.kind,
				title: existing.title,
				body: existing.body,
				startsAt: iso(existing.startsAt),
				endsAt: isoOrNull(existing.endsAt),
				...changes
			}),
			now
		);
		if (!parsed.ok) return fail(400, 'invalid_body', parsed.errors);
		await updateNotice(db, id, parsed.value);
		clearPublicStatusCache();
		return noticeResponse(db, id, now);
	}

	return fail(404, 'not_found');
}

/**
 * 관리 API 요청 하나. `path`는 /api/status/manage 뒤의 경로(앞뒤 / 없이, 빈 문자열 = 개요).
 * 비밀키 확인 → D1 확인 → 경로·본문 검사 순서.
 */
export async function handleManage(
	request: Request,
	options: { path: string; secret: string | undefined; db: D1Database | undefined; now?: number }
): Promise<Response> {
	const secret = options.secret?.trim() ?? '';
	if (secret.length < MIN_SECRET_LENGTH) return fail(503, 'not_configured');
	if (!(await secretMatches(bearerToken(request.headers.get('authorization')), secret))) {
		return fail(401, 'unauthorized');
	}
	if (!options.db) return fail(503, 'not_configured');
	const segments = options.path.split('/').filter((s) => s !== '');
	try {
		return await route(request, segments, { db: options.db, now: options.now ?? Date.now() });
	} catch (error) {
		console.error('[status] manage', error);
		return json(500, { error: 'unavailable' });
	}
}
