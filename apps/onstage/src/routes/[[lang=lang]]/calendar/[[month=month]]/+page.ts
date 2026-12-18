import { loadEventList } from '$lib/event-list-load';
import { t } from '$lib/i18n';
import type { PageSeo } from '$lib/seo';
import type { PageLoad } from './$types';

// 행사 달력. 행사 일정 목록(/events)과 같은 조건·같은 API 요청이고, 달은 화면(+page.svelte)이 경로에서 읽어
// 받은 목록을 그 달 칸에 놓는다 — 그래서 이전 달·다음 달로 넘겨도 load가 다시 돌지 않는다(params.month를
// 추적하지 않는다). 공개 API는 목록을 나눠 주지 않고(페이지 없음) 조건에 맞는 행사를 모두 준다.
export const load: PageLoad = async (event) => {
	const { locale, isFiltered, ...data } = await loadEventList(event);
	// 달마다 주소가 생기므로 조건 없는 이번 달(/calendar)만 색인에 넣는다.
	const hasMonth = event.untrack(() => Boolean(event.params.month));
	const seo: PageSeo = { title: t(locale, 'calendar.title'), noindex: isFiltered || hasMonth };
	return { ...data, seo };
};
