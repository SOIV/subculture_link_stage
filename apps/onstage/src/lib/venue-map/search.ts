// 부스 번호·이름 검색과 목록 정렬. 행사장에서는 "A12", "a-12", "Ａ－１２"처럼 제각각 입력하므로
// 번호는 글자·숫자만 남겨 비교하고, 이름은 전각/반각·대소문자·띄어쓰기를 무시한다.
import type { Locale } from '$lib/i18n';
import {
	knownFeatureKind,
	type VenueMapBooth,
	type VenueMapCategory,
	type VenueMapFeature
} from './types';

/** 전각→반각(NFKC), 소문자, 띄어쓰기 제거. */
export function normalizeText(value: string): string {
	return value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
}

/** 번호 비교용 — 글자·숫자만 남긴다('A-12' → 'a12'). */
export function normalizeNumber(value: string): string {
	return normalizeText(value).replace(/[^\p{L}\p{N}]/gu, '');
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** 부스 번호를 사람이 기대하는 순서로(A-2가 A-10 앞). */
export function compareBoothNumbers(a: string, b: string): number {
	return collator.compare(a, b);
}

/**
 * 검색어에 맞는 부스. 순서: 번호가 똑같은 것 → 번호가 검색어로 시작하는 것 → 이름이 검색어로 시작하는 것
 * → 번호·이름·구역에 검색어가 들어 있는 것 → 다른 날 이름(dayEntries)에만 들어 있는 것. 같은 묶음 안에서는 번호 순서.
 */
export function searchBooths(booths: VenueMapBooth[], query: string): VenueMapBooth[] {
	const text = normalizeText(query);
	if (!text) return [];
	const number = normalizeNumber(query);
	const ranked: { booth: VenueMapBooth; rank: number }[] = [];
	for (const booth of booths) {
		const boothNumber = normalizeNumber(booth.number);
		const name = booth.name ? normalizeText(booth.name) : '';
		const area = booth.area ? normalizeText(booth.area) : '';
		let rank = -1;
		if (number && boothNumber === number) rank = 0;
		else if (number && boothNumber.startsWith(number)) rank = 1;
		else if (name.startsWith(text)) rank = 2;
		else if ((number && boothNumber.includes(number)) || name.includes(text) || area.includes(text))
			rank = 3;
		else if (
			booth.dayEntries?.some((entry) => entry.name && normalizeText(entry.name).includes(text))
		)
			rank = 4;
		if (rank >= 0) ranked.push({ booth, rank });
	}
	return ranked
		.sort((a, b) => a.rank - b.rank || compareBoothNumbers(a.booth.number, b.booth.number))
		.map((item) => item.booth);
}

export type BoothGroup = { area: string | null; booths: VenueMapBooth[] };

/** 목록 보기용 — 구역별로 묶고(처음 나온 구역 순서, 구역 없는 부스는 맨 뒤) 구역 안은 번호 순서. */
export function groupBoothsByArea(booths: VenueMapBooth[]): BoothGroup[] {
	const groups = new Map<string | null, VenueMapBooth[]>();
	for (const booth of booths) {
		const key = booth.area?.trim() || null;
		const list = groups.get(key);
		if (list) list.push(booth);
		else groups.set(key, [booth]);
	}
	const result = [...groups.entries()].map(([area, list]) => ({
		area,
		booths: [...list].sort((a, b) => compareBoothNumbers(a.number, b.number))
	}));
	return [
		...result.filter((group) => group.area !== null),
		...result.filter((group) => group.area === null)
	];
}

export type CategoryGroup = {
	/** 분류 key. '기타'(분류 없음) 묶음은 null. */
	key: string | null;
	/** 화면 언어 이름. '기타'는 null — 화면이 사전의 '기타'를 쓴다. */
	name: string | null;
	booths: VenueMapBooth[];
};

/** 분류 이름 — 화면 언어, 비어 있으면 ko → en → ja → key 순서로 대신한다. */
export function categoryName(category: VenueMapCategory, locale: Locale): string {
	const name = category.name;
	return (name[locale] || name.ko || name.en || name.ja || category.key).trim();
}

/**
 * 목록 보기·검색 결과용 — 공식 분류(category)로 묶는다(2026-12-03 계약).
 * 순서: 응답 categories 순서 → categories에 없지만 부스에 붙은 분류(처음 나온 순서) → 분류 없는 부스('기타').
 * 묶음 안은 번호 순서. 부스가 없는 분류는 빼고, 분류가 하나도 없는 지도(옛 응답)면 '기타' 한 묶음이다.
 */
export function groupBoothsByCategory(
	booths: VenueMapBooth[],
	categories: readonly VenueMapCategory[],
	locale: Locale
): CategoryGroup[] {
	const order = new Map<string, VenueMapCategory>();
	for (const category of categories)
		if (!order.has(category.key)) order.set(category.key, category);
	for (const booth of booths) {
		const category = booth.category;
		if (category && !order.has(category.key)) order.set(category.key, category);
	}
	const lists = new Map<string | null, VenueMapBooth[]>();
	for (const booth of booths) {
		const key = booth.category?.key ?? null;
		const list = lists.get(key);
		if (list) list.push(booth);
		else lists.set(key, [booth]);
	}
	const sorted = (list: VenueMapBooth[]) =>
		[...list].sort((a, b) => compareBoothNumbers(a.number, b.number));
	const groups: CategoryGroup[] = [];
	for (const [key, category] of order) {
		const list = lists.get(key);
		if (list) groups.push({ key, name: categoryName(category, locale), booths: sorted(list) });
	}
	const others = lists.get(null);
	if (others) groups.push({ key: null, name: null, booths: sorted(others) });
	return groups;
}

/** 이 지도에 공식 분류가 있는지 — 없으면(옛 응답·분류 전 데이터) 목록은 예전처럼 구역(홀)으로 묶는다. */
export function hasCategories(
	booths: readonly VenueMapBooth[],
	categories: readonly VenueMapCategory[]
): boolean {
	return categories.length > 0 || booths.some((booth) => booth.category);
}

/** 검색·목록에 나오는 행사 구역 — 무대(이름 없으면 종류 이름)와 이름 있는 구역(객석·포토존 등). */
export function eventZones(
	features: readonly VenueMapFeature[]
): (VenueMapFeature & { kind: 'STAGE' | 'AREA' })[] {
	return features.filter((feature): feature is VenueMapFeature & { kind: 'STAGE' | 'AREA' } => {
		const kind = knownFeatureKind(feature.kind);
		return kind === 'STAGE' || (kind === 'AREA' && Boolean(feature.label));
	});
}

/**
 * 무대·구역 검색(오너 결정 2026-12-03: 검색에 무대 포함). 이름이 검색어로 시작하면 앞, 들어 있으면 뒤.
 * 이름 없는 무대는 kindName(화면 언어의 '무대')으로 찾는다. 무대가 구역보다 앞.
 */
export function searchZones(
	features: readonly VenueMapFeature[],
	query: string,
	kindName: string
): (VenueMapFeature & { kind: 'STAGE' | 'AREA' })[] {
	const text = normalizeText(query);
	if (!text) return [];
	const ranked: { zone: VenueMapFeature & { kind: 'STAGE' | 'AREA' }; rank: number }[] = [];
	for (const zone of eventZones(features)) {
		const name = normalizeText(zone.label ?? kindName);
		const stage = zone.kind === 'STAGE' ? 0 : 2;
		if (name.startsWith(text)) ranked.push({ zone, rank: stage });
		else if (name.includes(text)) ranked.push({ zone, rank: stage + 1 });
	}
	return ranked.sort((a, b) => a.rank - b.rank).map((item) => item.zone);
}
