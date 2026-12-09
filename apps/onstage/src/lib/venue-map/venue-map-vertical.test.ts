import { describe, expect, it } from 'vitest';
import {
	layoutVerticalZoneLabel,
	layoutZoneLabel,
	VERTICAL_MIN_RATIO,
	verticalMode,
	zoneLabelPx
} from './labels';

describe('좁고 긴 구역 이름은 세로로', () => {
	it('세로로 긴 좁은 구역의 한글·일본어 이름은 글자를 세워 위에서 아래로', () => {
		// 3m × 20m 먹거리존을 3px/m(전체 보기)로 — 가로로는 두 줄로 쪼개지던 것.
		const label = layoutVerticalZoneLabel('타치노미존', 3, 20, 3)!;
		expect(label.mode).toBe('upright');
		if (label.mode !== 'upright') return;
		expect(label.chars.map((char) => char.text).join('')).toBe('타치노미존');
		// 위에서 아래로, 가운데를 기준으로 고르게.
		const offsets = label.chars.map((char) => char.offset);
		expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
		expect(offsets[0] + offsets.at(-1)!).toBeCloseTo(0);
		// 가로보다 크게, 최대 크기는 넘지 않게.
		expect(label.size).toBeGreaterThan(layoutZoneLabel('타치노미존', 3, 20, 3)!.size);
		expect(label.size * 3).toBeLessThanOrEqual(zoneLabelPx(3) + 1e-9);
		// 높이 안에 든다(가운데 ± 높이의 85% 절반).
		expect(offsets.at(-1)! + label.size / 2).toBeLessThanOrEqual(20 * 0.85 * 0.5 + 1e-9);
	});

	it('일본어 장음·괄호는 세로쓰기처럼 90° 돌린다', () => {
		const label = layoutVerticalZoneLabel('フードコーナー', 2, 30, 4)!;
		expect(label.mode).toBe('upright');
		if (label.mode !== 'upright') return;
		expect(label.chars.filter((char) => char.rotate).map((char) => char.text)).toEqual([
			'ー',
			'ー',
			'ー'
		]);
	});

	it('띄어쓰기는 반 칸 틈으로 두고 그리지 않는다', () => {
		const label = layoutVerticalZoneLabel('본부 석', 2, 20, 3)!;
		if (label.mode !== 'upright') throw new Error('upright');
		expect(label.chars.map((char) => char.text)).toEqual(['본', '부', '석']);
		const [a, b, c] = label.chars.map((char) => char.offset);
		expect(b - a).toBeCloseTo(label.size);
		expect(c - b).toBeCloseTo(label.size * 1.5);
	});

	it('영문·숫자 단어는 줄째 90° 돌린다, 짧은 로마자(A구역·2F)는 세운다', () => {
		expect(verticalMode('Food Zone')).toBe('rotated');
		expect(verticalMode('Staff 2026')).toBe('rotated');
		expect(verticalMode('A구역')).toBe('upright');
		expect(verticalMode('2F 본부석')).toBe('upright');
		const label = layoutVerticalZoneLabel('Tachinomi Zone', 3, 30, 3)!;
		expect(label).toMatchObject({ mode: 'rotated', text: 'Tachinomi Zone' });
	});

	it('세로로 길지 않으면 세로로 쓰지 않는다(가로 규칙 그대로)', () => {
		const width = 4;
		expect(
			layoutVerticalZoneLabel('먹거리존', width, width * VERTICAL_MIN_RATIO - 0.01, 3)
		).toBeNull();
		expect(layoutVerticalZoneLabel('먹거리존', 20, 4, 3)).toBeNull();
	});

	it('가로 한 줄로 제 크기에 들어가면 세로로 쓰지 않는다', () => {
		// 15m × 40m, 3px/m에서 '본부석'(3em)은 한 줄로 12px 그대로 들어간다.
		expect(layoutVerticalZoneLabel('본부석', 15, 40, 3)).toBeNull();
	});

	it('세로로 써도 가로보다 작아지면 기존 가로 규칙(줄이거나 두 줄)', () => {
		// 높이가 너비의 1.5배를 겨우 넘고 이름이 길면 세로로 더 작아진다.
		expect(layoutVerticalZoneLabel('메인 무대 관객석 대기 줄', 6, 9.5, 3)).toBeNull();
	});

	it('이름이 없거나 크기가 0이면 null', () => {
		expect(layoutVerticalZoneLabel(' ', 2, 20, 3)).toBeNull();
		expect(layoutVerticalZoneLabel('본부석', 0, 20, 3)).toBeNull();
		expect(layoutVerticalZoneLabel('본부석', 2, 20, 0)).toBeNull();
	});
});

describe('가로 두 줄과 세로가 같은 크기일 때', () => {
	it('띄어쓰기에서 나뉜 두 줄(디저트 / 덕후존)은 가로로 둔다', () => {
		// 20.5m × 31.4m, 2.5px/m — 두 줄 모두 제 크기로 들어간다.
		expect(layoutZoneLabel('디저트 덕후존', 20.5, 31.4, 2.5)!.lines).toHaveLength(2);
		expect(layoutVerticalZoneLabel('디저트 덕후존', 20.5, 31.4, 2.5)).toBeNull();
	});

	it('낱말 한가운데서 나뉘면(먹거 / 리존) 같은 크기여도 세로로', () => {
		// 9m × 40m, 2.5px/m — '먹거리존' 한 줄(4em × 4.4m)은 안 들어가고 두 줄은 제 크기.
		expect(layoutZoneLabel('먹거리존', 9, 40, 2.5)!.lines).toEqual(['먹거', '리존']);
		expect(layoutVerticalZoneLabel('먹거리존', 9, 40, 2.5)?.mode).toBe('upright');
	});
});
