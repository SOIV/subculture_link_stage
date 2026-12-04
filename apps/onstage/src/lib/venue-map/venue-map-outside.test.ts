// 2단계(홀 바깥·위층) — 새 구역 종류, 처음 화면(행사 홀 중심), 층 버튼, 계단·에스컬레이터 이어지는 층, 게이트 이름.
import { describe, expect, it } from 'vitest';
import { demoVenueMap } from './fixtures';
import { demoOutsideVenueMap } from './fixtures-outside';
import { doorSegment } from './geometry';
import { connectedFloors, eventFloors, hallsInUse, homeRect, startFloor } from './floors';
import { facilityIcon, legendIcons, legendZones, mergeToiletIcons } from './icons';
import { gateShortLabel } from './labels';
import { isOutsideZone, knownFeatureKind, onFloor, sanitizeVenueMap } from './types';

const outside = () => sanitizeVenueMap(demoOutsideVenueMap('ko'));

describe('홀 바깥 구역 종류', () => {
	it('LOBBY·CORRIDOR·OUTDOOR를 알고, 모르는 종류는 OTHER', () => {
		expect(knownFeatureKind('LOBBY')).toBe('LOBBY');
		expect(knownFeatureKind('CORRIDOR')).toBe('CORRIDOR');
		expect(knownFeatureKind('OUTDOOR')).toBe('OUTDOOR');
		expect(knownFeatureKind('ROOFTOP')).toBe('OTHER');
		expect(isOutsideZone('LOBBY')).toBe(true);
		expect(isOutsideZone('HALL')).toBe(false);
	});

	it('범례: 구역은 정해진 순서로, 아이콘(시설)과 따로', () => {
		const map = outside();
		const first = map.features.filter((item) => onFloor(item, '1F', '1F'));
		expect(legendZones(first)).toEqual(['LOBBY', 'CORRIDOR', 'OUTDOOR']);
		// 화장실 남·여·공용·구분 없음이 모두 따로 나온다.
		expect(legendIcons(first)).toEqual(
			expect.arrayContaining(['toilet', 'toiletMale', 'toiletFemale', 'toiletUnisex', 'gate'])
		);
		expect(legendZones(demoVenueMap('READY', 'ko').features)).toEqual([]);
	});
});

describe('focus(선택 칸)', () => {
	it('모양이 맞으면 남기고, 틀리면 null', () => {
		const map = demoOutsideVenueMap('ko');
		const focus = { x: 10, y: 20, width: 100, height: 50 };
		expect(sanitizeVenueMap({ ...map, focus }).focus).toEqual(focus);
		expect(
			sanitizeVenueMap({ ...map, focus: { x: 0, y: 0, width: 0, height: 1 } }).focus
		).toBeNull();
		expect(sanitizeVenueMap(map).focus).toBeNull();
	});
});

describe('처음 화면 — 행사 홀 중심', () => {
	it('행사가 쓰는 홀(3~5홀)만 감싸고 로비·야외·대기열은 넣지 않는다(가장자리만 조금 넓힘)', () => {
		const map = outside();
		const rect = homeRect(map, '1F', '1F')!;
		// 3홀 x=180 ~ 5홀 끝 x=416, y 40~150. 여유 = max(4, 236 × 3%) ≈ 7.08.
		expect(rect.x).toBeCloseTo(180 - 7.08, 1);
		expect(rect.x + rect.width).toBeCloseTo(416 + 7.08, 1);
		expect(rect.y + rect.height).toBeLessThan(175); // 야외 광장(y 175~)은 안 들어간다
		expect(
			hallsInUse(
				map.features.filter((f) => onFloor(f, '1F', '1F')),
				map.booths.filter((b) => onFloor(b, '1F', '1F'))
			).map((h) => h.id)
		).toEqual(['hall-3', 'hall-4', 'hall-5']);
	});

	it('API focus가 있으면 첫 층에서는 그것, 다른 층은 그 층 홀로', () => {
		const focus = { x: 0, y: 0, width: 50, height: 50 };
		const map = { ...outside(), focus };
		expect(homeRect(map, '1F', '1F')).toEqual(focus);
		const ballroom = homeRect(map, '3F', '1F')!;
		expect(ballroom.x).toBeLessThan(150);
		expect(ballroom.x + ballroom.width).toBeGreaterThan(290);
	});

	it('행사 것이 없는 지도면 홀 전부', () => {
		const map = {
			...outside(),
			booths: [],
			features: outside().features.filter((f) => !['STAGE', 'AREA'].includes(f.kind))
		};
		expect(
			hallsInUse(
				map.features.filter((f) => onFloor(f, '1F', '1F')),
				[]
			)
		).toHaveLength(5);
	});
});

describe('층 버튼', () => {
	it('그려진 것이 있는 층은 모두(행사가 없는 2층 회의실도), 그려진 것이 없는 층은 빼고', () => {
		const map = outside();
		const floors = eventFloors(map);
		expect(floors.map((floor) => floor.key)).toEqual(['1F', '2F', '3F']);
		const empty = { ...map, features: map.features.filter((f) => f.floorKey !== '2F') };
		expect(eventFloors(empty).map((floor) => floor.key)).toEqual(['1F', '3F']);
		expect(startFloor(map, floors)).toBe('1F');
	});

	it('행사가 위층만 쓰면 그 층부터 보인다', () => {
		const map = outside();
		const upper = {
			...map,
			booths: map.booths.filter((booth) => booth.floorKey === '3F'),
			features: map.features.filter(
				(f) => f.floorKey === '3F' || !['STAGE', 'AREA'].includes(f.kind)
			)
		};
		const floors = eventFloors(upper);
		expect(floors.map((floor) => floor.key)).toEqual(['1F', '2F', '3F']);
		expect(startFloor(upper, floors)).toBe('3F');
	});

	it('층이 하나면 그대로', () => {
		const map = sanitizeVenueMap(demoVenueMap('READY', 'ko'));
		expect(eventFloors({ ...map, floors: [] })).toEqual([]);
	});
});

describe('계단·에스컬레이터 — 이어지는 층', () => {
	it('같은 자리에 같은 종류가 있는 다른 층', () => {
		const map = outside();
		const find = (id: string) => map.features.find((feature) => feature.id === id)!;
		const keys = (id: string) =>
			connectedFloors(find(id), map.features, map.floors ?? []).map((floor) => floor.key);
		expect(keys('escalator-1f')).toEqual(['2F', '3F']);
		expect(keys('stairs-1f')).toEqual(['2F']);
		expect(keys('escalator-3f')).toEqual(['1F', '2F']);
		// 계단·에스컬레이터·엘리베이터가 아니면 없음.
		expect(keys('info-1f')).toEqual([]);
	});
});

describe('게이트 이름', () => {
	it('짧은 꼴', () => {
		expect(gateShortLabel('1A GATE')).toBe('1A');
		expect(gateShortLabel('Gate 2')).toBe('2');
		expect(gateShortLabel('3B 게이트')).toBe('3B');
		expect(gateShortLabel('BALLROOM GATE')).toBe('BALLROOM GATE');
		expect(gateShortLabel('입장 게이트')).toBe('입장 게이트');
	});
});

describe('방 모양 시설·출입구(doors)', () => {
	it('doors는 점만 남기고, 없으면 null. OTHER_SPACE는 알려진 종류', () => {
		const map = demoOutsideVenueMap('ko');
		const broken = {
			...map,
			features: [
				{ ...map.features[0], id: 'x', doors: [[1, 2], 'bad', [3]] as never },
				{ ...map.features[0], id: 'y' }
			]
		};
		const [x, y] = sanitizeVenueMap(broken).features;
		expect(x.doors).toEqual([[1, 2]]);
		expect(y.doors).toBeNull();
		expect(knownFeatureKind('OTHER_SPACE')).toBe('OTHER_SPACE');
	});

	it('출입구 틈은 가장 가까운 변을 따라 놓이고, 멀거나 원이면 없음', () => {
		const shape = { type: 'rect', x: 0, y: 0, width: 8, height: 10 } as const;
		const bottom = doorSegment(shape, [4, 10], 2)!;
		expect(bottom.map(([x]) => x).sort()).toEqual([3, 5]);
		expect(bottom.every(([, y]) => y === 10)).toBe(true);
		const side = doorSegment(shape, [8.3, 5], 2)!;
		expect(side[0][0]).toBeCloseTo(8);
		expect(Math.abs(side[1][1] - side[0][1])).toBeCloseTo(2);
		expect(doorSegment(shape, [4, 20], 2)).toBeNull();
		expect(doorSegment({ type: 'circle', cx: 0, cy: 0, r: 2 }, [0, 2], 1)).toBeNull();
	});

	it('OTHER_SPACE는 아이콘·범례에 없다', () => {
		const map = outside();
		const spaces = map.features.filter((f) => f.kind === 'OTHER_SPACE');
		expect(spaces.length).toBeGreaterThan(0);
		expect(legendIcons(spaces)).toEqual([]);
		expect(legendZones(spaces)).toEqual([]);
	});
});

describe('장애인 화장실·화장실 아이콘 합치기', () => {
	it('TOILET_ACCESSIBLE은 휠체어 아이콘, 범례에 따로', () => {
		const feature = {
			id: 'a',
			kind: 'TOILET_ACCESSIBLE',
			label: null,
			shape: { type: 'rect', x: 0, y: 0, width: 3, height: 4 }
		} as const;
		expect(knownFeatureKind('TOILET_ACCESSIBLE')).toBe('TOILET_ACCESSIBLE');
		expect(facilityIcon(feature)).toBe('toiletAccessible');
		expect(legendIcons([feature])).toEqual(['toiletAccessible']);
	});

	it('가까운 화장실 아이콘은 하나로(종류가 다르면 화장실), 멀거나 다른 시설은 그대로', () => {
		const items = [
			{ id: 'm', icon: 'toiletMale', x: 0, y: 0 },
			{ id: 'f', icon: 'toiletFemale', x: 3, y: 0 },
			{ id: 'a', icon: 'toiletAccessible', x: 5, y: 1 },
			{ id: 's', icon: 'stairs', x: 1, y: 0 },
			{ id: 'far', icon: 'toiletMale', x: 50, y: 0 }
		] as const;
		const merged = mergeToiletIcons(items, 4);
		expect(merged.map((item) => item.icon)).toEqual(['toilet', 'stairs', 'toiletMale']);
		expect(merged[0].id).toBe('m+f+a');
		expect(merged[0].x).toBeCloseTo(8 / 3);
		expect(mergeToiletIcons(items, 1)).toHaveLength(5);
	});
});
