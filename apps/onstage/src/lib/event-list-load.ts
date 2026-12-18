// 행사 일정 목록(/events)과 행사 달력(/calendar)이 같이 쓰는 load 본문. 두 화면은 같은 검색·필터 조건
// (URL 쿼리, $lib/filters.ts)으로 같은 공개 API(/v1/events)를 부른다 — 조건이 같으면 요청 주소도 같아서
// 오프라인 저장본도 함께 쓴다. 이 함수는 url.search만 읽는다(경로는 읽지 않는다): 달력의 달은 경로
// (/calendar/2026-12)에 있어서 달을 넘겨도 load가 다시 돌지 않는다.
import { emptyList, listEvents, listTagGroups, orFallback, ScLsApiError } from '$lib/api';
import type { ListFilters } from '$lib/filters';
import type { Locale } from '$lib/i18n';
import { EVENT_FORMAT_GROUP } from '$lib/tags';

// 태그 그룹이 아닌 조건 이름. 이 밖의 이름은 태그 그룹 slug일 수 있다.
const FIXED_PARAMS = ['q', 'country', 'from', 'to', 'ended'];

/** 날짜 입력값(YYYY-MM-DD)이 실제로 있는 날짜인지. */
function isValidDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

type EventListLoadEvent = {
	fetch: typeof fetch;
	parent: () => Promise<{ locale: Locale }>;
	url: URL;
};

export async function loadEventList({ fetch, parent, url }: EventListLoadEvent) {
	const { locale } = await parent();

	// 비어 있는 값은 "조건 없음"으로 본다(?q=&country= 처럼 빈 칸이 실려 와도 문제없게).
	const param = (name: string) => url.searchParams.get(name)?.trim() ?? '';

	// 날짜 칸에 이상한 값이 들어오면(주소를 직접 고친 경우 등) API 오류로 화면 전체를 막지 않고
	// 그 조건만 빼고 찾은 뒤, 그 칸에 안내를 붙인다(FilterBar).
	const invalidFields = (['from', 'to'] as const).filter(
		(name) => param(name) && !isValidDate(param(name))
	);
	const dateParam = (name: 'from' | 'to') => (invalidFields.includes(name) ? '' : param(name));

	// 태그 그룹 slug와 같은 이름의 조건이 그룹별 선택값이다. 그룹 목록이 있어야 어떤 이름이 태그 조건인지
	// 알 수 있다. 태그 조건이 없을 수 있는 주소(그룹이 아닌 조건만 있음)는 그룹 목록과 행사 목록을 동시에
	// 받고, 그룹 목록을 못 받아도 행사는 보여준다. 태그 조건이 있을 수 있으면 그룹 목록을 먼저 받는다.
	const maybeTagged = [...url.searchParams.keys()].some(
		(name) => !FIXED_PARAMS.includes(name) && param(name)
	);
	const tagGroupsPromise = maybeTagged
		? listTagGroups(fetch, locale)
		: orFallback(listTagGroups(fetch, locale), emptyList());

	const groups: Record<string, string> = {};
	if (maybeTagged) {
		for (const group of (await tagGroupsPromise).items) {
			const value = param(group.slug);
			if (value && group.tags.some((tag) => tag.slug === value)) groups[group.slug] = value;
		}
	}

	const filters: ListFilters = {
		q: param('q'),
		country: param('country'),
		from: dateParam('from'),
		to: dateParam('to'),
		groups,
		showEnded: param('ended') === '1'
	};

	// 조건이 잘못돼 API가 거절하면(400·422) 오류 화면 대신 빈 결과와 "조건을 확인해 달라"는 안내를 보여준다.
	let invalidQuery = false;
	const eventsPromise = listEvents(fetch, {
		locale,
		q: filters.q || undefined,
		country: filters.country || undefined,
		from: filters.from || undefined,
		to: filters.to || undefined,
		// 서로 다른 그룹에서 고른 태그는 API가 "모두 만족"으로 처리한다. 행사 형식은 API에 보내지 않고
		// 화면에서 거른다(+page.svelte) — 형식 칩마다 행사 수를 보여주려면 형식으로 거르기 전 목록이 필요하고,
		// 형식만 바꿀 때 API 주소가 그대로라 오프라인 저장본으로도 형식을 바꿔 볼 수 있다.
		tags:
			Object.entries(groups)
				.filter(([group]) => group !== EVENT_FORMAT_GROUP)
				.map(([, tag]) => tag)
				.join(',') || undefined
	}).catch((error: unknown) => {
		if (error instanceof ScLsApiError && error.isClientInput) {
			invalidQuery = true;
			return emptyList<never>();
		}
		throw error;
	});

	// 끝난 행사를 숨기는 것(?ended=1이 아니면)은 화면(+page.svelte)에서 한다. 날짜가 바뀌면 다시
	// 계산해야 하는데, load는 다시 돌지 않기 때문이다.
	const [events, tagGroups] = await Promise.all([eventsPromise, tagGroupsPromise]);

	// 검색어·필터를 건 결과 페이지는 조합이 무한히 많아 색인에 넣지 않는다(조건 없는 목록만 색인).
	const isFiltered = Boolean(
		filters.q ||
		filters.country ||
		filters.from ||
		filters.to ||
		filters.showEnded ||
		invalidFields.length > 0 ||
		Object.keys(groups).length > 0
	);

	return { locale, events, tagGroups, filters, invalidFields, invalidQuery, isFiltered };
}
