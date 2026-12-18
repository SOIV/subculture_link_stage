import { describe, expect, it } from 'vitest';
import {
	addMonths,
	calendarEvents,
	dayToKey,
	eventDayRange,
	eventsInMonth,
	eventsOnDay,
	firstDayOf,
	lastDayOfMonth,
	layoutWeek,
	monthKey,
	monthOf,
	monthWeeks,
	parseMonth,
	todayNumber,
	weekdayOf
} from './calendar';
import { dayNumber } from './dates';
import { eventSummary, schedule } from './test-fixtures';

/** 'YYYY-MM-DD' → 일수. */
const day = (key: string) => dayNumber(new Date(`${key}T00:00:00Z`), 'UTC');

/** KST 종일 행사(첫날~마지막 날 포함). 종료는 배타적("마지막 날 다음 날 0시 KST"). */
function allDayKst(slug: string, first: string, last: string, extra = {}) {
	const startsAt = new Date(`${first}T00:00:00+09:00`).toISOString();
	const endsAt = new Date(new Date(`${last}T00:00:00+09:00`).getTime() + 86_400_000).toISOString();
	return eventSummary({ id: slug, slug, startsAt, endsAt, isAllDay: true, ...extra });
}

describe('달 계산', () => {
	it('주소의 달(YYYY-MM)을 읽고, 틀린 값은 null', () => {
		expect(parseMonth('2026-12')).toEqual({ year: 2026, month: 12 });
		expect(parseMonth('2026-13')).toBeNull();
		expect(parseMonth('2026-00')).toBeNull();
		expect(parseMonth('2026-1')).toBeNull();
		expect(parseMonth(undefined)).toBeNull();
	});

	it('달을 더하고 빼면 연도를 넘어간다', () => {
		expect(monthKey(addMonths({ year: 2026, month: 12 }, 1))).toBe('2027-01');
		expect(monthKey(addMonths({ year: 2027, month: 1 }, -1))).toBe('2026-12');
		expect(monthKey(addMonths({ year: 2026, month: 3 }, -15))).toBe('2024-12');
	});

	it('달의 첫날·마지막 날(윤년 2월 포함)', () => {
		expect(dayToKey(firstDayOf({ year: 2026, month: 12 }))).toBe('2026-12-01');
		expect(dayToKey(lastDayOfMonth({ year: 2026, month: 12 }))).toBe('2026-12-31');
		expect(dayToKey(lastDayOfMonth({ year: 2028, month: 2 }))).toBe('2028-02-29');
		expect(dayToKey(lastDayOfMonth({ year: 2027, month: 2 }))).toBe('2027-02-28');
	});

	it('요일은 일요일 0 ~ 토요일 6', () => {
		expect(weekdayOf(day('2026-12-20'))).toBe(0); // 일요일
		expect(weekdayOf(day('2026-12-19'))).toBe(6); // 토요일
		expect(weekdayOf(day('1970-01-01'))).toBe(4); // 목요일
	});

	it('한 달 칸은 일요일에 시작하는 주들로, 앞뒤 달 날짜를 채운다', () => {
		// 2026-12-01은 화요일 → 첫 주는 11-29(일)부터, 12-31(목)이 든 주까지 5주.
		const weeks = monthWeeks({ year: 2026, month: 12 });
		expect(weeks.map(dayToKey)).toEqual([
			'2026-11-29',
			'2026-12-06',
			'2026-12-13',
			'2026-12-20',
			'2026-12-27'
		]);
		// 2026-02는 일요일에 시작해 토요일에 끝나 딱 4주.
		expect(monthWeeks({ year: 2026, month: 2 }).map(dayToKey)).toEqual([
			'2026-02-01',
			'2026-02-08',
			'2026-02-15',
			'2026-02-22'
		]);
		// 2026-08은 토요일에 시작해 6주가 필요하다.
		expect(monthWeeks({ year: 2026, month: 8 })).toHaveLength(6);
	});

	it('오늘과 기본 달은 서울 시간 기준 — UTC로는 전날이어도 한국 날짜를 쓴다', () => {
		const at = new Date('2026-12-31T15:30:00Z'); // KST 2027-01-01 00:30
		expect(dayToKey(todayNumber(at))).toBe('2027-01-01');
		expect(monthKey(monthOf(at))).toBe('2027-01');
	});
});

describe('행사의 날짜 범위(행사 현지 날짜)', () => {
	it('종일 행사는 배타적 종료를 마지막 날로 바꾼다', () => {
		const range = eventDayRange(allDayKst('cw', '2026-12-19', '2026-12-20'));
		expect(range && [dayToKey(range.start), dayToKey(range.end)]).toEqual([
			'2026-12-19',
			'2026-12-20'
		]);
	});

	it('하루짜리 종일 행사는 하루', () => {
		const range = eventDayRange(allDayKst('one', '2026-12-24', '2026-12-24'));
		expect(range && range.end - range.start).toBe(0);
	});

	it('시각이 있는 행사는 일정 시간대(JST)의 날짜 — UTC로는 전날 시작이어도 현지 날짜', () => {
		// JST 12-27 08:00 시작(UTC 12-26 23:00), JST 12-28 18:00 끝.
		const event = eventSummary({
			countryCode: 'JP',
			schedules: [
				schedule({
					type: 'EVENT_START',
					startsAt: '2026-12-26T23:00:00Z',
					endsAt: '2026-12-28T09:00:00Z',
					timezone: 'Asia/Tokyo'
				})
			]
		});
		const range = eventDayRange(event);
		expect(range && [dayToKey(range.start), dayToKey(range.end)]).toEqual([
			'2026-12-27',
			'2026-12-28'
		]);
	});

	it('종료를 모르면 시작일 하루, 시작을 모르면 달력에 놓지 않는다', () => {
		const noEnd = eventDayRange(
			eventSummary({ startsAt: '2026-12-05T01:00:00Z', endsAt: null, isAllDay: false })
		);
		expect(noEnd && [dayToKey(noEnd.start), dayToKey(noEnd.end)]).toEqual([
			'2026-12-05',
			'2026-12-05'
		]);
		expect(eventDayRange(eventSummary({ startsAt: null }))).toBeNull();
		expect(calendarEvents([eventSummary({ startsAt: null })])).toEqual([]);
	});
});

describe('달·날짜의 행사', () => {
	const items = calendarEvents([
		allDayKst('late', '2026-12-30', '2027-01-02'), // 달을 넘어가는 행사
		allDayKst('early', '2026-11-28', '2026-12-01'), // 전 달에 시작
		allDayKst('nov', '2026-11-10', '2026-11-11'),
		allDayKst('mid', '2026-12-19', '2026-12-20')
	]);

	it('그 달에 하루라도 열리는 행사(앞뒤 달로 이어지는 행사 포함), 시작 순', () => {
		expect(eventsInMonth(items, { year: 2026, month: 12 }).map((i) => i.event.slug)).toEqual([
			'early',
			'mid',
			'late'
		]);
		expect(eventsInMonth(items, { year: 2027, month: 1 }).map((i) => i.event.slug)).toEqual([
			'late'
		]);
	});

	it('그 날 열리는 행사는 첫날·가운데·마지막 날 모두 포함', () => {
		const on = (key: string) => eventsOnDay(items, day(key)).map((i) => i.event.slug);
		expect(on('2026-12-30')).toEqual(['late']);
		expect(on('2026-12-31')).toEqual(['late']);
		expect(on('2027-01-02')).toEqual(['late']);
		expect(on('2027-01-03')).toEqual([]);
		expect(on('2026-12-01')).toEqual(['early']);
		expect(on('2026-12-02')).toEqual([]);
	});
});

describe('주마다 막대 배치', () => {
	const week = day('2026-12-27'); // 일요일

	it('주를 넘는 행사는 이번 주 칸까지만, 앞뒤로 이어짐을 표시한다', () => {
		const items = calendarEvents([allDayKst('long', '2026-12-24', '2027-01-05')]);
		const [first] = layoutWeek(items, day('2026-12-20')).segments;
		expect(first).toMatchObject({ startCol: 4, endCol: 6, continuesBefore: false });
		expect(first.continuesAfter).toBe(true);

		const [middle] = layoutWeek(items, week).segments;
		expect(middle).toMatchObject({ startCol: 0, endCol: 6, continuesBefore: true });
		expect(middle.continuesAfter).toBe(true);

		const [last] = layoutWeek(items, day('2027-01-03')).segments;
		expect(last).toMatchObject({ startCol: 0, endCol: 2, continuesBefore: true });
		expect(last.continuesAfter).toBe(false);
	});

	it('겹치는 행사는 다른 줄, 안 겹치면 같은 줄을 다시 쓴다', () => {
		const items = calendarEvents([
			allDayKst('a', '2026-12-27', '2026-12-28'),
			allDayKst('b', '2026-12-28', '2026-12-29'),
			allDayKst('c', '2026-12-30', '2026-12-31')
		]);
		const lanes = Object.fromEntries(
			layoutWeek(items, week).segments.map((s) => [s.item.event.slug, s.lane])
		);
		expect(lanes).toEqual({ a: 0, b: 1, c: 0 });
	});

	it('같은 날 시작하면 긴 행사가 위 줄', () => {
		const items = calendarEvents([
			allDayKst('short', '2026-12-28', '2026-12-28'),
			allDayKst('long', '2026-12-28', '2026-12-31')
		]);
		const [top] = layoutWeek(items, week).segments;
		expect(top.item.event.slug).toBe('long');
		expect(top.lane).toBe(0);
	});

	it('줄이 모자라면 남는 행사는 그 날 칸의 +N으로 센다', () => {
		const items = calendarEvents(
			['a', 'b', 'c', 'd', 'e'].map((slug) => allDayKst(slug, '2026-12-29', '2026-12-29'))
		);
		const layout = layoutWeek(items, week, 3);
		expect(layout.segments).toHaveLength(3);
		expect(layout.hidden).toEqual([0, 0, 2, 0, 0, 0, 0]);
		expect(layout.counts).toEqual([0, 0, 5, 0, 0, 0, 0]);
	});

	it('여러 날 행사가 줄 밖으로 밀리면 걸친 날마다 +N에 들어간다', () => {
		const items = calendarEvents([
			allDayKst('a', '2026-12-27', '2027-01-02'),
			allDayKst('b', '2026-12-27', '2027-01-02'),
			allDayKst('c', '2026-12-29', '2026-12-30')
		]);
		const layout = layoutWeek(items, week, 2);
		expect(layout.segments.map((s) => s.item.event.slug)).toEqual(['a', 'b']);
		expect(layout.hidden).toEqual([0, 0, 1, 1, 0, 0, 0]);
	});
});
