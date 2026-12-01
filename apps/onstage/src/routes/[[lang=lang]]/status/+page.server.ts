import { DEFAULT_LOCALE, t, type Locale } from '$lib/i18n';
import type { PageSeo } from '$lib/seo';
import { getPublicStatus } from '$lib/status/public.server';
import type { PublicStatus } from '$lib/status/types';
import type { PageServerLoad } from './$types';

// 서비스 상태. 다른 페이지와 달리 공개 API를 부르지 않고 이 사이트의 D1만 읽는다 — API가 멈춰도 뜬다.
// D1 칸이 아직 없으면(오너가 만들기 전) "준비 중"을 보여 준다.
export const load: PageServerLoad = async ({ params, platform, setHeaders }) => {
	// 서버 load는 +layout.ts(브라우저에서도 도는 load)의 locale을 받지 못해 주소에서 직접 읽는다.
	const locale = (params.lang as Locale | undefined) ?? DEFAULT_LOCALE;
	const seo: PageSeo = { title: t(locale, 'status.title'), description: t(locale, 'status.lead') };
	const db = platform?.env.DB;

	let status: PublicStatus | null = null;
	let problem: 'not_configured' | 'error' | null = null;
	if (!db) {
		problem = 'not_configured';
	} else {
		try {
			status = await getPublicStatus(db);
		} catch (error) {
			console.error('[status] page', error);
			problem = 'error';
		}
	}

	setHeaders({ 'cache-control': status ? 'public, max-age=30' : 'no-store' });
	return { status, problem, now: Date.now(), seo };
};
