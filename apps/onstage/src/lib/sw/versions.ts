// service worker(src/service-worker.ts)가 새 버전으로 넘어갈 때 어떤 캐시를 남기고 지울지 정한다.
// 브라우저 전역 없이 이름 목록만 다뤄 단위 테스트(versions.test.ts)로 확인한다.
//
// - 새 버전은 설치되면 바로 넘겨받는다(skipWaiting). 그때 이미 열린 탭은 지난 버전의 앱 파일로 돌고 있고,
//   서버에는 새 버전 파일만 있다. 그래서 바로 앞 버전 하나의 앱 파일 캐시(assets-<버전>)는 남긴다.
// - "바로 앞 버전"은 실제로 활성화됐던 버전 기록(meta 캐시)으로 정한다. 설치하다 실패한 버전의 반쯤 찬
//   캐시를 앞 버전으로 잘못 고르지 않게 한다. 기록이 없으면(이 규칙 전의 worker에서 넘어올 때) 가장 나중에
//   만들어진 다른 앱 파일 캐시를 고른다(CacheStorage.keys()는 만든 순서다).

export const CACHE_PREFIX = 'scls-onstage-';
export const ASSET_CACHE_PREFIX = `${CACHE_PREFIX}assets-`;
/** 버전별 API 저장본(이 규칙 전). 지금은 버전과 상관없는 API_CACHE 하나에 둔다. */
export const VERSIONED_API_CACHE_PREFIX = `${CACHE_PREFIX}api-`;
/** 접두사를 붙이기 전(2026-11 첫 PWA 배포)에 쓰던 캐시 이름. 이 앱이 만든 것만 정확히 골라 지운다. */
export const LEGACY_CACHE = /^(?:(?:assets|pages|api)-\d+|fonts)$/;
/** 활성화된 버전을 몇 개까지 기억하는지(지금 버전 포함). 앱 파일 캐시도 이만큼 남는다. */
export const KEPT_VERSIONS = 2;

/** 활성화된 버전 기록에 이번 버전을 더한다(오래된 것부터, 같은 버전은 한 번만). */
export function nextVersionHistory(
	history: readonly unknown[],
	current: string,
	keep = KEPT_VERSIONS
): string[] {
	const past = history.filter(
		(item): item is string => typeof item === 'string' && item !== current
	);
	return [...past, current].slice(-keep);
}

/** 남겨 둘 바로 앞 버전의 앱 파일 캐시 이름. 없으면 undefined. */
export function previousAssetCache(
	keys: readonly string[],
	history: readonly string[],
	current: string
): string | undefined {
	const currentName = ASSET_CACHE_PREFIX + current;
	const fromHistory = history.filter((item) => item !== current).at(-1);
	if (fromHistory !== undefined) {
		const name = ASSET_CACHE_PREFIX + fromHistory;
		return keys.includes(name) ? name : undefined;
	}
	return keys.filter((key) => key.startsWith(ASSET_CACHE_PREFIX) && key !== currentName).at(-1);
}

/** 지울 캐시. 이 앱이 만든 것 중 keep에 없는 것만 고른다(같은 주소의 다른 앱 캐시는 건드리지 않는다). */
export function cachesToDelete(keys: readonly string[], keep: readonly string[]): string[] {
	return keys.filter(
		(key) => (key.startsWith(CACHE_PREFIX) || LEGACY_CACHE.test(key)) && !keep.includes(key)
	);
}

/** 옮겨 올 지난 버전별 API 저장본(가장 나중에 만들어진 것). */
export function legacyApiCache(keys: readonly string[]): string | undefined {
	return keys.filter((key) => key.startsWith(VERSIONED_API_CACHE_PREFIX)).at(-1);
}
