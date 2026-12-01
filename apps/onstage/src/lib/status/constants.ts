/** 상태 페이지 기간 — 서버(public.server.ts)와 화면이 같이 쓴다 */

/** 가동률 막대 길이 */
export const UPTIME_DAYS = 90;
/** 좁은 화면에서 보이는 막대 길이 */
export const RECENT_DAYS = 30;
/** 지난 장애를 보여 주는 기간 */
export const PAST_DAYS = 90;

/** 상태 페이지·관리·요약 API 경로인지 — service worker는 이 주소들을 저장하지 않는다(지난 상태를 보여 주면 안 된다) */
export function isStatusPath(pathname: string): boolean {
	return /^\/(?:(?:ja|en)\/)?status(?:\/|$)/.test(pathname) || pathname.startsWith('/api/status/');
}
