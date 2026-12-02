// 부스 번호·이름 검색과 목록 정렬. 행사장에서는 "A12", "a-12", "Ａ－１２"처럼 제각각 입력하므로
// 번호는 글자·숫자만 남겨 비교하고, 이름은 전각/반각·대소문자·띄어쓰기를 무시한다.
import type { VenueMapBooth } from './types';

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
 * → 번호·이름·구역에 검색어가 들어 있는 것. 같은 묶음 안에서는 번호 순서.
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
