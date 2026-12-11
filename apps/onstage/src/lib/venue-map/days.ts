// 날마다 다른 부스(2026-12-12 계약 추가: 부스 dayEntries) — 고른 날짜의 이름, 그날 참가 여부, 다른 날 이름 검색.
// 날짜는 모두 행사 현지 날짜 'YYYY-MM-DD'. dayEntries가 빈 부스는 어느 날이든 원래 name 그대로다.
import { dayKey, inclusiveAllDayEnd } from '$lib/dates';
import type { TimeRange } from '$lib/format';
import type { Locale } from '$lib/i18n';
import { normalizeText } from './search';
import type { VenueMapBooth, VenueMapDayEntry } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
/** 날짜 버튼이 끝없이 늘지 않게(상설 전시처럼 긴 행사) 두는 상한. */
const MAX_DAYS = 14;

/** 행사 기간에 든 현지 날짜들(오름차순). 시작을 모르면 빈 배열. 0시에 끝나면 그날은 넣지 않는다. */
export function eventDates(period: TimeRange): string[] {
	if (!period.startsAt) return [];
	const start = new Date(period.startsAt);
	const first = dayKey(start, period.timezone);
	const end = period.endsAt ? inclusiveAllDayEnd(new Date(period.endsAt)) : start;
	const last = dayKey(end, period.timezone);
	const dates = [first];
	// 날짜 글자만 하루씩 늘린다(UTC 0시로 계산하므로 서머타임과 상관없다).
	let time = Date.parse(first);
	while (dates[dates.length - 1] < last && dates.length < MAX_DAYS) {
		time += DAY_MS;
		dates.push(new Date(time).toISOString().slice(0, 10));
	}
	return dates;
}

/** 처음 고를 날짜 — 행사 현지 날짜로 오늘이 기간 안이면 오늘, 아니면 첫날. */
export function defaultDate(dates: readonly string[], now: Date, timeZone: string): string | null {
	const today = dayKey(now, timeZone);
	return dates.includes(today) ? today : (dates[0] ?? null);
}

/** 날마다 다른 부스가 하나라도 있는지 — 있을 때만 날짜 전환을 보인다. */
export function hasDayEntries(booths: readonly VenueMapBooth[]): boolean {
	return booths.some((booth) => Boolean(booth.dayEntries?.length));
}

/** 그날 참가하지 않는 부스인지(dayEntries가 있는데 그 날짜가 없다). */
export function isAbsent(booth: VenueMapBooth, date: string | null): boolean {
	if (date === null || !booth.dayEntries?.length) return false;
	return !booth.dayEntries.some((entry) => entry.date === date);
}

/**
 * 그날 이름으로 바꾼 부스. 참가하지 않는 날은 어느 부스인지 알 수 있게 원래 이름(없으면 다른 날 이름)을 둔다 —
 * 화면이 isAbsent로 흐리게 하고 '참가하지 않아요'를 붙인다.
 */
export function boothOnDate(booth: VenueMapBooth, date: string | null): VenueMapBooth {
	const entries = booth.dayEntries;
	if (date === null || !entries?.length) return booth;
	const entry = entries.find((item) => item.date === date);
	const name = entry
		? (entry.name ?? booth.name)
		: (booth.name ?? entries.find((item) => item.name)?.name ?? null);
	return { ...booth, name };
}

/**
 * 검색어가 고른 날의 이름이 아니라 다른 날 이름에만 맞을 때 그 날짜와 이름(화면이 어느 날인지 알려 준다).
 * booth는 boothOnDate를 거친 부스. 고른 날 이름에도 맞거나 번호로만 찾았으면 null.
 */
export function otherDayMatch(
	booth: VenueMapBooth,
	query: string,
	date: string | null
): VenueMapDayEntry | null {
	const text = normalizeText(query);
	if (!text || date === null || !booth.dayEntries?.length) return null;
	const matches = (name: string | null) => name !== null && normalizeText(name).includes(text);
	if (!isAbsent(booth, date) && matches(booth.name)) return null;
	return booth.dayEntries.find((entry) => entry.date !== date && matches(entry.name)) ?? null;
}

/** 날짜 버튼·안내의 짧은 날짜 — ko '12.12 토', ja '12.12 土', en 'Sat, Dec 12'. */
export function dayLabel(locale: Locale, date: string): string {
	const at = new Date(`${date}T00:00:00Z`);
	if (locale === 'en') {
		return new Intl.DateTimeFormat('en-US', {
			timeZone: 'UTC',
			weekday: 'short',
			month: 'short',
			day: 'numeric'
		}).format(at);
	}
	const weekday = new Intl.DateTimeFormat(locale === 'ja' ? 'ja-JP' : 'ko-KR', {
		timeZone: 'UTC',
		weekday: 'short'
	}).format(at);
	return `${at.getUTCMonth() + 1}.${at.getUTCDate()} ${weekday}`;
}
