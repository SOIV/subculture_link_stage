/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
/// <reference types="@sveltejs/kit" />

// 오프라인 보기용 service worker. SvelteKit이 이 파일을 /service-worker.js로 빌드하고 자동으로 등록한다.
// 목표는 "한 번 본 페이지와 목록을 통신이 끊겨도 다시 볼 수 있게"까지다(사람이 몰려 통신이 불안한 행사장).
// 웹 푸시 알림은 서버 작업이 필요해 여기 넣지 않았다(docs/devlog/future-feature-discussions.md#record-4).
//
// - 앱 파일(_app/immutable/…)과 static 파일: 설치할 때 미리 받아 두고 캐시에서 바로 꺼낸다.
// - 페이지(HTML)와 공개 API 응답: 네트워크 먼저. 받으면 캐시에 넣고, 못 받거나 늦으면 캐시를 보여준다.
//   서버에서 그린 HTML에는 API 응답이 함께 실려 오므로, 새로고침한 페이지도 HTML 캐시만으로 다시 그려진다.
//   화면 안에서 이동할 때는 브라우저가 API를 직접 부르므로 API 응답을 받는 길에 담아 둔다. 서버에서 그린
//   페이지의 API 응답은 앱이 HTML에서 꺼내 넘겨준다(store-api — 네트워크 요청 없음).
// - 저장된 HTML이 없는 주소를 오프라인에서 열면 앱 껍데기(/app-shell, 설치 때 받아 둠)를 준다. 앱이 그
//   주소의 화면을 API 저장본으로 그린다. 예전에는 화면 이동마다 같은 페이지 HTML을 다시 받아 저장해서
//   서버가 API를 한 번 더 불렀다(2026-11-23 리뷰 R10).
//   저장본을 보여줄 때는 앱에 알려서 "저장본·마지막 확인 시각"을 띄운다(src/lib/pwa.svelte.ts).
// - 새 버전은 설치를 마치면 바로 넘겨받는다(skipWaiting — 새 창·새로 고침에서 곧바로 새 버전이 뜬다. 안내
//   배너는 없다, 2026-12-21 오너 결정). 이미 열린 탭은 지난 버전의 앱 파일로 돌고 있고 서버에는 새 버전
//   파일만 있으므로, 바로 앞 버전 하나의 앱 파일 캐시는 남겨 그 탭이 아직 받지 않은 화면 파일을 거기서
//   꺼내 준다($lib/sw/versions.ts). 열린 탭은 다음 화면 이동 때 한 번 전체를 새로 고친다($lib/pwa.svelte.ts).
// - API 저장본은 버전과 상관없이 하나로 둔다. 새 버전으로 넘어가도 오프라인 보기(앱 껍데기 + API 저장본)가
//   그대로 된다. 페이지(HTML) 저장본은 그 버전의 앱 파일을 가리키므로 버전별로 두고 넘어갈 때 지운다.
// - 캐시 이름은 scls-onstage-로 시작한다. 정리할 때 이 앱이 만든 캐시만 지운다(같은 주소의 다른 앱 보호).
// - 캐시 저장이 실패해도(저장 공간 부족 등) 네트워크 응답은 그대로 돌려준다(src/lib/sw/cache.ts).
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { build, files, version } from '$service-worker';
import { isStatusPath } from '$lib/status/constants';
import {
	ASSET_CACHE_PREFIX,
	CACHE_PREFIX,
	cachesToDelete,
	legacyApiCache,
	nextVersionHistory,
	previousAssetCache
} from '$lib/sw/versions';
import {
	cacheFirst,
	markHtmlAsSaved,
	matchCache,
	networkFirst,
	openCache,
	storeApiEntries,
	type NetworkFirstResult
} from '$lib/sw/cache';

const sw = self as unknown as ServiceWorkerGlobalScope;

// version은 빌드 때 한 번 만든 앱 버전(YYMMDD.채널.순번 — $lib/version.ts, vite.config.ts).
const ASSET_CACHE = `${ASSET_CACHE_PREFIX}${version}`;
const PAGE_CACHE = `${CACHE_PREFIX}pages-${version}`;
// API 저장본과 글꼴은 앱 버전과 상관없어 배포해도 그대로 둔다. 개수만 제한한다.
const API_CACHE = `${CACHE_PREFIX}api`;
const FONT_CACHE = `${CACHE_PREFIX}fonts`;
const CURRENT = [ASSET_CACHE, PAGE_CACHE, API_CACHE, FONT_CACHE];
// 활성화된 버전 기록(오래된 것부터 — $lib/sw/versions.ts). 앞 버전 앱 파일 캐시를 고를 때 쓴다.
const META_CACHE = `${CACHE_PREFIX}meta`;
const VERSION_HISTORY_KEY = '/__scls-sw/versions';

// 오래 쌓이지 않게 개수를 제한한다(오래된 것부터 지운다).
const MAX_PAGES = 60;
const MAX_API = 150;
const MAX_FONTS = 30;
// 앱이 넘겨주는 API 응답 하나의 최대 길이(글자 수). 이보다 크면 담지 않는다(저장 공간 보호).
const MAX_STORED_BODY = 2_000_000;
// 오프라인용 앱 껍데기(src/routes/app-shell). 앱 파일과 같은 캐시에 버전별로 둔다.
const SHELL_PATH = '/app-shell';
// 캐시가 있을 때 네트워크를 기다리는 최대 시간. 느린 행사장 통신에서는 이만큼 기다린 뒤 저장본을 보여준다.
const NETWORK_TIMEOUT_MS = 4000;
// 페이지·API 저장본을 보여주는 최대 기간. 일정·예매 정보는 바뀌므로 이보다 오래된 저장본은 지운다.
const MAX_SAVED_AGE_MS = 14 * 24 * 60 * 60 * 1000;
// 서버가 HTML 응답에 붙이는 앱 버전(src/hooks.server.ts). 다른 버전의 HTML은 이 버전 캐시에 담지 않는다.
const VERSION_HEADER = 'x-scls-version';

const PRECACHE = [...build, ...files];
const PRECACHE_SET = new Set(PRECACHE);
const API_BASE = new URL(PUBLIC_API_BASE_URL);
const API_PATH = API_BASE.pathname.replace(/\/$/, '');

sw.addEventListener('install', (event) => {
	// 앱 파일을 모두 받으면 바로 넘겨받는다(skipWaiting). 받다가 실패하면 설치가 실패해 지난 버전이 그대로 맡는다.
	// 앱 껍데기는 받지 못해도 설치는 마친다(다음 페이지 이동 때 다시 받는다).
	// 앱 파일은 브라우저 HTTP 캐시를 그대로 믿지 않고 서버에 한 번 확인한다(no-cache — 바뀌지 않았으면 304라
	// 가볍다). 예전 배포가 없는 파일 404에도 1년 immutable 캐시를 붙여(src/cloudflare/app-error-cache.js) 그
	// 404를 기억한 브라우저는 설치가 계속 실패했다. 404·오류 응답은 addAll이 거절해 저장되지 않는다.
	event.waitUntil(
		caches
			.open(ASSET_CACHE)
			.then((cache) =>
				Promise.all([
					cache.addAll(PRECACHE.map((path) => new Request(path, { cache: 'no-cache' }))),
					storeShell()
				])
			)
			.then(() => sw.skipWaiting())
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const keys = await caches.keys();
			const history = nextVersionHistory(await readVersionHistory(), version);
			const previous = previousAssetCache(keys, history, version);
			await moveLegacyApiCache(keys);
			for (const key of cachesToDelete(keys, [
				...CURRENT,
				META_CACHE,
				...(previous ? [previous] : [])
			])) {
				await caches.delete(key);
			}
			await writeVersionHistory(history);
			// 지금 열린 페이지도 바로 맡는다. 처음 설치면 앱이 이때 그 페이지를 저장해 달라고 알리고, 새 버전이면
			// 지난 버전 탭이 이 worker의 버전을 물어 다음 화면 이동 때 새로 고친다($lib/pwa.svelte.ts).
			await sw.clients.claim();
		})()
	);
});

async function readVersionHistory(): Promise<unknown[]> {
	try {
		const response = await matchCache(
			await openCache(caches, META_CACHE),
			new Request(VERSION_HISTORY_KEY)
		);
		const value: unknown = response ? await response.json() : [];
		return Array.isArray(value) ? value : [];
	} catch {
		return [];
	}
}

async function writeVersionHistory(history: string[]) {
	try {
		const cache = await openCache(caches, META_CACHE);
		await cache?.put(
			new Request(VERSION_HISTORY_KEY),
			new Response(JSON.stringify(history), { headers: { 'Content-Type': 'application/json' } })
		);
	} catch {
		// 기록이 없으면 다음에는 가장 나중에 만든 앱 파일 캐시를 앞 버전으로 본다.
	}
}

/** 버전별로 두던 API 저장본(이 규칙 전)을 버전과 상관없는 저장본으로 옮긴다(한 번만, 비어 있을 때). */
async function moveLegacyApiCache(keys: readonly string[]) {
	const legacy = legacyApiCache(keys);
	if (!legacy) return;
	try {
		const target = await caches.open(API_CACHE);
		if ((await target.keys()).length > 0) return;
		const source = await caches.open(legacy);
		for (const request of await source.keys()) {
			const response = await source.match(request);
			if (response) await target.put(request, response);
		}
	} catch {
		// 옮기지 못하면 다시 저장될 때까지 저장본 없이 지낸다.
	}
}

/**
 * 지난 버전의 앱 파일(이 버전 목록에 없는 /_app/immutable/…). 새 버전으로 넘어가기 전에 열린 탭이 아직 받지
 * 않은 화면 파일을 찾는다. 남겨 둔 앞 버전 캐시에 있으면 꺼내 주고, 없으면 서버에 묻는다.
 */
async function previousVersionAsset(request: Request): Promise<Response> {
	try {
		for (const key of (await caches.keys()).reverse()) {
			if (!key.startsWith(ASSET_CACHE_PREFIX) || key === ASSET_CACHE) continue;
			const hit = await matchCache(await openCache(caches, key), request);
			if (hit) return hit;
		}
	} catch {
		// 캐시를 못 읽으면 서버에 묻는다.
	}
	return fetch(request);
}

// 앱(src/lib/pwa.svelte.ts)이 보내는 요청:
// - get-version: 이 worker의 앱 버전. 지난 버전 탭이 자기 버전과 다르면 다음 화면 이동 때 새로 고친다.
// - store-api: 서버에서 그린 페이지의 HTML에 실려 온 API 응답들. 처음 방문한 페이지처럼 HTML 요청이
//   이 worker를 거치지 않았어도, 이것만으로 그 페이지를 오프라인에서 다시 그릴 수 있다.
sw.addEventListener('message', (event) => {
	const data: unknown = event.data;
	if (typeof data !== 'object' || data === null) return;
	const type = (data as { type?: unknown }).type;
	if (type === 'get-version') {
		event.source?.postMessage({ type: 'sw-version', version });
		return;
	}
	if (type !== 'store-api') return;
	const entries = (data as { entries?: unknown }).entries;
	event.waitUntil(
		openCache(caches, API_CACHE).then((cache) =>
			storeApiEntries({
				cache,
				entries,
				isApiUrl,
				savedAt: Date.now(),
				maxEntries: MAX_API,
				maxBodyLength: MAX_STORED_BODY
			})
		)
	);
});

/** 공개 API(GET) 주소인지. 캘린더 구독 파일(.ics)은 캘린더 앱이 받는 것이라 담지 않는다. */
function isApiUrl(url: URL): boolean {
	return (
		url.origin === API_BASE.origin &&
		url.pathname.startsWith(API_PATH + '/') &&
		!url.pathname.endsWith('.ics')
	);
}

/** 이 버전의 앱이 그린 HTML인지. 버전 표시가 없으면(개발 서버 등) 이 버전으로 본다. */
function isOwnVersion(response: Response): boolean {
	const responseVersion = response.headers.get(VERSION_HEADER);
	if (!responseVersion || responseVersion === version) return true;
	// 서버에는 이미 새 버전이 올라가 있다 — 새 worker를 받아 오게 한다(받으면 바로 넘겨받는다).
	sw.registration.update().catch(() => {});
	return false;
}

function isStorablePage(response: Response): boolean {
	return (
		response.ok &&
		response.type !== 'opaque' &&
		Boolean(response.headers.get('content-type')?.includes('text/html')) &&
		isOwnVersion(response)
	);
}

const shellRequest = () => new Request(SHELL_PATH, { headers: { accept: 'text/html' } });

/** 앱 껍데기를 받아 둔다. 이 버전이 그린 것만 담는다. */
async function storeShell() {
	try {
		const response = await fetch(shellRequest());
		if (!isStorablePage(response)) return;
		const cache = await openCache(caches, ASSET_CACHE);
		await cache?.put(shellRequest(), response);
	} catch {
		// 오프라인이거나 저장 공간이 모자라면 다음 기회에 받는다.
	}
}

async function cachedShell(): Promise<Response | undefined> {
	return matchCache(await openCache(caches, ASSET_CACHE), shellRequest(), { ignoreVary: true });
}

sw.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	const waitUntil = (promise: Promise<unknown>) => event.waitUntil(promise);

	if (url.origin === sw.location.origin) {
		// 서비스 상태(/status, /status/admin, /api/status/…)는 저장하지 않는다 — 지난 상태를 지금 상태처럼
		// 보여 주면 안 된다. 오프라인이면 화면 이동만 오프라인 안내로 받는다.
		if (isStatusPath(url.pathname)) {
			if (request.mode === 'navigate') {
				event.respondWith(fetch(request).catch(() => offlinePage(url)));
			}
			return;
		}
		if (PRECACHE_SET.has(url.pathname)) {
			event.respondWith(
				openCache(caches, ASSET_CACHE).then((cache) =>
					cacheFirst({ request, cache, fetch, waitUntil, maxEntries: Number.MAX_SAFE_INTEGER })
				)
			);
			return;
		}
		if (url.pathname.startsWith('/_app/immutable/')) {
			event.respondWith(previousVersionAsset(request));
			return;
		}
		if (request.mode === 'navigate' || request.headers.get('accept')?.includes('text/html')) {
			event.respondWith(
				respondNetworkFirst(event, PAGE_CACHE, MAX_PAGES, isStorablePage).then(async (result) => {
					if (result?.fromCache) {
						// 저장본 HTML이면 <html>에 저장 시각을 적어 앱이 안내를 띄우게 한다.
						return markHtmlAsSaved(result.response.clone(), result.savedAt).catch(
							() => result.response
						);
					}
					if (result && result.response.status < 500) {
						// 설치 때 껍데기를 못 받았으면 지금 받아 둔다.
						event.waitUntil(cachedShell().then((shell) => shell ?? storeShell()));
						return result.response;
					}
					// 저장된 HTML이 없고 서버도 응답하지 않는다(오프라인·서버 오류). 앱 껍데기가 있으면
					// 앱이 이 주소를 API 저장본으로 그린다.
					const shell = await cachedShell();
					if (shell) return shell;
					return result ? result.response : offlinePage(url);
				})
			);
			return;
		}
		// 매니페스트와 SvelteKit 페이지 데이터(지금은 서버 load가 없어 쓰이지 않지만 생기면)도 마지막으로
		// 받은 것을 보관한다. 그 밖의 요청(개발 서버 파일 등)은 건드리지 않는다.
		if (!url.pathname.endsWith('/manifest.webmanifest') && !url.pathname.endsWith('/__data.json')) {
			return;
		}
		event.respondWith(
			respondNetworkFirst(event, PAGE_CACHE, MAX_PAGES).then((result) =>
				result ? notifyIfSaved(event, result) : Response.error()
			)
		);
		return;
	}

	// 공개 API(GET만).
	if (isApiUrl(url)) {
		event.respondWith(
			respondNetworkFirst(event, API_CACHE, MAX_API).then((result) =>
				result ? notifyIfSaved(event, result) : Response.error()
			)
		);
		return;
	}

	// 제목용 글꼴(Google Fonts). 바뀔 일이 거의 없어 저장본을 먼저 쓰고 뒤에서 새로 받는다.
	// 글꼴 CSS는 crossorigin 없는 <link>로 받아 opaque 응답이라 그것도 담는다.
	if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
		event.respondWith(
			openCache(caches, FONT_CACHE).then((cache) =>
				cacheFirst({
					request,
					cache,
					fetch,
					waitUntil,
					maxEntries: MAX_FONTS,
					revalidate: true,
					shouldStore: (response) => response.ok || response.type === 'opaque'
				})
			)
		);
	}
});

async function respondNetworkFirst(
	event: FetchEvent,
	cacheName: string,
	maxEntries: number,
	shouldStore?: (response: Response) => boolean
): Promise<NetworkFirstResult | undefined> {
	return networkFirst({
		request: event.request,
		cache: await openCache(caches, cacheName),
		fetch,
		waitUntil: (promise) => event.waitUntil(promise),
		maxEntries,
		timeoutMs: NETWORK_TIMEOUT_MS,
		maxAgeMs: MAX_SAVED_AGE_MS,
		shouldStore
	});
}

/** 저장본을 돌려줬으면 요청한 탭에 저장 시각을 알린다(앱이 "저장본" 안내를 띄운다). */
function notifyIfSaved(event: FetchEvent, result: NetworkFirstResult): Response {
	if (result.fromCache && event.clientId) {
		event.waitUntil(
			sw.clients
				.get(event.clientId)
				.then((client) =>
					client?.postMessage({
						type: 'saved-response',
						url: event.request.url,
						savedAt: result.savedAt
					})
				)
				.catch(() => {})
		);
	}
	return result.response;
}

// 한 번도 본 적 없는 페이지를 오프라인에서 열었을 때 보여줄 안내. 앱 파일 없이 혼자 그려지는 HTML이다.
const OFFLINE_TEXT = {
	ko: {
		title: '오프라인 상태예요',
		body: '이 페이지는 아직 저장된 적이 없어서 지금은 볼 수 없어요. 전에 본 페이지는 통신이 끊겨도 열 수 있어요.',
		home: '메인으로',
		retry: '다시 시도'
	},
	ja: {
		title: 'オフラインです',
		body: 'このページはまだ保存されていないため、今は表示できません。以前に表示したページはオフラインでも開けます。',
		home: 'トップへ',
		retry: '再読み込み'
	},
	en: {
		title: "You're offline",
		body: "This page hasn't been saved yet, so it can't be shown right now. Pages you've viewed before still open offline.",
		home: 'Go to home',
		retry: 'Try again'
	}
} as const;

function offlinePage(url: URL): Response {
	const first = url.pathname.split('/')[1];
	const locale = first === 'ja' || first === 'en' ? first : 'ko';
	const text = OFFLINE_TEXT[locale];
	const home = locale === 'ko' ? '/' : `/${locale}`;
	const html = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fafafa"><title>${text.title} · SCLS Onstage</title>
<style>
:root{color-scheme:light dark}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;box-sizing:border-box;
font-family:system-ui,sans-serif;background:#fafafa;color:#18181b}
@media (prefers-color-scheme:dark){body{background:#09090b;color:#f4f4f5}p{color:#a1a1aa}}
main{max-width:28rem}h1{font-size:1.5rem;margin:0 0 .5rem}p{color:#52525b;line-height:1.6;margin:0 0 1.5rem}
a,button{display:inline-flex;align-items:center;height:44px;padding:0 16px;border-radius:12px;font:inherit;
font-weight:500;text-decoration:none;border:0;cursor:pointer;margin-right:8px}
a{background:#7c3aed;color:#fff}button{background:transparent;color:inherit;box-shadow:inset 0 0 0 1px #d4d4d8}
</style></head><body><main><h1>${text.title}</h1><p>${text.body}</p>
<a href="${home}">${text.home}</a><button type="button" onclick="location.reload()">${text.retry}</button>
</main></body></html>`;
	return new Response(html, {
		status: 503,
		headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
	});
}
