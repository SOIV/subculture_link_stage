import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { withoutErrorCache } from './app-error-cache.js';

const IMMUTABLE = 'public, immutable, max-age=31536000';
const request = (path: string) => new Request(`https://onstage.example${path}`);
const response = (status: number, cacheControl = IMMUTABLE) =>
	new Response(status === 200 ? 'ok' : 'Not Found', {
		status,
		headers: { 'Cache-Control': cacheControl, 'Content-Type': 'text/plain' }
	});

describe('앱 파일 오류 응답의 캐시 헤더', () => {
	it('/_app/의 404는 저장하지 않게(no-store) 바꾸고 상태·본문·다른 헤더는 그대로 둔다', async () => {
		const fixed = withoutErrorCache(request('/_app/immutable/chunks/missing.js'), response(404));
		expect(fixed.status).toBe(404);
		expect(fixed.headers.get('cache-control')).toBe('no-store');
		expect(fixed.headers.get('content-type')).toBe('text/plain');
		expect(await fixed.text()).toBe('Not Found');
	});

	it('/_app/의 5xx도 no-store', () => {
		const fixed = withoutErrorCache(request('/_app/version.json'), response(503));
		expect(fixed.headers.get('cache-control')).toBe('no-store');
	});

	it('정상 응답과 /_app/ 밖의 오류는 건드리지 않는다', () => {
		const ok = response(200);
		expect(withoutErrorCache(request('/_app/immutable/chunks/a.js'), ok)).toBe(ok);
		const page404 = response(404, 'private, no-cache');
		expect(withoutErrorCache(request('/events/none'), page404)).toBe(page404);
		const lookalike = response(404);
		expect(withoutErrorCache(request('/_application/x.js'), lookalike)).toBe(lookalike);
	});
});

describe('Worker 감싸기 설정', () => {
	it('vite.config.ts가 어댑터를 감싸고 그 도우미를 쓴다', () => {
		const config = readFileSync(new URL('../../vite.config.ts', import.meta.url), 'utf8');
		expect(config).toContain('adapter: withAppErrorCacheFix(adapter())');
		expect(config).toContain("'src/cloudflare/app-error-cache.js'");
		expect(config).toContain('withoutErrorCache(request, await worker.fetch(request, env, ctx))');
	});
});
