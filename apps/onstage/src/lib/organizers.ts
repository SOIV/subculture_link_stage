import type { EventOrganizer } from './api';
import { t, type Locale, type MessageKey } from './i18n';

/**
 * 행사 상세 주최 칸의 묶음 순서. 주최 쪽은 주최 → 주최사 → 공동 주최 → 주관으로 세우고,
 * 스폰서·후원(메인 스폰서·공식 스폰서·후원)은 서로 위아래를 두지 않는다 — 행사마다 쓰는 명칭이
 * 달라 이름을 나눠 둔 것뿐이라 같은 묶음 안에서는 행사에 등록된 순서를 그대로 따른다.
 * 화면이 모르는 역할은 맨 뒤.
 */
const ROLE_GROUP: Record<string, number> = {
	HOST: 0,
	HOST_COMPANY: 1,
	CO_HOST: 2,
	SUPERVISOR: 3,
	MAIN_SPONSOR: 4,
	OFFICIAL_SPONSOR: 4,
	SPONSOR: 4
};
const UNKNOWN_GROUP = 5;

function roleGroup(role: string): number {
	return Object.hasOwn(ROLE_GROUP, role) ? ROLE_GROUP[role] : UNKNOWN_GROUP;
}

/** 주최 칸 표시 순서로 정렬한 새 배열. 같은 묶음 안에서는 받은 순서를 지킨다(안정 정렬). */
export function sortOrganizers<T extends Pick<EventOrganizer, 'role'>>(
	organizers: readonly T[]
): T[] {
	return [...organizers].sort((a, b) => roleGroup(a.role) - roleGroup(b.role));
}

/** 역할 이름. 화면이 모르는 역할이면 키를 그대로 내보이지 않고 무난한 이름('참여')을 쓴다. */
export function organizerRoleLabel(locale: Locale, role: string): string {
	const key = Object.hasOwn(ROLE_GROUP, role) ? (`role.${role}` as MessageKey) : 'role.OTHER';
	return t(locale, key);
}
