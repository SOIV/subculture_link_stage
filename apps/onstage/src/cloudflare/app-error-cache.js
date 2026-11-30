// 앱 파일(/_app/…) 오류 응답의 캐시 헤더를 바로잡는다. vite.config.ts가 어댑터가 만든 Worker를 이것으로 감싼다.
//
// adapter-cloudflare가 만드는 _headers는 /_app/immutable/*에 "Cache-Control: public, immutable,
// max-age=31536000"을 붙이는데, 없는 파일의 404에도 그대로 붙는다(운영에서 확인, 2026-12-01). 배포가 퍼지는
// 동안 새 파일 주소를 먼저 받아 404가 나면 브라우저가 그 404를 1년 동안 다시 묻지 않고 쓴다 — 새 버전
// 화면이 앱 파일을 못 읽고, service worker 설치(cache.addAll)도 계속 실패한다.
// 있는 파일은 Cloudflare가 Worker를 거치지 않고 바로 내보내므로(1년 immutable 그대로) 여기에 오는 /_app/
// 응답은 없는 파일·오류뿐이다. 그 오류 응답만 저장하지 않게(no-store) 바꾼다.

/** 저장하지 않게 바꿀 경로. SvelteKit 앱 파일 경로(kit.appDir 기본값)다. */
export const APP_PATH_PREFIX = '/_app/';

/**
 * @param {Request} request
 * @param {Response} response
 * @returns {Response}
 */
export function withoutErrorCache(request, response) {
	if (response.status < 400) return response;
	if (!new URL(request.url).pathname.startsWith(APP_PATH_PREFIX)) return response;
	const fixed = new Response(response.body, response);
	fixed.headers.set('Cache-Control', 'no-store');
	fixed.headers.delete('CDN-Cache-Control');
	return fixed;
}
