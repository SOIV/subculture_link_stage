// 행사장 지도 손보기(오너 피드백 2026-12-03): 공식 분류 묶음, 홀 이름 언어 통일, 라벨 규칙, 무대 색,
// 시설 아이콘·범례, 무대 검색, 층·로고·5A/5B홀(1단계 화면 마무리).
import { describe, expect, it } from 'vitest';
import apiExample from './api-example.response.ko.json';
import { resolveTones } from './colors';
import { demoVenueMap } from './fixtures';
import { facilityIcon, legendIcons } from './icons';
import {
	boothNamePx,
	boothNumberPx,
	layoutBoothLabel,
	layoutZoneLabel,
	localizeHallName,
	MIN_LABEL_PX,
	splitTwoLines,
	textEm,
	zoneLabelPx
} from './labels';
import {
	categoryName,
	eventZones,
	groupBoothsByCategory,
	hasCategories,
	searchZones
} from './search';
import {
	onFloor,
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

describe('부스 라벨 규칙(확대 배율 기준, 1단계 2026-12-03)', () => {
	const center: [number, number] = [0, 0];

	it('글자 크기는 부스 크기가 아니라 화면 배율로 정하고, 최소·최대 px에서 멈춘다', () => {
		expect(boothNumberPx(1)).toBe(10);
		expect(boothNumberPx(100)).toBe(16);
		expect(boothNamePx(1)).toBe(9);
		expect(boothNamePx(100)).toBe(13);
		// 같은 배율이면 작은 부스든 큰 부스든 이름 글자 크기가 같다.
		const small = layoutBoothLabel('A1', '이름', 10, 10, center, 6);
		const large = layoutBoothLabel('B1', '이름', 40, 40, center, 6);
		expect(small?.name?.size).toBeCloseTo(large?.name?.size ?? 0);
		expect((large?.name?.size ?? 0) * 6).toBeCloseTo(boothNamePx(6));
	});

	it('아주 작은 부스는 번호도 9px이 안 되면 아무것도 그리지 않는다', () => {
		// 2.5m 서클 부스, 1m = 3px
		expect(layoutBoothLabel('A-01', '이름', 2.5, 2.5, center, 3)).toBeNull();
	});

	it('이름 줄이 안 들어가는 작은 부스는 번호만', () => {
		const label = layoutBoothLabel('A-01', '달빛 공방', 2.5, 2.5, center, 12);
		expect(label?.number.text).toBe('A-01');
		expect(label?.name).toBeNull();
	});

	it('넓고 낮은 부스도 이름이 들어가면 한 줄로 보인다', () => {
		// AGF A33: 58.7m × 11.7m, PC 전체 보기 배율 약 3.1px/m
		const label = layoutBoothLabel('A33', '넷마블', 58.7, 11.7, center, 3.1);
		expect(label?.name?.lines.map((line) => line.text)).toEqual(['넷마블']);
		expect((label?.name?.size ?? 0) * 3.1).toBeGreaterThanOrEqual(MIN_LABEL_PX);
	});

	it('한 줄이 안 되면 공식 배치도처럼 두 줄, 그래도 넘치면 둘째 줄 끝을 …로', () => {
		const two = layoutBoothLabel('A05', '소녀전선 : 블루코버넌트', 8.6, 8, center, 12);
		expect(two?.name?.lines.map((line) => line.text)).toEqual(['소녀전선 :', '블루코버넌트']);
		const long = layoutBoothLabel(
			'A06',
			'아주 아주 긴 이름을 가진 서클의 부스 이름입니다',
			8.6,
			8,
			center,
			12
		);
		expect(long?.name?.lines).toHaveLength(2);
		expect(long?.name?.lines[1].text.endsWith('…')).toBe(true);
		expect(long?.name?.lines[0].text.endsWith('…')).toBe(false);
	});

	it('한 줄만 들어가면 그 줄 끝을 …로 줄인다', () => {
		const label = layoutBoothLabel('B1', '아주 긴 이름을 가진 서클 부스입니다', 20, 8, center, 5);
		expect(label?.name?.lines).toHaveLength(1);
		expect(label?.name?.lines[0].text.endsWith('…')).toBe(true);
	});

	it('줄이고 남는 글자가 3자보다 적으면 이름을 그리지 않는다("대…" 대신 번호만)', () => {
		const label = layoutBoothLabel('B03', '대원미디어 그룹', 28.9, 29.4, center, 1.1);
		expect(label?.number.text).toBe('B03');
		expect(label?.name).toBeNull();
	});

	it('두 줄 나누기는 띄어쓰기·구분 기호에서 고르게', () => {
		expect(splitTwoLines('소녀전선 : 블루코버넌트')).toEqual(['소녀전선 :', '블루코버넌트']);
		expect(splitTwoLines('세가/아틀러스')).toEqual(['세가/', '아틀러스']);
		// 영어 한 단어는 가운데서 나누지 않는다(한 줄로 두고 …), 한글은 가운데서 나눌 수 있다.
		expect(splitTwoLines('hololive')).toBeNull();
		expect(splitTwoLines('대원미디어')).toEqual(['대원미', '디어']);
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

describe('긴 영어 단어는 중간 줄바꿈 대신 …', () => {
	const center: [number, number] = [0, 0];
	const texts = (label: ReturnType<typeof layoutBoothLabel>) =>
		label?.name?.lines.map((line) => line.text) ?? [];

	it("칸보다 넓은 영어 단어는 그 줄에서 …로 줄이고, 다음 단어는 다음 줄('Fictiona / l Studio' 대신)", () => {
		// 10m 부스, 배율 8 → 이름 칸 약 5.4em: 'Fictional'(9글자, 5.4em 넘음)은 한 줄에 다 안 들어간다.
		const lines = texts(layoutBoothLabel('B2', 'Fictionalization Studio', 10, 10, center, 8));
		expect(lines).toHaveLength(2);
		expect(lines[0].endsWith('…')).toBe(true);
		expect(lines[0].startsWith('Fiction')).toBe(true);
		expect(lines[1]).toBe('Studio');
	});

	it('영어 한 단어뿐이면 한 줄 …', () => {
		const lines = texts(layoutBoothLabel('B2', 'Supercalifragilistic', 10, 10, center, 8));
		expect(lines).toHaveLength(1);
		expect(lines[0].endsWith('…')).toBe(true);
	});

	it('여러 단어는 단어 앞에서 끊는다', () => {
		const lines = texts(layoutBoothLabel('B5', 'Mock Interactive Games', 10, 10, center, 8));
		for (const line of lines) expect(line.replace('…', '')).toMatch(/^[A-Za-z ]+$/);
		expect(lines[0]).toBe('Mock');
	});
});

describe('무대·구역 이름은 늘 박스 안', () => {
	const fits = (text: string, width: number, scale: number) => {
		const label = layoutZoneLabel(text, width, 4, scale)!;
		const widest = Math.max(...label.lines.map((line) => textEm(line)));
		return { label, inside: widest * label.size <= width * 0.9 + 1e-9 };
	};

	it('좁은 무대는 숨기지 않고 글자를 줄여 박스 안에 넣는다', () => {
		// 9m × 4m BLUE STAGE를 전체 보기(3px/m)로
		const { label, inside } = fits('BLUE STAGE', 9, 3);
		expect(label.lines.join(' ')).toBe('BLUE STAGE');
		expect(inside).toBe(true);
		expect(label.size * 3).toBeLessThan(zoneLabelPx(3));
	});

	it('넓으면 최대 크기에서 멈추고, 두 줄이 더 크게 들어가면 두 줄로', () => {
		const wide = layoutZoneLabel('RED STAGE', 36, 18, 10)!;
		expect(wide.lines).toEqual(['RED STAGE']);
		expect(wide.size * 10).toBeCloseTo(15);
		const tall = layoutZoneLabel('메인 무대 관객석', 5, 12, 10)!;
		expect(tall.lines).toEqual(['메인 무대', '관객석']);
	});

	it('이름이 없거나 크기가 0이면 null', () => {
		expect(layoutZoneLabel('  ', 10, 10, 3)).toBeNull();
		expect(layoutZoneLabel('A', 0, 10, 3)).toBeNull();
	});
});

describe('무대 색', () => {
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
});

describe('시설 아이콘과 범례', () => {
	it('API 시설 종류마다 아이콘(화장실 남·녀·공용 따로, 게이트와 출입구 따로)', () => {
		const icons = [
			'ENTRANCE',
			'GATE',
			'TOILET',
			'TOILET_MALE',
			'TOILET_FEMALE',
			'TOILET_UNISEX',
			'NURSING_ROOM',
			'LOCKER',
			'ESCALATOR',
			'ELEVATOR',
			'STAIRS',
			'INFO',
			'FIRST_AID',
			'EXIT'
		].map((kind) => facilityIcon(feature(kind, kind, null)));
		expect(icons).toEqual([
			'entrance',
			'gate',
			'toilet',
			'toiletMale',
			'toiletFemale',
			'toiletUnisex',
			'nursing',
			'storage',
			'escalator',
			'elevator',
			'stairs',
			'info',
			'firstAid',
			'exit'
		]);
		// 옛 응답: 기타 + 이름으로 수유실·보관소를 알아본다. 모르는 새 종류는 이름 있으면 '기타 시설'.
		expect(facilityIcon(feature('n', 'OTHER', '수유실'))).toBe('nursing');
		expect(facilityIcon(feature('l', 'OTHER', 'Cloakroom'))).toBe('storage');
		expect(facilityIcon(feature('p', 'PHOTO_SPOT', 'Photo'))).toBe('other');
		expect(facilityIcon(feature('o', 'OTHER', null))).toBeNull();
	});

	it('범례: 건물 시설 아이콘만, 지도에 있는 것만, 정해진 순서(무대·홀·선은 빠진다)', () => {
		const features = [
			feature('hall', 'HALL', '1홀'),
			feature('t', 'TOILET_FEMALE', '여자 화장실'),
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
		];
		expect(legendIcons(features)).toEqual(['entrance', 'toiletFemale', 'stairs']);
		// 무대 색을 받은 기타 도형(예: 무대 group의 OTHER)은 범례에서 뺀다.
		expect(legendIcons([feature('x', 'OTHER', 'Photo')], new Set(['x']))).toEqual([]);
	});
});

describe('무대 검색', () => {
	const features = [
		feature('red', 'STAGE', 'RED STAGE'),
		feature('seat', 'AREA', 'Stage seats'),
		feature('queue', 'AREA', 'Queue'),
		feature('nameless', 'STAGE', null),
		feature('area-null', 'AREA', null),
		feature('toilet', 'TOILET', 'Stage toilet')
	];

	it('무대·이름 있는 구역만, 무대가 구역보다 앞(들어만 있어도), 같은 종류면 시작이 같은 것이 앞', () => {
		expect(searchZones(features, 'stage', '무대').map((zone) => zone.id)).toEqual(['red', 'seat']);
		expect(searchZones(features, 're', '무대').map((zone) => zone.id)).toEqual(['red']);
		expect(searchZones(features, '무대', '무대').map((zone) => zone.id)).toEqual(['nameless']);
		expect(searchZones(features, ' ', '무대')).toEqual([]);
		expect(eventZones(features).map((zone) => zone.id)).toEqual([
			'red',
			'seat',
			'queue',
			'nameless'
		]);
	});
});

describe('층·로고·5A/5B홀 계약', () => {
	it('floors·floorKey·logoUrl을 정리하고, floorKey가 없으면 첫 층', () => {
		const map = demoVenueMap('READY', 'ko');
		const clean = sanitizeVenueMap({
			...map,
			floors: [...(map.floors ?? []), { key: '1F', name: { ko: '중복' } }, 'x'],
			booths: [
				{ ...map.booths[0], logoUrl: '', floorKey: '' },
				{ ...map.booths[1], logoUrl: 'https://example.com/a.png', floorKey: '2F' }
			]
		} as unknown as VenueMap);
		expect(clean.floors?.map((floor) => floor.key)).toEqual(['1F', '2F']);
		expect(clean.booths.map((item) => [item.logoUrl, item.floorKey])).toEqual([
			[null, null],
			['https://example.com/a.png', '2F']
		]);
		expect(onFloor({ floorKey: null }, '1F', '1F')).toBe(true);
		expect(onFloor({ floorKey: null }, '2F', '1F')).toBe(false);
		expect(onFloor({ floorKey: '2F' }, '2F', '1F')).toBe(true);
		// 층 정보가 없는 지도는 모두 한 층.
		expect(onFloor({ floorKey: '2F' }, null, null)).toBe(true);
	});

	it('옛 응답(floors·logoUrl 없음)은 빈 층·로고 없음', () => {
		const old = sanitizeVenueMap(apiExample.data as unknown as VenueMap);
		expect(old.floors).toEqual([]);
		expect(old.booths.every((item) => item.logoUrl === null && item.floorKey === null)).toBe(true);
	});

	it("5A·5B홀과 두 홀 걸침('Hall 4·5A')도 화면 언어로", () => {
		expect(localizeHallName('ko', 'Hall 5A')).toBe('5A홀');
		expect(localizeHallName('ja', 'Hall 5B')).toBe('5Bホール');
		expect(localizeHallName('en', '5A홀')).toBe('Hall 5A');
		expect(localizeHallName('ko', 'Hall 4·5A')).toBe('4·5A홀');
		expect(localizeHallName('ja', 'Hall 4·5A')).toBe('4・5Aホール');
	});

	it('가짜 지도: 층 2개, 2층 부스·시설이 있고 로고는 일부만', () => {
		const map = sanitizeVenueMap(demoVenueMap('READY', 'ko'));
		expect(map.floors?.map((floor) => floor.key)).toEqual(['1F', '2F']);
		expect(map.booths.some((item) => item.floorKey === '2F')).toBe(true);
		expect(map.features.some((item) => item.floorKey === '2F')).toBe(true);
		const logos = map.booths.filter((item) => item.logoUrl);
		expect(logos.length).toBeGreaterThan(0);
		expect(logos.length).toBeLessThan(map.booths.length);
	});
});
