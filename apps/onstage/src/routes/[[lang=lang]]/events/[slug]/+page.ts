import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { emptyList, getEvent, listEventSeries, listTagGroups, orFallback } from '$lib/api';
import { sortOrganizers } from '$lib/organizers';
import { metaDescription, type PageSeo } from '$lib/seo';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, parent, params, url }) => {
	const { locale } = await parent();

	// 태그·시리즈는 이름을 붙이는 데만 쓰므로, 못 받으면 slug를 그대로 보여주고 행사 본문은 막지 않는다.
	const [event, tagGroups, series] = await Promise.all([
		getEvent(fetch, params.slug, locale),
		orFallback(listTagGroups(fetch, locale), emptyList()),
		orFallback(listEventSeries(fetch, locale), emptyList())
	]);
	if (!event) error(404, '행사를 찾을 수 없습니다 / イベントが見つかりません / Event not found');

	// 주최 칸은 역할 묶음 순서(주최 → 주최사 → 공동 주최 → 주관 → 스폰서·후원)로 보여 준다.
	event.organizers = sortOrganizers(event.organizers);

	// 개발 서버에서만: ?mapDemo=…면 행사장 지도 칸을 가짜 상태로 보여 준다(지도 페이지와 같은 값,
	// $lib/venue-map/fixtures.ts). 운영 빌드에서는 이 분기가 빠진다.
	if (dev) {
		const { demoStatusFromParam } = await import('$lib/venue-map/fixtures');
		const demo = demoStatusFromParam(url.searchParams.get('mapDemo'));
		if (demo) event.venueMap = { status: demo, updatedAt: new Date(0).toISOString() };
	}

	// 행사 응답의 tags/eventSeries는 slug만 주므로(§public-event-shape.ts) 사람이 읽는
	// 이름은 각각 /v1/tags, /v1/event-series에서 만든 lookup으로 붙인다.
	const tagNames = new Map<string, string>();
	for (const group of tagGroups.items) {
		for (const tag of group.tags) tagNames.set(tag.slug, tag.name);
	}
	const seriesTitles = new Map(series.items.map((item) => [item.slug, item.title ?? item.slug]));

	const seo: PageSeo = {
		title: event.title ?? event.slug,
		description: event.summary ? metaDescription(event.summary) : undefined
	};

	return { event, tagNames, seriesTitles, seo };
};
