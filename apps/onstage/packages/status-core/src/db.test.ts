import { describe, expect, it } from 'vitest';
import {
	addIncidentUpdate,
	createIncident,
	createNotice,
	deleteDraftIncident,
	endNotice,
	loadActiveNotices,
	loadDaily,
	loadIncidents,
	loadLastRunAt,
	loadLatestChecks,
	loadMonitor,
	pruneRecords,
	recordRun,
	saveMonitor
} from './db.ts';
import type { ComponentCheck } from './judge.ts';
import { DAY_MS, kstDay } from './time.ts';
import { createFakeD1 } from './testing/index.ts';

const T = Date.parse('2026-12-02T03:00:30Z');
const check = (c: Partial<ComponentCheck> & Pick<ComponentCheck, 'component'>): ComponentCheck => ({
	checkedAt: T,
	state: 'ok',
	httpStatus: 200,
	responseMs: 100,
	...c
});

describe('recordRun', () => {
	it('1분 기록·하루 요약을 쌓고, 같은 분 두 번째는 건너뛴다', async () => {
		const { d1 } = createFakeD1();
		const checks = [
			check({ component: 'onstage', responseMs: 200 }),
			check({ component: 'api', state: 'degraded', responseMs: 3500 }),
			check({ component: 'backstage', state: 'down', httpStatus: 502, responseMs: null }),
			check({ component: 'db', state: 'unknown', httpStatus: null, responseMs: null })
		];
		expect(await recordRun(d1, { checks, now: T })).toBe(true);
		expect(await recordRun(d1, { checks, now: T + 5_000 })).toBe(false);
		expect(await recordRun(d1, { checks, now: T + 60_000 })).toBe(true);

		const daily = await loadDaily(d1, kstDay(T));
		expect(daily.onstage?.[0]).toMatchObject({ total: 2, up: 2, avgResponseMs: 200 });
		expect(daily.api?.[0]).toMatchObject({ total: 2, degraded: 2 });
		expect(daily.backstage?.[0]).toMatchObject({ total: 2, down: 2, avgResponseMs: null });
		// 판정 보류는 세지 않는다
		expect(daily.db).toBeUndefined();

		expect(await loadLastRunAt(d1)).toBe(T + 60_000);
		const latest = await loadLatestChecks(d1, T + 60_000);
		expect(latest.map((c) => c.component).sort()).toEqual(['api', 'backstage', 'db', 'onstage']);
		expect(latest.find((c) => c.component === 'db')?.state).toBe('unknown');
	});

	it('오래된 기록을 지운다', async () => {
		const { d1, sqlite } = createFakeD1();
		await recordRun(d1, { checks: [check({ component: 'api' })], now: T - 8 * DAY_MS });
		await recordRun(d1, { checks: [check({ component: 'api' })], now: T });
		await pruneRecords(d1, T);
		const count = sqlite.prepare('SELECT COUNT(*) AS n FROM status_checks').get() as { n: number };
		expect(count.n).toBe(1);
	});
});

describe('장애·공지', () => {
	it('초안은 지울 수 있고 공개한 것은 못 지운다, 해결하면 해결 시각', async () => {
		const { d1 } = createFakeD1();
		const draft = await createIncident(d1, {
			title: 'API 응답 없음',
			components: ['api'],
			impact: 'critical',
			status: 'investigating',
			body: '확인 중',
			published: false,
			auto: true,
			startedAt: T,
			now: T
		});
		await saveMonitor(d1, { state: 'down', since: T, pendingState: null, pendingCount: 0 }, draft);
		const shown = await createIncident(d1, {
			title: 'Backstage 느림',
			components: ['backstage'],
			impact: 'minor',
			status: 'investigating',
			body: '확인 중',
			published: true,
			startedAt: T,
			now: T
		});
		expect(await deleteDraftIncident(d1, shown)).toBe(false);
		expect(await deleteDraftIncident(d1, draft)).toBe(true);
		expect((await loadMonitor(d1)).draftIncidentId).toBeNull();

		expect(
			await addIncidentUpdate(d1, {
				incidentId: shown,
				status: 'resolved',
				body: '해결',
				now: T + 1
			})
		).toBe(true);
		const [incident] = await loadIncidents(d1, { publishedOnly: true });
		expect(incident).toMatchObject({ status: 'resolved', resolvedAt: T + 1 });
		expect(incident.updates.map((u) => u.status)).toEqual(['investigating', 'resolved']);
	});

	it('공지는 표시 기간 안에서만, 내리면 사라진다', async () => {
		const { d1 } = createFakeD1();
		const id = await createNotice(d1, {
			kind: 'maintenance',
			title: '점검',
			body: '',
			startsAt: T - 1000,
			endsAt: null,
			now: T
		});
		await createNotice(d1, {
			kind: 'notice',
			title: '나중',
			body: '',
			startsAt: T + DAY_MS,
			endsAt: null,
			now: T
		});
		expect((await loadActiveNotices(d1, T)).map((n) => n.id)).toEqual([id]);
		expect(await endNotice(d1, id, T)).toBe(true);
		expect(await loadActiveNotices(d1, T + 1)).toEqual([]);
	});
});
