// 콘텐츠(행사·시리즈 이름) 번역 출처 판단. API의 translation 칸 모양은 행사·시리즈·장소가 같다(장소는 화면에 표시하지 않음).
import type { EventTranslation } from './api';

/**
 * 공식 표기가 없는 언어라 이 화면이 직접 옮긴 이름인지(번역 검수 전) — "자동 번역" 표시 조건.
 * 시리즈의 translation은 새 API부터 오므로, 칸이 없으면(이전 응답) 표시하지 않는다.
 */
export function needsTranslationReview(translation: EventTranslation | undefined): boolean {
	return translation?.status === 'REVIEW_REQUIRED';
}
