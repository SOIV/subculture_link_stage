import { describe, expect, it } from 'vitest';
import type { TagGroup } from './api';
import { buildTagIndex, formatChips, hasTag } from './tags';
import { eventSummary } from './test-fixtures';

// 실제 /tags 응답처럼 하위 태그가 상위 태그보다 먼저 오기도 한다.
const group: TagGroup = {
	id: 'g1',
	slug: 'event-format',
	name: '행사 형식',
	tags: [
		{ id: 'p', slug: 'performance', name: '공연', parentTagId: null },
		{ id: 'p1', slug: 'solo-live', name: '단독 라이브', parentTagId: 'p' },
		{ id: 'e1', slug: 'doujin-creative-market', name: '동인·창작 마켓', parentTagId: 'e' },
		{ id: 'o', slug: 'online-broadcast', name: '온라인 방송', parentTagId: null },
		{ id: 'e', slug: 'exhibition', name: '전시', parentTagId: null },
		{ id: 'pop', slug: 'popup-store', name: '팝업스토어', parentTagId: null },
		{ id: 'p2', slug: 'joint-live', name: '합동 라이브', parentTagId: 'p' }
	]
};
const index = buildTagIndex([group]);

const agf = eventSummary({ id: 'agf', tags: ['exhibition', 'performance', 'joint-live'] });
const comiket = eventSummary({ id: 'comiket', tags: ['doujin-creative-market'] });
const live = eventSummary({ id: 'live', tags: ['performance', 'solo-live', 'offline'] });
const events = [agf, comiket, live];

describe('hasTag', () => {
	it('상위 태그를 고르면 하위 태그만 붙은 행사도 맞는다', () => {
		expect(hasTag(comiket.tags, index, 'exhibition')).toBe(true);
		expect(hasTag(comiket.tags, index, 'performance')).toBe(false);
	});

	it('여러 형식이 붙은 행사는 어느 형식으로도 맞는다', () => {
		expect(hasTag(agf.tags, index, 'exhibition')).toBe(true);
		expect(hasTag(agf.tags, index, 'performance')).toBe(true);
		expect(hasTag(agf.tags, index, 'joint-live')).toBe(true);
		expect(hasTag(agf.tags, index, 'solo-live')).toBe(false);
	});
});

describe('formatChips', () => {
	it('최상위 형식을 API 순서대로, 행사 수와 함께 준다(0개도 포함)', () => {
		const chips = formatChips(group, index, events, '');
		expect(chips.top.map((chip) => [chip.slug, chip.count])).toEqual([
			['performance', 2],
			['online-broadcast', 0],
			['exhibition', 2],
			['popup-store', 0]
		]);
		expect(chips.activeTop).toBeNull();
		expect(chips.children).toEqual([]);
	});

	it('상위 형식을 고르면 그 하위 형식 칩을 준다', () => {
		const chips = formatChips(group, index, events, 'performance');
		expect(chips.activeTop).toBe('performance');
		expect(chips.children.map((chip) => [chip.slug, chip.count])).toEqual([
			['solo-live', 1],
			['joint-live', 1]
		]);
	});

	it('하위 형식을 골라도 그 상위 형식의 하위 칩 줄을 그대로 보여준다', () => {
		const chips = formatChips(group, index, events, 'doujin-creative-market');
		expect(chips.activeTop).toBe('exhibition');
		expect(chips.children.map((chip) => chip.slug)).toEqual(['doujin-creative-market']);
	});

	it('하위 형식이 없는 형식이나 모르는 slug는 하위 칩이 없다', () => {
		expect(formatChips(group, index, events, 'popup-store').children).toEqual([]);
		expect(formatChips(group, index, events, 'nope').activeTop).toBeNull();
	});
});
