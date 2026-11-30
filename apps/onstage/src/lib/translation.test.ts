import { describe, expect, it } from 'vitest';
import { needsTranslationReview } from './translation';

const machineKo = { source: 'MACHINE', status: 'REVIEW_REQUIRED', sourceLocale: 'ko' };

describe('needsTranslationReview', () => {
	it('지금 언어가 원문 언어가 아니고 검수 전(REVIEW_REQUIRED)일 때만 표시한다', () => {
		expect(needsTranslationReview(machineKo, 'en')).toBe(true);
		expect(needsTranslationReview({ ...machineKo, status: 'GENERATED' }, 'en')).toBe(false);
	});

	it('지금 언어가 원문 언어(sourceLocale)면 표시하지 않는다', () => {
		expect(needsTranslationReview(machineKo, 'ko')).toBe(false);
		expect(needsTranslationReview({ ...machineKo, sourceLocale: 'ja' }, 'ko')).toBe(true);
	});

	it('출처가 공식(OFFICIAL)이면 표시하지 않는다', () => {
		expect(needsTranslationReview({ ...machineKo, source: 'OFFICIAL' }, 'en')).toBe(false);
	});

	it('translation이 없거나(이전 API) null이면 표시하지 않는다', () => {
		expect(needsTranslationReview(undefined, 'en')).toBe(false);
		expect(needsTranslationReview(null, 'en')).toBe(false);
	});
});
