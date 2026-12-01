/**
 * 로컬 D1에 상태 페이지 확인용 가짜 데이터 넣기 — 운영 D1에는 쓰지 않는다(항상 --local --env local).
 *
 *   pnpm status:seed normal    # 정상 (지난 장애 기록 몇 건)
 *   pnpm status:seed partial   # 일부 장애 (Backstage 다운, API 느림, 진행 중 장애 + 점검 공지)
 *   pnpm status:seed major     # 큰 장애 (API 다운 → DB 판정 보류, 진행 중 장애, 자동 초안)
 *   pnpm status:seed stale     # 체커가 10분째 안 돈 상태 (지금 상태 모름)
 *   pnpm status:seed empty     # 다 지우기
 *
 * 먼저 `pnpm status:migrate`(로컬 D1에 스키마). 그다음 `pnpm dev` → http://localhost:5173/status
 * (같은 Worker 안에서 15초 재사용하므로 바로 안 바뀌면 잠깐 기다리거나 개발 서버를 다시 띄운다.)
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const KST = 9 * 60 * MINUTE;
const COMPONENTS = ['onstage', 'backstage', 'api', 'db'];

const scenario = process.argv[2] ?? 'normal';
const scenarios = ['normal', 'partial', 'major', 'stale', 'empty'];
if (!scenarios.includes(scenario)) {
	console.error(`시나리오: ${scenarios.join(' | ')}`);
	process.exit(1);
}

const now = Date.now();
const kstDay = (ms) => new Date(ms + KST).toISOString().slice(0, 10);
const todayStart = Date.parse(`${kstDay(now)}T00:00:00Z`) - KST;
const minutesToday = Math.max(1, Math.floor((now - todayStart) / MINUTE));
const q = (v) =>
	v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const row = (values) => `(${values.map(q).join(', ')})`;

const sql = [
	'DELETE FROM incident_updates',
	'DELETE FROM incidents',
	'DELETE FROM notices',
	'DELETE FROM status_daily',
	'DELETE FROM status_checks',
	'DELETE FROM status_runs',
	'DELETE FROM status_monitor'
];

if (scenario !== 'empty') {
	// ── 하루 요약 90일 (가장 오래된 15일은 기록 없음 = 체커를 켜기 전)
	/** 구성 요소 → {며칠 전: {down, degraded}} */
	const marks = {
		onstage: { 52: { degraded: 18 } },
		backstage: { 33: { down: 6 } },
		api: { 61: { down: 47 }, 3: { degraded: 25 } },
		db: { 61: { down: 41 }, 12: { degraded: 9 } }
	};
	if (scenario === 'partial') {
		marks.backstage[0] = { down: 23 };
		marks.api[0] = { degraded: 14 };
	}
	if (scenario === 'major') {
		marks.api[0] = { down: 9 };
		marks.backstage[1] = { down: 2 };
	}
	const baseMs = { onstage: 180, backstage: 240, api: 120, db: 12 };
	for (const component of COMPONENTS) {
		for (let ago = 74; ago >= 0; ago--) {
			const total = ago === 0 ? minutesToday : 1440;
			const mark = marks[component][ago] ?? {};
			const down = Math.min(mark.down ?? 0, total);
			const degraded = Math.min(mark.degraded ?? 0, total - down);
			const responses = total - down;
			const avg = baseMs[component] + (ago % 7) * 9;
			sql.push(
				`INSERT INTO status_daily (day, component, total, up, degraded, down, response_ms_sum, response_count) VALUES ${row(
					[
						kstDay(now - ago * DAY),
						component,
						total,
						total - down - degraded,
						degraded,
						down,
						responses * avg,
						responses
					]
				)}`
			);
		}
	}

	// ── 최근 확인 (stale이면 10분 전에 멈춤)
	const lastAt = scenario === 'stale' ? now - 10 * MINUTE : now - 25_000;
	const current = {
		normal: {
			onstage: ['ok', 200, 182],
			backstage: ['ok', 302, 236],
			api: ['ok', 200, 131],
			db: ['ok', 200, 11]
		},
		stale: {
			onstage: ['ok', 200, 182],
			backstage: ['ok', 302, 236],
			api: ['ok', 200, 131],
			db: ['ok', 200, 11]
		},
		partial: {
			onstage: ['ok', 200, 190],
			backstage: ['down', 502, null],
			api: ['degraded', 200, 3480],
			db: ['ok', 200, 14]
		},
		major: {
			onstage: ['ok', 200, 205],
			backstage: ['ok', 302, 251],
			api: ['down', null, null],
			db: ['unknown', null, null]
		}
	}[scenario];
	for (let i = 4; i >= 0; i--) {
		const at = lastAt - i * MINUTE;
		const minute = Math.floor(at / MINUTE);
		sql.push(`INSERT INTO status_runs (minute, checked_at) VALUES ${row([minute, at])}`);
		for (const component of COMPONENTS) {
			const [state, http, ms] = current[component];
			sql.push(
				`INSERT INTO status_checks (minute, component, checked_at, state, http_status, response_ms) VALUES ${row(
					[minute, component, at, state, http, ms]
				)}`
			);
		}
	}

	// ── 지난 장애 (공개, 해결됨)
	let nextId = 1;
	const incident = ({
		title,
		components,
		impact,
		status,
		published,
		auto = 0,
		startedAt,
		resolvedAt,
		updates
	}) => {
		const id = nextId++;
		sql.push(
			`INSERT INTO incidents (id, title, components, impact, status, published, auto, started_at, resolved_at, created_at, updated_at) VALUES ${row(
				[
					id,
					title,
					JSON.stringify(components),
					impact,
					status,
					published,
					auto,
					startedAt,
					resolvedAt,
					startedAt,
					updates.at(-1)[2]
				]
			)}`
		);
		for (const [s, body, at] of updates) {
			sql.push(
				`INSERT INTO incident_updates (incident_id, status, body, created_at) VALUES ${row([id, s, body, at])}`
			);
		}
	};

	const apiOutage = now - 61 * DAY + 3 * 3600_000;
	incident({
		title: 'API·DB 응답 없음',
		components: ['api', 'db'],
		impact: 'critical',
		status: 'resolved',
		published: 1,
		startedAt: apiOutage,
		resolvedAt: apiOutage + 47 * MINUTE,
		updates: [
			[
				'investigating',
				'API가 응답하지 않는 것을 확인해 원인을 찾고 있어요.',
				apiOutage + 4 * MINUTE
			],
			[
				'identified',
				'DB 연결 수가 한도를 넘은 것이 원인이에요. 연결 수를 줄이고 있어요.',
				apiOutage + 25 * MINUTE
			],
			[
				'resolved',
				'연결 설정을 고쳐 정상으로 돌아왔어요. 불편을 드려 죄송해요.\n\n- 원인: DB 연결 한도 초과\n- 영향: 행사 목록·상세·캘린더 구독',
				apiOutage + 47 * MINUTE
			]
		]
	});
	const slowApi = now - 3 * DAY + 14 * 3600_000;
	incident({
		title: 'API 응답 지연',
		components: ['api'],
		impact: 'minor',
		status: 'resolved',
		published: 1,
		startedAt: slowApi,
		resolvedAt: slowApi + 25 * MINUTE,
		updates: [
			['monitoring', '응답이 평소보다 느려 지켜보고 있어요.', slowApi + 5 * MINUTE],
			['resolved', '정상 속도로 돌아왔어요.', slowApi + 25 * MINUTE]
		]
	});

	if (scenario === 'partial') {
		const started = now - 23 * MINUTE;
		incident({
			title: 'Backstage 접속 불가',
			components: ['backstage'],
			impact: 'major',
			status: 'identified',
			published: 1,
			startedAt: started,
			resolvedAt: null,
			updates: [
				[
					'investigating',
					'Backstage가 열리지 않는 것을 확인했어요. Onstage와 캘린더 구독은 그대로 쓸 수 있어요.',
					started + 3 * MINUTE
				],
				[
					'identified',
					'배포 설정 문제로 보여요. 되돌리는 중이에요. 자세한 내용은 https://github.com/SOIV/subculture_link_stage/issues 에 올릴게요.',
					started + 15 * MINUTE
				]
			]
		});
		sql.push(
			`INSERT INTO notices (kind, title, body, starts_at, ends_at, created_at) VALUES ${row([
				'maintenance',
				'12월 5일 새벽 DB 점검',
				'**02:00~03:00(한국 시간)** 동안 DB 점검이 있어요. 이 시간에는 행사 정보가 잠깐 안 보일 수 있어요.',
				now - DAY,
				now + 3 * DAY,
				now - DAY
			])}`
		);
	}

	if (scenario === 'major') {
		const started = now - 9 * MINUTE;
		incident({
			title: 'API 응답 없음',
			components: ['api', 'db'],
			impact: 'critical',
			status: 'investigating',
			published: 1,
			startedAt: started,
			resolvedAt: null,
			updates: [
				[
					'investigating',
					'공개 API가 응답하지 않아 행사 정보를 불러올 수 없어요. 원인을 확인하고 있어요.',
					started + 2 * MINUTE
				]
			]
		});
		// 체커가 만든 자동 초안 — 공개 페이지에는 안 보이고 /status/admin에만
		const draftId = nextId;
		incident({
			title: 'API 응답 없음',
			components: ['api'],
			impact: 'critical',
			status: 'investigating',
			published: 0,
			auto: 1,
			startedAt: started,
			resolvedAt: null,
			updates: [
				['investigating', '응답하지 않는 서비스를 감지해 원인을 확인하고 있습니다.', started]
			]
		});
		sql.push(
			`INSERT INTO status_monitor (id, state, since, pending_state, pending_count, draft_incident_id) VALUES ${row([1, 'down', started, null, 0, draftId])}`
		);
	} else {
		sql.push(
			`INSERT INTO status_monitor (id, state, since, pending_state, pending_count, draft_incident_id) VALUES ${row([1, scenario === 'partial' ? 'down' : 'up', now - DAY, null, 0, null])}`
		);
	}
}

const dir = mkdtempSync(join(tmpdir(), 'scls-status-seed-'));
const file = join(dir, 'seed.sql');
writeFileSync(file, sql.map((s) => `${s};`).join('\n'));
const result = spawnSync(
	'pnpm',
	['exec', 'wrangler', 'd1', 'execute', 'DB', '--local', '--env', 'local', '--file', `"${file}"`],
	{ cwd: ROOT, stdio: 'inherit', shell: true }
);
rmSync(dir, { recursive: true, force: true });
if (result.status !== 0) {
	console.error(
		'\n로컬 D1에 넣지 못했어요. 먼저 `pnpm status:migrate`를 실행했는지 확인해 주세요.'
	);
	process.exit(result.status ?? 1);
}
console.log(`\n[status:seed] ${scenario} — http://localhost:5173/status`);
