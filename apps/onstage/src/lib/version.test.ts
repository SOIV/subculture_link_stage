import { describe, expect, it } from 'vitest';
import { formatVersionDay } from './format';
import {
	MAIN_CHANNEL,
	formatVersion,
	parseVersion,
	sameDaySequence,
	versionChannel,
	versionDay
} from './version';

describe('앱 버전(YYMMDD.채널.순번)', () => {
	it('Cloudflare 빌드의 브랜치로 채널을 정한다 — 오픈베타 동안 main은 BETA, beta도 BETA, 다른 브랜치는 DEV, 밖은 LOCAL', () => {
		expect(MAIN_CHANNEL).toBe('BETA');
		expect(versionChannel({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'main' })).toBe('BETA');
		expect(versionChannel({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'beta' })).toBe('BETA');
		expect(versionChannel({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'SOIV/feature' })).toBe('DEV');
		expect(versionChannel({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'beta-test' })).toBe('DEV');
		expect(versionChannel({ WORKERS_CI: '1' })).toBe('DEV');
		expect(versionChannel({ WORKERS_CI_BRANCH: 'main' })).toBe('LOCAL');
		expect(versionChannel({ WORKERS_CI_BRANCH: 'beta' })).toBe('LOCAL');
		expect(versionChannel({})).toBe('LOCAL');
	});

	it('정식 출시 뒤(MAIN_CHANNEL = LIVE)에는 main만 LIVE가 되고 beta는 BETA 그대로다', () => {
		expect(versionChannel({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'main' }, 'LIVE')).toBe('LIVE');
		expect(versionChannel({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'beta' }, 'LIVE')).toBe('BETA');
		expect(versionChannel({ WORKERS_CI: '1', WORKERS_CI_BRANCH: 'dev' }, 'LIVE')).toBe('DEV');
		expect(versionChannel({}, 'LIVE')).toBe('LOCAL');
	});

	it('날짜는 한국 시간 기준이다', () => {
		expect(versionDay(new Date('2026-12-21T14:59:59Z'))).toBe('2026-12-21');
		expect(versionDay(new Date('2026-12-21T15:00:00Z'))).toBe('2026-12-22');
	});

	it('그날 순번은 빌드한 커밋과 같은 날(한국 시간) 커밋이 이어지는 동안 센다', () => {
		const times = [
			'2026-12-21T12:00:00+09:00',
			'2026-12-21T09:00:00+09:00',
			'2026-12-21T00:10:00+09:00',
			'2026-12-20T23:50:00+09:00',
			'2026-12-21T08:00:00+09:00'
		].map((text) => new Date(text));
		expect(sameDaySequence(times)).toBe(3);
		expect(sameDaySequence(times.slice(3))).toBe(1);
		expect(sameDaySequence([])).toBe(1);
	});

	it('값을 만들고 다시 나눈다', () => {
		expect(formatVersion('2026-12-21', 'LIVE', 1)).toBe('261221.LIVE.1');
		expect(formatVersion('2026-12-21', 'BETA', 3)).toBe('261221.BETA.3');
		expect(formatVersion('2026-01-05', 'DEV', 12)).toBe('260105.DEV.12');
		expect(formatVersion('2026-01-05', 'LOCAL', 0)).toBe('260105.LOCAL.1');
		expect(parseVersion('261221.LIVE.1')).toEqual({
			day: '2026-12-21',
			channel: 'LIVE',
			sequence: 1
		});
		expect(parseVersion('260105.DEV.12')?.sequence).toBe(12);
		expect(parseVersion('261221.BETA.2')).toEqual({
			day: '2026-12-21',
			channel: 'BETA',
			sequence: 2
		});
		expect(parseVersion('1734750000000')).toBeNull();
		expect(parseVersion('261221.PROD.1')).toBeNull();
	});

	it('설정 메뉴의 날짜는 언어별로, 시간대에 밀리지 않게 보여 준다', () => {
		expect(formatVersionDay('ko', '2026-12-21')).toBe('2026년 12월 21일');
		expect(formatVersionDay('ja', '2026-12-21')).toBe('2026年12月21日');
		expect(formatVersionDay('en', '2026-12-21')).toBe('December 21, 2026');
	});
});
