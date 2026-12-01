import { describe, expect, it } from 'vitest';
import {
	CHECK_STALE_MS,
	judgeProbe,
	liveComponents,
	nextMonitor,
	observedState,
	readDbHealth,
	type ProbeOutcome
} from './judge.ts';
import {
	componentsLevel,
	componentWithIncidents,
	dayLevel,
	formatUptime,
	overallLevel,
	uptimeRatio
} from './levels.ts';
import { kstDay, recentDays } from './time.ts';

const T = Date.parse('2026-12-02T03:00:00Z');
const outcome = (o: Partial<ProbeOutcome>): ProbeOutcome => ({
	checkedAt: T,
	httpStatus: 200,
	responseMs: 120,
	body: null,
	...o
});
const dbBody = (status: string, latencyMs: unknown = 12) =>
	JSON.stringify({ success: status === 'ok', data: { status, latencyMs } });

describe('judgeProbe — 페이지', () => {
	it('2xx·3xx는 정상, 느리면 성능 저하', () => {
		expect(judgeProbe('onstage', 'page', outcome({})).state).toBe('ok');
		expect(judgeProbe('backstage', 'page', outcome({ httpStatus: 302 })).state).toBe('ok');
		expect(judgeProbe('onstage', 'page', outcome({ responseMs: 4_000 })).state).toBe('degraded');
	});
	it('그 밖의 응답·응답 없음은 다운, 429는 보류', () => {
		expect(judgeProbe('onstage', 'page', outcome({ httpStatus: 500 })).state).toBe('down');
		expect(judgeProbe('onstage', 'page', outcome({ httpStatus: 404 })).state).toBe('down');
		const none = judgeProbe('onstage', 'page', outcome({ httpStatus: null, responseMs: null }));
		expect(none).toMatchObject({ state: 'down', responseMs: null });
		expect(judgeProbe('onstage', 'page', outcome({ httpStatus: 429 })).state).toBe('unknown');
	});
});

describe('judgeProbe — API·DB', () => {
	it('API는 200만 정상 (리다이렉트도 다운)', () => {
		expect(judgeProbe('api', 'health', outcome({})).state).toBe('ok');
		expect(judgeProbe('api', 'health', outcome({ httpStatus: 301 })).state).toBe('down');
	});
	it('DB: 200 + ok면 정상, 응답 시간은 latencyMs', () => {
		const r = judgeProbe('db', 'db', outcome({ body: dbBody('ok', 14) }));
		expect(r).toMatchObject({ state: 'ok', responseMs: 14 });
		expect(judgeProbe('db', 'db', outcome({ body: dbBody('ok', 1500) })).state).toBe('degraded');
	});
	it('DB: 503 또는 status down이면 다운', () => {
		expect(
			judgeProbe('db', 'db', outcome({ httpStatus: 503, body: dbBody('down', 2000) })).state
		).toBe('down');
		expect(judgeProbe('db', 'db', outcome({ httpStatus: 503, body: 'oops' })).state).toBe('down');
		expect(judgeProbe('db', 'db', outcome({ body: dbBody('down') })).state).toBe('down');
	});
	it('DB: 응답 없음·404·이상한 본문·429는 판정 보류 (API 쪽 문제)', () => {
		expect(judgeProbe('db', 'db', outcome({ httpStatus: null })).state).toBe('unknown');
		expect(judgeProbe('db', 'db', outcome({ httpStatus: 404, body: '{}' })).state).toBe('unknown');
		expect(judgeProbe('db', 'db', outcome({ body: 'not json' })).state).toBe('unknown');
		expect(judgeProbe('db', 'db', outcome({ httpStatus: 429 })).state).toBe('unknown');
	});
	it('readDbHealth는 이상한 latencyMs를 버린다', () => {
		expect(readDbHealth(dbBody('ok', -1))).toEqual({ status: 'ok', latencyMs: null });
		expect(readDbHealth(dbBody('ok', '12'))).toEqual({ status: 'ok', latencyMs: null });
		expect(readDbHealth(null)).toBeNull();
	});
});

describe('liveComponents', () => {
	it('오래된 확인·없는 구성 요소는 unknown', () => {
		const live = liveComponents(
			[
				{ component: 'api', checkedAt: T, state: 'ok', httpStatus: 200, responseMs: 90 },
				{
					component: 'db',
					checkedAt: T - CHECK_STALE_MS - 1,
					state: 'ok',
					httpStatus: 200,
					responseMs: 9
				}
			],
			T + 1000
		);
		expect(live.api).toEqual({ state: 'ok', responseMs: 90, checkedAt: T });
		expect(live.db.state).toBe('unknown');
		expect(live.onstage).toEqual({ state: 'unknown', responseMs: null, checkedAt: null });
	});
});

describe('전체 단계', () => {
	const all = (s: 'ok' | 'degraded' | 'down' | 'unknown') =>
		({ onstage: s, backstage: s, api: s, db: s }) as const;

	it('구성 요소로 정한다', () => {
		expect(componentsLevel(all('ok'))).toBe('operational');
		expect(componentsLevel(all('unknown'))).toBe('unknown');
		expect(componentsLevel({ ...all('ok'), api: 'degraded' })).toBe('degraded');
		expect(componentsLevel({ ...all('ok'), backstage: 'down' })).toBe('partial');
		// API가 멈추면 DB는 판정 보류지만 전체는 큰 장애
		expect(componentsLevel({ ...all('ok'), api: 'down', db: 'unknown' })).toBe('major');
		expect(componentsLevel({ ...all('ok'), db: 'down' })).toBe('major');
		expect(componentsLevel({ ...all('unknown'), onstage: 'down' })).toBe('major');
	});

	it('진행 중 장애가 더 나쁘면 그쪽', () => {
		expect(overallLevel(all('ok'), ['major'])).toBe('partial');
		expect(overallLevel({ ...all('ok'), backstage: 'down' }, ['minor'])).toBe('partial');
		expect(overallLevel(all('unknown'), [])).toBe('unknown');
		expect(overallLevel(all('unknown'), ['critical'])).toBe('major');
		expect(componentWithIncidents('ok', ['minor'])).toBe('degraded');
		expect(componentWithIncidents('unknown', ['major'])).toBe('down');
	});
});

describe('가동률', () => {
	const day = (o: Partial<{ total: number; up: number; degraded: number; down: number }>) => ({
		day: '2026-12-01',
		total: 1440,
		up: 1440,
		degraded: 0,
		down: 0,
		...o
	});
	it('막대 색', () => {
		expect(dayLevel(undefined)).toBe('none');
		expect(dayLevel(day({}))).toBe('ok');
		expect(dayLevel(day({ degraded: 3 }))).toBe('degraded');
		expect(dayLevel(day({ down: 3 }))).toBe('partial');
		expect(dayLevel(day({ down: 30 }))).toBe('major');
		expect(dayLevel(day({ total: 60, down: 3 }))).toBe('major');
	});
	it('성능 저하는 가동으로 치고, 100%가 아니면 100으로 올리지 않는다', () => {
		expect(uptimeRatio([])).toBeNull();
		expect(uptimeRatio([day({ degraded: 100 })])).toBe(1);
		expect(formatUptime(uptimeRatio([day({ down: 1 }), day({})])!)).toBe('99.96');
		expect(formatUptime(0.99999)).toBe('99.99');
		expect(formatUptime(1)).toBe('100');
	});
});

describe('확정 상태', () => {
	it('두 번 연속이어야 바뀌고, unknown은 무시', () => {
		const first = nextMonitor(null, 'up', T);
		expect(first.transition).toBeNull();
		const once = nextMonitor(first.monitor, 'down', T + 60_000);
		expect(once.transition).toBeNull();
		const skip = nextMonitor(once.monitor, 'unknown', T + 120_000);
		expect(skip.monitor).toEqual(once.monitor);
		const twice = nextMonitor(skip.monitor, 'down', T + 180_000);
		expect(twice.transition).toEqual({ from: 'up', to: 'down' });
		expect(nextMonitor(twice.monitor, 'up', T).transition).toBeNull();
	});
	it('observedState', () => {
		expect(observedState(['ok', 'unknown'])).toBe('up');
		expect(observedState(['ok', 'degraded'])).toBe('degraded');
		expect(observedState(['degraded', 'down'])).toBe('down');
		expect(observedState(['unknown'])).toBe('unknown');
	});
});

describe('한국 시간 날짜', () => {
	it('UTC 15시가 한국 다음 날', () => {
		expect(kstDay(Date.parse('2026-12-01T15:00:00Z'))).toBe('2026-12-02');
		expect(recentDays(Date.parse('2026-12-01T15:00:00Z'), 3)).toEqual([
			'2026-11-30',
			'2026-12-01',
			'2026-12-02'
		]);
	});
});
