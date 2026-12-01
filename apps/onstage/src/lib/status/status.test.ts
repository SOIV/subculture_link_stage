import { describe, expect, it } from 'vitest';
import { createIncident, createNotice, recordRun, type ComponentCheck } from 'status-core';
import { createFakeD1 } from 'status-core/testing';
import { withAud, withCheckerD1, withOnstageD1 } from '../../../scripts/status-config.mjs';
import { parseKstDateTime, parseNewIncident, parseNotice, toKstInput } from './admin-forms';
import { isStatusPath } from './constants';
import { formatAgo, groupPastIncidents } from './format';
import { buildPublicStatus, toSummary } from './public.server';
import { renderRichText } from './rich-text';

const T = Date.parse('2026-12-02T03:00:30Z');

const checks = (states: Partial<Record<ComponentCheck['component'], ComponentCheck['state']>>) =>
	(['onstage', 'backstage', 'api', 'db'] as const).map((component) => ({
		component,
		checkedAt: T,
		state: states[component] ?? 'ok',
		httpStatus: 200,
		responseMs: 100
	}));

describe('공개 상태 데이터', () => {
	it('초안·내부 칸은 싣지 않고, 진행 중 장애가 전체 단계를 올린다', async () => {
		const { d1 } = createFakeD1();
		await recordRun(d1, { checks: checks({ api: 'degraded' }), now: T });
		await createIncident(d1, {
			title: '비공개 초안',
			components: ['db'],
			impact: 'critical',
			status: 'investigating',
			body: '<script>alert(1)</script>',
			published: false,
			auto: true,
			startedAt: T,
			now: T
		});
		await createIncident(d1, {
			title: 'Backstage 접속 불가',
			components: ['backstage'],
			impact: 'major',
			status: 'identified',
			body: '확인 중 <b>굵게</b>',
			published: true,
			startedAt: T,
			now: T
		});
		const status = await buildPublicStatus(d1, T + 10_000);
		expect(status.overall).toBe('partial');
		expect(status.checkerFresh).toBe(true);
		expect(status.components.map((c) => [c.key, c.state])).toEqual([
			['onstage', 'ok'],
			['backstage', 'down'],
			['api', 'degraded'],
			['db', 'ok']
		]);
		expect(status.components[0].days).toHaveLength(90);
		expect(status.activeIncidents).toHaveLength(1);
		expect(status.activeIncidents[0].updates[0].html).toContain('&lt;b&gt;');

		const json = JSON.stringify(toSummary(status, 'https://onstage.test/status'));
		expect(json).not.toContain('비공개 초안');
		expect(json).not.toMatch(/"published"|"auto"|"body"|"html"/);
		const summary = JSON.parse(json);
		expect(summary).toMatchObject({
			schemaVersion: 1,
			overall: 'partial',
			pageUrl: 'https://onstage.test/status',
			lastCheckAt: new Date(T).toISOString()
		});
		expect(summary.components[2]).toEqual({
			key: 'api',
			state: 'degraded',
			responseMs: 100,
			uptime90d: 1
		});
	});

	it('체커가 멈추면 지금 상태는 모름', async () => {
		const { d1 } = createFakeD1();
		await recordRun(d1, { checks: checks({}), now: T });
		const status = await buildPublicStatus(d1, T + 10 * 60_000);
		expect(status.overall).toBe('unknown');
		expect(status.checkerFresh).toBe(false);
		expect(status.components.every((c) => c.state === 'unknown' && c.responseMs === null)).toBe(
			true
		);
	});

	it('표시 기간 안 공지만 싣는다', async () => {
		const { d1 } = createFakeD1();
		await createNotice(d1, {
			kind: 'maintenance',
			title: '점검',
			body: '**02:00**',
			startsAt: T - 1,
			endsAt: T + 1000,
			now: T
		});
		const status = await buildPublicStatus(d1, T);
		expect(status.notices).toEqual([
			expect.objectContaining({ title: '점검', html: '<p><strong>02:00</strong></p>' })
		]);
		expect((await buildPublicStatus(d1, T + 2000)).notices).toEqual([]);
	});
});

describe('renderRichText', () => {
	it('HTML은 글자로, 링크는 http(s)만', () => {
		expect(renderRichText('<img src=x onerror=alert(1)>')).toBe(
			'<p>&lt;img src=x onerror=alert(1)&gt;</p>'
		);
		expect(renderRichText('[눌러](javascript:alert(1))')).not.toContain('href');
		expect(renderRichText('자세히: https://example.com/a?b=1.')).toBe(
			'<p>자세히: <a href="https://example.com/a?b=1" target="_blank" rel="noopener noreferrer">https://example.com/a?b=1</a>.</p>'
		);
		expect(renderRichText('[이슈](https://x.test/"onmouseover=1)')).not.toContain('"onmouseover');
	});
	it('문단·줄바꿈·목록', () => {
		expect(renderRichText('첫 줄\n둘째 줄\n\n- 가\n- 나')).toBe(
			'<p>첫 줄<br>둘째 줄</p><ul><li>가</li><li>나</li></ul>'
		);
	});
});

describe('관리 폼', () => {
	const form = (entries: [string, string][]) => {
		const f = new FormData();
		for (const [k, v] of entries) f.append(k, v);
		return f;
	};
	it('한국 시간 입력', () => {
		expect(parseKstDateTime('2026-12-02T12:00')).toBe(Date.parse('2026-12-02T03:00:00Z'));
		expect(parseKstDateTime('어제')).toBeNaN();
		expect(toKstInput(Date.parse('2026-12-02T03:00:00Z'))).toBe('2026-12-02T12:00');
	});
	it('새 장애 — 모르는 구성 요소는 버리고, 빠진 값은 오류', () => {
		const ok = parseNewIncident(
			form([
				['title', ' API 느림 '],
				['impact', 'minor'],
				['status', 'investigating'],
				['components', 'api'],
				['components', 'bot'],
				['body', '확인 중'],
				['publish', 'on']
			]),
			T
		);
		expect(ok).toEqual({
			ok: true,
			value: expect.objectContaining({
				title: 'API 느림',
				components: ['api'],
				published: true,
				startedAt: T
			})
		});
		const bad = parseNewIncident(form([['impact', 'huge']]), T);
		expect(bad.ok).toBe(false);
	});
	it('공지 끝은 시작보다 뒤', () => {
		const r = parseNotice(
			form([
				['kind', 'notice'],
				['title', '알림'],
				['startsAt', '2026-12-02T12:00'],
				['endsAt', '2026-12-02T11:00']
			]),
			T
		);
		expect(r.ok).toBe(false);
	});
});

describe('화면 도우미', () => {
	it('n분 전', () => {
		expect(formatAgo('ko', T, T + 30_000)).toBe('방금');
		expect(formatAgo('ko', T, T + 5 * 60_000)).toBe('5분 전');
		expect(formatAgo('en', T, T + 2 * 3600_000)).toBe('2 h ago');
	});
	it('지난 장애는 최근 7일은 날마다, 그 전은 있던 날만', () => {
		const incident = (startedAt: number) => ({
			id: startedAt,
			title: 't',
			components: [],
			impact: 'minor' as const,
			status: 'resolved' as const,
			startedAt,
			resolvedAt: startedAt,
			updatedAt: startedAt,
			updates: []
		});
		const g = groupPastIncidents([incident(T), incident(T - 20 * 86_400_000)], T);
		expect(g.recent).toHaveLength(7);
		expect(g.recent[0].incidents).toHaveLength(1);
		expect(g.older).toHaveLength(1);
	});
	it('service worker가 저장하지 않는 주소', () => {
		expect(isStatusPath('/status')).toBe(true);
		expect(isStatusPath('/ja/status')).toBe(true);
		expect(isStatusPath('/status/admin')).toBe(true);
		expect(isStatusPath('/api/status/summary')).toBe(true);
		expect(isStatusPath('/events/status-show')).toBe(false);
		expect(isStatusPath('/statuses')).toBe(false);
	});
});

describe('status:config 스크립트', () => {
	const onstage = `{\n\t"preview_urls": true,\n\t// STATUS_D1\n\t"vars": {\n\t\t"ACCESS_AUD": ""\n\t},\n\t"env": { "local": { "vars": { "ACCESS_AUD": "" } } }\n}`;
	const id = '8dd0dc70-4720-4797-892d-ee016d781764';
	it('D1 자리를 채우고, 다시 하면 id만 바꾼다', () => {
		const once = withOnstageD1(onstage, id) ?? '';
		expect(once).toContain(`\t"d1_databases": [\n\t\t{\n\t\t\t"binding": "DB",`);
		expect(once).toContain(`"database_id": "${id}"`);
		expect(once).not.toContain('STATUS_D1');
		const other = '11111111-2222-3333-4444-555555555555';
		expect(withOnstageD1(once, other)).toContain(`"database_id": "${other}"`);
		expect(withOnstageD1('{}', id)).toBeNull();
		expect(withCheckerD1('"database_id": "00000000-0000-0000-0000-000000000000"', id)).toBe(
			`"database_id": "${id}"`
		);
	});
	it('AUD는 운영·로컬 두 곳에', () => {
		const r = withAud(onstage, 'abc123');
		expect(r?.match(/"ACCESS_AUD": "abc123"/g)).toHaveLength(2);
	});
});
