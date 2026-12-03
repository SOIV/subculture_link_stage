// 행사장 지도 색. 건물 시설은 목록에 넣지 않고 아이콘 + 지도 아래 범례로만 알린다(오너 결정 2026-12-03).
//
// 색 규칙(1단계 화면 마무리)
// - 건물 시설은 자리만 옅은 회색, 무엇인지는 아이콘 + 지도 아래 범례($lib/venue-map/icons.ts).
// - 무대·행사 구역은 API의 colorHint(red·blue·green·yellow·purple·gray)를 진한 채움(500~600)으로. 무대는
//   범례에 넣지 않고 지도 위 이름과 색으로만 구분한다(오너 결정 2026-12-03).
//   같은 group(예: 'red-stage')의 객석·스탠딩 구역은 그 무대 색을 옅게 + 점선.
// - 노랑(amber)은 검색에 맞는 부스, 진한 보라(violet-600)는 고른 부스 표시에만 쓴다.
import {
	knownFeatureKind,
	type ColorHint,
	type FeatureKind,
	type OutsideZoneKind,
	type VenueMapFeature
} from './types';

/** 행사 쪽(무대·구역·선) 종류 — colorHint를 따른다. 나머지 시설은 종류별 고정 색. */
function isEventKind(kind: FeatureKind): boolean {
	return kind === 'STAGE' || kind === 'AREA' || kind === 'OTHER';
}

const RED = /(^|[^a-z])red([^a-z]|$)|레드|レッド/i;
const BLUE = /(^|[^a-z])blue([^a-z]|$)|블루|ブルー/i;

/** colorHint가 생기기 전 응답용 — id·이름에 red/blue(레드·블루, レッド·ブルー)가 있으면 그 색. */
export function guessColorHint(feature: Pick<VenueMapFeature, 'id' | 'label'>): ColorHint | null {
	const text = `${feature.id.replace(/[-_]/g, ' ')} ${feature.label ?? ''}`;
	if (RED.test(text)) return 'red';
	if (BLUE.test(text)) return 'blue';
	return null;
}

/**
 * 시설마다 쓸 무대·구역 색(id → 색). 순서: 자기 colorHint → 같은 group의 다른 시설 colorHint →
 * (colorHint가 없는 옛 응답) id·이름 추측 → 무대인데 아무것도 없으면 보라. 건물 시설·홀·벽·기둥은 넣지 않는다.
 */
export function resolveTones(features: readonly VenueMapFeature[]): Map<string, ColorHint> {
	const byGroup = new Map<string, ColorHint>();
	for (const feature of features) {
		if (feature.group && feature.colorHint && !byGroup.has(feature.group)) {
			byGroup.set(feature.group, feature.colorHint);
		}
	}
	const tones = new Map<string, ColorHint>();
	for (const feature of features) {
		const kind = knownFeatureKind(feature.kind);
		if (!isEventKind(kind)) continue;
		const tone =
			feature.colorHint ??
			(feature.group ? byGroup.get(feature.group) : undefined) ??
			guessColorHint(feature) ??
			(kind === 'STAGE' ? 'purple' : null);
		if (tone) tones.set(feature.id, tone);
	}
	return tones;
}

/**
 * 지도 도형 색(SVG fill·stroke). 건물 시설은 자리만 옅은 회색으로 보이고, 무엇인지는 그 위 아이콘
 * ($lib/venue-map/icons.ts)과 지도 아래 범례가 알려 준다.
 */
const FACILITY_SHAPE =
	'fill-zinc-300/50 stroke-zinc-400/70 dark:fill-zinc-700/50 dark:stroke-zinc-600';
export const FEATURE_CLASS: Record<FeatureKind, string> = {
	HALL: 'fill-zinc-100 stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700',
	// 홀 바깥(2단계): 로비 = 옅은 베이지, 뒤쪽 통로 = 옅은 청회색, 건물 밖 = 옅은 초록 + 빗금(VenueMapShapes가
	// 빗금 무늬를 위에 한 번 더 덮는다). 셋 다 홀보다 흐려서 행사 홀이 먼저 보인다.
	LOBBY: 'fill-amber-50 stroke-amber-200 dark:fill-amber-950/30 dark:stroke-amber-900/60',
	CORRIDOR: 'fill-slate-300/40 stroke-slate-300 dark:fill-slate-800/40 dark:stroke-slate-700',
	OUTDOOR:
		'fill-emerald-50/80 stroke-emerald-200 dark:fill-emerald-950/30 dark:stroke-emerald-900/60',
	AREA: 'fill-zinc-200/60 stroke-zinc-400 [stroke-dasharray:4_3] dark:fill-zinc-800/60 dark:stroke-zinc-500',
	WALL: 'fill-none stroke-zinc-500 dark:stroke-zinc-400',
	PILLAR: 'fill-zinc-400 stroke-none dark:fill-zinc-600',
	ENTRANCE: FACILITY_SHAPE,
	EXIT: FACILITY_SHAPE,
	TOILET: FACILITY_SHAPE,
	TOILET_MALE: FACILITY_SHAPE,
	TOILET_FEMALE: FACILITY_SHAPE,
	TOILET_UNISEX: FACILITY_SHAPE,
	NURSING_ROOM: FACILITY_SHAPE,
	LOCKER: FACILITY_SHAPE,
	GATE: FACILITY_SHAPE,
	STAIRS: FACILITY_SHAPE,
	ELEVATOR: FACILITY_SHAPE,
	ESCALATOR: FACILITY_SHAPE,
	INFO: FACILITY_SHAPE,
	FIRST_AID: FACILITY_SHAPE,
	STAGE: 'fill-violet-500 stroke-violet-800 dark:fill-violet-600 dark:stroke-violet-300',
	OTHER: FACILITY_SHAPE
};

/** 무대 본체(STAGE) — 진한 채움. */
export const STAGE_CLASS: Record<ColorHint, string> = {
	red: 'fill-red-500 stroke-red-800 dark:fill-red-600 dark:stroke-red-300',
	blue: 'fill-blue-600 stroke-blue-900 dark:fill-blue-600 dark:stroke-blue-300',
	green: 'fill-green-600 stroke-green-900 dark:fill-green-600 dark:stroke-green-300',
	yellow: 'fill-yellow-400 stroke-yellow-700 dark:fill-yellow-500 dark:stroke-yellow-200',
	purple: 'fill-violet-500 stroke-violet-800 dark:fill-violet-600 dark:stroke-violet-300',
	gray: 'fill-zinc-500 stroke-zinc-800 dark:fill-zinc-500 dark:stroke-zinc-300'
};

/** 무대 안에 적는 글자 색(진한 채움 위). 노랑만 어두운 글자. */
export const STAGE_INSIDE_TEXT_CLASS: Record<ColorHint, string> = {
	red: 'fill-white',
	blue: 'fill-white',
	green: 'fill-white',
	yellow: 'fill-zinc-900',
	purple: 'fill-white',
	gray: 'fill-white'
};

/** 무대에 딸린 구역(객석·스탠딩)·선 — 같은 색을 옅게, 점선. */
export const STAGE_AREA_CLASS: Record<ColorHint, string> = {
	red: 'fill-red-100/80 stroke-red-500 [stroke-dasharray:4_3] dark:fill-red-500/15 dark:stroke-red-400',
	blue: 'fill-blue-100/80 stroke-blue-500 [stroke-dasharray:4_3] dark:fill-blue-500/15 dark:stroke-blue-400',
	green:
		'fill-green-100/80 stroke-green-600 [stroke-dasharray:4_3] dark:fill-green-500/15 dark:stroke-green-400',
	yellow:
		'fill-yellow-100/80 stroke-yellow-600 [stroke-dasharray:4_3] dark:fill-yellow-500/15 dark:stroke-yellow-300',
	purple:
		'fill-violet-100/80 stroke-violet-500 [stroke-dasharray:4_3] dark:fill-violet-500/15 dark:stroke-violet-400',
	gray: 'fill-zinc-200/80 stroke-zinc-500 [stroke-dasharray:4_3] dark:fill-zinc-500/15 dark:stroke-zinc-400'
};

/** 무대 밖·구역 안에 적는 이름 글자 색. */
export const STAGE_TEXT_CLASS: Record<ColorHint, string> = {
	red: 'fill-red-700 dark:fill-red-300',
	blue: 'fill-blue-700 dark:fill-blue-300',
	green: 'fill-green-800 dark:fill-green-300',
	yellow: 'fill-yellow-800 dark:fill-yellow-200',
	purple: 'fill-violet-700 dark:fill-violet-300',
	gray: 'fill-zinc-700 dark:fill-zinc-300'
};

/** 홀 바깥 구역 이름 글자 색(옅게 — 홀·부스 글자보다 눈에 덜 띄게). */
export const OUTSIDE_ZONE_TEXT_CLASS: Record<OutsideZoneKind, string> = {
	LOBBY: 'fill-amber-800/70 dark:fill-amber-200/60',
	CORRIDOR: 'fill-slate-500 dark:fill-slate-400',
	OUTDOOR: 'fill-emerald-800/70 dark:fill-emerald-300/60'
};

/** 건물 밖 빗금 선 색. */
export const OUTDOOR_HATCH_CLASS = 'stroke-emerald-300/70 dark:stroke-emerald-800/70';
