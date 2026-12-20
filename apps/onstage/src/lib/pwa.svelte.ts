// 오프라인 보기(src/service-worker.ts)와 앱 사이의 연결. 루트 레이아웃이 브라우저에서 한 번 startPwa()를
// 부르고, 화면 이동마다 updateOnNavigate()를 부른다. 화면의 저장본 안내(OfflineNotice)는 아래 pwa 상태를 읽는다.
//
// - 새 버전: 새 service worker는 설치되면 바로 넘겨받는다(안내 배너 없음, 2026-12-21 오너 결정). 그래서 새 창·
//   새로 고침은 곧바로 새 버전이다. 이미 열려 있던 탭은 지난 버전 앱 파일로 계속 돈다(worker가 앞 버전 앱
//   파일 캐시를 남겨 둬 깨지지 않는다). 그 탭은 맡은 worker의 버전을 물어(get-version) 자기 버전과 다르면,
//   다음 화면 이동을 그 주소의 전체 새로 고침으로 바꾼다. 보던 화면을 갑자기 새로 고치지 않는다.
// - 오프라인 저장(데이터): 서버에서 그린 페이지는 HTML에 실려 온 API 응답을 worker의 API 저장본으로
//   넘긴다($lib/offline-data.ts — 네트워크 요청 없음). 화면 안 이동은 브라우저가 API를 직접 부르므로
//   worker가 받는 길에 저장한다. 오프라인에서 저장된 HTML이 없는 주소를 열면 worker가 앱 껍데기를 주고,
//   앱이 그 API 저장본으로 화면을 그린다. 같은 페이지 HTML을 다시 받아 저장하던 것은 지웠다(리뷰 R10).
// - 처음 방문한 페이지 저장: 첫 방문의 HTML 요청은 아직 worker를 거치지 않는다. worker가 처음 이
//   페이지를 맡는 순간(controllerchange) 지금 페이지의 데이터를 넘기고, 이 언어의 시작 화면 데이터를
//   미리 받아 둔다(preloadData — 브라우저가 API를 직접 불러 worker가 저장한다).
// - 저장본 안내: worker가 네트워크 대신 저장본을 돌려줬으면 그 저장 시각을 savedAt에 둔다. 처음 연
//   페이지가 저장본이면 worker가 <html data-scls-saved-at>에 적어 보낸다. 화면 이동을 시작하면 지운다.
import { browser, version } from '$app/environment';
import { preloadData } from '$app/navigation';
import type { BeforeNavigate } from '@sveltejs/kit';
import { PUBLIC_API_BASE_URL } from '$env/static/public';
import { localeHref, PREFIXED_LOCALES, DEFAULT_LOCALE, type Locale } from './i18n';
import { readServerFetched } from './offline-data';
import { markAppStarted, markUpdateReload, whenActivated } from './update-guard';

export const pwa = $state({
	/** 지금 화면에 저장본이 쓰였으면 그 저장 시각(ms, 모르면 0). 아니면 null. */
	savedAt: null as number | null
});

// 오래 열어 둔 화면(설치한 앱)도 새 버전을 알아채도록, 다시 볼 때와 일정 간격으로 확인한다.
const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

let started = false;

// 새 버전 진단(주소에 ?debug=update — src/app.html이 이 탭에 켜 두고 <html data-scls-debug-update>를 단다).
// 켜져 있으면 service worker의 새 버전 흐름(버전 확인·새로 고침)을 콘솔에 남긴다. 보통 사용자에게는 아무 일도 없다.
const debugUpdate = browser && document.documentElement.hasAttribute('data-scls-debug-update');
function debugLog(...args: unknown[]) {
	if (debugUpdate) console.info('[SCLS 새 버전]', ...args);
}
/** 이 탭을 맡은 worker가 다른 버전이다 — 다음 화면 이동을 전체 새로 고침으로 바꾼다. */
let updatePending = false;
/** 진단(?debug=update)으로 새 버전이 온 것처럼 둔다. worker 버전 답이 와도 지우지 않는다. */
let debugForcedUpdate = false;

// 서버에서 그린 첫 페이지의 API 응답. SvelteKit은 하이드레이션 때 그 <script data-sveltekit-fetched>를
// 읽고 지우므로, 이 모듈을 처음 불러올 때(루트 레이아웃과 함께 — 페이지 load가 돌기 전) 미리 꺼내 둔다.
const serverFetched = browser
	? readServerFetched(
			document.querySelectorAll('script[data-sveltekit-fetched]'),
			PUBLIC_API_BASE_URL
		)
	: [];

// worker의 "저장본을 줬어요" 알림은 앱 껍데기로 열린 화면에서 첫 화면의 load가 API를 부르는 동안 온다.
// 그때는 아직 startPwa(루트 레이아웃 onMount) 전이라, 이 모듈을 불러올 때 바로 듣기 시작한다.
if (browser && 'serviceWorker' in navigator) {
	navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
		const data: unknown = event.data;
		if (typeof data !== 'object' || data === null) return;
		const type = (data as { type?: unknown }).type;
		if (type === 'sw-version') {
			const workerVersion = (data as { version?: unknown }).version;
			debugLog('worker 버전', { worker: workerVersion, app: version });
			// 대입한다 — 이 탭보다 앞 버전 worker가 맡은 동안(새 버전 worker 설치 중) 다르다가 새 worker가
			// 넘겨받으면 같아진다.
			if (typeof workerVersion === 'string') updatePending = workerVersion !== version;
			return;
		}
		if (type !== 'saved-response') return;
		const savedAt = (data as { savedAt?: unknown }).savedAt;
		markSaved(typeof savedAt === 'number' ? savedAt : 0);
	});
}

export function startPwa() {
	if (started) return;
	started = true;
	// 앱이 화면을 그렸다 — 새 버전 새로고침 보호(src/app.html)가 다시 새로 고치지 않게 알린다.
	markAppStarted(document.documentElement);

	const savedAttr = document.documentElement.dataset.sclsSavedAt;
	if (savedAttr !== undefined) markSaved(Number(savedAttr) || 0);

	if (!('serviceWorker' in navigator)) return;
	const container = navigator.serviceWorker;
	let controlled = Boolean(container.controller);
	const root = document.documentElement;
	debugLog('앱 시작', {
		version,
		controller: container.controller?.state ?? null,
		reloadedBy: root.dataset.sclsUpdateReloaded ?? null,
		savedHtml: root.dataset.sclsSavedAt !== undefined
	});

	// 진단: ?debug=update로 처음 연 화면이면 새 버전이 온 것처럼 둔다(다음 화면 이동이 실제 새로 고침 길을
	// 탄다). 그 새로 고침으로 다시 열린 화면(주소에 ?debug=update가 남아 있음)에서는 다시 하지 않는다.
	if (
		debugUpdate &&
		/[?&]debug=update(&|$)/.test(location.search) &&
		root.dataset.sclsUpdateReloaded === undefined
	) {
		debugForcedUpdate = true;
	}

	// 이미 worker가 맡은 페이지면 지금 데이터를 넘기고, 그 worker의 버전을 묻는다.
	if (controlled) {
		saveServerData(container.controller);
		askVersion(container.controller);
	}

	container.addEventListener('controllerchange', () => {
		debugLog('controllerchange', { state: container.controller?.state ?? null, controlled });
		if (!controlled) {
			// 처음 설치된 worker가 이 페이지를 맡았다 — 지금 페이지와 시작 화면의 데이터를 저장해 둔다.
			controlled = true;
			saveServerData(container.controller);
			const start = startUrl();
			if (location.pathname !== start) preloadData(start).catch(() => {});
		}
		// 새 버전이 넘겨받았을 수 있다. 버전이 다르면 다음 화면 이동 때 새로 고친다(지금 화면은 그대로 둔다).
		askVersion(container.controller);
	});

	// 뒤로 가기 캐시(bfcache)로 되살아난 화면은 그사이 새 버전이 맡았을 수 있다.
	window.addEventListener('pageshow', (event) => {
		if (event.persisted) askVersion(container.controller);
	});

	void container.ready.then((registration) => {
		debugLog('등록 상태', {
			active: registration.active?.state ?? null,
			waiting: registration.waiting?.state ?? null,
			installing: registration.installing?.state ?? null
		});
		// 오래 열어 둔 화면(설치한 앱)도 새 버전을 받도록, 다시 볼 때와 일정 간격으로 확인한다.
		let lastCheck = Date.now();
		const check = () => {
			if (Date.now() - lastCheck < UPDATE_CHECK_INTERVAL_MS) return;
			lastCheck = Date.now();
			registration.update().catch(() => {});
		};
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'visible') check();
		});
		setInterval(check, UPDATE_CHECK_INTERVAL_MS);
	});
}

function askVersion(worker: ServiceWorker | null) {
	worker?.postMessage({ type: 'get-version' });
}

let reloadRequested = false;

/**
 * 화면 이동 직전(루트 레이아웃의 beforeNavigate). 이 탭이 지난 버전이면 앱 안 이동을 멈추고 그 주소를 새로
 * 연다 — 새 버전 worker가 새 버전 화면을 준다(오프라인이면 저장본·앱 껍데기). 새로 고쳤으면 true.
 */
export function updateOnNavigate(navigation: BeforeNavigate): boolean {
	if (!(updatePending || debugForcedUpdate) || navigation.willUnload || !navigation.to)
		return false;
	// 뒤로·앞으로 가기는 그대로 둔다(멈추면 방문 기록이 꼬인다). 지난 버전 앱 파일은 worker가 남겨 둔 캐시에서
	// 꺼내 주므로 그 이동도 깨지지 않고, 그다음 이동 때 새로 고친다.
	if (navigation.type === 'popstate') return false;
	const { url } = navigation.to;
	// 다른 사이트와 같은 페이지 안 이동(#…)도 그대로 둔다.
	if (url.origin !== location.origin) return false;
	if (url.pathname === location.pathname && url.search === location.search) return false;
	navigation.cancel();
	if (reloadRequested) return true;
	reloadRequested = true;
	debugLog('새 버전으로 새로 고침', { to: url.pathname, type: navigation.type });
	try {
		markUpdateReload(sessionStorage, 'navigation');
	} catch {
		// sessionStorage에 닿지도 못하면(사이트 데이터 차단) 보호 없이 새로 고친다.
	}
	// 새 worker가 아직 활성화 중이면(지난 캐시 정리) 마친 뒤에 연다(새 페이지 요청이 겹치지 않게).
	void whenActivated(navigator.serviceWorker?.controller).then(() => location.assign(url.href));
	return true;
}

/**
 * 서버에서 그린 이 페이지의 API 응답(HTML에 실려 온 것)을 worker의 API 저장본으로 넘긴다. 저장본 HTML로
 * 열린 페이지는 데이터도 예전 것이라 넘기지 않는다(더 최근 저장본을 덮지 않게).
 */
function saveServerData(worker: ServiceWorker | null) {
	if (!worker || document.documentElement.dataset.sclsSavedAt !== undefined) return;
	if (serverFetched.length > 0) worker.postMessage({ type: 'store-api', entries: serverFetched });
}

/** 화면 이동을 시작하면 지난 화면의 저장본 표시를 지운다(새 화면에서 저장본을 쓰면 다시 켜진다). */
export function clearSaved() {
	pwa.savedAt = null;
}

function markSaved(savedAt: number) {
	// 여러 응답이 저장본이면 가장 오래된 시각을 보여준다(화면의 정보가 그때까지만 확인된 것).
	if (pwa.savedAt === null || (savedAt > 0 && (pwa.savedAt === 0 || savedAt < pwa.savedAt))) {
		pwa.savedAt = savedAt;
	}
}

function startUrl(): string {
	const first = location.pathname.split('/')[1];
	const locale = (PREFIXED_LOCALES as readonly string[]).includes(first)
		? (first as Locale)
		: DEFAULT_LOCALE;
	return localeHref(locale, '/');
}
