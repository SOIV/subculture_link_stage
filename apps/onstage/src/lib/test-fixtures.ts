// 단위 테스트용 행사·일정 데이터를 만든다. 테스트에서만 쓴다.
import type {
	EventDetail,
	EventScheduleItem,
	EventSeriesEventRef,
	EventSeriesSummary,
	EventSummary,
	EventTranslation
} from './api';

export function schedule(overrides: Partial<EventScheduleItem> = {}): EventScheduleItem {
	return {
		type: 'TICKET_OPEN',
		title: null,
		audience: null,
		startsAt: null,
		endsAt: null,
		timezone: 'Asia/Seoul',
		isAllDay: false,
		status: 'SCHEDULED',
		...overrides
	};
}

export function eventSummary(overrides: Partial<EventSummary> = {}): EventSummary {
	return {
		id: 'event-1',
		slug: 'test-event',
		status: 'CONFIRMED',
		locale: 'ko',
		title: '테스트 행사',
		summary: null,
		translation: null,
		countryCode: 'KR',
		isOnline: false,
		startsAt: null,
		endsAt: null,
		isAllDay: false,
		venue: null,
		eventSeries: null,
		schedules: [],
		tags: [],
		officialUrl: 'https://example.com',
		...overrides
	};
}

export function eventDetail(overrides: Partial<EventDetail> = {}): EventDetail {
	return {
		...eventSummary(),
		venue: {
			id: 'v1',
			slug: 'coex',
			name: 'COEX',
			address: null,
			latitude: null,
			longitude: null,
			officialUrl: null
		},
		description: null,
		organizers: [],
		urls: [],
		ticket: { types: [], channels: [] },
		...overrides
	};
}

/** 번역 출처. 기본은 "자동 번역" 표시가 붙는 검수 전(REVIEW_REQUIRED) 상태다. */
export function translation(status = 'REVIEW_REQUIRED'): NonNullable<EventTranslation> {
	return { source: 'MACHINE', status, sourceLocale: 'ko' };
}

/**
 * 시리즈·장소에 번역 출처가 붙은 새 API 응답 모양(scls-platform 15921f1)의 행사 상세(ja).
 * venue.translation·eventSeries.title·eventSeries.translation이 새로 생긴 칸이다.
 */
export function translatedEventDetail(overrides: Partial<EventDetail> = {}): EventDetail {
	return eventDetail({
		locale: 'ja',
		title: 'ワンダーリベット 2026',
		translation: translation('GENERATED'),
		venue: {
			id: 'venue-1',
			slug: 'kintex',
			name: 'KINTEX(キンテックス)',
			translation: translation(),
			address: null,
			latitude: null,
			longitude: null,
			officialUrl: 'https://www.kintex.com/'
		},
		eventSeries: {
			id: 'series-1',
			slug: 'wonderlivet',
			title: 'ワンダーリベット',
			translation: translation()
		},
		...overrides
	});
}

export function seriesEventRef(overrides: Partial<EventSeriesEventRef> = {}): EventSeriesEventRef {
	return {
		id: 'event-1',
		slug: 'wonderlivet-2026',
		status: 'CONFIRMED',
		title: 'ワンダーリベット 2026',
		translation: translation(),
		countryCode: 'KR',
		isOnline: false,
		startsAt: null,
		endsAt: null,
		isAllDay: false,
		...overrides
	};
}

/** 새 API 응답 모양의 /v1/event-series 항목(ja). 시리즈·회차 모두 translation이 있다. */
export function seriesSummary(overrides: Partial<EventSeriesSummary> = {}): EventSeriesSummary {
	return {
		id: 'series-1',
		slug: 'wonderlivet',
		status: 'ACTIVE',
		locale: 'ja',
		title: 'ワンダーリベット',
		summary: null,
		translation: translation(),
		foundedYear: null,
		officialUrl: null,
		countryCodes: ['KR'],
		eventCount: 1,
		nextEvent: null,
		latestEvent: null,
		tags: [],
		...overrides
	};
}
