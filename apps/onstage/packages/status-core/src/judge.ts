/**
 * 상태 판정 — 체커 Worker(1분마다)가 확인 결과를 판정하고, 공개 페이지(요청 때)는 D1에 남은 마지막
 * 판정을 지금 상태로 쓴다.
 *
 * 확인 대상 종류:
 * - page   (Onstage·Backstage 첫 화면): 2xx·3xx면 정상, 그 밖의 응답·응답 없음은 다운
 * - health (API /v1/health): 200이면 정상, 그 밖의 응답·응답 없음은 다운
 * - db     (API /v1/health/db, 계약은 API 워커가 정함): 200 + data.status "ok"면 정상,
 *          503 또는 data.status "down"이면 다운. 응답 없음·그 밖의 응답은 API 쪽 문제라 판정 보류(unknown)
 * 공통: 429(요청 수 제한)는 판정 보류, 느리면(SLOW_MS·DB_SLOW_MS 넘음) 성능 저하.
 * 판정 보류(unknown)는 하루 요약·가동률에 세지 않는다.
 */
import { CORE_COMPONENTS, COMPONENT_KEYS, type ComponentKey } from './components.ts';

/** 체커 결과가 이만큼 넘게 오래되면 체커가 멈춘 것으로 보고 쓰지 않는다 */
export const CHECK_STALE_MS = 3 * 60_000;
/** 체커가 상태 변화를 확정(알림·초안)하기까지 연속으로 같은 판정이 나와야 하는 횟수 */
export const CONFIRM_CHECKS = 2;
/** 페이지·API 응답이 이보다 느리면 성능 저하 */
export const SLOW_MS = 3_000;
/** DB 응답 시간(API가 알려 준 latencyMs)이 이보다 느리면 성능 저하 */
export const DB_SLOW_MS = 1_000;

export type ComponentState = 'ok' | 'degraded' | 'down' | 'unknown';
export type CheckKind = 'page' | 'health' | 'db';

/** fetch 한 번의 결과 (판정 전) */
export type ProbeOutcome = {
	checkedAt: number;
	/** null = 응답 없음(타임아웃·네트워크 오류) */
	httpStatus: number | null;
	/** 요청부터 본문을 다 받을 때까지. 응답이 없으면 null */
	responseMs: number | null;
	/** 본문 앞부분 (db만 읽는다) */
	body: string | null;
};

/** 판정한 확인 결과 한 줄 (D1 status_checks 한 행) */
export type ComponentCheck = {
	component: ComponentKey;
	checkedAt: number;
	state: ComponentState;
	httpStatus: number | null;
	responseMs: number | null;
};

function slowOr(ok: boolean, responseMs: number | null, limit: number): ComponentState {
	if (!ok) return 'down';
	return responseMs !== null && responseMs > limit ? 'degraded' : 'ok';
}

/** API /v1/health/db 본문에서 status·latencyMs 꺼내기 (모양이 다르면 null) */
export function readDbHealth(
	body: string | null
): { status: string; latencyMs: number | null } | null {
	if (!body) return null;
	try {
		const value: unknown = JSON.parse(body);
		if (typeof value !== 'object' || value === null) return null;
		const data = (value as { data?: unknown }).data;
		if (typeof data !== 'object' || data === null) return null;
		const { status, latencyMs } = data as { status?: unknown; latencyMs?: unknown };
		if (typeof status !== 'string') return null;
		return {
			status,
			latencyMs:
				typeof latencyMs === 'number' && Number.isFinite(latencyMs) && latencyMs >= 0
					? Math.round(latencyMs)
					: null
		};
	} catch {
		return null;
	}
}

/** 확인 한 번 → 판정 */
export function judgeProbe(
	component: ComponentKey,
	kind: CheckKind,
	outcome: ProbeOutcome
): ComponentCheck {
	const base = { component, checkedAt: outcome.checkedAt, httpStatus: outcome.httpStatus };
	const status = outcome.httpStatus;

	if (status === 429) return { ...base, state: 'unknown', responseMs: null };

	if (kind === 'db') {
		if (status === null) return { ...base, state: 'unknown', responseMs: null };
		const health = readDbHealth(outcome.body);
		if (status === 503 || health?.status === 'down') {
			return { ...base, state: 'down', responseMs: health?.latencyMs ?? null };
		}
		if (status === 200 && health?.status === 'ok') {
			const latency = health.latencyMs;
			return { ...base, state: slowOr(true, latency, DB_SLOW_MS), responseMs: latency };
		}
		// 404(아직 배포 전)·500 등 — DB 상태를 알 수 없다
		return { ...base, state: 'unknown', responseMs: null };
	}

	if (status === null) return { ...base, state: 'down', responseMs: null };
	const ok = kind === 'page' ? status >= 200 && status < 400 : status === 200;
	return {
		...base,
		state: slowOr(ok, outcome.responseMs, SLOW_MS),
		responseMs: ok ? outcome.responseMs : null
	};
}

/** 지금 상태로 쓸 구성 요소 값 */
export type LiveComponent = {
	state: ComponentState;
	responseMs: number | null;
	checkedAt: number | null;
};

/** 구성 요소별 마지막 확인 → 지금 상태. 오래됐거나(체커 멈춤) 없으면 unknown */
export function liveComponents(
	latest: ComponentCheck[],
	now: number
): Record<ComponentKey, LiveComponent> {
	const out = {} as Record<ComponentKey, LiveComponent>;
	for (const key of COMPONENT_KEYS) {
		const check = latest.find((c) => c.component === key);
		const fresh = check !== undefined && now - check.checkedAt <= CHECK_STALE_MS;
		out[key] = fresh
			? { state: check.state, responseMs: check.responseMs, checkedAt: check.checkedAt }
			: { state: 'unknown', responseMs: null, checkedAt: check?.checkedAt ?? null };
	}
	return out;
}

export type MonitorObserved = 'up' | 'degraded' | 'down' | 'unknown';

/** 체커가 확정·알림에 쓰는 한 줄 요약: 하나라도 다운 → down, 성능 저하 → degraded, 모두 모름 → unknown */
export function observedState(states: ComponentState[]): MonitorObserved {
	const known = states.filter((s) => s !== 'unknown');
	if (known.length === 0) return 'unknown';
	if (known.includes('down')) return 'down';
	if (known.includes('degraded')) return 'degraded';
	return 'up';
}

/** 다운인 구성 요소 중 핵심(API·DB)이 있는지 */
export function coreDown(states: Partial<Record<ComponentKey, ComponentState>>): boolean {
	return CORE_COMPONENTS.some((key) => states[key] === 'down');
}

/** 체커가 확정한 상태 (status_monitor 한 행) */
export type MonitorState = {
	state: Exclude<MonitorObserved, 'unknown'>;
	since: number;
	pendingState: Exclude<MonitorObserved, 'unknown'> | null;
	pendingCount: number;
};

export type Transition = { from: MonitorState['state']; to: MonitorState['state'] };

/**
 * 이번 판정을 반영한 다음 확정 상태. 같은 판정이 CONFIRM_CHECKS번 이어져야 바뀐다(한 번 흔들림 무시).
 * unknown은 아무것도 바꾸지 않는다. 처음(prev = null)에는 알림 없이 그대로 확정.
 */
export function nextMonitor(
	prev: MonitorState | null,
	observed: MonitorObserved,
	now: number,
	confirm = CONFIRM_CHECKS
): { monitor: MonitorState | null; transition: Transition | null } {
	if (observed === 'unknown') return { monitor: prev, transition: null };
	if (prev === null) {
		return {
			monitor: { state: observed, since: now, pendingState: null, pendingCount: 0 },
			transition: null
		};
	}
	if (observed === prev.state) {
		return { monitor: { ...prev, pendingState: null, pendingCount: 0 }, transition: null };
	}
	const count = prev.pendingState === observed ? prev.pendingCount + 1 : 1;
	if (count >= confirm) {
		return {
			monitor: { state: observed, since: now, pendingState: null, pendingCount: 0 },
			transition: { from: prev.state, to: observed }
		};
	}
	return { monitor: { ...prev, pendingState: observed, pendingCount: count }, transition: null };
}
