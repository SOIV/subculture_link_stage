// 페이지마다 load가 공개 API를 몇 번, 어느 경로로 부르는지. 서버 렌더(SSR) 한 번이나 화면 안 이동 한 번에
// 드는 요청 수다(2026-11-23 리뷰 R10 — SSR 2~3회). 화면 이동 뒤 오프라인 저장용 HTML을 다시 받던 것을
// 지워서 화면 이동도 이 수만큼만 부른다(브라우저에서는 태그·시리즈 목록을 10분 재사용해 더 적다).
// 행사 목록·시리즈 상세는 전체 행사 목록으로 대신하던 배포 전 경로를 지운 뒤의 회귀 시험도 겸한다.
import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/static/public', () => ({ PUBLIC_API_BASE_URL: 'https://api.test/v1' }));

const { load: loadHome } = await import('./+page');
const { load: loadEvents } = await import('./events/+page');
const { load: loadCalendar } = await import('./calendar/[[month=month]]/+page');
const { load: loadEvent } = await import('./events/[slug]/+page');
const { load: loadVenueMap } = await import('./events/[slug]/map/+page');
const { load: loadList } = await import('./series/+page');
const { load: loadDetail } = await import('./series/[slug]/+page');

type Route = (path: string) => { status: number; body: unknown } | 'network-error';

/** 부른 경로를 적어 두는 가짜 fetch. */
function fakeApi(route: Route) {
	const calls: string[] = [];
	const fetchFn = (async (input: URL) => {
		calls.push(input.pathname);
		const result = route(input.pathname);
		if (result === 'network-error') throw new TypeError('Failed to fetch');
		return new Response(JSON.stringify(result.body), {
			status: result.status,
			headers: { 'content-type': 'application/json' }
		});
	}) as unknown as typeof fetch;
	return { calls, fetchFn };
}

const ok = (data: unknown) => ({ status: 200, body: { success: true, data } });
const list = (items: unknown[] = []) => ok({ count: items.length, items });

// load에는 fetch·parent·params·url(과 달력의 untrack)만 쓴다.
function event(fetchFn: typeof fetch, params: Record<string, string> = {}, path = '/') {
	return {
		fetch: fetchFn,
		parent: async () => ({ locale: 'ko' }),
		params,
		url: new URL(path, 'https://onstage.test'),
		untrack: <T>(fn: () => T) => fn()
	} as never;
}

describe('메인·행사 일정 목록·행사 상세 load', () => {
	it('메인은 행사 목록·태그 2회', async () => {
		const { calls, fetchFn } = fakeApi(() => list());
		await loadHome(event(fetchFn));
		expect(calls.sort()).toEqual(['/v1/events', '/v1/tags']);
	});

	it('행사 일정 목록은 행사 목록·태그 2회', async () => {
		const { calls, fetchFn } = fakeApi(() => list());
		await loadEvents(event(fetchFn, {}, '/events?country=JP'));
		expect(calls.sort()).toEqual(['/v1/events', '/v1/tags']);
	});

	it('행사 달력은 목록과 같은 조건으로 행사 목록·태그 2회 — 행사 목록 요청 주소가 목록 화면과 같다', async () => {
		// 요청 주소 전체를 적어 두는 가짜 fetch(오프라인 저장본을 같이 쓰려면 주소가 같아야 한다).
		function recorder() {
			const urls: string[] = [];
			const fetchFn = (async (input: URL) => {
				urls.push(input.href);
				return new Response(JSON.stringify(list().body), {
					status: 200,
					headers: { 'content-type': 'application/json' }
				});
			}) as unknown as typeof fetch;
			return { urls, fetchFn };
		}
		const fromList = recorder();
		await loadEvents(event(fromList.fetchFn, {}, '/events?country=JP'));
		const fromCalendar = recorder();
		const data = (await loadCalendar(
			event(fromCalendar.fetchFn, { month: '2026-12' }, '/calendar/2026-12?country=JP')
		)) as { filters: { country: string }; seo: { noindex: boolean } };

		expect(fromCalendar.urls.sort()).toEqual(fromList.urls.sort());
		expect(fromCalendar.urls.find((href) => href.includes('/v1/events'))).toContain('country=JP');
		expect(data.filters.country).toBe('JP');
		// 달마다 생기는 주소와 조건을 건 주소는 색인하지 않는다.
		expect(data.seo.noindex).toBe(true);
	});

	it('조건 없는 이번 달 달력(/calendar)만 색인한다', async () => {
		const { fetchFn } = fakeApi(() => list());
		const data = (await loadCalendar(event(fetchFn, {}, '/calendar'))) as {
			seo: { noindex: boolean };
		};
		expect(data.seo.noindex).toBe(false);
	});

	it('행사 상세는 행사·태그·시리즈 목록 3회', async () => {
		const { calls, fetchFn } = fakeApi((path) =>
			path === '/v1/events/agf-2026'
				? ok({ slug: 'agf-2026', schedules: [], organizers: [] })
				: list()
		);
		await loadEvent(event(fetchFn, { slug: 'agf-2026' }));
		expect(calls.sort()).toEqual(['/v1/event-series', '/v1/events/agf-2026', '/v1/tags']);
	});
});

describe('행사장 지도 load', () => {
	const detail = ok({ slug: 'agf-2026', title: 'AGF 2026', schedules: [], venue: null });
	const map = ok({
		status: 'READY',
		expectedPublishOn: null,
		layout: { url: 'https://example.com/map', publishedOn: '2026-11-20', imageUrl: null },
		newLayout: null,
		updatedAt: '2026-11-28T09:00:00.000Z',
		bounds: { x: 0, y: 0, width: 10, height: 10 },
		features: [],
		booths: [
			{
				id: 'b1',
				number: 'A-1',
				name: null,
				area: null,
				url: null,
				shape: { type: 'rect', x: 0, y: 0, width: 2, height: 2 }
			}
		]
	});

	it('행사·지도 두 번만 부른다', async () => {
		const { calls, fetchFn } = fakeApi((path) =>
			path === '/v1/events/agf-2026' ? detail : path.endsWith('/venue-map') ? map : list()
		);
		const data = (await loadVenueMap(event(fetchFn, { slug: 'agf-2026' }))) as Record<
			string,
			unknown
		>;
		expect(calls.sort()).toEqual(['/v1/events/agf-2026', '/v1/events/agf-2026/venue-map']);
		expect(data.mapFailed).toBe(false);
		expect((data.map as { booths: unknown[] }).booths).toHaveLength(1);
	});

	it('지도 기록이 없으면 404', async () => {
		const { fetchFn } = fakeApi((path) =>
			path.endsWith('/venue-map')
				? { status: 404, body: { success: false, error: 'VENUE_MAP_NOT_FOUND' } }
				: detail
		);
		await expect(loadVenueMap(event(fetchFn, { slug: 'agf-2026' }))).rejects.toMatchObject({
			status: 404
		});
	});

	it('지도만 못 받으면(통신 실패) 페이지는 열고 다시 시도 안내를 띄운다', async () => {
		const { fetchFn } = fakeApi((path) => (path.endsWith('/venue-map') ? 'network-error' : detail));
		const data = (await loadVenueMap(event(fetchFn, { slug: 'agf-2026' }))) as Record<
			string,
			unknown
		>;
		expect(data).toMatchObject({ map: null, mapFailed: true });
	});
});

describe('행사 목록 load', () => {
	it('시리즈 목록과 태그만 부른다(전체 행사 목록을 받지 않는다)', async () => {
		const { calls, fetchFn } = fakeApi((path) =>
			path === '/v1/event-series' ? list([{ id: 's1', slug: 'agf' }]) : list()
		);
		const data = (await loadList(event(fetchFn))) as Record<string, unknown>;
		expect(calls.sort()).toEqual(['/v1/event-series', '/v1/tags']);
		expect(data).not.toHaveProperty('events');
	});
});

describe('시리즈 상세 load', () => {
	it('시리즈 상세·회차·태그 세 번을 동시에 부른다', async () => {
		const { calls, fetchFn } = fakeApi((path) => {
			if (path === '/v1/event-series/agf') return ok({ id: 's1', slug: 'agf', title: 'AGF' });
			return list();
		});
		const data = (await loadDetail(event(fetchFn, { slug: 'agf' }))) as Record<string, unknown>;
		expect(calls.sort()).toEqual([
			'/v1/event-series/agf',
			'/v1/event-series/agf/events',
			'/v1/tags'
		]);
		expect(data.editions).toEqual([]);
	});

	it('없는 시리즈는 404', async () => {
		const { fetchFn } = fakeApi((path) =>
			path.startsWith('/v1/event-series/')
				? { status: 404, body: { success: false, error: 'EVENT_SERIES_NOT_FOUND' } }
				: list()
		);
		await expect(loadDetail(event(fetchFn, { slug: 'nope' }))).rejects.toMatchObject({
			status: 404
		});
	});

	it('통신 실패는 오류로 드러나고 /v1/events로 대신하지 않는다', async () => {
		const { calls, fetchFn } = fakeApi((path) =>
			path.startsWith('/v1/event-series/') ? 'network-error' : list()
		);
		await expect(loadDetail(event(fetchFn, { slug: 'agf' }))).rejects.toMatchObject({
			code: 'NETWORK_ERROR'
		});
		expect(calls).not.toContain('/v1/events');
		expect(calls).not.toContain('/v1/event-series');
	});
});

describe('행사 일정 목록 load의 행사 형식 조건', () => {
	const groups = [
		{
			id: 'g1',
			slug: 'event-format',
			name: '행사 형식',
			tags: [{ id: 'p', slug: 'performance', name: '공연', parentTagId: null }]
		},
		{
			id: 'g2',
			slug: 'ticketing',
			name: '티켓 방식',
			tags: [{ id: 't', slug: 'paid', name: '유료', parentTagId: null }]
		}
	];

	it('행사 형식은 API에 보내지 않고 조건에만 남긴다(화면에서 거른다)', async () => {
		const urls: URL[] = [];
		const fetchFn = (async (input: URL) => {
			urls.push(input);
			const data = input.pathname === '/v1/tags' ? groups : [];
			return new Response(
				JSON.stringify({ success: true, data: { count: data.length, items: data } }),
				{ status: 200, headers: { 'content-type': 'application/json' } }
			);
		}) as unknown as typeof fetch;
		const data = (await loadEvents(
			event(fetchFn, {}, '/events?event-format=performance&ticketing=paid')
		)) as { filters: { groups: Record<string, string> } };
		const eventsUrl = urls.find((url) => url.pathname === '/v1/events');
		expect(eventsUrl?.searchParams.get('tags')).toBe('paid');
		expect(data.filters.groups).toEqual({ 'event-format': 'performance', ticketing: 'paid' });
	});
});
