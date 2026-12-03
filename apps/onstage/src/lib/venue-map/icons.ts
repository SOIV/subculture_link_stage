// 건물 시설 아이콘 — 지도 위 시설은 색 사각형 대신 동그란 아이콘으로 보이고, 같은 아이콘이 지도 아래 범례에
// 나온다(오너 결정 2026-12-03, 실내 지도 앱처럼 알아보기 쉽게). 아이콘은 24×24 칸에 그린 간단한 그림이다
// (외부 아이콘 글꼴·이미지를 받지 않는다). 무대·행사 구역은 아이콘·범례가 없다 — 지도 위 이름과 색으로 구분.
// 시설 종류(kind)는 API 계약을 따른다: ENTRANCE는 건물 출입구, GATE는 행사 입장 게이트, TOILET은 남녀 모두·구분
// 모름, TOILET_MALE·TOILET_FEMALE·TOILET_UNISEX는 따로, NURSING_ROOM은 수유실, LOCKER는 물품보관소.
import {
	isOutsideZone,
	knownFeatureKind,
	OUTSIDE_ZONE_KINDS,
	type OutsideZoneKind,
	type VenueMapFeature
} from './types';

export type FacilityIcon =
	| 'entrance'
	| 'gate'
	| 'exit'
	| 'toilet'
	| 'toiletMale'
	| 'toiletFemale'
	| 'toiletUnisex'
	| 'info'
	| 'firstAid'
	| 'nursing'
	| 'storage'
	| 'stairs'
	| 'escalator'
	| 'elevator'
	| 'other';

/** 범례 순서. */
export const FACILITY_ICON_ORDER: readonly FacilityIcon[] = [
	'entrance',
	'gate',
	'exit',
	'toilet',
	'toiletMale',
	'toiletFemale',
	'toiletUnisex',
	'info',
	'firstAid',
	'nursing',
	'storage',
	'stairs',
	'escalator',
	'elevator',
	'other'
];

/** 그림 한 조각 — fill은 채움, stroke는 선(굵기 2, 둥근 끝). */
export type IconPart = { d: string; mode: 'fill' | 'stroke' };

const circle = (cx: number, cy: number, r: number) =>
	`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;

const MAN_HEAD_L: IconPart = { d: circle(6.5, 4.6, 2.1), mode: 'fill' };
const MAN_BODY_L: IconPart = { d: 'M3.6 8h5.8v7.2H8.3V21H4.7v-5.8H3.6z', mode: 'fill' };
const DIVIDER: IconPart = { d: 'M11.4 3h1.2v18h-1.2z', mode: 'fill' };
const WOMAN_HEAD_R: IconPart = { d: circle(17.5, 4.6, 2.1), mode: 'fill' };
const WOMAN_BODY_R: IconPart = { d: 'M16 8h3l2.9 8h-2.3v5h-4.2v-5h-2.3z', mode: 'fill' };

export const ICON_PARTS: Record<FacilityIcon, IconPart[]> = {
	// 문 + 들어가는 화살표
	entrance: [
		{ d: 'M14 4h5v16h-5', mode: 'stroke' },
		{ d: 'M3 12h11M10 8l4 4-4 4', mode: 'stroke' }
	],
	// 문 + 나가는 화살표
	exit: [
		{ d: 'M10 4H5v16h5', mode: 'stroke' },
		{ d: 'M10 12h11M17 8l4 4-4 4', mode: 'stroke' }
	],
	// 입장 게이트: 기둥 두 개와 위 막대, 지나가는 화살표
	gate: [
		{ d: 'M5 21V5h14v16', mode: 'stroke' },
		{ d: 'M8 14h8M13 11l3 3-3 3', mode: 'stroke' }
	],
	// 남·녀 그림(가운데 칸막이) — 남녀 모두·구분 모름
	toilet: [MAN_HEAD_L, MAN_BODY_L, DIVIDER, WOMAN_HEAD_R, WOMAN_BODY_R],
	toiletMale: [
		{ d: circle(12, 4.4, 2.3), mode: 'fill' },
		{ d: 'M8.6 8h6.8v8h-1.3V21H9.9v-5H8.6z', mode: 'fill' }
	],
	toiletFemale: [
		{ d: circle(12, 4.4, 2.3), mode: 'fill' },
		{ d: 'M10.2 8h3.6l3.3 9h-2.6v4H9.5v-4H6.9z', mode: 'fill' }
	],
	// 남녀 공용: 칸막이 없이 나란히
	toiletUnisex: [MAN_HEAD_L, MAN_BODY_L, WOMAN_HEAD_R, WOMAN_BODY_R],
	info: [
		{ d: circle(12, 5.5, 2), mode: 'fill' },
		{ d: 'M9.5 10h4v8.5h1.5V21h-6v-2.5h1.5v-6h-1z', mode: 'fill' }
	],
	firstAid: [{ d: 'M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z', mode: 'fill' }],
	// 젖병
	nursing: [
		{ d: 'M8.5 9h7v10.5a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5z', mode: 'stroke' },
		{ d: 'M10 9V7l2-3.5L14 7v2M8.5 14h7', mode: 'stroke' }
	],
	// 상자(물품보관)
	storage: [
		{ d: 'M4 7.5 12 3.5l8 4v9l-8 4-8-4z', mode: 'stroke' },
		{ d: 'M4 7.5l8 4 8-4M12 11.5v9', mode: 'stroke' }
	],
	stairs: [{ d: 'M3 20h4.5v-4.5H12V11h4.5V6.5H21', mode: 'stroke' }],
	// 기울어진 난간 + 사람
	escalator: [
		{ d: 'M3 19h4.5l9-11H21', mode: 'stroke' },
		{ d: circle(12.5, 5, 1.8), mode: 'fill' },
		{ d: 'M10.5 13.5 13 10', mode: 'stroke' }
	],
	// 문 + 위아래 삼각형
	elevator: [
		{ d: 'M5 3h14v18H5z', mode: 'stroke' },
		{ d: 'M9 9.5 12 6.5l3 3zM9 14.5h6L12 17.5z', mode: 'fill' }
	],
	other: [{ d: circle(12, 12, 3.5), mode: 'fill' }]
};

/** 아이콘 동그라미 색(채움) — 흰 그림이 잘 보이는 진한 색. 안내만 밝은 노랑에 어두운 그림. */
export const ICON_BADGE_CLASS: Record<FacilityIcon, string> = {
	entrance: 'fill-emerald-600 dark:fill-emerald-500',
	gate: 'fill-emerald-600 dark:fill-emerald-500',
	exit: 'fill-orange-600 dark:fill-orange-500',
	// 화장실은 모두 같은 하늘색 — 그림(남·여·공용)으로 구분한다.
	toilet: 'fill-sky-600 dark:fill-sky-500',
	toiletMale: 'fill-sky-600 dark:fill-sky-500',
	toiletFemale: 'fill-sky-600 dark:fill-sky-500',
	toiletUnisex: 'fill-sky-600 dark:fill-sky-500',
	info: 'fill-amber-400 dark:fill-amber-400',
	firstAid: 'fill-rose-600 dark:fill-rose-500',
	nursing: 'fill-pink-500 dark:fill-pink-400',
	storage: 'fill-stone-500 dark:fill-stone-400',
	stairs: 'fill-zinc-600 dark:fill-zinc-500',
	escalator: 'fill-zinc-600 dark:fill-zinc-500',
	elevator: 'fill-zinc-600 dark:fill-zinc-500',
	other: 'fill-zinc-500 dark:fill-zinc-500'
};

/** 그림 색 — 안내(노랑 바탕)만 어둡게. */
export function iconGlyphClass(icon: FacilityIcon): string {
	return icon === 'info' ? 'text-zinc-900' : 'text-white';
}

const NURSING = /수유|유아|기저귀|nursing|baby|授乳|ベビー/i;
const STORAGE = /보관|짐|storage|cloak|locker|luggage|クローク|ロッカー|荷物/i;

/**
 * 시설의 아이콘 — 건물 시설(출입구·게이트·출구·화장실·안내·의무실·수유실·물품보관소·계단·에스컬레이터·
 * 엘리베이터)과 이름 있는 기타 시설. 옛 응답(OTHER + 이름)도 이름으로 수유실·물품보관소를 알아본다. 홀·벽·기둥·무대·행사 구역·선(구분선)은 null.
 */
export function facilityIcon(
	feature: Pick<VenueMapFeature, 'kind' | 'label' | 'shape'>
): FacilityIcon | null {
	if (feature.shape.type === 'line') return null;
	switch (knownFeatureKind(feature.kind)) {
		case 'ENTRANCE':
			return 'entrance';
		case 'EXIT':
			return 'exit';
		case 'GATE':
			return 'gate';
		case 'TOILET':
			return 'toilet';
		case 'TOILET_MALE':
			return 'toiletMale';
		case 'TOILET_FEMALE':
			return 'toiletFemale';
		case 'TOILET_UNISEX':
			return 'toiletUnisex';
		case 'NURSING_ROOM':
			return 'nursing';
		case 'LOCKER':
			return 'storage';
		case 'INFO':
			return 'info';
		case 'FIRST_AID':
			return 'firstAid';
		case 'STAIRS':
			return 'stairs';
		case 'ESCALATOR':
			return 'escalator';
		case 'ELEVATOR':
			return 'elevator';
		case 'OTHER': {
			if (!feature.label) return null;
			if (NURSING.test(feature.label)) return 'nursing';
			if (STORAGE.test(feature.label)) return 'storage';
			return 'other';
		}
		default:
			return null;
	}
}

/** 범례에 넣을 아이콘 — 이 지도에 실제로 있는 것만, 정해진 순서. 무대 색을 받은 기타 도형은 뺀다. */
export function legendIcons(
	features: readonly VenueMapFeature[],
	toned: ReadonlySet<string> = new Set()
): FacilityIcon[] {
	const present = new Set<FacilityIcon>();
	for (const feature of features) {
		if (toned.has(feature.id)) continue;
		const icon = facilityIcon(feature);
		if (icon) present.add(icon);
	}
	return FACILITY_ICON_ORDER.filter((icon) => present.has(icon));
}

/** 범례에 넣을 홀 바깥 구역(로비·뒤쪽 통로·건물 밖) — 이 지도에 있는 것만, 정해진 순서. */
export function legendZones(features: readonly VenueMapFeature[]): OutsideZoneKind[] {
	const present = new Set<OutsideZoneKind>();
	for (const feature of features) {
		const kind = knownFeatureKind(feature.kind);
		if (isOutsideZone(kind) && feature.shape.type !== 'line') present.add(kind);
	}
	return OUTSIDE_ZONE_KINDS.filter((kind) => present.has(kind));
}
