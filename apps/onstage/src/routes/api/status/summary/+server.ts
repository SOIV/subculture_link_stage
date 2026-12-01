/**
 * `GET /api/status/summary` — 상태 요약(계약 v1, 모양은 $lib/status/types.ts의 StatusSummary).
 * Backstage 홈이 브라우저에서 부른다. 공개 값만 담으므로 CORS는 모든 출처에 열고 쿠키는 받지 않는다.
 * 이 사이트의 D1만 읽는다(공개 API가 멈춰도 응답한다). 30초 캐시.
 */
import { localeHref, DEFAULT_LOCALE } from '$lib/i18n';
import { getPublicStatus, toSummary } from '$lib/status/public.server';
import type { RequestHandler } from './$types';

const CORS = {
	'access-control-allow-origin': '*',
	'access-control-allow-methods': 'GET, OPTIONS',
	'access-control-max-age': '86400'
};

function json(status: number, body: unknown, cache: string) {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			...CORS,
			'content-type': 'application/json; charset=utf-8',
			'cache-control': cache,
			'x-robots-tag': 'noindex'
		}
	});
}

export const GET: RequestHandler = async ({ platform, url }) => {
	const db = platform?.env.DB;
	if (!db) return json(503, { error: 'not_configured' }, 'no-store');
	try {
		const status = await getPublicStatus(db);
		const pageUrl = url.origin + localeHref(DEFAULT_LOCALE, '/status');
		return json(200, toSummary(status, pageUrl), 'public, max-age=30');
	} catch (error) {
		console.error('[status] summary', error);
		return json(500, { error: 'unavailable' }, 'no-store');
	}
};

export const OPTIONS: RequestHandler = () => new Response(null, { status: 204, headers: CORS });
