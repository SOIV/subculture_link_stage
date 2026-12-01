/**
 * 시간 단위 — 기록은 1분 단위, 하루 요약은 한국 시간(UTC+9, 서머타임 없음) 날짜로 묶는다.
 * 실행 환경의 시간대와 상관없이 같은 값을 낸다(테스트는 UTC로 돈다).
 */
export const MINUTE_MS = 60_000;
export const DAY_MS = 24 * 60 * MINUTE_MS;
const KST_OFFSET_MS = 9 * 60 * MINUTE_MS;

/** 1분 기록의 키 */
export function minuteOf(ms: number): number {
	return Math.floor(ms / MINUTE_MS);
}

/** 한국 시간 날짜 `YYYY-MM-DD` */
export function kstDay(ms: number): string {
	return new Date(ms + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** 한국 시간 날짜의 0시 (ms) */
export function kstDayStart(day: string): number {
	return Date.parse(`${day}T00:00:00.000Z`) - KST_OFFSET_MS;
}

/** `now`가 속한 날을 마지막으로 하는 n일 (오래된 날부터) */
export function recentDays(now: number, n: number): string[] {
	const today = kstDayStart(kstDay(now));
	return Array.from({ length: n }, (_, i) => kstDay(today - (n - 1 - i) * DAY_MS));
}
