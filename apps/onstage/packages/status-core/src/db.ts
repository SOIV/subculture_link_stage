/**
 * D1 읽기·쓰기 — Onstage(공개 페이지·요약 API·관리)와 체커 Worker가 같이 쓴다.
 * 스키마는 apps/onstage/migrations/*.sql.
 */
import { isComponentKey, type ComponentKey } from './components.ts';
import {
	CHECK_STALE_MS,
	type ComponentCheck,
	type ComponentState,
	type MonitorState
} from './judge.ts';
import type { DailyCounts, IncidentImpact, IncidentStatus, NoticeKind } from './levels.ts';
import { DAY_MS, kstDay, minuteOf } from './time.ts';

/** 1분 원본 기록 보관 기간 */
export const RAW_RETENTION_MS = 7 * DAY_MS;
/** 하루 요약 보관 기간 */
export const DAILY_RETENTION_DAYS = 90;

type DailyColumn = 'up' | 'degraded' | 'down';
const DAILY_COLUMN: Record<Exclude<ComponentState, 'unknown'>, DailyColumn> = {
	ok: 'up',
	degraded: 'degraded',
	down: 'down'
};

/**
 * 체커 한 번의 기록: 이번 분 자리 잡기 → 구성 요소별 1분 기록 + 하루 요약 더하기.
 * 같은 분이 이미 있으면(cron이 겹쳐 두 번 돌면) 아무것도 안 하고 false.
 * 판정 보류(unknown)는 1분 기록에만 남기고 하루 요약에는 세지 않는다.
 */
export async function recordRun(
	db: D1Database,
	input: { checks: ComponentCheck[]; now: number }
): Promise<boolean> {
	const { checks, now } = input;
	const minute = minuteOf(now);
	const claimed = await db
		.prepare('INSERT OR IGNORE INTO status_runs (minute, checked_at) VALUES (?, ?)')
		.bind(minute, now)
		.run();
	if (!claimed.meta.changes) return false;

	const day = kstDay(now);
	const statements: D1PreparedStatement[] = [];
	for (const check of checks) {
		statements.push(
			db
				.prepare(
					`INSERT OR REPLACE INTO status_checks (minute, component, checked_at, state, http_status, response_ms)
					 VALUES (?, ?, ?, ?, ?, ?)`
				)
				.bind(
					minute,
					check.component,
					check.checkedAt,
					check.state,
					check.httpStatus,
					check.responseMs
				)
		);
		if (check.state === 'unknown') continue;
		const column = DAILY_COLUMN[check.state];
		const responseMs = check.state === 'down' ? null : check.responseMs;
		statements.push(
			db
				.prepare(
					`INSERT INTO status_daily (day, component, total, ${column}, response_ms_sum, response_count)
					 VALUES (?1, ?2, 1, 1, ?3, ?4)
					 ON CONFLICT (day, component) DO UPDATE SET
					   total = total + 1,
					   ${column} = ${column} + 1,
					   response_ms_sum = response_ms_sum + ?3,
					   response_count = response_count + ?4`
				)
				.bind(day, check.component, responseMs ?? 0, responseMs === null ? 0 : 1)
		);
	}
	if (statements.length > 0) await db.batch(statements);
	return true;
}

/** 마지막으로 체커가 돈 시각 (없으면 null) */
export async function loadLastRunAt(db: D1Database): Promise<number | null> {
	const row = await db
		.prepare('SELECT checked_at FROM status_runs ORDER BY minute DESC LIMIT 1')
		.first<{ checked_at: number }>();
	return row?.checked_at ?? null;
}

type CheckRow = {
	minute: number;
	component: string;
	checked_at: number;
	state: ComponentState;
	http_status: number | null;
	response_ms: number | null;
};

/** 구성 요소별 마지막 확인 (최근 몇 분 안에서만 찾는다) */
export async function loadLatestChecks(db: D1Database, now: number): Promise<ComponentCheck[]> {
	const { results } = await db
		.prepare(
			`SELECT minute, component, checked_at, state, http_status, response_ms FROM status_checks
			 WHERE minute >= ? ORDER BY minute DESC`
		)
		.bind(minuteOf(now - 2 * CHECK_STALE_MS))
		.all<CheckRow>();
	const seen = new Set<string>();
	const out: ComponentCheck[] = [];
	for (const r of results) {
		if (seen.has(r.component) || !isComponentKey(r.component)) continue;
		seen.add(r.component);
		out.push({
			component: r.component,
			checkedAt: r.checked_at,
			state: r.state,
			httpStatus: r.http_status,
			responseMs: r.response_ms
		});
	}
	return out;
}

/** 오래된 기록 지우기 (체커가 한 시간에 한 번) */
export async function pruneRecords(db: D1Database, now: number) {
	const rawBefore = minuteOf(now - RAW_RETENTION_MS);
	const dayBefore = kstDay(now - (DAILY_RETENTION_DAYS + 1) * DAY_MS);
	await db.batch([
		db.prepare('DELETE FROM status_checks WHERE minute < ?').bind(rawBefore),
		db.prepare('DELETE FROM status_runs WHERE minute < ?').bind(rawBefore),
		db.prepare('DELETE FROM status_daily WHERE day < ?').bind(dayBefore)
	]);
}

export type DailyRecord = DailyCounts & { avgResponseMs: number | null };

/** 하루 요약 — 구성 요소별 (fromDay 이후) */
export async function loadDaily(
	db: D1Database,
	fromDay: string
): Promise<Partial<Record<ComponentKey, DailyRecord[]>>> {
	const { results } = await db
		.prepare(
			`SELECT day, component, total, up, degraded, down, response_ms_sum, response_count
			 FROM status_daily WHERE day >= ? ORDER BY day`
		)
		.bind(fromDay)
		.all<{
			day: string;
			component: string;
			total: number;
			up: number;
			degraded: number;
			down: number;
			response_ms_sum: number;
			response_count: number;
		}>();
	const out: Partial<Record<ComponentKey, DailyRecord[]>> = {};
	for (const r of results) {
		if (!isComponentKey(r.component)) continue;
		(out[r.component] ??= []).push({
			day: r.day,
			total: r.total,
			up: r.up,
			degraded: r.degraded,
			down: r.down,
			avgResponseMs: r.response_count > 0 ? Math.round(r.response_ms_sum / r.response_count) : null
		});
	}
	return out;
}

/* ── 체커 확정 상태 ─────────────────────────────────────────── */

export async function loadMonitor(
	db: D1Database
): Promise<{ monitor: MonitorState | null; draftIncidentId: number | null }> {
	const row = await db
		.prepare(
			'SELECT state, since, pending_state, pending_count, draft_incident_id FROM status_monitor WHERE id = 1'
		)
		.first<{
			state: MonitorState['state'];
			since: number;
			pending_state: MonitorState['state'] | null;
			pending_count: number;
			draft_incident_id: number | null;
		}>();
	if (!row) return { monitor: null, draftIncidentId: null };
	return {
		monitor: {
			state: row.state,
			since: row.since,
			pendingState: row.pending_state,
			pendingCount: row.pending_count
		},
		draftIncidentId: row.draft_incident_id
	};
}

export async function saveMonitor(
	db: D1Database,
	monitor: MonitorState,
	draftIncidentId: number | null
) {
	await db
		.prepare(
			`INSERT INTO status_monitor (id, state, since, pending_state, pending_count, draft_incident_id)
			 VALUES (1, ?1, ?2, ?3, ?4, ?5)
			 ON CONFLICT (id) DO UPDATE SET state = ?1, since = ?2, pending_state = ?3, pending_count = ?4, draft_incident_id = ?5`
		)
		.bind(monitor.state, monitor.since, monitor.pendingState, monitor.pendingCount, draftIncidentId)
		.run();
}

/* ── 장애·공지 ──────────────────────────────────────────────── */

export type Incident = {
	id: number;
	title: string;
	components: ComponentKey[];
	impact: IncidentImpact;
	status: IncidentStatus;
	published: boolean;
	auto: boolean;
	startedAt: number;
	resolvedAt: number | null;
	createdAt: number;
	updatedAt: number;
	updates: IncidentUpdate[];
};

export type IncidentUpdate = {
	id: number;
	status: IncidentStatus;
	body: string;
	createdAt: number;
};

export type Notice = {
	id: number;
	kind: NoticeKind;
	title: string;
	body: string;
	startsAt: number;
	endsAt: number | null;
	createdAt: number;
};

type IncidentRow = {
	id: number;
	title: string;
	components: string;
	impact: IncidentImpact;
	status: IncidentStatus;
	published: number;
	auto: number;
	started_at: number;
	resolved_at: number | null;
	created_at: number;
	updated_at: number;
};

function parseComponents(json: string): ComponentKey[] {
	try {
		const value: unknown = JSON.parse(json);
		return Array.isArray(value) ? value.filter(isComponentKey) : [];
	} catch {
		return [];
	}
}

/** 장애 목록 + 진행 글 (진행 글은 오래된 것부터) */
export async function loadIncidents(
	db: D1Database,
	where: { publishedOnly: boolean; since?: number; limit?: number; id?: number }
): Promise<Incident[]> {
	const conditions: string[] = [];
	const binds: (string | number)[] = [];
	if (where.publishedOnly) conditions.push('published = 1');
	if (where.id !== undefined) {
		conditions.push('id = ?');
		binds.push(where.id);
	}
	if (where.since !== undefined) {
		// 기간 안에 시작했거나 아직 안 끝난 것
		conditions.push('(started_at >= ? OR resolved_at IS NULL)');
		binds.push(where.since);
	}
	const sql = `SELECT * FROM incidents ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
		ORDER BY started_at DESC LIMIT ${Math.max(1, Math.min(where.limit ?? 100, 500))}`;
	const { results } = await db
		.prepare(sql)
		.bind(...binds)
		.all<IncidentRow>();
	if (results.length === 0) return [];

	const ids = results.map((r) => r.id);
	const { results: updates } = await db
		.prepare(
			`SELECT id, incident_id, status, body, created_at FROM incident_updates
			 WHERE incident_id IN (${ids.map(() => '?').join(',')}) ORDER BY created_at, id`
		)
		.bind(...ids)
		.all<{
			id: number;
			incident_id: number;
			status: IncidentStatus;
			body: string;
			created_at: number;
		}>();

	const byIncident = new Map<number, IncidentUpdate[]>();
	for (const u of updates) {
		const list = byIncident.get(u.incident_id) ?? [];
		list.push({ id: u.id, status: u.status, body: u.body, createdAt: u.created_at });
		byIncident.set(u.incident_id, list);
	}

	return results.map((r) => ({
		id: r.id,
		title: r.title,
		components: parseComponents(r.components),
		impact: r.impact,
		status: r.status,
		published: r.published === 1,
		auto: r.auto === 1,
		startedAt: r.started_at,
		resolvedAt: r.resolved_at,
		createdAt: r.created_at,
		updatedAt: r.updated_at,
		updates: byIncident.get(r.id) ?? []
	}));
}

/** 장애 만들기 + 첫 진행 글. 새 id */
export async function createIncident(
	db: D1Database,
	input: {
		title: string;
		components: ComponentKey[];
		impact: IncidentImpact;
		status: IncidentStatus;
		body: string;
		published: boolean;
		auto?: boolean;
		startedAt: number;
		now: number;
	}
): Promise<number> {
	const resolvedAt = input.status === 'resolved' ? input.now : null;
	const row = await db
		.prepare(
			`INSERT INTO incidents (title, components, impact, status, published, auto, started_at, resolved_at, created_at, updated_at)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`
		)
		.bind(
			input.title,
			JSON.stringify(input.components),
			input.impact,
			input.status,
			input.published ? 1 : 0,
			input.auto ? 1 : 0,
			input.startedAt,
			resolvedAt,
			input.now,
			input.now
		)
		.first<{ id: number }>();
	if (!row) throw new Error('incident insert failed');
	await db
		.prepare(
			'INSERT INTO incident_updates (incident_id, status, body, created_at) VALUES (?, ?, ?, ?)'
		)
		.bind(row.id, input.status, input.body, input.now)
		.run();
	return row.id;
}

/** 진행 글 덧붙이기 — 장애 상태도 그 글의 상태로. resolved면 해결 시각을 적는다 */
export async function addIncidentUpdate(
	db: D1Database,
	input: { incidentId: number; status: IncidentStatus; body: string; now: number }
): Promise<boolean> {
	const results = await db.batch([
		db
			.prepare(
				`UPDATE incidents SET status = ?1, updated_at = ?2,
				   resolved_at = CASE WHEN ?1 = 'resolved' THEN COALESCE(resolved_at, ?2) ELSE NULL END
				 WHERE id = ?3`
			)
			.bind(input.status, input.now, input.incidentId),
		db
			.prepare(
				`INSERT INTO incident_updates (incident_id, status, body, created_at)
				 SELECT id, ?, ?, ? FROM incidents WHERE id = ?`
			)
			.bind(input.status, input.body, input.now, input.incidentId)
	]);
	return (results[0].meta.changes ?? 0) > 0;
}

/** 제목·영향도·영향 구성 요소·시작 시각 고치기 (진행 글은 고치지 않는다 — 기록이므로 덧붙이기만) */
export async function updateIncidentMeta(
	db: D1Database,
	id: number,
	input: {
		title: string;
		impact: IncidentImpact;
		components: ComponentKey[];
		startedAt: number;
		now: number;
	}
): Promise<boolean> {
	const r = await db
		.prepare(
			'UPDATE incidents SET title = ?, impact = ?, components = ?, started_at = ?, updated_at = ? WHERE id = ?'
		)
		.bind(
			input.title,
			input.impact,
			JSON.stringify(input.components),
			input.startedAt,
			input.now,
			id
		)
		.run();
	return (r.meta.changes ?? 0) > 0;
}

export async function setIncidentPublished(
	db: D1Database,
	id: number,
	published: boolean,
	now: number
): Promise<boolean> {
	const r = await db
		.prepare('UPDATE incidents SET published = ?, updated_at = ? WHERE id = ?')
		.bind(published ? 1 : 0, now, id)
		.run();
	return (r.meta.changes ?? 0) > 0;
}

/** 초안만 지울 수 있다 (공개했던 기록은 남긴다) */
export async function deleteDraftIncident(db: D1Database, id: number): Promise<boolean> {
	const results = await db.batch([
		db
			.prepare(
				'DELETE FROM incident_updates WHERE incident_id = ?1 AND EXISTS (SELECT 1 FROM incidents WHERE id = ?1 AND published = 0)'
			)
			.bind(id),
		db.prepare('DELETE FROM incidents WHERE id = ? AND published = 0').bind(id),
		db
			.prepare('UPDATE status_monitor SET draft_incident_id = NULL WHERE draft_incident_id = ?')
			.bind(id)
	]);
	return (results[1].meta.changes ?? 0) > 0;
}

type NoticeRow = {
	id: number;
	kind: NoticeKind;
	title: string;
	body: string;
	starts_at: number;
	ends_at: number | null;
	created_at: number;
};

function toNotice(r: NoticeRow): Notice {
	return {
		id: r.id,
		kind: r.kind,
		title: r.title,
		body: r.body,
		startsAt: r.starts_at,
		endsAt: r.ends_at,
		createdAt: r.created_at
	};
}

/** 지금 보여 줄 공지 (표시 기간 안) */
export async function loadActiveNotices(db: D1Database, now: number): Promise<Notice[]> {
	const { results } = await db
		.prepare(
			`SELECT * FROM notices WHERE starts_at <= ?1 AND (ends_at IS NULL OR ends_at > ?1)
			 ORDER BY starts_at DESC LIMIT 20`
		)
		.bind(now)
		.all<NoticeRow>();
	return results.map(toNotice);
}

/** 장애 한 건 (초안 포함). 없으면 null */
export async function loadIncident(db: D1Database, id: number): Promise<Incident | null> {
	const [incident] = await loadIncidents(db, { publishedOnly: false, id, limit: 1 });
	return incident ?? null;
}

/** 공지 한 건. 없으면 null */
export async function loadNotice(db: D1Database, id: number): Promise<Notice | null> {
	const row = await db.prepare('SELECT * FROM notices WHERE id = ?').bind(id).first<NoticeRow>();
	return row ? toNotice(row) : null;
}

/** 공지 고치기 (종류·제목·본문·표시 기간) */
export async function updateNotice(
	db: D1Database,
	id: number,
	input: Omit<Notice, 'id' | 'createdAt'>
): Promise<boolean> {
	const r = await db
		.prepare(
			'UPDATE notices SET kind = ?, title = ?, body = ?, starts_at = ?, ends_at = ? WHERE id = ?'
		)
		.bind(input.kind, input.title, input.body, input.startsAt, input.endsAt, id)
		.run();
	return (r.meta.changes ?? 0) > 0;
}

export async function loadAllNotices(db: D1Database, limit = 50): Promise<Notice[]> {
	const { results } = await db
		.prepare('SELECT * FROM notices ORDER BY starts_at DESC LIMIT ?')
		.bind(limit)
		.all<NoticeRow>();
	return results.map(toNotice);
}

export async function createNotice(
	db: D1Database,
	input: Omit<Notice, 'id' | 'createdAt'> & { now: number }
): Promise<number> {
	const row = await db
		.prepare(
			`INSERT INTO notices (kind, title, body, starts_at, ends_at, created_at)
			 VALUES (?, ?, ?, ?, ?, ?) RETURNING id`
		)
		.bind(input.kind, input.title, input.body, input.startsAt, input.endsAt, input.now)
		.first<{ id: number }>();
	if (!row) throw new Error('notice insert failed');
	return row.id;
}

/** 공지 내리기 = 표시 끝을 지금으로 (기록은 남는다) */
export async function endNotice(db: D1Database, id: number, now: number): Promise<boolean> {
	const r = await db
		.prepare('UPDATE notices SET ends_at = ?1 WHERE id = ?2 AND (ends_at IS NULL OR ends_at > ?1)')
		.bind(now, id)
		.run();
	return (r.meta.changes ?? 0) > 0;
}

export async function deleteNotice(db: D1Database, id: number): Promise<boolean> {
	const r = await db.prepare('DELETE FROM notices WHERE id = ?').bind(id).run();
	return (r.meta.changes ?? 0) > 0;
}
