// 콘텐츠(행사·시리즈 이름) 번역 출처 판단. API의 translation 칸 모양은 행사·시리즈·장소가 같다(장소는 화면에 표시하지 않음).
import type { EventTranslation } from './api';

/**
 * 지금 보는 언어(locale)의 이름이 자동 번역(번역 검수 전)인지 — "자동 번역" 표시 조건.
 * - 새 API의 machineTranslated가 있으면 그 값을 그대로 따른다.
 * - (옛 응답) 지금 언어가 원문 언어(sourceLocale)면 원문이므로 표시하지 않는다.
 * - 출처가 공식(OFFICIAL)이면 표시하지 않는다.
 * - 시리즈의 translation은 새 API부터 오므로, 칸이 없으면(이전 응답) 표시하지 않는다.
 */
export function needsTranslationReview(
	translation: EventTranslation | undefined,
	locale: string
): boolean {
	if (!translation) return false;
	// 새 API: 요청 언어 기준으로 원문 여부·자동 번역 여부를 직접 알려 준다.
	if (typeof translation.machineTranslated === 'boolean') return translation.machineTranslated;
	// 옛 API 대체 조건.
	if (translation.sourceLocale && translation.sourceLocale === locale) return false;
	if (translation.source === 'OFFICIAL') return false;
	return translation.status === 'REVIEW_REQUIRED';
}
