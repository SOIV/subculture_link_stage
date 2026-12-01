import { beforeEach, describe, expect, it } from 'vitest';
import { resetAccessKeyCache, verifyAccessJwt } from './access.server';
import { authorizeAdmin, isAdminPath } from './admin-guard.server';

const DOMAIN = 'psquare-division.cloudflareaccess.com';
const AUD = 'a'.repeat(64);
const NOW = Date.parse('2026-12-02T03:00:00Z');

const b64url = (data: ArrayBuffer | Uint8Array | string) => {
	const bytes =
		typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data as ArrayBuffer);
	let bin = '';
	for (const b of bytes) bin += String.fromCharCode(b);
	return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const keys = await crypto.subtle.generateKey(
	{
		name: 'RSASSA-PKCS1-v1_5',
		modulusLength: 2048,
		publicExponent: new Uint8Array([1, 0, 1]),
		hash: 'SHA-256'
	},
	true,
	['sign', 'verify']
);
const jwk = { ...(await crypto.subtle.exportKey('jwk', keys.publicKey)), kid: 'k1' };
const fetcher = async () => ({ keys: [jwk] });

async function token(
	payload: Record<string, unknown>,
	header: Record<string, unknown> = { alg: 'RS256', kid: 'k1' }
) {
	const body = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
	const sig = await crypto.subtle.sign(
		'RSASSA-PKCS1-v1_5',
		keys.privateKey,
		new TextEncoder().encode(body)
	);
	return `${body}.${b64url(sig)}`;
}

const good = {
	iss: `https://${DOMAIN}`,
	aud: [AUD],
	sub: 'user-1',
	email: 'owner@example.com',
	exp: Math.floor(NOW / 1000) + 600
};
const config = { teamDomain: DOMAIN, aud: AUD };

beforeEach(() => resetAccessKeyCache());

describe('verifyAccessJwt', () => {
	it('서명·발급자·대상·만료가 맞으면 통과', async () => {
		const r = await verifyAccessJwt(await token(good), config, { now: NOW, fetcher });
		expect(r).toEqual({ ok: true, identity: { sub: 'user-1', email: 'owner@example.com' } });
	});

	it('설정이 비었으면 not_configured, 토큰이 없으면 missing', async () => {
		expect(await verifyAccessJwt('x', { teamDomain: DOMAIN, aud: '' })).toEqual({
			ok: false,
			reason: 'not_configured'
		});
		expect(await verifyAccessJwt(null, config)).toEqual({ ok: false, reason: 'missing' });
	});

	it.each([
		['다른 AUD', { ...good, aud: ['other'] }],
		['다른 발급자', { ...good, iss: 'https://evil.cloudflareaccess.com' }],
		['만료', { ...good, exp: Math.floor(NOW / 1000) - 3600 }]
	])('%s는 거절', async (_, payload) => {
		const r = await verifyAccessJwt(await token(payload), config, { now: NOW, fetcher });
		expect(r).toEqual({ ok: false, reason: 'invalid' });
	});

	it('alg none·서명 바꿔치기는 거절', async () => {
		const none = await token(good, { alg: 'none', kid: 'k1' });
		expect((await verifyAccessJwt(none, config, { now: NOW, fetcher })).ok).toBe(false);
		const [h, , s] = (await token(good)).split('.');
		const forged = `${h}.${b64url(JSON.stringify({ ...good, sub: 'admin' }))}.${s}`;
		expect((await verifyAccessJwt(forged, config, { now: NOW, fetcher })).ok).toBe(false);
	});
});

describe('authorizeAdmin', () => {
	const request = (jwt?: string) =>
		new Request('https://onstage.test/status/admin', {
			headers: jwt ? { 'cf-access-jwt-assertion': jwt } : {}
		});
	const env = { ACCESS_TEAM_DOMAIN: DOMAIN, ACCESS_AUD: AUD };

	it('개발 서버만 건너뛴다', async () => {
		expect((await authorizeAdmin(request(), { dev: true, env: undefined })).ok).toBe(true);
	});
	it('AUD가 비면 503, 토큰이 없으면 403, 맞으면 통과', async () => {
		const notConfigured = await authorizeAdmin(request(), {
			dev: false,
			env: { ...env, ACCESS_AUD: '' }
		});
		expect(!notConfigured.ok && notConfigured.response.status).toBe(503);
		const missing = await authorizeAdmin(request(), { dev: false, env });
		expect(!missing.ok && missing.response.status).toBe(403);
		const ok = await authorizeAdmin(request(await token(good)), {
			dev: false,
			env,
			now: NOW,
			fetcher
		});
		expect(ok.ok).toBe(true);
	});
	it('경로', () => {
		expect(isAdminPath('/status/admin')).toBe(true);
		expect(isAdminPath('/status/admin/x')).toBe(true);
		expect(isAdminPath('/status')).toBe(false);
		expect(isAdminPath('/status/administrator')).toBe(false);
	});
});
