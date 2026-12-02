import { describe, expect, it } from 'vitest';
import apiExample from './api-example.response.ko.json';
import { demoVenueMap } from './fixtures';
import {
	clampView,
	contentBounds,
	fitView,
	focusView,
	panBy,
	scaleLimits,
	screenToMap,
	shapeBounds,
	viewBoxOf,
	zoomAt
} from './geometry';
import { fitLabel, formatPlainDate } from './labels';
import { compareBoothNumbers, groupBoothsByArea, normalizeNumber, searchBooths } from './search';
import {
	hasDrawnMap,
	isVenueMap,
	knownFeatureKind,
	sanitizeVenueMap,
	type VenueMapBooth
} from './types';

const booth = (number: string, name: string | null, area: string | null = null): VenueMapBooth => ({
	id: `b-${number}`,
	number,
	name,
	area,
	url: null,
	shape: { type: 'rect', x: 0, y: 0, width: 2, height: 2 }
});

describe('도형 범위', () => {
	it('회전한 사각형은 꼭짓점을 돌려 감싼다(정사각형 45도 → 대각선 폭)', () => {
		const box = shapeBounds({ type: 'rect', x: 0, y: 0, width: 2, height: 2, rotation: 45 });
		expect(box.width).toBeCloseTo(2 * Math.SQRT2);
		expect(box.x + box.width / 2).toBeCloseTo(1);
	});

	it('원·다각형·선', () => {
		expect(shapeBounds({ type: 'circle', cx: 5, cy: 5, r: 1 })).toEqual({
			x: 4,
			y: 4,
			width: 2,
			height: 2
		});
		expect(
			shapeBounds({
				type: 'polygon',
				points: [
					[1, 1],
					[4, 2],
					[2, 5]
				]
			})
		).toEqual({ x: 1, y: 1, width: 3, height: 4 });
	});

	it('API bounds가 없으면 도형들로 범위를 만든다', () => {
		const map = demoVenueMap('READY', 'ko');
		expect(contentBounds(map)).toEqual({ x: 0, y: 0, width: 140, height: 80 });
		const box = contentBounds({ ...map, bounds: null });
		expect(box).toMatchObject({ x: 0, y: 0, width: 140, height: 80 });
		expect(contentBounds({ bounds: null, features: [], booths: [] })).toBeNull();
	});
});

describe('화면 계산', () => {
	const content = { x: 0, y: 0, width: 100, height: 50 };
	const screen = { width: 400, height: 400 };

	it('전체 보기는 지도가 화면에 다 들어오게 맞춘다', () => {
		const view = fitView(content, screen, 0);
		expect(view).toEqual({ cx: 50, cy: 25, scale: 4 });
		expect(viewBoxOf(view, screen)).toEqual({ x: 0, y: -25, width: 100, height: 100 });
	});

	it('확대해도 누른 자리의 지도 좌표는 그대로다', () => {
		const view = fitView(content, screen, 0);
		const limits = scaleLimits(content, screen);
		const anchor: [number, number] = [100, 300];
		const before = screenToMap(view, screen, anchor);
		const zoomed = zoomAt(view, screen, 2, anchor, limits);
		expect(zoomed.scale).toBe(8);
		const after = screenToMap(zoomed, screen, anchor);
		expect(after[0]).toBeCloseTo(before[0]);
		expect(after[1]).toBeCloseTo(before[1]);
	});

	it('확대·축소 한계와 지도 밖으로 끌기 제한', () => {
		const view = fitView(content, screen, 0);
		const limits = scaleLimits(content, screen);
		expect(zoomAt(view, screen, 1000, [200, 200], limits).scale).toBe(limits.max);
		expect(zoomAt(view, screen, 0.0001, [200, 200], limits).scale).toBe(limits.min);
		const far = clampView(panBy(view, -100000, 100000), content, limits);
		expect(far.cx).toBe(100);
		expect(far.cy).toBe(0);
	});

	it('부스로 옮기기는 부스를 가운데 두고, 이미 크게 보고 있으면 배율을 줄이지 않는다', () => {
		const limits = scaleLimits(content, screen);
		const target = { x: 10, y: 10, width: 2, height: 2 };
		const zoomedOut = focusView({ cx: 50, cy: 25, scale: 4 }, target, screen, limits);
		expect(zoomedOut).toEqual({ cx: 11, cy: 11, scale: 50 });
		const zoomedIn = focusView({ cx: 50, cy: 25, scale: 70 }, target, screen, limits);
		expect(zoomedIn.scale).toBe(70);
	});
});

describe('부스 검색', () => {
	const booths = [
		booth('A-12', '달빛 공방', 'Hall A'),
		booth('A-1', 'Starlit Atelier', 'Hall A'),
		booth('A-120', null, 'Hall A'),
		booth('B12', 'ほしぞら堂', 'Hall B'),
		booth('C-3', 'A12 Studio', 'Hall C')
	];

	it('번호는 하이픈·전각·대소문자를 무시한다', () => {
		expect(normalizeNumber('Ａ－１２')).toBe('a12');
		expect(searchBooths(booths, 'a12').map((item) => item.number)).toEqual([
			'A-12',
			'A-120',
			'C-3'
		]);
		expect(searchBooths(booths, 'Ａ－１２')[0].number).toBe('A-12');
	});

	it('이름 앞부분·중간, 구역으로도 찾는다', () => {
		expect(searchBooths(booths, 'star').map((item) => item.number)).toEqual(['A-1']);
		expect(searchBooths(booths, '공방').map((item) => item.number)).toEqual(['A-12']);
		expect(searchBooths(booths, 'hall b').map((item) => item.number)).toEqual(['B12']);
		expect(searchBooths(booths, '   ')).toEqual([]);
	});

	it('번호는 숫자 순서로 정렬하고, 구역별 목록은 구역 없는 부스를 맨 뒤에 둔다', () => {
		expect(['A-10', 'A-2', 'A-1'].sort(compareBoothNumbers)).toEqual(['A-1', 'A-2', 'A-10']);
		const groups = groupBoothsByArea([booth('Z-1', null), ...booths]);
		expect(groups.map((group) => group.area)).toEqual(['Hall A', 'Hall B', 'Hall C', null]);
		expect(groups[0].booths.map((item) => item.number)).toEqual(['A-1', 'A-12', 'A-120']);
	});
});

describe('지도 글자', () => {
	it('폭에 맞춰 자르고 …을 붙인다(한중일 글자는 두 배 폭으로 어림)', () => {
		expect(fitLabel('ABC', 10, 1)).toBe('ABC');
		expect(fitLabel('ABCDEFGHIJ', 3, 1)).toBe('ABC…');
		expect(fitLabel('달빛공방', 3, 1)).toBe('달빛…');
		expect(fitLabel('달빛공방', 0.5, 1)).toBe('');
	});

	it('공식 배치도 날짜는 시간대와 상관없이 그 날짜로 적는다', () => {
		expect(formatPlainDate('ko', '2026-11-20')).toBe('2026년 11월 20일');
		expect(formatPlainDate('ja', '2026-11-20')).toBe('2026年11月20日');
		expect(formatPlainDate('en', '2026-11-20')).toBe('November 20, 2026');
		expect(formatPlainDate('ko', '2026/11/20')).toBeNull();
		expect(formatPlainDate('ko', null)).toBeNull();
	});
});

describe('응답 검사', () => {
	it('상태 값이 계약 밖이면 지도 응답으로 보지 않는다', () => {
		expect(isVenueMap(demoVenueMap('READY', 'ko'))).toBe(true);
		expect(isVenueMap({ ...demoVenueMap('READY', 'ko'), status: 'OUTDATED' })).toBe(false);
		expect(isVenueMap({ status: 'READY' })).toBe(false);
	});

	it('도형이 틀린 부스·시설만 빼고 나머지는 그린다', () => {
		const map = demoVenueMap('READY', 'en');
		const broken = {
			...map,
			booths: [
				...map.booths,
				{
					id: 'x',
					number: 'X-1',
					name: null,
					area: null,
					url: null,
					shape: { type: 'rect', x: 1 }
				},
				{ id: 'y', number: 'Y-1', name: null, area: null, url: null, shape: { type: 'hexagon' } }
			],
			features: [
				...map.features,
				{ id: 'z', kind: 'WALL', label: null, shape: { type: 'line', points: [[0, 0]] } }
			],
			layout: { url: 'https://example.com', publishedOn: 20261120, imageUrl: undefined },
			bounds: { x: 0, y: 0, width: 0, height: 10 }
		} as unknown as Parameters<typeof sanitizeVenueMap>[0];
		const clean = sanitizeVenueMap(broken);
		expect(clean.booths).toHaveLength(map.booths.length);
		expect(clean.features).toHaveLength(map.features.length);
		expect(clean.layout).toEqual({ url: 'https://example.com', publishedOn: null, imageUrl: null });
		expect(clean.bounds).toBeNull();
	});

	it('모르는 시설 종류는 OTHER, 그린 지도 상태는 READY·UPDATING', () => {
		expect(knownFeatureKind('PHOTO_SPOT')).toBe('OTHER');
		expect(knownFeatureKind('TOILET')).toBe('TOILET');
		expect(
			['NOT_PUBLISHED', 'DRAWING', 'READY', 'UPDATING'].map((s) => hasDrawnMap(s as never))
		).toEqual([false, false, true, true]);
	});

	it('가짜 지도는 상태 계약을 지킨다(그리지 않은 상태는 도형이 비어 있다)', () => {
		for (const status of ['NOT_PUBLISHED', 'DRAWING'] as const) {
			const map = demoVenueMap(status, 'ko');
			expect(map.booths).toEqual([]);
			expect(map.features).toEqual([]);
			expect(map.bounds).toBeNull();
		}
		expect(demoVenueMap('UPDATING', 'ja').newLayout).not.toBeNull();
		const numbers = demoVenueMap('READY', 'ko').booths.map((item) => item.number);
		expect(new Set(numbers).size).toBe(numbers.length);
	});
});

// scls-platform이 실제 직렬화로 만든 예시 응답(apps/api/src/scripts/seed-data/venue-maps/
// example-sample-hall.response.ko.json, 2026-12-02 복사). 계약이 바뀌면 이 파일도 다시 복사한다.
describe('API 예시 응답(계약 확인)', () => {
	it('겉모양 검사를 통과하고 시설·부스를 하나도 버리지 않는다', () => {
		expect(apiExample.success).toBe(true);
		expect(isVenueMap(apiExample.data)).toBe(true);
		const map = sanitizeVenueMap(apiExample.data as Parameters<typeof sanitizeVenueMap>[0]);
		expect(map.features).toHaveLength(apiExample.data.features.length);
		expect(map.booths).toHaveLength(apiExample.data.booths.length);
		expect(map.bounds).toEqual(apiExample.data.bounds);
		expect(contentBounds(map)).toEqual(apiExample.data.bounds);
		for (const feature of map.features) expect(knownFeatureKind(feature.kind)).toBe(feature.kind);
	});
});
