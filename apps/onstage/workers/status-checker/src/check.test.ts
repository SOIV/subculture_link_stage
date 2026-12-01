import { describe, expect, it, vi } from 'vitest';
import { loadIncidents, loadMonitor, type ComponentCheck } from 'status-core';
import { createFakeD1 } from 'status-core/testing';
import { checkAll, draftFor, probe, runCheck, targetsFromEnv, type CheckerEnv } from './check.ts';

const T = Date.parse('2026-12-02T03:00:00Z');
const env: CheckerEnv = {
	DB: undefined as unknown as D1Database,
	ONSTAGE_URL: 'https://onstage.test/',
	BACKSTAGE_URL: 'https://backstage.test/',
	API_HEALTH_URL: 'https://api.test/v1/health',
	DB_HEALTH_URL: 'https://api.test/v1/health/db',
	STATUS_PAGE_URL: 'https://onstage.test/status'
};

describe('probe', () => {
	it('응답 시간·상태 코드를 재고, db만 본문을 남긴다', async () => {
		let now = 1000;
		const fetch = vi.fn(async () => {
			now += 120;
			return new Response('{"success":true,"data":{"status":"ok","latencyMs":9}}');
		});
		const clock = () => now;
		const page = await probe({ url: 'x', kind: 'page', timeoutMs: 1000 }, { fetch, clock });
		expect(page).toEqual({ checkedAt: 1000, httpStatus: 200, responseMs: 120, body: null });
		const db = await probe({ url: 'x', kind: 'db', timeoutMs: 1000 }, { fetch, clock });
		expect(db.body).toContain('latencyMs');
		const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
		expect(init).toMatchObject({ redirect: 'manual' });
	});

	it('네트워크 오류·타임아웃은 응답 없음', async () => {
		const fetch = vi.fn(async () => {
			throw new DOMException('timeout', 'TimeoutError');
		});
		const r = await probe({ url: 'x', kind: 'page', timeoutMs: 1 }, { fetch, clock: () => 5 });
		expect(r).toEqual({ checkedAt: 5, httpStatus: null, responseMs: null, body: null });
	});

	it('대상 넷을 판정한다 (API가 죽으면 DB는 보류)', async () => {
		const fetch = vi.fn(async (url: string | URL | Request) => {
			const u = String(url);
			if (u.startsWith('https://api.test')) throw new TypeError('network');
			return new Response('<html>', { status: u.includes('backstage') ? 302 : 200 });
		});
		const checks = await checkAll(targetsFromEnv(env), { fetch: fetch as typeof globalThis.fetch });
		expect(Object.fromEntries(checks.map((c) => [c.component, c.state]))).toEqual({
			onstage: 'ok',
			backstage: 'ok',
			api: 'down',
			db: 'unknown'
		});
	});
});

const results = (states: Partial<Record<ComponentCheck['component'], ComponentCheck['state']>>) =>
	(['onstage', 'backstage', 'api', 'db'] as const).map((component) => ({
		component,
		checkedAt: T,
		state: states[component] ?? 'ok',
		httpStatus: states[component] === 'down' ? 503 : 200,
		responseMs: 100
	}));

describe('runCheck', () => {
	it('두 번 연속 다운이면 확정·초안·알림, 회복하면 초안 연결만 끊는다', async () => {
		const { d1 } = createFakeD1();
		const notify = vi.fn(async () => {});
		const run = (minute: number, states: Parameters<typeof results>[0]) =>
			runCheck({
				db: d1,
				now: T + minute * 60_000,
				check: async () => results(states),
				notify,
				statusUrl: env.STATUS_PAGE_URL
			});

		await run(0, {});
		const first = await run(1, { api: 'down', db: 'unknown' });
		expect(first.skipped || first.transition).toBeNull();
		const second = await run(2, { api: 'down', db: 'unknown' });
		expect(second.skipped).toBe(false);
		if (second.skipped) return;
		expect(second.transition).toEqual({ from: 'up', to: 'down' });
		expect(second.draftId).not.toBeNull();
		expect(notify).toHaveBeenCalledTimes(1);
		expect(String(notify.mock.calls[0])).toContain('초안');

		const [draft] = await loadIncidents(d1, { publishedOnly: false });
		expect(draft).toMatchObject({
			title: 'API 응답 없음',
			components: ['api'],
			impact: 'critical',
			published: false,
			auto: true
		});
		// 공개 목록에는 없다
		expect(await loadIncidents(d1, { publishedOnly: true })).toEqual([]);

		await run(3, {});
		await run(4, {});
		expect((await loadMonitor(d1)).draftIncidentId).toBeNull();
		expect(notify).toHaveBeenCalledTimes(2);
	});

	it('같은 분에 두 번 돌면 두 번째는 건너뛰고, 알림이 실패해도 멈추지 않는다', async () => {
		const { d1 } = createFakeD1();
		const notify = vi.fn(async () => {
			throw new Error('webhook down');
		});
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		const deps = { db: d1, notify, statusUrl: env.STATUS_PAGE_URL };
		await runCheck({ ...deps, now: T, check: async () => results({}) });
		expect(
			(await runCheck({ ...deps, now: T + 10_000, check: async () => results({}) })).skipped
		).toBe(true);
		await runCheck({ ...deps, now: T + 60_000, check: async () => results({ onstage: 'down' }) });
		const r = await runCheck({
			...deps,
			now: T + 120_000,
			check: async () => results({ onstage: 'down' })
		});
		expect(r.skipped).toBe(false);
		expect(error).toHaveBeenCalled();
		error.mockRestore();
	});

	it('자동 초안 영향도: 핵심(API·DB)이 아니면 일부 영향', () => {
		expect(draftFor(results({ backstage: 'down' }))).toMatchObject({
			title: 'Backstage 응답 없음',
			impact: 'major'
		});
		expect(draftFor(results({ db: 'down' })).impact).toBe('critical');
	});
});
