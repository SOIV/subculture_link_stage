/**
 * Cloudflare Access 토큰 확인 — `/status/admin`.
 *
 * Access가 앞에서 로그인을 받고, 통과한 요청에 `Cf-Access-Jwt-Assertion` 헤더(RS256 JWT)를 붙인다.
 * 서버에서 한 번 더 확인한다: 서명(팀의 공개키), 발급자(https://<팀 도메인>), 대상(AUD 태그), 만료.
 * Access를 거치지 않고 Worker 주소(workers.dev 등)로 바로 들어온 요청은 헤더가 없어 막힌다.
 *
 * 공개키: https://<팀 도메인>/cdn-cgi/access/certs (Cloudflare가 주기적으로 바꾼다 → kid로 찾고, 없으면 다시 받는다)
 */

export type AccessConfig = {
	/** 예: psquare-division.cloudflareaccess.com (https:// 없이) */
	teamDomain: string;
	/** Access 애플리케이션의 Application Audience (AUD) 태그 */
	aud: string;
};

export type AccessIdentity = { email: string | null; sub: string };

export type AccessResult =
	| { ok: true; identity: AccessIdentity }
	| { ok: false; reason: 'not_configured' | 'missing' | 'invalid' };

type Jwk = JsonWebKey & { kid?: string };
export type JwksFetcher = (url: string) => Promise<{ keys: Jwk[] }>;

const KEYS_TTL_MS = 10 * 60_000;
const CLOCK_SKEW_S = 60;

let keyCache: { domain: string; at: number; keys: Jwk[] } | null = null;

export function normalizeTeamDomain(value: string): string {
	return value
		.trim()
		.replace(/^https?:\/\//, '')
		.replace(/\/+$/, '');
}

const defaultFetcher: JwksFetcher = async (url) => {
	const res = await fetch(url, { headers: { accept: 'application/json' } });
	if (!res.ok) throw new Error(`access certs ${res.status}`);
	return (await res.json()) as { keys: Jwk[] };
};

function base64UrlDecode(input: string): Uint8Array<ArrayBuffer> {
	const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
	const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
	const bin = atob(padded);
	const out = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
	return out;
}

function decodeJson(part: string): Record<string, unknown> | null {
	try {
		const value: unknown = JSON.parse(new TextDecoder().decode(base64UrlDecode(part)));
		return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
	} catch {
		return null;
	}
}

async function findKey(domain: string, kid: string, fetcher: JwksFetcher, now: number) {
	const fresh = keyCache && keyCache.domain === domain && now - keyCache.at < KEYS_TTL_MS;
	let key = fresh ? keyCache?.keys.find((k) => k.kid === kid) : undefined;
	if (!key) {
		const { keys } = await fetcher(`https://${domain}/cdn-cgi/access/certs`);
		keyCache = { domain, at: now, keys: Array.isArray(keys) ? keys : [] };
		key = keyCache.keys.find((k) => k.kid === kid);
	}
	return key ?? null;
}

/** 테스트에서 공개키 캐시를 비운다 */
export function resetAccessKeyCache() {
	keyCache = null;
}

export async function verifyAccessJwt(
	token: string | null,
	config: AccessConfig,
	options: { now?: number; fetcher?: JwksFetcher } = {}
): Promise<AccessResult> {
	const domain = normalizeTeamDomain(config.teamDomain);
	const aud = config.aud.trim();
	if (!domain || !aud) return { ok: false, reason: 'not_configured' };
	if (!token) return { ok: false, reason: 'missing' };

	const now = options.now ?? Date.now();
	const parts = token.split('.');
	if (parts.length !== 3) return { ok: false, reason: 'invalid' };
	const header = decodeJson(parts[0]);
	const payload = decodeJson(parts[1]);
	if (!header || !payload || header.alg !== 'RS256' || typeof header.kid !== 'string') {
		return { ok: false, reason: 'invalid' };
	}

	let jwk: Jwk | null;
	try {
		jwk = await findKey(domain, header.kid, options.fetcher ?? defaultFetcher, now);
	} catch {
		return { ok: false, reason: 'invalid' };
	}
	if (!jwk) return { ok: false, reason: 'invalid' };

	try {
		const key = await crypto.subtle.importKey(
			'jwk',
			{ kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
			{ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
			false,
			['verify']
		);
		const valid = await crypto.subtle.verify(
			'RSASSA-PKCS1-v1_5',
			key,
			base64UrlDecode(parts[2]),
			new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
		);
		if (!valid) return { ok: false, reason: 'invalid' };
	} catch {
		return { ok: false, reason: 'invalid' };
	}

	const nowS = Math.floor(now / 1000);
	const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
	if (
		payload.iss !== `https://${domain}` ||
		!audiences.includes(aud) ||
		typeof payload.exp !== 'number' ||
		payload.exp + CLOCK_SKEW_S < nowS ||
		(typeof payload.nbf === 'number' && payload.nbf - CLOCK_SKEW_S > nowS) ||
		typeof payload.sub !== 'string'
	) {
		return { ok: false, reason: 'invalid' };
	}

	return {
		ok: true,
		identity: {
			sub: payload.sub,
			email: typeof payload.email === 'string' ? payload.email : null
		}
	};
}
