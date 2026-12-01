/**
 * 공개 상태 데이터 — `/status` 페이지와 `GET /api/status/summary`가 같은 값을 쓴다.
 * 이 사이트의 D1만 읽는다(공개 API가 멈춰도 상태 페이지는 뜬다).
 * 민감한 정보(초안 장애·체커 원본 기록·관리자 정보)는 넣지 않는다.
 */
import {
	CHECK_STALE_MS,
	COMPONENT_KEYS,
	DAY_MS,
	componentWithIncidents,
	dayLevel,
	liveComponents,
	loadActiveNotices,
	loadDaily,
	loadIncidents,
	loadLastRunAt,
	loadLatestChecks,
	overallLevel,
	recentDays,
	uptimeRatio,
	type ComponentKey,
	type ComponentState,
	type Incident,
	type IncidentImpact
} from 'status-core';
import { PAST_DAYS, RECENT_DAYS, UPTIME_DAYS } from './constants';
import { renderRichText } from './rich-text';
import type { PublicComponent, PublicIncident, PublicStatus, StatusSummary } from './types';

function toPublicIncident(incident: Incident): PublicIncident {
	return {
		id: incident.id,
		title: incident.title,
		components: incident.components,
		impact: incident.impact,
		status: incident.status,
		startedAt: incident.startedAt,
		resolvedAt: incident.resolvedAt,
		updatedAt: incident.updatedAt,
		updates: incident.updates
			.map((u) => ({
				id: u.id,
				status: u.status,
				html: renderRichText(u.body),
				createdAt: u.createdAt
			}))
			// 최신 글이 위로
			.reverse()
	};
}

export async function buildPublicStatus(db: D1Database, now: number): Promise<PublicStatus> {
	const days = recentDays(now, UPTIME_DAYS);
	const [latest, lastCheckAt, daily, incidents, notices] = await Promise.all([
		loadLatestChecks(db, now),
		loadLastRunAt(db),
		loadDaily(db, days[0]),
		loadIncidents(db, { publishedOnly: true, since: now - PAST_DAYS * DAY_MS }),
		loadActiveNotices(db, now)
	]);
	const live = liveComponents(latest, now);

	const active = incidents.filter((i) => i.status !== 'resolved');
	const past = incidents.filter((i) => i.status === 'resolved');

	/** 구성 요소별 진행 중 장애 영향도 */
	const impactsFor = (key: ComponentKey): IncidentImpact[] =>
		active.filter((i) => i.components.includes(key)).map((i) => i.impact);

	const states = Object.fromEntries(COMPONENT_KEYS.map((key) => [key, live[key].state])) as Record<
		ComponentKey,
		ComponentState
	>;

	const components: PublicComponent[] = COMPONENT_KEYS.map((key) => {
		const byDay = new Map((daily[key] ?? []).map((d) => [d.day, d]));
		const records = days.map((day) => byDay.get(day));
		return {
			key,
			state: componentWithIncidents(live[key].state, impactsFor(key)),
			responseMs: live[key].state === 'unknown' ? null : live[key].responseMs,
			uptime: uptimeRatio(records.filter((d) => d !== undefined)),
			uptimeRecent: uptimeRatio(records.slice(-RECENT_DAYS).filter((d) => d !== undefined)),
			days: days.map((day, i) => ({
				day,
				level: dayLevel(records[i]),
				total: records[i]?.total ?? 0,
				degraded: records[i]?.degraded ?? 0,
				down: records[i]?.down ?? 0
			}))
		};
	});

	return {
		generatedAt: now,
		overall: overallLevel(
			states,
			active.map((i) => i.impact)
		),
		lastCheckAt,
		checkerFresh: lastCheckAt !== null && now - lastCheckAt <= CHECK_STALE_MS,
		components,
		notices: notices.map((n) => ({
			id: n.id,
			kind: n.kind,
			title: n.title,
			startsAt: n.startsAt,
			endsAt: n.endsAt,
			html: renderRichText(n.body)
		})),
		activeIncidents: active.map(toPublicIncident),
		pastIncidents: past.map(toPublicIncident)
	};
}

const iso = (ms: number) => new Date(ms).toISOString();

/** 요약 API 응답 (Backstage 홈용) — 페이지 데이터에서 공개해도 되는 값만 고른다 */
export function toSummary(status: PublicStatus, pageUrl: string): StatusSummary {
	return {
		schemaVersion: 1,
		generatedAt: iso(status.generatedAt),
		overall: status.overall,
		lastCheckAt: status.lastCheckAt === null ? null : iso(status.lastCheckAt),
		components: status.components.map((c) => ({
			key: c.key,
			state: c.state,
			responseMs: c.responseMs,
			uptime90d: c.uptime
		})),
		activeIncidents: status.activeIncidents.map((i) => ({
			id: i.id,
			title: i.title,
			impact: i.impact,
			status: i.status as Exclude<typeof i.status, 'resolved'>,
			components: i.components,
			startedAt: iso(i.startedAt),
			updatedAt: iso(i.updatedAt)
		})),
		notices: status.notices.map((n) => ({
			id: n.id,
			kind: n.kind,
			title: n.title,
			startsAt: iso(n.startsAt),
			endsAt: n.endsAt === null ? null : iso(n.endsAt)
		})),
		pageUrl
	};
}

/*
 * 같은 Worker 인스턴스 안에서 잠깐 재사용 — 방문이 몰려도 D1 읽기가 늘지 않게.
 * 체커가 1분 간격이라 15초면 충분히 새롭다.
 */
const CACHE_MS = 15_000;
let cache: { at: number; db: D1Database; value: Promise<PublicStatus> } | null = null;

export function getPublicStatus(db: D1Database, now = Date.now()): Promise<PublicStatus> {
	if (cache && cache.db === db && now - cache.at < CACHE_MS) return cache.value;
	const value = buildPublicStatus(db, now);
	cache = { at: now, db, value };
	value.catch(() => {
		if (cache?.value === value) cache = null;
	});
	return value;
}

/** 관리 페이지에서 바꾼 뒤 바로 보이게 */
export function clearPublicStatusCache() {
	cache = null;
}
