/**
 * 화면에 보이는 단계 — 구성 요소 지금 상태와 진행 중 장애를 합쳐 전체·구성 요소 단계를 정하고,
 * 하루 기록으로 가동률 막대 색을 정한다.
 */
import { CORE_COMPONENTS, type ComponentKey } from './components.ts';
import type { ComponentState } from './judge.ts';

export const INCIDENT_IMPACTS = ['minor', 'major', 'critical'] as const;
export type IncidentImpact = (typeof INCIDENT_IMPACTS)[number];

/** 진행 → 해결 순서 */
export const INCIDENT_STATUSES = ['investigating', 'identified', 'monitoring', 'resolved'] as const;
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number];

export const NOTICE_KINDS = ['maintenance', 'notice'] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

/** 전체 단계 (낮을수록 좋음). unknown은 정보 없음 */
export type Level = 'operational' | 'degraded' | 'partial' | 'major' | 'unknown';
const ORDER: Record<Exclude<Level, 'unknown'>, number> = {
	operational: 0,
	degraded: 1,
	partial: 2,
	major: 3
};

export function worstLevel(levels: Level[]): Level {
	const known = levels.filter((l): l is Exclude<Level, 'unknown'> => l !== 'unknown');
	if (known.length === 0) return levels.length > 0 ? 'unknown' : 'operational';
	return known.reduce((a, b) => (ORDER[b] > ORDER[a] ? b : a));
}

export function impactLevel(impact: IncidentImpact): Level {
	return impact === 'minor' ? 'degraded' : impact === 'major' ? 'partial' : 'major';
}

/**
 * 구성 요소 지금 상태 → 전체 단계.
 * - 아는 값이 없으면 unknown (체커가 멈췄거나 아직 돌기 전)
 * - 핵심(API·DB)이 다운이거나 아는 구성 요소가 모두 다운 → 큰 장애
 * - 그 밖에 다운이 있으면 → 일부 장애
 * - 성능 저하가 있으면 → 성능 저하
 */
export function componentsLevel(states: Record<ComponentKey, ComponentState>): Level {
	const known = Object.values(states).filter((s) => s !== 'unknown');
	if (known.length === 0) return 'unknown';
	if (CORE_COMPONENTS.some((key) => states[key] === 'down')) return 'major';
	if (known.every((s) => s === 'down')) return 'major';
	if (known.includes('down')) return 'partial';
	if (known.includes('degraded')) return 'degraded';
	return 'operational';
}

/** 페이지 맨 위 전체 단계: 구성 요소 지금 상태와 진행 중(공개) 장애 중 나쁜 쪽 */
export function overallLevel(
	states: Record<ComponentKey, ComponentState>,
	activeImpacts: IncidentImpact[]
): Level {
	const incidents = activeImpacts.map(impactLevel);
	const current = componentsLevel(states);
	if (current === 'unknown') return incidents.length > 0 ? worstLevel(incidents) : 'unknown';
	return worstLevel([current, ...incidents]);
}

/** 구성 요소 칸 상태: 지금 값과 그 구성 요소를 가리키는 진행 중 장애 중 나쁜 쪽 */
export function componentWithIncidents(
	state: ComponentState,
	impacts: IncidentImpact[]
): ComponentState {
	const rank: Record<ComponentState, number> = { unknown: -1, ok: 0, degraded: 1, down: 2 };
	let worst = state;
	for (const impact of impacts) {
		const s: ComponentState = impact === 'minor' ? 'degraded' : 'down';
		if (rank[s] > rank[worst]) worst = s;
	}
	return worst;
}

/** 하루 기록 (분 수) */
export type DailyCounts = {
	day: string;
	total: number;
	up: number;
	degraded: number;
	down: number;
};

/** 가동률 막대 한 칸의 색 */
export type DayLevel = 'none' | 'ok' | 'degraded' | 'partial' | 'major';

/** 다운 분이 이 비율 이상이거나 이 분 수 이상이면 큰 장애로 칠한다 */
const MAJOR_DOWN_RATIO = 0.05;
const MAJOR_DOWN_MINUTES = 30;

export function dayLevel(d: DailyCounts | undefined): DayLevel {
	if (!d || d.total <= 0) return 'none';
	if (d.down >= MAJOR_DOWN_MINUTES || d.down / d.total >= MAJOR_DOWN_RATIO) return 'major';
	if (d.down > 0) return 'partial';
	if (d.degraded > 0) return 'degraded';
	return 'ok';
}

/** 가동률 (성능 저하는 가동으로 친다). 기록이 없으면 null */
export function uptimeRatio(days: DailyCounts[]): number | null {
	let total = 0;
	let down = 0;
	for (const d of days) {
		total += d.total;
		down += d.down;
	}
	return total > 0 ? (total - down) / total : null;
}

/** 99.95 처럼 — 100%가 아닌데 반올림으로 100이 되지 않게 내림 */
export function formatUptime(ratio: number): string {
	if (ratio >= 1) return '100';
	const floored = Math.floor(ratio * 10000) / 100;
	return floored.toFixed(2);
}
