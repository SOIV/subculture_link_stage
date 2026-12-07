// 배치도 에디터 미리보기(?mapPreview=) — 주소 검사, 요청, 운영 빌드에서 빠지는지.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import apiExample from './api-example.response.ko.json';
import {
	fetchPreviewVenueMap,
	MapPreviewError,
	previewRequestUrl,
	previewUrlFromParam
} from './preview';

const EDITOR = 'http://localhost:5180/__map-editor/api/preview?event=agf-2026';

describe('previewUrlFromParam', () => {
	it.each([
		EDITOR,
		'http://127.0.0.1:5180/__map-editor/api/preview?event=agf-2026',
		'http://[::1]:5180/__map-editor/api/preview?venue=x',
		'https://localhost/__map-editor/api/preview?event=a',
		'HTTP://LOCALHOST:5180/x'
	])('이 컴퓨터 주소는 받는다: %s', (value) => {
		expect(previewUrlFromParam(value)?.href).toBe(new URL(value).href);
	});

	it.each([
		null,
		undefined,
		'',
		'agf-2026',
		'/__map-editor/api/preview?event=agf-2026',
		'//localhost:5180/x',
		'ftp://localhost/x',
		'javascript:alert(1)',
		'file:///C:/x.json',
		'https://example.com/__map-editor/api/preview?event=agf-2026',
		'http://localhost.example.com:5180/x',
		'http://192.168.0.10:5180/x',
		'http://127.0.0.2:5180/x',
		'http://0.0.0.0:5180/x',
		'http://user:pass@localhost:5180/x',
		'http://evil.com@example.com/x'
	])('그 밖은 무시한다: %s', (value) => {
		expect(previewUrlFromParam(value)).toBeNull();
	});
});

describe('previewRequestUrl', () => {
	it('화면 언어를 locale로 붙이고, 이미 있으면 바꾼다', () => {
		const url = previewRequestUrl(new URL(EDITOR), 'ja');
		expect(url.searchParams.get('event')).toBe('agf-2026');
		expect(url.searchParams.get('locale')).toBe('ja');
		const again = previewRequestUrl(new URL(`${EDITOR}&locale=ko`), 'en');
		expect(again.searchParams.getAll('locale')).toEqual(['en']);
	});
});

function jsonResponse(status: number, body: unknown) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json; charset=utf-8' }
	});
}

describe('fetchPreviewVenueMap', () => {
	it('공개 API와 같은 응답이면 지도를 돌려준다', async () => {
		const fetchFn = vi.fn(async () => jsonResponse(200, apiExample));
		const map = await fetchPreviewVenueMap(fetchFn, new URL(EDITOR), 'ko');
		expect(map.status).toBe(apiExample.data.status);
		expect(map.booths.length).toBeGreaterThan(0);
		const requested = fetchFn.mock.calls[0] as unknown as [URL];
		expect(String(requested[0])).toBe(`${EDITOR}&locale=ko`);
	});

	it('404(행사 없음)는 오류 코드와 함께 실패', async () => {
		const fetchFn = async () => jsonResponse(404, { success: false, error: 'EVENT_NOT_FOUND' });
		await expect(fetchPreviewVenueMap(fetchFn, new URL(EDITOR), 'ko')).rejects.toThrow(
			/EVENT_NOT_FOUND \(HTTP 404\)/
		);
	});

	it('연결 실패는 에디터 서버를 확인하라는 안내', async () => {
		const fetchFn = async () => {
			throw new TypeError('fetch failed');
		};
		const error = await fetchPreviewVenueMap(fetchFn, new URL(EDITOR), 'ko').catch((e) => e);
		expect(error).toBeInstanceOf(MapPreviewError);
		expect(error.message).toContain('localhost:5180');
	});

	it('JSON이 아니거나 모양이 다르면 실패', async () => {
		const html = async () => new Response('<html></html>', { status: 200 });
		await expect(fetchPreviewVenueMap(html, new URL(EDITOR), 'ko')).rejects.toThrow(/HTTP_200/);
		const wrong = async () => jsonResponse(200, { success: true, data: { status: 'READY' } });
		await expect(fetchPreviewVenueMap(wrong, new URL(EDITOR), 'ko')).rejects.toThrow(
			/PublicVenueMap/
		);
	});
});

// 운영 빌드(pnpm build)의 산출물에는 미리보기 분기가 없어야 한다(import.meta.env.DEV가 false라 빠진다).
// 산출물이 없으면(빌드 전) 건너뛴다 — 빌드 뒤 `pnpm test`로 확인한다.
const OUTPUT_DIRS = ['.svelte-kit/output', '.svelte-kit/cloudflare'];
const builtFiles = OUTPUT_DIRS.filter((dir) => existsSync(dir)).flatMap((dir) => walk(dir));

function walk(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return walk(path);
		return /\.(js|mjs|html|json)$/.test(name) ? [path] : [];
	});
}

describe.skipIf(builtFiles.length === 0)('운영 빌드 산출물', () => {
	it.each(['mapPreview', '__map-editor', '배치도 에디터 미리보기', 'localhost:*'])(
		'%s 문자열이 없다',
		(needle) => {
			const found = builtFiles.filter((file) => readFileSync(file, 'utf8').includes(needle));
			expect(found).toEqual([]);
		}
	);
});
