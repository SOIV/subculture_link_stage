// 행사장 지도 색. 건물 시설은 목록에 넣지 않고 아이콘 + 지도 아래 범례로만 알린다(오너 결정 2026-12-03).
//
// 색 규칙(1단계 화면 마무리)
// - 건물 시설은 자리만 옅은 회색, 무엇인지는 아이콘 + 지도 아래 범례($lib/venue-map/icons.ts).
// - 무대·행사 구역은 API의 colorHint(red·blue·green·yellow·purple·gray)를 진한 채움(500~600)으로. 무대는
//   범례에 넣지 않고 지도 위 이름과 색으로만 구분한다(오너 결정 2026-12-03).
//   같은 group(예: 'red-stage')의 객석·스탠딩 구역은 그 무대 색을 옅게 + 점선.
// - 노랑(amber)은 검색에 맞는 부스, 진한 보라(violet-600)는 고른 부스 표시에만 쓴다.
import { knownFeatureKind, type ColorHint, type FeatureKind, type VenueMapFeature } from './types';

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
 * 지도 도형 색(SVG fill·stroke). 건물 시설은 방 모양이면 범례 아이콘과 같은 색 계열을 옅게(불투명) 채우고,
 * 그 위 가운데에 아이콘($lib/venue-map/icons.ts). 출입구(doors)는 같은 채움색 선으로 벽을 지워 틈으로 보인다
 * (DOOR_GAP_CLASS — 채움과 같은 색이어야 틈이 자연스럽다). 작은 점 시설도 같은 색이다.
 * OTHER_SPACE(방문객이 안 쓰는 방)는 이름·아이콘 없는 회색 덩어리.
 */
const FACILITY_SHAPE =
	'fill-zinc-300/50 stroke-zinc-400/70 dark:fill-zinc-700/50 dark:stroke-zinc-600';
const ROOM = {
	toilet: 'fill-sky-100 stroke-sky-400 dark:fill-sky-950 dark:stroke-sky-700',
	move: 'fill-zinc-200 stroke-zinc-400 dark:fill-zinc-800 dark:stroke-zinc-600',
	entry: 'fill-emerald-100 stroke-emerald-400 dark:fill-emerald-950 dark:stroke-emerald-700',
	exit: 'fill-orange-100 stroke-orange-400 dark:fill-orange-950 dark:stroke-orange-700',
	nursing: 'fill-pink-100 stroke-pink-300 dark:fill-pink-950 dark:stroke-pink-700',
	storage: 'fill-stone-200 stroke-stone-400 dark:fill-stone-800 dark:stroke-stone-600',
	info: 'fill-amber-100 stroke-amber-400 dark:fill-amber-950 dark:stroke-amber-700',
	aid: 'fill-rose-100 stroke-rose-400 dark:fill-rose-950 dark:stroke-rose-700',
	space: 'fill-zinc-300 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-600'
} as const;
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
	ENTRANCE: ROOM.entry,
	GATE: ROOM.entry,
	EXIT: ROOM.exit,
	TOILET: ROOM.toilet,
	TOILET_MALE: ROOM.toilet,
	TOILET_FEMALE: ROOM.toilet,
	TOILET_UNISEX: ROOM.toilet,
	TOILET_ACCESSIBLE: ROOM.toilet,
	NURSING_ROOM: ROOM.nursing,
	LOCKER: ROOM.storage,
	STAIRS: ROOM.move,
	ELEVATOR: ROOM.move,
	ESCALATOR: ROOM.move,
	INFO: ROOM.info,
	FIRST_AID: ROOM.aid,
	STAGE: 'fill-violet-500 stroke-violet-800 dark:fill-violet-600 dark:stroke-violet-300',
	OTHER_SPACE: ROOM.space,
	OTHER: FACILITY_SHAPE
};

/**
 * 행사 시설(행사 배치도에서 온 메이크업 탈의실·참가사 라운지·행사 물품보관소 등 — isEventFacility) — 건물 시설의
 * 회색·아이콘 대신 행사 쪽(무대 기본 보라) 색을 옅게 채우고 안에 이름. 고른 부스 표시(진한 보라 채움)와
 * 헷갈리지 않게 채움은 100, 테두리는 400.
 */
export const EVENT_FACILITY_CLASS =
	'fill-violet-100 stroke-violet-400 dark:fill-violet-950 dark:stroke-violet-500';
export const EVENT_FACILITY_TEXT_CLASS = 'fill-violet-900 dark:fill-violet-200';
export const EVENT_FACILITY_GAP_CLASS = 'stroke-violet-100 dark:stroke-violet-950';

/** 출입구 틈을 그리는 선 색 — 그 시설의 채움색과 같다(벽만 지워진 것처럼 보이게). */
const GAP = {
	toilet: 'stroke-sky-100 dark:stroke-sky-950',
	move: 'stroke-zinc-200 dark:stroke-zinc-800',
	entry: 'stroke-emerald-100 dark:stroke-emerald-950',
	exit: 'stroke-orange-100 dark:stroke-orange-950',
	nursing: 'stroke-pink-100 dark:stroke-pink-950',
	storage: 'stroke-stone-200 dark:stroke-stone-800',
	info: 'stroke-amber-100 dark:stroke-amber-950',
	aid: 'stroke-rose-100 dark:stroke-rose-950',
	space: 'stroke-zinc-300 dark:stroke-zinc-700',
	plain: 'stroke-zinc-200 dark:stroke-zinc-800'
} as const;
export function doorGapClass(kind: FeatureKind): string {
	switch (kind) {
		case 'TOILET':
		case 'TOILET_MALE':
		case 'TOILET_FEMALE':
		case 'TOILET_UNISEX':
		case 'TOILET_ACCESSIBLE':
			return GAP.toilet;
		case 'STAIRS':
		case 'ELEVATOR':
		case 'ESCALATOR':
			return GAP.move;
		case 'ENTRANCE':
		case 'GATE':
			return GAP.entry;
		case 'EXIT':
			return GAP.exit;
		case 'NURSING_ROOM':
			return GAP.nursing;
		case 'LOCKER':
			return GAP.storage;
		case 'INFO':
			return GAP.info;
		case 'FIRST_AID':
			return GAP.aid;
		case 'OTHER_SPACE':
			return GAP.space;
		default:
			return GAP.plain;
	}
}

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

/** 건물 밖 빗금 선 색. */
export const OUTDOOR_HATCH_CLASS = 'stroke-emerald-300/70 dark:stroke-emerald-800/70';
