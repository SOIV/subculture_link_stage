// 행사장 지도 손보기(오너 피드백 2026-12-03): 공식 분류 묶음, 홀 이름 언어 통일, 라벨 규칙, 무대 색·범례.
import { describe, expect, it } from 'vitest';
import apiExample from './api-example.response.ko.json';
import { legendItems, resolveTones } from './colors';
import { demoVenueMap } from './fixtures';
import { layoutBoothLabel, localizeHallName, MIN_LABEL_PX, splitTwoLines, textEm } from './labels';
import { categoryName, groupBoothsByCategory, hasCategories } from './search';
import {
	sanitizeVenueMap,
	type VenueMap,
	type VenueMapBooth,
	type VenueMapCategory,
	type VenueMapFeature
} from './types';

const GAME: VenueMapCategory = { key: 'game', name: { ko: '게임', en: 'Games', ja: 'ゲーム' } };
const ANIME: VenueMapCategory = {
	key: 'anime',
	name: { ko: '애니메이션', en: 'Animation', ja: 'アニメ' }
};
const GOODS: VenueMapCategory = { key: 'goods', name: { ko: '굿즈', en: 'Goods', ja: '' } };

const booth = (number: string, category: VenueMapCategory | null | undefined): VenueMapBooth => ({
	id: `b-${number}`,
	number,
	name: number,
	area: 'Hall 1',
	url: null,
	shape: { type: 'rect', x: 0, y: 0, width: 3, height: 3 },
	...(category === undefined ? {} : { category })
});

describe('공식 분류로 묶기', () => {
	it('categories 순서 → 목록에 없는 분류 → 기타(null), 묶음 안은 번호 순서', () => {
		const groups = groupBoothsByCategory(
			[
				booth('A10', GAME),
				booth('A2', GAME),
				booth('B1', null),
				booth('C1', GOODS),
				booth('D1', ANIME),
				booth('E1', undefined)
			],
			[ANIME, GAME],
			'ko'
		);
		expect(groups.map((group) => [group.key, group.name])).toEqual([
			['anime', '애니메이션'],
			['game', '게임'],
			['goods', '굿즈'],
			[null, null]
		]);
		expect(groups[1].booths.map((item) => item.number)).toEqual(['A2', 'A10']);
		expect(groups[3].booths.map((item) => item.number)).toEqual(['B1', 'E1']);
	});

	it('부스가 없는 분류는 빼고, 이름이 빈 언어는 ko로 대신한다', () => {
		const groups = groupBoothsByCategory([booth('C1', GOODS)], [GAME, GOODS], 'ja');
		expect(groups.map((group) => group.name)).toEqual(['굿즈']);
		expect(categoryName(ANIME, 'en')).toBe('Animation');
	});

	it('분류 칸이 없는 옛 응답은 분류 없음 — 목록은 구역으로 묶는다(hasCategories=false)', () => {
		const old = sanitizeVenueMap(apiExample.data as unknown as VenueMap);
		expect(old.categories).toEqual([]);
		expect(old.booths.every((item) => item.category === null)).toBe(true);
		expect(hasCategories(old.booths, old.categories ?? [])).toBe(false);
		expect(hasCategories([booth('A1', GAME)], [])).toBe(true);
	});

	it('모양이 틀린 분류는 그 부스만 분류 없음으로 두고 부스는 버리지 않는다', () => {
		const map = demoVenueMap('READY', 'ko');
		const broken = {
			...map,
			categories: [GAME, { key: 'x' }, 'anime'],
			booths: [{ ...map.booths[0], category: { key: 'game', name: { ko: '게임' } } }]
		} as unknown as VenueMap;
		const clean = sanitizeVenueMap(broken);
		expect(clean.categories).toEqual([GAME]);
		expect(clean.booths).toHaveLength(1);
		expect(clean.booths[0].category).toBeNull();
	});

	it('가짜 지도는 분류 계약을 지킨다(분류 없는 부스도 섞여 있다)', () => {
		const map = sanitizeVenueMap(demoVenueMap('READY', 'ko'));
		const groups = groupBoothsByCategory(map.booths, map.categories ?? [], 'ko');
		expect(groups.at(-1)?.key).toBeNull();
		expect(groups.reduce((sum, group) => sum + group.booths.length, 0)).toBe(map.booths.length);
	});
});

describe('홀 이름 언어 통일', () => {
	it("'Hall 3' · '3홀' · '3ホール'을 화면 언어로 맞춘다", () => {
		for (const value of ['Hall 3', '3홀', '3ホール', 'ホール3', 'HALL 3']) {
			expect(localizeHallName('ko', value)).toBe('3홀');
			expect(localizeHallName('en', value)).toBe('Hall 3');
			expect(localizeHallName('ja', value)).toBe('3ホール');
		}
	});

	it('여러 홀에 걸친 부스와 모르는 이름', () => {
		expect(localizeHallName('ko', 'Hall 4·5')).toBe('4·5홀');
		expect(localizeHallName('ja', 'Hall 4·5')).toBe('4・5ホール');
		expect(localizeHallName('en', '4·5홀')).toBe('Hall 4·5');
		expect(localizeHallName('ko', 'Hall A')).toBe('A홀');
		expect(localizeHallName('ko', '야외 광장')).toBe('야외 광장');
		expect(localizeHallName('ko', null)).toBeNull();
	});
});

describe('부스 라벨 규칙', () => {
	const center: [number, number] = [0, 0];

	it('번호가 9px 미만이면 아무것도 그리지 않는다', () => {
		// 2.8m 부스, 1m = 3px → 높이 8.4px
		expect(layoutBoothLabel('A1', '이름', 2.8, 2.8, center, 3)).toBeNull();
	});

	it('넓고 낮은 부스도 이름이 들어가면 보인다(전에는 짧은 변 비율로만 정해 숨었다)', () => {
		// AGF A33: 58.7m × 11.7m, PC 전체 보기 배율 약 3.1px/m
		const label = layoutBoothLabel('A33', '넷마블', 58.7, 11.7, center, 3.1);
		expect(label?.name?.lines.map((line) => line.text)).toEqual(['넷마블']);
		expect((label?.name?.size ?? 0) * 3.1).toBeGreaterThanOrEqual(MIN_LABEL_PX);
	});

	it('큰 부스는 글자를 키우는 대신 최대 크기에서 멈추고 이름을 자르지 않는다', () => {
		// AGF B03 28.9m × 29.4m를 크게 확대(10px/m)
		const label = layoutBoothLabel('B03', '대원미디어', 28.9, 29.4, center, 10);
		expect(label?.number.size).toBeCloseTo(20 / 10);
		expect(label?.name?.lines.map((line) => line.text)).toEqual(['대원미디어']);
	});

	it('한 줄이 안 되면 두 줄로 나누고, 그래도 안 되면 9px로 마지막만 줄인다', () => {
		const name = '소녀전선 : 블루코버넌트';
		const two = layoutBoothLabel('A05', name, 8.6, 5.7, center, 12);
		expect(two?.name?.lines).toHaveLength(2);
		expect(two?.name?.lines.map((line) => line.text).join('')).not.toContain('…');
		const tight = layoutBoothLabel('A05', name, 8.6, 5.7, center, 5.5);
		expect(tight?.name?.lines.at(-1)?.text.endsWith('…')).toBe(true);
		expect((tight?.name?.size ?? 0) * 5.5).toBeCloseTo(MIN_LABEL_PX);
	});

	it('줄이고 남는 글자가 3자보다 적으면 이름을 그리지 않는다("대…" 대신 번호만)', () => {
		// B03(28.9m × 29.4m)을 휴대폰 전체 보기 배율(약 1.1px/m)로 — 이름 칸이 9px로 두 글자도 안 된다.
		const label = layoutBoothLabel('B03', '대원미디어 그룹', 28.9, 29.4, center, 1.1);
		expect(label?.number.text).toBe('B03');
		expect(label?.name).toBeNull();
	});

	it('두 줄 나누기는 띄어쓰기·구분 기호에서 고르게', () => {
		expect(splitTwoLines('소녀전선 : 블루코버넌트')).toEqual(['소녀전선 :', '블루코버넌트']);
		expect(splitTwoLines('세가/아틀러스')).toEqual(['세가/', '아틀러스']);
		expect(splitTwoLines('hololive')).toEqual(['holo', 'live']);
		expect(textEm('가a')).toBeCloseTo(1.6);
	});

	it('번호·이름 묶음은 부스 가운데에 놓인다', () => {
		const label = layoutBoothLabel('A1', '이름', 10, 10, [5, 5], 10)!;
		const top = label.number.y - label.number.size * 0.575;
		const last = label.name!.lines.at(-1)!;
		const bottom = last.y + label.name!.size * 0.6;
		expect((top + bottom) / 2).toBeCloseTo(5);
	});
});

describe('무대 색과 범례', () => {
	const feature = (
		id: string,
		kind: string,
		label: string | null,
		extra: Partial<VenueMapFeature> = {}
	): VenueMapFeature => ({
		id,
		kind,
		label,
		shape: { type: 'rect', x: 0, y: 0, width: 5, height: 5 },
		...extra
	});

	it('colorHint → 같은 group의 colorHint → (옛 응답) 이름 추측 → 무대 기본 보라', () => {
		const tones = resolveTones([
			feature('s1', 'STAGE', 'Main', { colorHint: 'green', group: 'g1' }),
			feature('s1-seat', 'AREA', 'Seats', { colorHint: null, group: 'g1' }),
			feature('red-stage', 'STAGE', 'RED STAGE'),
			feature('x', 'STAGE', '블루 스테이지'),
			feature('plain', 'STAGE', 'Stage'),
			feature('queue', 'AREA', 'Queue'),
			feature('toilet', 'TOILET', '화장실', { colorHint: 'red' })
		]);
		expect(Object.fromEntries(tones)).toEqual({
			s1: 'green',
			's1-seat': 'green',
			'red-stage': 'red',
			x: 'blue',
			plain: 'purple'
		});
	});

	it('모르는 colorHint·빈 group은 sanitize가 null로', () => {
		const map = demoVenueMap('READY', 'ko');
		const clean = sanitizeVenueMap({
			...map,
			features: [{ ...map.features[0], colorHint: 'pink', group: '' }]
		} as unknown as VenueMap);
		expect(clean.features[0].colorHint).toBeNull();
		expect(clean.features[0].group).toBeNull();
	});

	it('범례: 무대는 이름별로 앞에, 시설은 지도에 있는 종류만, 무대 색 구역·이름 없는 선은 뺀다', () => {
		const items = legendItems([
			feature('hall', 'HALL', '1홀'),
			feature('t', 'TOILET', '화장실'),
			feature('e', 'ENTRANCE', '입구'),
			feature('stairs', 'STAIRS', null),
			feature('red-stage', 'STAGE', 'RED STAGE'),
			feature('red-stage-audience', 'AREA', 'AUDIENCE SEAT'),
			feature('split', 'OTHER', '1A·1B 구분', {
				shape: {
					type: 'line',
					points: [
						[0, 0],
						[1, 1]
					]
				}
			})
		]);
		expect(items).toEqual([
			{ type: 'stage', tone: 'red', label: 'RED STAGE', id: 'red-stage' },
			{ type: 'kind', key: 'ENTRANCE' },
			{ type: 'kind', key: 'TOILET' },
			{ type: 'kind', key: 'MOVE' }
		]);
	});
});
