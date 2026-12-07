// 배치도 에디터 미리보기(?mapPreview=) — 개발 서버에서만 쓴다. scls-platform의 로컬 배치도 에디터
// (apps/map-editor)가 공개 API와 같은 모양으로 내는 미리보기 응답(GET /__map-editor/api/preview?event=…)을
// 행사장 지도의 데이터 출처로 쓴다. 이 파일은 import.meta.env.DEV 분기 안에서 동적 import로만 불러서,
// 운영 빌드에는 들어가지 않는다.
//
// 링크 예: http://localhost:5173/events/agf-2026/map?mapPreview=<encodeURIComponent(
//   http://localhost:5180/__map-editor/api/preview?event=agf-2026)>
import type { Locale } from '$lib/i18n';
import { isVenueMap, sanitizeVenueMap, type VenueMap } from './types';

/** 주소 쿼리 이름. */
export const MAP_PREVIEW_PARAM = 'mapPreview';

const PREVIEW_TIMEOUT_MS = 8000;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** 화면 구석 개발용 표시에 넘기는 값. error가 있으면 미리보기를 받지 못한 것. */
export type MapPreviewInfo = { source: string; error: string | null };

/**
 * ?mapPreview= 값 → 미리보기 주소. http(s)이고 호스트가 이 컴퓨터(localhost·127.0.0.1·[::1])일 때만 받고,
 * 그 밖(다른 사이트, 계정 정보가 든 주소, 이상한 값)은 null — 무시한다.
 */
export function previewUrlFromParam(value: string | null | undefined): URL | null {
	if (!value) return null;
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return null;
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
	if (url.username || url.password) return null;
	if (!LOCAL_HOSTS.has(url.hostname)) return null;
	return url;
}

/** 미리보기 주소에 화면 언어(locale)를 붙인 요청 주소. 이미 있는 locale은 화면 언어로 바꾼다. */
export function previewRequestUrl(source: URL, locale: Locale): URL {
	const url = new URL(source);
	url.searchParams.set('locale', locale);
	return url;
}

/** 미리보기를 받지 못했을 때. message는 화면의 개발용 안내에 그대로 보여 준다. */
export class MapPreviewError extends Error {
	override name = 'MapPreviewError';
}

/** 에디터 미리보기를 받아 공개 API 응답처럼 다듬는다. 404(행사·지도 없음)도 실패로 본다 — 개발 중 확인용이라. */
export async function fetchPreviewVenueMap(
	fetchFn: typeof fetch,
	source: URL,
	locale: Locale
): Promise<VenueMap> {
	const url = previewRequestUrl(source, locale);
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), PREVIEW_TIMEOUT_MS);
	try {
		let res: Response;
		try {
			res = await fetchFn(url, {
				signal: controller.signal,
				headers: { accept: 'application/json' },
				cache: 'no-store'
			});
		} catch (cause) {
			throw new MapPreviewError(
				controller.signal.aborted
					? `응답 시간 초과 — ${url.origin}`
					: `연결 실패 — 에디터 서버(${url.origin})가 떠 있는지 확인`,
				{ cause }
			);
		}
		let body: unknown = null;
		try {
			body = await res.json();
		} catch {
			body = null;
		}
		const envelope = isObject(body) ? body : null;
		if (!res.ok || envelope?.success !== true) {
			const code = typeof envelope?.error === 'string' ? envelope.error : `HTTP_${res.status}`;
			throw new MapPreviewError(`${code} (HTTP ${res.status})`);
		}
		if (!isVenueMap(envelope.data)) {
			throw new MapPreviewError('응답 모양이 공개 API 행사장 지도(PublicVenueMap)와 다름');
		}
		return sanitizeVenueMap(envelope.data);
	} finally {
		clearTimeout(timer);
	}
}

/** 실패를 화면 안내용 문장으로. */
export function previewErrorMessage(error: unknown): string {
	if (error instanceof MapPreviewError) return error.message;
	if (error instanceof Error) return error.message;
	return String(error);
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}
