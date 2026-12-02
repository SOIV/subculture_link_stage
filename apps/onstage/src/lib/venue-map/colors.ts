// 행사장 지도 색 — 지도 도형과 지도 아래 범례가 같은 값을 쓰도록 한곳에 둔다(오너 결정 2026-12-03:
// 건물 시설은 종류별 고정 색 + 지도 아래 범례, 목록에는 넣지 않는다).
//
// 색 규칙
// - 건물 시설은 종류마다 색 하나: 입구 초록(emerald), 출구 주황, 화장실 청록(cyan), 안내 라임, 의무실 분홍,
//   계단·승강기 회색, 기타 시설 돌색(stone). 옅은 채움(300 안팎) + 진한 테두리라 부스(흰색)와 구분된다.
// - 무대·행사 구역은 API의 colorHint(red·blue·green·yellow·purple·gray)를 진한 채움(500~600)으로 — 시설의
//   옅은 색과 밝기가 크게 달라 레드 무대 ≠ 출구(주황)·의무실(분홍), 블루 무대 ≠ 화장실(청록)로 읽힌다.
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

/** 범례 묶음. 계단·엘리베이터·에스컬레이터는 한 색(이동 시설). */
export type LegendKey =
	'ENTRANCE' | 'EXIT' | 'TOILET' | 'INFO' | 'FIRST_AID' | 'MOVE' | 'OTHER' | 'AREA';

export function legendKey(kind: FeatureKind): LegendKey | null {
	switch (kind) {
		case 'ENTRANCE':
		case 'EXIT':
		case 'TOILET':
		case 'INFO':
		case 'FIRST_AID':
		case 'OTHER':
		case 'AREA':
			return kind;
		case 'STAIRS':
		case 'ELEVATOR':
		case 'ESCALATOR':
			return 'MOVE';
		default:
			return null; // 홀·벽·기둥·무대(무대는 이름으로 따로 적는다)
	}
}

/** 지도 도형 색(SVG fill·stroke) — 건물 시설은 이 고정 색. */
export const FEATURE_CLASS: Record<FeatureKind, string> = {
	HALL: 'fill-zinc-100 stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700',
	AREA: 'fill-zinc-200/60 stroke-zinc-400 [stroke-dasharray:4_3] dark:fill-zinc-800/60 dark:stroke-zinc-500',
	WALL: 'fill-none stroke-zinc-500 dark:stroke-zinc-400',
	PILLAR: 'fill-zinc-400 stroke-none dark:fill-zinc-600',
	ENTRANCE: 'fill-emerald-300 stroke-emerald-700 dark:fill-emerald-500/70 dark:stroke-emerald-300',
	EXIT: 'fill-orange-300 stroke-orange-700 dark:fill-orange-500/70 dark:stroke-orange-300',
	TOILET: 'fill-cyan-200 stroke-cyan-700 dark:fill-cyan-500/60 dark:stroke-cyan-300',
	STAIRS: 'fill-zinc-300 stroke-zinc-600 dark:fill-zinc-600 dark:stroke-zinc-300',
	ELEVATOR: 'fill-zinc-300 stroke-zinc-600 dark:fill-zinc-600 dark:stroke-zinc-300',
	ESCALATOR: 'fill-zinc-300 stroke-zinc-600 dark:fill-zinc-600 dark:stroke-zinc-300',
	INFO: 'fill-lime-300 stroke-lime-700 dark:fill-lime-500/60 dark:stroke-lime-300',
	FIRST_AID: 'fill-pink-300 stroke-pink-700 dark:fill-pink-500/60 dark:stroke-pink-300',
	STAGE: 'fill-violet-500 stroke-violet-800 dark:fill-violet-600 dark:stroke-violet-300',
	OTHER: 'fill-stone-200 stroke-stone-500 dark:fill-stone-600/70 dark:stroke-stone-300'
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

/** 범례 색 견본(HTML) — 지도 도형과 같은 색. */
export const LEGEND_SWATCH: Record<LegendKey, string> = {
	ENTRANCE: 'bg-emerald-300 border-emerald-700 dark:bg-emerald-500/70 dark:border-emerald-300',
	EXIT: 'bg-orange-300 border-orange-700 dark:bg-orange-500/70 dark:border-orange-300',
	TOILET: 'bg-cyan-200 border-cyan-700 dark:bg-cyan-500/60 dark:border-cyan-300',
	INFO: 'bg-lime-300 border-lime-700 dark:bg-lime-500/60 dark:border-lime-300',
	FIRST_AID: 'bg-pink-300 border-pink-700 dark:bg-pink-500/60 dark:border-pink-300',
	MOVE: 'bg-zinc-300 border-zinc-600 dark:bg-zinc-600 dark:border-zinc-300',
	OTHER: 'bg-stone-200 border-stone-500 dark:bg-stone-600/70 dark:border-stone-300',
	AREA: 'bg-zinc-200/60 border-dashed border-zinc-400 dark:bg-zinc-800/60 dark:border-zinc-500'
};

export const STAGE_SWATCH: Record<ColorHint, string> = {
	red: 'bg-red-500 border-red-800 dark:bg-red-600 dark:border-red-300',
	blue: 'bg-blue-600 border-blue-900 dark:bg-blue-600 dark:border-blue-300',
	green: 'bg-green-600 border-green-900 dark:bg-green-600 dark:border-green-300',
	yellow: 'bg-yellow-400 border-yellow-700 dark:bg-yellow-500 dark:border-yellow-200',
	purple: 'bg-violet-500 border-violet-800 dark:bg-violet-600 dark:border-violet-300',
	gray: 'bg-zinc-500 border-zinc-800 dark:bg-zinc-500 dark:border-zinc-300'
};

export const LEGEND_ORDER: readonly LegendKey[] = [
	'ENTRANCE',
	'EXIT',
	'TOILET',
	'INFO',
	'FIRST_AID',
	'MOVE',
	'OTHER',
	'AREA'
];

export type LegendItem =
	| { type: 'kind'; key: LegendKey }
	| { type: 'stage'; tone: ColorHint; label: string | null; id: string };

/**
 * 범례에 넣을 것 — 무대는 이름별로 하나씩 맨 앞에, 그다음 이 지도에 실제로 있는 시설 종류만(정해진 순서).
 * 무대 색을 받은 구역(객석 등)·이름 없는 기타 도형(구분선 등)은 넣지 않는다.
 */
export function legendItems(features: readonly VenueMapFeature[]): LegendItem[] {
	const tones = resolveTones(features);
	const kinds = new Set<LegendKey>();
	const stages: LegendItem[] = [];
	for (const feature of features) {
		const kind = knownFeatureKind(feature.kind);
		if (kind === 'STAGE') {
			stages.push({
				type: 'stage',
				tone: tones.get(feature.id) ?? 'purple',
				label: feature.label,
				id: feature.id
			});
			continue;
		}
		const key = legendKey(kind);
		if (!key) continue;
		if ((key === 'AREA' || key === 'OTHER') && tones.has(feature.id)) continue;
		if (key === 'OTHER' && (!feature.label || feature.shape.type === 'line')) continue;
		kinds.add(key);
	}
	return [
		...stages,
		...LEGEND_ORDER.filter((key) => kinds.has(key)).map((key) => ({ type: 'kind' as const, key }))
	];
}
