import { loadEventList } from '$lib/event-list-load';
import { t } from '$lib/i18n';
import type { PageSeo } from '$lib/seo';
import type { PageLoad } from './$types';

// 검색·필터 조건 읽기와 API 호출은 행사 달력(/calendar)과 같이 쓴다($lib/event-list-load.ts).
export const load: PageLoad = async (event) => {
	const { locale, isFiltered, ...data } = await loadEventList(event);
	const seo: PageSeo = { title: t(locale, 'nav.events'), noindex: isFiltered };
	return { ...data, seo };
};
