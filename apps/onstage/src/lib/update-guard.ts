// 새 버전 새로고침 보호(src/app.html의 data-scls-update-guard 스크립트)와 앱 사이의 약속. 지금은 지난 버전
// 탭이 다음 화면 이동 때 새 버전으로 새로 고칠 때 쓴다($lib/pwa.svelte.ts의 updateOnNavigate — 2026-12-21부터
// 안내 배너 없이 바로 반영).
//
// 오너 제보(2026-12-01, 안내 배너 시절): PC 크롬에서 새 버전 안내를 눌러 새로 고치면 가끔 흰 화면만 나오고, 한 번 더
// 새로 고치면 정상이다. 로컬에서는 재현되지 않아 원인을 확정하지 못했다(docs/devlog/2026-12.md).
// 그래서 원인과 상관없이 같은 증상을 한 번에 풀고, 다음에 일어나면 원인을 알 수 있게 기록을 남긴다.
// - 새로 고치기 직전에 sessionStorage에 {at: 시각, via: 경로}를 적는다(markUpdateReload).
// - 새로 열린 화면의 app.html 스크립트가 그 표시를 꺼내고 바로 지운다(다시 열린 화면에서는 돌지 않는다).
//   30초 안에 적힌 것이면 앱 파일(/_app/…) 로드 실패·동적 import 실패를 지켜보다가, 앱이 시작하지
//   못했으면(<html data-scls-started>, markAppStarted) 한 번만 다시 새로 고친다. 8초가 지나도 시작하지
//   못했거나 화면이 비어 있어도 같다.
// - 다시 새로 고치기 전에 원인(단계·오류)을 sessionStorage(scls-update-diag)에 적고, 다시 열린 화면이
//   콘솔에 "[SCLS 새 버전]"으로 시작하는 경고로 보여준다. 주소는 경로만 남긴다(검색어·# 뒤는 지운다).
// - 진단 스위치: 주소에 ?debug=update를 붙이면 이 탭(sessionStorage)에서 진단을 켠다. 그렇게 처음 연 화면은
//   새 버전이 온 것처럼 다음 화면 이동을 실제 새로고침 길로 보내고, worker 버전·새로고침 경로·시작 결과를 콘솔에 남긴다.
//   ?debug=off로 끄거나 탭을 닫으면 꺼진다. 보통 사용자에게는 아무 일도 없다.

export const UPDATE_RELOAD_KEY = 'scls-update-reload';
export const UPDATE_DIAG_KEY = 'scls-update-diag';
export const APP_STARTED_ATTR = 'data-scls-started';
/** 새 버전 새로고침으로 열린 화면이면 app.html이 <html>에 달아 둔다(값은 경로 — UpdateReloadVia). */
export const UPDATE_RELOADED_ATTR = 'data-scls-update-reloaded';
/** 새 버전 진단(?debug=update)이 이 탭에서 켜져 있다. 켜고 끄는 표시는 sessionStorage에 둔다. */
export const DEBUG_ATTR = 'data-scls-debug-update';
export const UPDATE_DEBUG_KEY = 'scls-debug-update';
/** 표시를 적은 뒤 이 시간 안에 열린 화면만 "새 버전 새로고침"으로 본다. */
export const UPDATE_RELOAD_WINDOW_MS = 30_000;
/** 이 시간 안에 앱이 시작하지 않으면(또는 화면이 비어 있으면) 한 번 다시 새로 고친다. */
export const APP_START_TIMEOUT_MS = 8_000;
/** 새 worker가 넘겨받은 뒤 활성화를 마칠 때까지 기다리는 최대 시간. */
export const ACTIVATE_WAIT_MS = 3_000;

/**
 * 어떤 길로 새로 고쳤는지(진단 기록용). navigation: 지난 버전 탭의 화면 이동을 전체 새로 고침으로 바꿈.
 * (안내 배너 시절의 controllerchange·no-waiting·skip-waiting-timeout은 2026-12-21에 없앴다.)
 */
export type UpdateReloadVia = 'navigation';

/** 새 버전 새로고침 직전에 부른다. 저장할 수 없으면(사생활 보호 모드 등) 보호 없이 새로 고친다. */
export function markUpdateReload(
	storage: Pick<Storage, 'setItem'>,
	via: UpdateReloadVia,
	now = Date.now()
) {
	try {
		storage.setItem(UPDATE_RELOAD_KEY, JSON.stringify({ at: now, via }));
	} catch {
		// 보호 장치만 빠진다.
	}
}

/** 앱이 화면을 그렸다(루트 레이아웃 onMount). 보호 스크립트가 다시 새로 고치지 않는다. */
export function markAppStarted(root: Element) {
	root.setAttribute(APP_STARTED_ATTR, '');
}

type WorkerLike = Pick<ServiceWorker, 'state' | 'addEventListener' | 'removeEventListener'>;

/**
 * 넘겨받은 새 worker가 활성화(activated)를 마칠 때까지 기다린다. controllerchange는 활성화 중
 * (activating)에 오므로, 바로 새로 고치면 새 페이지 요청이 지난 캐시 정리와 겹친다. 오래 걸리면
 * timeoutMs 뒤에 그냥 넘어간다(새로고침이 막히지 않게).
 */
export function whenActivated(
	worker: WorkerLike | null | undefined,
	timeoutMs = ACTIVATE_WAIT_MS
): Promise<void> {
	if (!worker || worker.state === 'activated' || worker.state === 'redundant') {
		return Promise.resolve();
	}
	return new Promise((resolve) => {
		const done = () => {
			clearTimeout(timer);
			worker.removeEventListener('statechange', onChange);
			resolve();
		};
		const onChange = () => {
			if (worker.state === 'activated' || worker.state === 'redundant') done();
		};
		const timer = setTimeout(done, timeoutMs);
		worker.addEventListener('statechange', onChange);
	});
}
