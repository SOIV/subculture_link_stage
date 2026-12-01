import { describe, expect, it } from 'vitest';
import { createIncident, loadIncidents, recordRun } from 'status-core';
import { createFakeD1 } from 'status-core/testing';
import { parseIsoTime } from './admin-forms';
import { handleManage } from './manage.server';
import { buildPublicStatus, getPublicStatus } from './public.server';

const SECRET = 's'.repeat(40);
const T = Date.parse('2026-12-02T03:00:00Z');

function call(
	db: D1Database | undefined,
	method: string,
	path: string,
	options: {
		body?: unknown;
		token?: string | null;
		secret?: string;
		type?: string;
		now?: number;
	} = {}
) {
	const headers: Record<string, string> = {};
	const token = options.token === undefined ? SECRET : options.token;
	if (token !== null) headers.authorization = `Bearer ${token}`;
	if (options.body !== undefined) headers['content-type'] = options.type ?? 'application/json';
	const request = new Request(`https://onstage.test/api/status/manage/${path}`, {
		method,
		headers,
		body:
			options.body === undefined
				? undefined
				: typeof options.body === 'string'
					? options.body
					: JSON.stringify(options.body)
	});
	return handleManage(request, {
		path,
		secret: options.secret ?? SECRET,
		db,
		now: options.now ?? T
	});
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- 응답 JSON을 칸 이름으로 바로 확인한다
const read = async (res: Response) => ({ status: res.status, body: (await res.json()) as any });

describe('관리 API — 비밀키', () => {
	it('설정이 없거나 짧으면 503, 틀리거나 없으면 401 (본문 검사보다 먼저)', async () => {
		const { d1 } = createFakeD1();
		expect((await read(await call(d1, 'GET', '', { secret: '' }))).body).toEqual({
			error: 'not_configured'
		});
		expect((await call(d1, 'GET', '', { secret: 'short' })).status).toBe(503);
		expect((await call(d1, 'GET', '', { token: null })).status).toBe(401);
		expect((await call(d1, 'GET', '', { token: 'x'.repeat(40) })).status).toBe(401);
		expect((await call(d1, 'POST', 'incidents', { token: 'bad', body: 'nope' })).status).toBe(401);
		expect((await call(undefined, 'GET', '')).status).toBe(503);
	});

	it('CORS 헤더가 없고 캐시하지 않는다', async () => {
		const { d1 } = createFakeD1();
		const res = await call(d1, 'GET', '');
		expect(res.status).toBe(200);
		expect(res.headers.get('access-control-allow-origin')).toBeNull();
		expect(res.headers.get('cache-control')).toBe('no-store');
	});
});

describe('관리 API — 장애', () => {
	it('만들기 → 진행 글 → 해결, 공개 전환, 공개 데이터 바로 반영', async () => {
		const { d1 } = createFakeD1();
		await recordRun(d1, {
			checks: (['onstage', 'backstage', 'api', 'db'] as const).map((component) => ({
				component,
				checkedAt: T,
				state: 'ok' as const,
				httpStatus: 200,
				responseMs: 90
			})),
			now: T
		});
		// 공개 데이터를 한 번 읽어 재사용(15초)을 채워 둔다
		await getPublicStatus(d1, T);

		const created = await read(
			await call(d1, 'POST', 'incidents', {
				body: {
					title: ' API 느림 ',
					impact: 'minor',
					status: 'investigating',
					body: '확인 중',
					components: ['api', 'bot'],
					published: true,
					startedAt: '2026-12-02T11:50:00+09:00'
				}
			})
		);
		expect(created.status).toBe(201);
		expect(created.body.incident).toMatchObject({
			title: 'API 느림',
			components: ['api'],
			published: true,
			auto: false,
			startedAt: '2026-12-02T02:50:00.000Z',
			resolvedAt: null
		});
		const id = created.body.incident.id as number;
		// 바꾼 뒤 공개 데이터 재사용이 비워져 바로 보인다
		expect((await getPublicStatus(d1, T + 1000)).activeIncidents).toHaveLength(1);

		const resolved = await read(
			await call(d1, 'POST', `incidents/${id}/updates`, {
				body: { status: 'resolved', body: '정상으로 돌아왔어요.' },
				now: T + 60_000
			})
		);
		expect(resolved.status).toBe(201);
		expect(resolved.body.incident).toMatchObject({
			status: 'resolved',
			resolvedAt: new Date(T + 60_000).toISOString()
		});
		expect(resolved.body.incident.updates.map((u: { status: string }) => u.status)).toEqual([
			'investigating',
			'resolved'
		]);
		expect((await buildPublicStatus(d1, T + 61_000)).pastIncidents).toHaveLength(1);

		const patched = await read(
			await call(d1, 'PATCH', `incidents/${id}`, { body: { impact: 'major', published: false } })
		);
		expect(patched.body.incident).toMatchObject({
			title: 'API 느림',
			impact: 'major',
			components: ['api'],
			published: false
		});
	});

	it('입력 검사 — 관리 페이지와 같은 규칙', async () => {
		const { d1 } = createFakeD1();
		const bad = await read(
			await call(d1, 'POST', 'incidents', {
				body: {
					title: '',
					impact: 'huge',
					status: 'investigating',
					body: 'x',
					startedAt: 'tomorrow'
				}
			})
		);
		expect(bad.status).toBe(400);
		expect(bad.body.error).toBe('invalid_body');
		expect(bad.body.issues).toEqual(
			expect.arrayContaining([
				'제목을 적어 주세요.',
				'영향도를 골라 주세요.',
				'시작 시각 형식이 틀렸어요.'
			])
		);
		const future = await call(d1, 'POST', 'incidents', {
			body: {
				title: 't',
				impact: 'minor',
				status: 'investigating',
				body: 'x',
				startedAt: '2026-12-03T00:00:00Z'
			}
		});
		expect(future.status).toBe(400);
		expect((await call(d1, 'POST', 'incidents', { body: '{not json' })).status).toBe(400);
		expect((await call(d1, 'POST', 'incidents', { body: [] })).status).toBe(400);
		expect(
			(await call(d1, 'POST', 'incidents', { body: { a: 1 }, type: 'text/plain' })).status
		).toBe(415);
		expect(
			(await call(d1, 'POST', 'incidents', { body: { title: 'x'.repeat(20_000) } })).status
		).toBe(413);
		expect((await call(d1, 'PATCH', 'incidents/1', { body: {} })).status).toBe(404);
	});

	it('초안만 지울 수 있다, 없는 주소·방법', async () => {
		const { d1 } = createFakeD1();
		const base = {
			components: [],
			impact: 'minor' as const,
			status: 'investigating' as const,
			body: 'x',
			startedAt: T,
			now: T
		};
		const draft = await createIncident(d1, { ...base, title: '초안', published: false });
		const shown = await createIncident(d1, { ...base, title: '공개', published: true });
		expect((await read(await call(d1, 'DELETE', `incidents/${shown}`))).body).toEqual({
			error: 'published'
		});
		expect((await read(await call(d1, 'DELETE', `incidents/${draft}`))).body).toEqual({
			deleted: draft
		});
		expect(await loadIncidents(d1, { publishedOnly: false })).toHaveLength(1);
		expect((await call(d1, 'DELETE', 'incidents/999')).status).toBe(404);
		expect((await call(d1, 'GET', 'incidents/abc')).status).toBe(404);
		expect((await call(d1, 'GET', 'nope')).status).toBe(404);
		const wrong = await call(d1, 'GET', 'incidents');
		expect(wrong.status).toBe(405);
		expect(wrong.headers.get('allow')).toBe('POST');
		expect(
			(await call(d1, 'PATCH', `incidents/${shown}`, { body: { published: 'yes' } })).status
		).toBe(400);
		expect((await call(d1, 'PATCH', `incidents/${shown}`, { body: { foo: 1 } })).status).toBe(400);
	});
});

describe('관리 API — 공지', () => {
	it('작성 → 고치기 → 내리기 → 지우기', async () => {
		const { d1 } = createFakeD1();
		const created = await read(
			await call(d1, 'POST', 'notices', {
				body: { kind: 'maintenance', title: 'DB 점검', endsAt: '2026-12-05T03:00:00+09:00' }
			})
		);
		expect(created.status).toBe(201);
		expect(created.body.notice).toMatchObject({
			kind: 'maintenance',
			title: 'DB 점검',
			body: '',
			startsAt: new Date(T).toISOString(),
			endsAt: '2026-12-04T18:00:00.000Z',
			active: true
		});
		const id = created.body.notice.id as number;

		const patched = await read(
			await call(d1, 'PATCH', `notices/${id}`, { body: { body: '**02:00~03:00**', endsAt: null } })
		);
		expect(patched.body.notice).toMatchObject({
			title: 'DB 점검',
			body: '**02:00~03:00**',
			endsAt: null
		});
		const badRange = await call(d1, 'PATCH', `notices/${id}`, {
			body: { endsAt: '2026-12-01T00:00:00Z' }
		});
		expect(badRange.status).toBe(400);

		const ended = await read(await call(d1, 'POST', `notices/${id}/end`, { now: T + 5000 }));
		expect(ended.body.notice).toMatchObject({ active: false });
		expect(
			(await read(await call(d1, 'POST', `notices/${id}/end`, { now: T + 6000 }))).body
		).toEqual({ error: 'already_ended' });

		const overview = await read(await call(d1, 'GET', ''));
		expect(overview.body).toMatchObject({
			schemaVersion: 1,
			overall: 'unknown',
			notices: [{ id }]
		});
		expect(overview.body.options.components).toEqual(['onstage', 'backstage', 'api', 'db']);

		expect((await read(await call(d1, 'DELETE', `notices/${id}`))).body).toEqual({ deleted: id });
		expect((await call(d1, 'DELETE', `notices/${id}`)).status).toBe(404);
	});
});

describe('parseIsoTime', () => {
	it('시간대가 있는 ISO만', () => {
		expect(parseIsoTime('2026-12-02T12:00+09:00')).toBe(Date.parse('2026-12-02T03:00:00Z'));
		expect(parseIsoTime(null)).toBeNull();
		expect(parseIsoTime('')).toBeNull();
		expect(parseIsoTime('2026-12-02T12:00')).toBeNaN();
		expect(parseIsoTime(1700000000000)).toBeNaN();
	});
});
