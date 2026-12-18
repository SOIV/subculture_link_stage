// 행사 달력(/calendar) 날짜 계산: 달 이동, 한 달 칸(주 단위), 행사의 날짜 범위, 주마다 가로 막대 배치.
// 날짜는 1970-01-01부터 센 일수(dates.ts의 dayNumber)로 다룬다. 행사의 날짜는 목록·상세와 같은 대표 기간
// (eventPeriod)을 그 행사 시간대의 날짜로 바꾼 것이다 — 카드의 기간 표기(formatCardPeriod)·종료 판정(hasEnded)과
// 같은 기준이라, 달력에서 12월 20~21일로 보이는 행사는 카드에도 12월 20~21일로 적혀 있다.
import type { EventSummary } from './api';
import { dayKey, dayNumber } from './dates';
import { eventPeriod, localeTag } from './format';
import type { Locale } from './i18n';
import { lastDayOf } from './schedule';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 달력의 "오늘"과 기본으로 여는 달을 정하는 시간대. 행사마다 시간대가 다르지만 달력 칸은 하나라 기준이
 * 하나 필요하다. 다루는 행사가 한국·일본(둘 다 UTC+9)이라 서울 시간으로 둔다 — 서버(UTC)와 브라우저 시간대가
 * 달라도 같은 칸이 오늘로 칠해진다.
 */
export const CALENDAR_TIME_ZONE = 'Asia/Seoul';

/** 한 주에 막대를 몇 줄까지 그리는지. 그보다 많은 날은 "+N"으로 알린다. */
export const MAX_LANES = 3;

export type Month = { year: number; month: number };

/** 'YYYY-MM'(주소의 달)을 읽는다. 형식이 틀리거나 없는 달이면 null. */
export function parseMonth(value: string | undefined | null): Month | null {
	const match = /^(\d{4})-(\d{2})$/.exec(value ?? '');
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]);
	if (year < 1970 || month < 1 || month > 12) return null;
	return { year, month };
}

export function monthKey({ year, month }: Month): string {
	return `${year}-${String(month).padStart(2, '0')}`;
}

/** n달 뒤(음수면 앞)의 달. 연도를 넘어가도 된다. */
export function addMonths({ year, month }: Month, n: number): Month {
	const index = year * 12 + (month - 1) + n;
	return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** 그 시간대에서 at이 속한 달. */
export function monthOf(at: Date, timeZone: string = CALENDAR_TIME_ZONE): Month {
	const [year, month] = dayKey(at, timeZone).split('-').map(Number);
	return { year, month };
}

/** 달력 기준 시간대의 오늘(일수). */
export function todayNumber(at: Date): number {
	return dayNumber(at, CALENDAR_TIME_ZONE);
}

/** 그 달 1일(일수). */
export function firstDayOf({ year, month }: Month): number {
	return Date.UTC(year, month - 1, 1) / DAY_MS;
}

/** 그 달 마지막 날(일수). */
export function lastDayOfMonth(month: Month): number {
	return firstDayOf(addMonths(month, 1)) - 1;
}

/** 요일(일요일 0 ~ 토요일 6). 1970-01-01은 목요일이다. */
export function weekdayOf(day: number): number {
	return (((day + 4) % 7) + 7) % 7;
}

/** 일수 → 'YYYY-MM-DD'. */
export function dayToKey(day: number): string {
	return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** 일수 → 그 날 0시(UTC)의 Date. 날짜 글자를 만들 때 timeZone: 'UTC'로 포맷한다. */
export function dayToDate(day: number): Date {
	return new Date(day * DAY_MS);
}

/**
 * 한 달을 덮는 주들. 주는 일요일에 시작하고(한국·일본 달력 관례), 각 주는 시작 일수다. 앞뒤 달의 날짜로
 * 첫 주와 마지막 주를 채운다(4~6주).
 */
export function monthWeeks(month: Month): number[] {
	const first = firstDayOf(month);
	const last = lastDayOfMonth(month);
	const weeks: number[] = [];
	for (let start = first - weekdayOf(first); start <= last; start += 7) weeks.push(start);
	return weeks;
}

export type DayRange = { start: number; end: number };

/**
 * 행사가 열리는 날짜 범위(행사 시간대 기준, 마지막 날 포함). 시작을 모르는 행사는 달력에 놓을 수 없어 null.
 * 종일 행사의 배타적 종료("마지막 날 다음 날 0시")는 마지막 날로 바꾼다(lastDayOf).
 */
export function eventDayRange(event: EventSummary): DayRange | null {
	const period = eventPeriod(event);
	if (!period.startsAt) return null;
	const start = dayNumber(new Date(period.startsAt), period.timezone);
	const end = lastDayOf(period) ?? start;
	return { start, end: Math.max(start, end) };
}

export type CalendarEvent = { event: EventSummary; range: DayRange };

/** 날짜가 있는 행사만 범위와 함께, 시작이 이른 순(같으면 긴 행사 먼저)으로 늘어놓는다. */
export function calendarEvents(events: EventSummary[]): CalendarEvent[] {
	const items: CalendarEvent[] = [];
	for (const event of events) {
		const range = eventDayRange(event);
		if (range) items.push({ event, range });
	}
	return items.sort(compareCalendarEvents);
}

function compareCalendarEvents(a: CalendarEvent, b: CalendarEvent): number {
	return (
		a.range.start - b.range.start ||
		b.range.end - a.range.end ||
		(a.event.startsAt ?? '').localeCompare(b.event.startsAt ?? '') ||
		a.event.slug.localeCompare(b.event.slug)
	);
}

function overlaps(range: DayRange, from: number, to: number): boolean {
	return range.start <= to && range.end >= from;
}

/** from~to(포함) 기간에 하루라도 열리는 행사. 순서는 calendarEvents 그대로. */
export function eventsBetween(items: CalendarEvent[], from: number, to: number): CalendarEvent[] {
	return items.filter((item) => overlaps(item.range, from, to));
}

/** 그 날 열리는 행사. */
export function eventsOnDay(items: CalendarEvent[], day: number): CalendarEvent[] {
	return eventsBetween(items, day, day);
}

/** 그 달에 하루라도 열리는 행사(전 달에 시작해 이번 달까지 이어지는 행사 포함). */
export function eventsInMonth(items: CalendarEvent[], month: Month): CalendarEvent[] {
	return eventsBetween(items, firstDayOf(month), lastDayOfMonth(month));
}

export type WeekSegment = {
	item: CalendarEvent;
	/** 그 주 안의 시작 칸(0 = 일요일)과 끝 칸(포함). */
	startCol: number;
	endCol: number;
	/** 지난주부터 이어지는지 / 다음 주로 이어지는지(막대 끝을 둥글게 할지). */
	continuesBefore: boolean;
	continuesAfter: boolean;
	/** 위에서부터의 줄 번호(0부터). */
	lane: number;
};

export type WeekLayout = {
	/** MAX_LANES 줄 안에 그리는 막대. */
	segments: WeekSegment[];
	/** 칸(요일)마다 막대로 그리지 못한 행사 수 — "+N". */
	hidden: number[];
	/** 칸마다 그 날 열리는 행사 수. */
	counts: number[];
};

/**
 * 한 주(weekStart부터 7일)의 막대 배치. 여러 날 행사는 주 안에서 한 막대로 이어 그리고, 주가 바뀌면 다음 주
 * 줄에서 다시 시작한다. 줄은 시작이 이른 행사(같으면 긴 행사)부터 비어 있는 가장 위 줄을 차지한다. 줄이
 * maxLanes를 넘는 행사는 막대 대신 그 날 칸의 "+N"에 센다.
 */
export function layoutWeek(
	items: CalendarEvent[],
	weekStart: number,
	maxLanes: number = MAX_LANES
): WeekLayout {
	const weekEnd = weekStart + 6;
	const laneEnds: number[] = [];
	const segments: WeekSegment[] = [];
	const hidden = Array<number>(7).fill(0);
	const counts = Array<number>(7).fill(0);

	for (const item of eventsBetween(items, weekStart, weekEnd)) {
		const startCol = Math.max(item.range.start, weekStart) - weekStart;
		const endCol = Math.min(item.range.end, weekEnd) - weekStart;
		for (let col = startCol; col <= endCol; col++) counts[col]++;

		let lane = laneEnds.findIndex((end) => end < startCol);
		if (lane === -1) lane = laneEnds.length;
		laneEnds[lane] = endCol;

		if (lane < maxLanes) {
			segments.push({
				item,
				startCol,
				endCol,
				continuesBefore: item.range.start < weekStart,
				continuesAfter: item.range.end > weekEnd,
				lane
			});
		} else {
			for (let col = startCol; col <= endCol; col++) hidden[col]++;
		}
	}
	return { segments, hidden, counts };
}

// 달력 칸의 날짜 글자. 일수는 그 날 0시(UTC)로 바꿔 timeZone: 'UTC'로 포맷한다 — 이미 현지 날짜라서 다시
// 시간대를 옮기면 안 된다.
function utcFormatter(locale: Locale, options: Intl.DateTimeFormatOptions) {
	return new Intl.DateTimeFormat(localeTag(locale), { timeZone: 'UTC', ...options });
}

/** "2026년 12월" 같은 달 제목. */
export function formatMonthTitle(locale: Locale, month: Month): string {
	return utcFormatter(locale, { year: 'numeric', month: 'long' }).format(
		dayToDate(firstDayOf(month))
	);
}

/** "12월 20일 (일)" 같은 날짜(연도 없이). */
export function formatDayLabel(locale: Locale, day: number): string {
	return utcFormatter(locale, { month: 'long', day: 'numeric', weekday: 'short' }).format(
		dayToDate(day)
	);
}

/** 일요일부터의 짧은 요일 이름 7개. */
export function weekdayNames(locale: Locale): string[] {
	const formatter = utcFormatter(locale, { weekday: 'short' });
	// 1970-01-04는 일요일이다.
	return Array.from({ length: 7 }, (_, i) => formatter.format(dayToDate(3 + i)));
}
