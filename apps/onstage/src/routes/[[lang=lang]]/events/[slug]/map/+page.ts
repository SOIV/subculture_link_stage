import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { getEvent, getEventVenueMap } from '$lib/api';
import { metaDescription, type PageSeo } from '$lib/seo';
import { tv } from '$lib/i18n';
import { sanitizeVenueMap, type VenueMap } from '$lib/venue-map/types';
import type { PageLoad } from './$types';

// 행사장 지도 페이지. 행사(제목·장소 이름)와 지도 두 번 부른다. 둘 다 공개 API GET이라 service worker가
// 저장해 두고, 한 번 연 지도는 통신이 끊겨도 다시 열린다(src/service-worker.ts).
export const load: PageLoad = async ({ fetch, parent, params, url }) => {
	const { locale } = await parent();

	// 개발 서버에서만: ?mapDemo=not-published|drawing|ready|updating 이면 API 대신 가짜 지도를 쓴다
	// ($lib/venue-map/fixtures.ts). ?mapDemo=outside는 홀 바깥(로비·통로·야외)과 1~3층이 있는 가짜 지도
	// ($lib/venue-map/fixtures-outside.ts). 운영 빌드에서는 dev가 false라 이 분기와 가짜 데이터가 통째로 빠진다.
	const loadMap = async (): Promise<VenueMap | null> => {
		if (dev) {
			if (url.searchParams.get('mapDemo') === 'outside') {
				const { demoOutsideVenueMap } = await import('$lib/venue-map/fixtures-outside');
				return sanitizeVenueMap(demoOutsideVenueMap(locale));
			}
			const { demoStatusFromParam, demoVenueMap } = await import('$lib/venue-map/fixtures');
			const demo = demoStatusFromParam(url.searchParams.get('mapDemo'));
			if (demo) return demoVenueMap(demo, locale);
		}
		return getEventVenueMap(fetch, params.slug, locale);
	};

	// 지도를 못 받아도(API 장애) 행사 제목과 다시 시도 안내는 보여 준다.
	const [event, mapResult] = await Promise.all([
		getEvent(fetch, params.slug, locale),
		loadMap().then(
			(map) => ({ map, failed: false }),
			(cause) => {
				console.warn('[scls] 행사장 지도를 받지 못했습니다', cause);
				return { map: null, failed: true };
			}
		)
	]);
	if (!event) error(404, '행사를 찾을 수 없습니다 / イベントが見つかりません / Event not found');
	if (!mapResult.map && !mapResult.failed) {
		error(404, '행사장 지도가 없습니다 / 会場マップがありません / Venue map not found');
	}

	const title = event.title ?? event.slug;
	const seo: PageSeo = {
		title: tv(locale, 'venueMap.pageTitle', { title }),
		description: metaDescription(tv(locale, 'venueMap.metaDescription', { title }))
	};

	return { event, map: mapResult.map, mapFailed: mapResult.failed, seo };
};
