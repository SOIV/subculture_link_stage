/**
 * `/status/admin` 문지기 — hooks.server.ts에서 부른다(페이지·폼 동작 모두).
 *
 * - 운영: Cloudflare Access 토큰(`Cf-Access-Jwt-Assertion`)을 확인한다. 팀 도메인·AUD는 wrangler.jsonc vars.
 * - 개발 서버(`pnpm dev`)에서만 확인을 건너뛴다(dev@localhost). `dev`는 빌드 때 false로 고정돼
 *   운영 번들에는 이 길이 없다. 운영 빌드를 로컬에서 띄운 `pnpm preview`도 Access 설정이 없으면 503이다.
 */
import { verifyAccessJwt, type AccessIdentity, type JwksFetcher } from './access.server';

export const ADMIN_PATH = '/status/admin';

export function isAdminPath(pathname: string): boolean {
	return pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);
}

const DEV_IDENTITY: AccessIdentity = { sub: 'dev', email: 'dev@localhost' };

function text(status: number, body: string) {
	return new Response(body, {
		status,
		headers: {
			'content-type': 'text/plain; charset=utf-8',
			'cache-control': 'no-store',
			'x-robots-tag': 'noindex, nofollow'
		}
	});
}

export async function authorizeAdmin(
	request: Request,
	options: {
		dev: boolean;
		env: { ACCESS_TEAM_DOMAIN?: string; ACCESS_AUD?: string } | undefined;
		now?: number;
		fetcher?: JwksFetcher;
	}
): Promise<{ ok: true; identity: AccessIdentity } | { ok: false; response: Response }> {
	if (options.dev) return { ok: true, identity: DEV_IDENTITY };

	const result = await verifyAccessJwt(
		request.headers.get('cf-access-jwt-assertion'),
		{
			teamDomain: String(options.env?.ACCESS_TEAM_DOMAIN ?? ''),
			aud: String(options.env?.ACCESS_AUD ?? '')
		},
		{ now: options.now, fetcher: options.fetcher }
	);
	if (result.ok) return result;
	if (result.reason === 'not_configured') {
		return {
			ok: false,
			response: text(503, '관리 페이지가 아직 설정되지 않았습니다 (Cloudflare Access).')
		};
	}
	return { ok: false, response: text(403, 'Forbidden') };
}
