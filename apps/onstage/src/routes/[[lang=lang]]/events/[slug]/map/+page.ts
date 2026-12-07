import { dev } from '$app/environment';
import { error } from '@sveltejs/kit';
import { getEvent, getEventVenueMap } from '$lib/api';
import { metaDescription, type PageSeo } from '$lib/seo';
import { tv } from '$lib/i18n';
import { sanitizeVenueMap, type VenueMap } from '$lib/venue-map/types';
import type { MapPreviewInfo } from '$lib/venue-map/preview';
import type { PageLoad } from './$types';

// 행사장 지도 페이지. 행사(제목·장소 이름)와 지도 두 번 부른다. 둘 다 공개 API GET이라 service worker가
// 저장해 두고, 한 번 연 지도는 통신이 끊겨도 다시 열린다(src/service-worker.ts).
export const load: PageLoad = async ({ fetch, parent, params, url }) => {
	const { locale } = await parent();

	// 개발 서버에서만: ?mapDemo=not-published|drawing|ready|updating 이면 API 대신 가짜 지도를 쓴다
	// ($lib/venue-map/fixtures.ts). ?mapDemo=outside는 홀 바깥(로비·통로·야외)과 1~3층이 있는 가짜 지도
	// ($lib/venue-map/fixtures-outside.ts). 운영 빌드에서는 dev가 false라 이 분기와 가짜 데이터가 통째로 빠진다.
	// 개발 서버에서만: ?mapPreview=<에디터 미리보기 주소>(localhost 계열만)면 배치도 에디터(scls-platform
	// apps/map-editor)가 낸 지도를 쓴다($lib/venue-map/preview.ts). 받지 못하면(404 포함) 실패 화면 + 구석의
	// 개발용 안내. 운영 빌드에서는 import.meta.env.DEV가 false라 이 분기와 preview.ts가 통째로 빠진다.
	const devData: { mapPreview?: MapPreviewInfo } = {};
	const loadMap = async (): Promise<VenueMap | null> => {
		if (import.meta.env.DEV) {
			const preview = await import('$lib/venue-map/preview');
			const source = preview.previewUrlFromParam(url.searchParams.get(preview.MAP_PREVIEW_PARAM));
			if (source) {
				const info: MapPreviewInfo = { source: source.href, error: null };
				devData.mapPreview = info;
				try {
					return await preview.fetchPreviewVenueMap(fetch, source, locale);
				} catch (cause) {
					info.error = preview.previewErrorMessage(cause);
					throw cause;
				}
			}
		}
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

	// devData는 운영 빌드에서 늘 빈 객체라, 미리보기 칸 이름도 산출물에 남지 않는다.
	return { event, map: mapResult.map, mapFailed: mapResult.failed, seo, ...devData };
};
