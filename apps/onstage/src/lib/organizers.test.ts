import { describe, expect, it } from 'vitest';
import type { EventOrganizer } from './api';
import { organizerRoleLabel, sortOrganizers } from './organizers';
import { eventDetail } from './test-fixtures';

function org(id: string, role: string, oneOff?: boolean): EventOrganizer {
	return { id, slug: id, name: id, role, ...(oneOff === undefined ? {} : { oneOff }) };
}

describe('sortOrganizers', () => {
	it('주최 쪽은 주최 → 주최사 → 공동 주최 → 주관, 그 뒤에 스폰서·후원, 모르는 역할은 맨 뒤', () => {
		const sorted = sortOrganizers([
			org('a', 'SPONSOR'),
			org('b', 'MYSTERY'),
			org('c', 'SUPERVISOR'),
			org('d', 'CO_HOST'),
			org('e', 'HOST_COMPANY'),
			org('f', 'HOST')
		]);
		expect(sorted.map((o) => o.id)).toEqual(['f', 'e', 'd', 'c', 'a', 'b']);
	});

	it('메인 스폰서·공식 스폰서·후원은 서로 위아래 없이 등록된 순서대로', () => {
		const input = [
			org('s1', 'SPONSOR'),
			org('o1', 'OFFICIAL_SPONSOR'),
			org('h', 'HOST'),
			org('m1', 'MAIN_SPONSOR'),
			org('o2', 'OFFICIAL_SPONSOR')
		];
		expect(sortOrganizers(input).map((o) => o.id)).toEqual(['h', 's1', 'o1', 'm1', 'o2']);
		// 원본은 건드리지 않는다
		expect(input[0].id).toBe('s1');
	});

	it('1회성 주최(oneOff)도 같은 규칙으로 섞여 보인다', () => {
		const event = eventDetail({
			organizers: [org('spon', 'OFFICIAL_SPONSOR'), org('committee', 'HOST', true)]
		});
		expect(sortOrganizers(event.organizers).map((o) => [o.id, o.oneOff ?? false])).toEqual([
			['committee', true],
			['spon', false]
		]);
	});
});

describe('organizerRoleLabel', () => {
	it('새 역할 두 개의 이름', () => {
		expect(organizerRoleLabel('ko', 'HOST_COMPANY')).toBe('주최사');
		expect(organizerRoleLabel('ja', 'HOST_COMPANY')).toBe('主催社');
		expect(organizerRoleLabel('en', 'HOST_COMPANY')).toBe('Organizing company');
		expect(organizerRoleLabel('ko', 'OFFICIAL_SPONSOR')).toBe('공식 스폰서');
		expect(organizerRoleLabel('ja', 'OFFICIAL_SPONSOR')).toBe('オフィシャルスポンサー');
		expect(organizerRoleLabel('en', 'OFFICIAL_SPONSOR')).toBe('Official sponsor');
	});

	it('모르는 역할은 키 대신 무난한 이름', () => {
		expect(organizerRoleLabel('ko', 'MYSTERY')).toBe('참여');
		expect(organizerRoleLabel('ja', 'MYSTERY')).toBe('参加');
		expect(organizerRoleLabel('en', 'MYSTERY')).toBe('Participant');
		expect(organizerRoleLabel('en', 'toString')).toBe('Participant');
	});
});
