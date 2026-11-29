import { describe, expect, it } from 'vitest';
import { needsTranslationReview } from './translation';

describe('needsTranslationReview', () => {
	it('검수 전(REVIEW_REQUIRED)일 때만 표시한다', () => {
		expect(
			needsTranslationReview({ source: 'MACHINE', status: 'REVIEW_REQUIRED', sourceLocale: 'ko' })
		).toBe(true);
		expect(
			needsTranslationReview({ source: 'MACHINE', status: 'GENERATED', sourceLocale: 'ko' })
		).toBe(false);
	});

	it('translation이 없거나(이전 API) null이면 표시하지 않는다', () => {
		expect(needsTranslationReview(undefined)).toBe(false);
		expect(needsTranslationReview(null)).toBe(false);
	});
});
