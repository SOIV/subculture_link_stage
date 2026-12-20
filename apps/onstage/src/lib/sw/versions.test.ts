import { describe, expect, it } from 'vitest';
import { cachesToDelete, legacyApiCache, nextVersionHistory, previousAssetCache } from './versions';

const A = '261220.LIVE.1';
const B = '261221.LIVE.1';
const C = '261221.LIVE.2';

describe('새 버전으로 넘어갈 때 남길 캐시', () => {
	it('활성화된 버전 기록은 지금 버전을 맨 뒤에 두고 두 개까지 남긴다', () => {
		expect(nextVersionHistory([], A)).toEqual([A]);
		expect(nextVersionHistory([A], B)).toEqual([A, B]);
		expect(nextVersionHistory([A, B], C)).toEqual([B, C]);
		// 같은 버전이 다시 활성화돼도(같은 커밋을 다시 배포) 한 번만 남긴다.
		expect(nextVersionHistory([A, B], B)).toEqual([A, B]);
		expect(nextVersionHistory([1, null, A], B)).toEqual([A, B]);
	});

	it('바로 앞에 활성화됐던 버전의 앱 파일 캐시를 남긴다 — 설치하다 실패한 버전은 고르지 않는다', () => {
		const keys = [
			`scls-onstage-assets-${A}`,
			'scls-onstage-assets-261221.LIVE.9', // 설치 실패로 반쯤 찬 캐시
			`scls-onstage-assets-${C}`
		];
		expect(previousAssetCache(keys, [A, C], C)).toBe(`scls-onstage-assets-${A}`);
		// 기록에 있는 앞 버전 캐시가 없으면 남길 것이 없다.
		expect(previousAssetCache([`scls-onstage-assets-${C}`], [A, C], C)).toBeUndefined();
	});

	it('기록이 없으면(이 규칙 전의 worker에서 넘어옴) 가장 나중에 만든 다른 앱 파일 캐시를 남긴다', () => {
		const keys = [
			'scls-onstage-assets-1700000000000',
			'scls-onstage-pages-1734000000000',
			'scls-onstage-assets-1734000000000',
			`scls-onstage-assets-${B}`
		];
		expect(previousAssetCache(keys, [B], B)).toBe('scls-onstage-assets-1734000000000');
		expect(previousAssetCache([`scls-onstage-assets-${B}`], [B], B)).toBeUndefined();
	});

	it('이 앱이 만든 캐시 중 남길 것 밖만 지운다', () => {
		const keys = [
			'scls-onstage-assets-1734000000000',
			'scls-onstage-pages-1734000000000',
			'scls-onstage-api-1734000000000',
			`scls-onstage-assets-${B}`,
			`scls-onstage-pages-${B}`,
			'scls-onstage-api',
			'scls-onstage-fonts',
			'scls-onstage-meta',
			'assets-1700000000000',
			'fonts',
			'other-app-cache'
		];
		const keep = [
			`scls-onstage-assets-${B}`,
			`scls-onstage-pages-${B}`,
			'scls-onstage-api',
			'scls-onstage-fonts',
			'scls-onstage-meta',
			'scls-onstage-assets-1734000000000'
		];
		expect(cachesToDelete(keys, keep)).toEqual([
			'scls-onstage-pages-1734000000000',
			'scls-onstage-api-1734000000000',
			'assets-1700000000000',
			'fonts'
		]);
	});

	it('버전별로 두던 API 저장본은 가장 나중 것을 옮겨 온다(버전 없는 저장본은 대상이 아니다)', () => {
		expect(
			legacyApiCache([
				'scls-onstage-api-1700000000000',
				'scls-onstage-api',
				'scls-onstage-api-1734000000000'
			])
		).toBe('scls-onstage-api-1734000000000');
		expect(legacyApiCache(['scls-onstage-api', 'api-1700000000000'])).toBeUndefined();
	});
});
