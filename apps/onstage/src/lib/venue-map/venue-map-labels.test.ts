import { describe, expect, it } from 'vitest';
import {
	isRowLabel,
	layoutMapLabel,
	layoutMapLabelAt,
	MAP_LABEL_MIN_PX,
	sameNameKey,
	zonesNamedByLabels
} from './labels';
import { sanitizeVenueMap, type VenueMap, type VenueMapFeature } from './types';

const base: VenueMap = {
	status: 'READY',
	expectedPublishOn: null,
	layout: null,
	newLayout: null,
	updatedAt: '2026-12-09T00:00:00Z',
	bounds: { x: 0, y: 0, width: 300, height: 200 },
	features: [],
	booths: []
};

const raw = (value: Record<string, unknown>) => value as unknown as VenueMapFeature;

describe('LABEL·description·writingMode 응답', () => {
	const map = sanitizeVenueMap({
		...base,
		features: [
			raw({
				id: 'zone-name-company',
				kind: 'LABEL',
				label: '기업 부스',
				description: null,
				group: null,
				colorHint: null,
				floorKey: null,
				source: 'EVENT',
				doors: null,
				writingMode: 'vertical',
				shape: { type: 'rect', x: 93.59, y: 125.07, width: 4.3, height: 26.03 }
			}),
			raw({
				id: 'row-ca-name',
				kind: 'LABEL',
				label: 'CA',
				writingMode: 'sideways',
				shape: { type: 'rect', x: 64.67, y: 87.37, width: 3.11, height: 2.39, rotation: 90 }
			}),
			raw({
				id: 'bad-label',
				kind: 'LABEL',
				label: '  ',
				shape: { type: 'rect', x: 0, y: 0, width: 1, height: 1 }
			}),
			raw({
				id: 'dessert-zone',
				kind: 'AREA',
				label: '서울디저트페어',
				description: '  서울디저트페어 팝업.  ',
				writingMode: 'vertical',
				shape: { type: 'rect', x: 230, y: 150, width: 40, height: 30 }
			}),
			raw({
				id: 'hall',
				kind: 'HALL',
				label: '2홀',
				description: 42,
				shape: { type: 'rect', x: 0, y: 0, width: 60, height: 170 }
			}),
			raw({
				id: 'new-kind',
				kind: 'SOMETHING_NEW',
				label: 'x',
				description: '',
				shape: { type: 'circle', cx: 1, cy: 1, r: 1 }
			})
		]
	});

	it('LABEL은 features에서 빠져 labels로 — 도형으로 그리거나 범례·검색에 들어가지 않는다', () => {
		expect(map.features.map((feature) => feature.id)).toEqual(['dessert-zone', 'hall', 'new-kind']);
		expect(map.labels?.map((label) => label.id)).toEqual(['zone-name-company', 'row-ca-name']);
	});

	it('writingMode는 LABEL에만, 모르는 값은 horizontal', () => {
		expect(map.labels?.[0].writingMode).toBe('vertical');
		expect(map.labels?.[1].writingMode).toBe('horizontal');
		expect(map.labels?.[1].shape.rotation).toBe(90);
		expect(map.features[0].writingMode).toBeNull();
	});

	it('description은 다듬은 글자, 빈 값·문자열이 아니면 null', () => {
		expect(map.features.map((feature) => feature.description)).toEqual([
			'서울디저트페어 팝업.',
			null,
			null
		]);
	});

	it('LABEL이 없는 옛 응답은 labels가 빈 배열', () => {
		expect(sanitizeVenueMap(base).labels).toEqual([]);
	});
});

describe('LABEL 글자 배치(배치도 에디터 label-text.ts와 같은 규칙)', () => {
	it('가로: 넓은 상자는 한 줄로 가장 크게', () => {
		const layout = layoutMapLabel('청년부스', 52.09, 17.96, 'horizontal')!;
		expect(layout).toMatchObject({ mode: 'horizontal', lines: ['청년부스'] });
		// 너비(4글자)와 높이 중 작은 쪽
		expect(layout.size).toBeCloseTo(Math.min((52.09 * 0.92) / 4, (17.96 * 0.92) / 1.15));
	});

	it('가로: 좁은 상자는 띄어쓰기에서만 줄을 나눈다', () => {
		const layout = layoutMapLabel('서울금손 페스티벌', 10.76, 7.78, 'horizontal')!;
		expect(layout).toMatchObject({ mode: 'horizontal', lines: ['서울금손', '페스티벌'] });
		const word = layoutMapLabel('아카데미존', 3, 20, 'horizontal')!;
		expect(word).toMatchObject({ lines: ['아카데미존'] });
	});

	it('세로: 글자를 위에서 아래로 세워 쌓고 띄어쓰기는 반 칸', () => {
		const layout = layoutMapLabel('기업 부스', 4.3, 26.03, 'vertical')!;
		if (layout.mode !== 'upright') throw new Error('upright');
		expect(layout.chars.map((char) => char.text)).toEqual(['기', '업', '부', '스']);
		expect(layout.size).toBeCloseTo(Math.min(4.3 * 0.92, (26.03 * 0.92) / 4.5));
		const [a, b, c] = layout.chars.map((char) => char.offset);
		expect(b - a).toBeCloseTo(layout.size);
		expect(c - b).toBeCloseTo(layout.size * 1.5);
	});

	it('글자가 없거나 상자가 0이면 null', () => {
		expect(layoutMapLabel(' ', 3, 3, 'horizontal')).toBeNull();
		expect(layoutMapLabel('CA', 0, 3, 'horizontal')).toBeNull();
	});

	it('줄 이름(CA·B1)은 로마자·숫자 1~4자', () => {
		expect(isRowLabel('CA')).toBe(true);
		expect(isRowLabel('B12')).toBe(true);
		expect(isRowLabel('기업부스')).toBe(false);
		expect(isRowLabel('Company')).toBe(false);
	});
});

describe('같은 이름이 두 번 보이지 않게', () => {
	const zone = (id: string, label: string, x: number, y: number): VenueMapFeature => ({
		id,
		kind: 'AREA',
		label,
		shape: { type: 'rect', x, y, width: 20, height: 30 }
	});
	const label = (id: string, text: string, x: number, y: number) => ({
		id,
		label: text,
		writingMode: 'horizontal' as const,
		floorKey: null,
		shape: { type: 'rect' as const, x, y, width: 4, height: 2 }
	});

	it('같은 이름(띄어쓰기·전각 무시)의 LABEL이 구역 안이나 5m 안에 붙어 있으면 구역 이름을 숨긴다', () => {
		const hidden = zonesNamedByLabels(
			[
				zone('company', '기업 부스', 0, 0),
				zone('dessert', '서울디저트페어', 100, 0),
				zone('beside', '야타이존', 200, 0)
			],
			// 기업부스는 안, 디저트는 아래 1.5m, 야타이존은 오른쪽 4.9m
			[
				label('l1', '기업부스', 5, 10),
				label('l2', '서울디저트페어', 105, 31.5),
				label('l3', '야타이존', 224.9, 10)
			]
		);
		expect([...hidden].sort()).toEqual(['beside', 'company', 'dessert']);
		expect(sameNameKey('ＣＡ  존')).toBe(sameNameKey('ca존'));
	});

	it('이름만 같고 멀리(5m 넘게) 있거나, 이름이 다르면 그대로 둔다', () => {
		const hidden = zonesNamedByLabels(
			[zone('company', '기업 부스', 0, 0), zone('youth', '청년 구역', 100, 0)],
			[label('far', '기업 부스', 25.1, 0), label('youth-label', '청년부스', 105, 5)]
		);
		expect(hidden.size).toBe(0);
	});
});

describe('화면에서 9px보다 작은 LABEL', () => {
	it('구역 이름은 숨기지 않고 9px로 키운다(가로·세로)', () => {
		// 아카데미존 11m × 4.19m를 첫 화면 배율(약 2.7px/m)로 — 그대로면 약 5.5px.
		const scale = 2.7;
		expect(layoutMapLabel('아카데미존', 11, 4.19, 'horizontal')!.size * scale).toBeLessThan(9);
		const wide = layoutMapLabelAt('아카데미존', 11, 4.19, 'horizontal', scale)!;
		expect(wide).toMatchObject({ mode: 'horizontal', lines: ['아카데미존'] });
		expect(wide.size * scale).toBeCloseTo(MAP_LABEL_MIN_PX);
		const tall = layoutMapLabelAt('기업 부스', 1, 6, 'vertical', scale)!;
		if (tall.mode !== 'upright') throw new Error('upright');
		expect(tall.size * scale).toBeCloseTo(MAP_LABEL_MIN_PX);
		const [a, b] = tall.chars.map((char) => char.offset);
		expect(b - a).toBeCloseTo(tall.size);
	});

	it('충분히 크면 그대로, 줄 이름(CA)은 작으면 숨긴다', () => {
		expect(layoutMapLabelAt('청년부스', 52.09, 17.96, 'horizontal', 3)).toEqual(
			layoutMapLabel('청년부스', 52.09, 17.96, 'horizontal')
		);
		expect(layoutMapLabelAt('CA', 3.11, 2.39, 'horizontal', 2.7)).toBeNull();
		expect(layoutMapLabelAt('CA', 3.11, 2.39, 'horizontal', 10)).not.toBeNull();
		expect(layoutMapLabelAt('아카데미존', 11, 4.19, 'horizontal', 0)).toBeNull();
	});
});

describe('LABEL 줄바꿈(\\n)', () => {
	it('세로: 줄마다 열, 첫 줄이 왼쪽 열, 열 사이 간격, 전체가 상자 안 가장 크게', () => {
		const layout = layoutMapLabel('트친\n만남의 광장', 6, 20, 'vertical')!;
		if (layout.mode !== 'upright') throw new Error('upright');
		const left = layout.chars.filter((char) => (char.dx ?? 0) < 0).map((char) => char.text);
		const right = layout.chars.filter((char) => (char.dx ?? 0) > 0).map((char) => char.text);
		expect(left).toEqual(['트', '친']);
		expect(right).toEqual(['만', '남', '의', '광', '장']);
		// 열 2개 + 간격 0.3em, 긴 열 5.5em(띄어쓰기 반 칸)
		expect(layout.size).toBeCloseTo(Math.min((6 * 0.92) / 2.3, (20 * 0.92) / 5.5));
		const dxs = [...new Set(layout.chars.map((char) => char.dx))];
		expect(dxs[1]! - dxs[0]!).toBeCloseTo(layout.size * 1.3);
		expect(dxs[0]! + dxs[1]!).toBeCloseTo(0);
	});

	it('가로: 줄바꿈 자리에서 위아래 줄', () => {
		const layout = layoutMapLabel('트친\n만남의 광장', 30, 10, 'horizontal')!;
		expect(layout).toMatchObject({ mode: 'horizontal', lines: ['트친', '만남의 광장'] });
	});

	it('9px보다 작으면 여러 열도 9px로 키운다', () => {
		const layout = layoutMapLabelAt('트친\n만남의 광장', 2, 6, 'vertical', 2.7)!;
		expect(layout.size * 2.7).toBeCloseTo(MAP_LABEL_MIN_PX);
		if (layout.mode !== 'upright') throw new Error('upright');
		expect(new Set(layout.chars.map((char) => char.dx)).size).toBe(2);
	});

	it('줄바꿈 없는 LABEL은 그대로(dx 없음)', () => {
		const layout = layoutMapLabel('기업 부스', 4.3, 26.03, 'vertical')!;
		if (layout.mode !== 'upright') throw new Error('upright');
		expect(layout.chars.every((char) => char.dx === undefined)).toBe(true);
	});

	it('같은 이름 비교에서 줄바꿈은 띄어쓰기처럼', () => {
		const hidden = zonesNamedByLabels(
			[
				{
					id: 'meetup-plaza',
					kind: 'AREA',
					label: '트친 만남의 광장',
					shape: { type: 'rect', x: 0, y: 0, width: 20, height: 10 }
				}
			],
			[
				{
					id: 'zone-name-meetup',
					label: '트친\n만남의 광장',
					writingMode: 'vertical',
					floorKey: null,
					shape: { type: 'rect', x: 2, y: 2, width: 4, height: 6 }
				}
			]
		);
		expect([...hidden]).toEqual(['meetup-plaza']);
	});
});
