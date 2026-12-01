/**
 * 상태 페이지 표시 형식 — 시각은 한국 시간으로 고정해 서버(SSR)와 브라우저가 같은 글자를 낸다
 * (보는 사람 시간대로 바꾸면 하이드레이션 때 글자가 바뀐다). 화면에 "한국 시간"을 함께 적는다.
 */
import { kstDay, recentDays } from 'status-core';
import { t, tv, type Locale } from '$lib/i18n';
import type { PublicIncident } from './types';

const TIME_ZONE = 'Asia/Seoul';
const LOCALE_TAG: Record<Locale, string> = { ko: 'ko-KR', ja: 'ja-JP', en: 'en-US' };

/** n분 전 (1분 안은 "방금") */
export function formatAgo(locale: Locale, at: number, now: number): string {
	const minutes = Math.max(0, Math.floor((now - at) / 60_000));
	if (minutes < 1) return t(locale, 'status.ago.now');
	if (minutes < 60) return tv(locale, 'status.ago.minutes', { n: minutes });
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return tv(locale, 'status.ago.hours', { n: hours });
	return tv(locale, 'status.ago.days', { n: Math.floor(hours / 24) });
}

export function formatDateTime(locale: Locale, at: number): string {
	return new Intl.DateTimeFormat(LOCALE_TAG[locale], {
		dateStyle: 'medium',
		timeStyle: 'short',
		timeZone: TIME_ZONE
	}).format(at);
}

/** 'YYYY-MM-DD'(한국 날짜) → "2026년 12월 2일" */
export function formatDay(locale: Locale, day: string, style: 'long' | 'medium' = 'long'): string {
	return new Intl.DateTimeFormat(LOCALE_TAG[locale], { dateStyle: style, timeZone: 'UTC' }).format(
		new Date(`${day}T00:00:00Z`)
	);
}

/** 분 → "1시간 5분", "42분" */
export function formatMinutes(locale: Locale, minutes: number): string {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	if (hours === 0) return tv(locale, 'status.duration.minutes', { n: rest });
	if (rest === 0) return tv(locale, 'status.duration.hours', { n: hours });
	return `${tv(locale, 'status.duration.hours', { n: hours })} ${tv(locale, 'status.duration.minutes', { n: rest })}`;
}

/**
 * 지난 장애를 날짜(한국 시간)로 묶는다: 최근 n일은 날마다(없으면 빈 목록), 그 전은 장애가 있던 날만.
 * 최신 날짜부터.
 */
export function groupPastIncidents(incidents: PublicIncident[], now: number, recent = 7) {
	const groups = new Map<string, PublicIncident[]>();
	for (const incident of incidents) {
		const day = kstDay(incident.startedAt);
		groups.set(day, [...(groups.get(day) ?? []), incident]);
	}
	const recentList = recentDays(now, recent).reverse();
	return {
		recent: recentList.map((day) => ({ day, incidents: groups.get(day) ?? [] })),
		older: [...groups.entries()]
			.filter(([day]) => !recentList.includes(day))
			.sort(([a], [b]) => (a < b ? 1 : -1))
			.map(([day, list]) => ({ day, incidents: list }))
	};
}
