// 날마다 다른 부스(dayEntries) — 응답 다듬기, 행사 날짜, 고른 날짜의 이름, 다른 날 이름 검색.
import { describe, expect, it } from 'vitest';
import {
	boothOnDate,
	dayLabel,
	defaultDate,
	eventDates,
	hasDayEntries,
	isAbsent,
	otherDayMatch
} from './days';
import { demoVenueMap } from './fixtures';
import { searchBooths } from './search';
import { sanitizeVenueMap, type VenueMapBooth, type VenueMapDayEntry } from './types';

const SAT = '2026-12-12';
const SUN = '2026-12-13';
const period = {
	startsAt: '2026-12-12T02:00:00.000Z',
	endsAt: '2026-12-13T08:30:00.000Z',
	isAllDay: false,
	timezone: 'Asia/Seoul'
};

const booth = (
	number: string,
	name: string | null,
	dayEntries?: VenueMapDayEntry[]
): VenueMapBooth => ({
	id: `b-${number}`,
	number,
	name,
	area: null,
	url: null,
	shape: { type: 'rect', x: 0, y: 0, width: 2, height: 2 },
	dayEntries
});

const both = booth('A-1', '이틀 부스', []);
const differs = booth('A-2', null, [
	{ date: SAT, name: '토요 공방' },
	{ date: SUN, name: '일요 서점' }
]);
const satOnly = booth('A-3', '하루 찻집', [{ date: SAT, name: '하루 찻집' }]);
const onDate = (date: string | null) =>
	[both, differs, satOnly].map((item) => boothOnDate(item, date));

describe('dayEntries 다듬기', () => {
	const clean = (dayEntries: unknown) => {
		const map = demoVenueMap('READY', 'ko');
		return sanitizeVenueMap({
			...map,
			booths: [{ ...both, dayEntries } as VenueMapBooth]
		}).booths[0].dayEntries;
	};

	it('칸이 없거나 배열이 아니면 빈 배열(옛 응답)', () => {
		expect(clean(undefined)).toEqual([]);
		expect(clean(null)).toEqual([]);
		expect(clean('x')).toEqual([]);
	});

	it('틀린 날짜는 빼고 날짜 순서로, 빈 이름은 null', () => {
		expect(
			clean([
				{ date: SUN, name: ' ' },
				null,
				{ date: '12-12', name: 'x' },
				{ date: '2026-13-40', name: 'x' },
				{ date: SAT, name: '토요 공방' }
			])
		).toEqual([
			{ date: SAT, name: '토요 공방' },
			{ date: SUN, name: null }
		]);
	});
});

describe('행사 날짜', () => {
	it('행사 현지 날짜로 기간을 펼친다', () => {
		expect(eventDates(period)).toEqual([SAT, SUN]);
		expect(eventDates({ ...period, endsAt: null })).toEqual([SAT]);
		expect(eventDates({ ...period, startsAt: null })).toEqual([]);
	});

	it('종일 행사의 끝(다음 날 0시)은 넣지 않고, 달이 바뀌어도 이어진다', () => {
		expect(
			eventDates({
				startsAt: '2026-12-30T15:00:00.000Z',
				endsAt: '2027-01-01T15:00:00.000Z',
				isAllDay: true,
				timezone: 'Asia/Seoul'
			})
		).toEqual(['2026-12-31', '2027-01-01']);
	});

	it('처음 날짜는 현지 날짜로 오늘이 기간 안이면 오늘, 아니면 첫날', () => {
		const dates = [SAT, SUN];
		const at = (iso: string) => defaultDate(dates, new Date(iso), 'Asia/Seoul');
		expect(at('2026-12-12T14:59:00Z')).toBe(SAT);
		expect(at('2026-12-12T15:00:00Z')).toBe(SUN);
		expect(at('2026-12-01T00:00:00Z')).toBe(SAT);
		expect(at('2026-12-20T00:00:00Z')).toBe(SAT);
		expect(defaultDate([], new Date(), 'Asia/Seoul')).toBeNull();
	});

	it('날짜 표시는 화면 언어로', () => {
		expect(dayLabel('ko', SAT)).toBe('12.12 토');
		expect(dayLabel('ja', SUN)).toBe('12.13 日');
		expect(dayLabel('en', SAT)).toBe('Sat, Dec 12');
	});
});

describe('고른 날짜의 부스', () => {
	it('날마다 다른 부스가 있을 때만 날짜를 고른다', () => {
		expect(hasDayEntries([both, booth('A-9', '옛 응답')])).toBe(false);
		expect(hasDayEntries([both, satOnly])).toBe(true);
	});

	it('그날 이름으로 바꾸고, 같은 부스는 그대로 둔다', () => {
		expect(onDate(SAT).map((item) => item.name)).toEqual(['이틀 부스', '토요 공방', '하루 찻집']);
		expect(onDate(SUN).map((item) => item.name)).toEqual(['이틀 부스', '일요 서점', '하루 찻집']);
		expect(boothOnDate(both, SUN)).toBe(both);
		expect(boothOnDate(differs, null)).toBe(differs);
	});

	it('그 날짜가 없는 부스만 참가하지 않는 것으로 본다', () => {
		expect([both, differs, satOnly].map((item) => isAbsent(item, SUN))).toEqual([
			false,
			false,
			true
		]);
		expect(isAbsent(satOnly, SAT)).toBe(false);
		expect(isAbsent(satOnly, null)).toBe(false);
	});
});

describe('날짜별 이름 검색', () => {
	const find = (query: string, date: string) =>
		searchBooths(onDate(date), query).map((item) => [
			item.number,
			otherDayMatch(item, query, date)?.date ?? null
		]);

	it('고른 날 이름으로 찾으면 날짜를 따로 알리지 않는다', () => {
		expect(find('토요', SAT)).toEqual([['A-2', null]]);
	});

	it('다른 날에만 있는 동아리도 찾고 어느 날인지 알린다', () => {
		expect(find('일요서점', SAT)).toEqual([['A-2', SUN]]);
		expect(find('찻집', SUN)).toEqual([['A-3', SAT]]);
	});

	it('번호로 찾으면 고른 날 그대로', () => {
		expect(find('a2', SAT)).toEqual([['A-2', null]]);
	});

	it('고른 날 이름에 맞는 부스가 다른 날에만 맞는 부스보다 앞', () => {
		const later = booth('B-1', '주말 서점', []);
		expect(searchBooths([...onDate(SAT), later], '서점').map((item) => item.number)).toEqual([
			'B-1',
			'A-2'
		]);
	});
});
