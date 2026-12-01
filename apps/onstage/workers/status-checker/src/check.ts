/**
 * 체커 한 번 — cron(1분)마다 실행.
 *
 * 1. 대상 넷(Onstage·Backstage 첫 화면, API /v1/health, DB = API /v1/health/db)을 동시에 부르고
 *    응답 시간을 잰다 (페이지·API 10초, DB 5초 넘으면 실패)
 * 2. 구성 요소별로 판정한다 (status-core judgeProbe — 규칙은 judge.ts 위 주석)
 * 3. 1분 기록·하루 요약을 쌓는다 (같은 분에 두 번 돌면 두 번째는 아무것도 안 함)
 * 4. 확정 상태가 바뀌면(같은 판정 2번 연속) 디스코드 알림(선택), 다운이면 "조사 중" 장애 초안(공개 안 함)
 * 5. 한 시간에 한 번 오래된 기록 정리 (1분 원본 7일, 하루 요약 90일)
 */
import {
	COMPONENT_KEYS,
	coreDown,
	createIncident,
	judgeProbe,
	loadMonitor,
	minuteOf,
	nextMonitor,
	observedState,
	pruneRecords,
	recordRun,
	saveMonitor,
	type CheckKind,
	type ComponentCheck,
	type ComponentKey,
	type ProbeOutcome,
	type Transition
} from 'status-core';

export const PAGE_TIMEOUT_MS = 10_000;
/** API 워커가 정한 DB 확인 서버 쪽 타임아웃은 2초 — 체커는 넉넉히 5초 */
export const DB_TIMEOUT_MS = 5_000;
/** 본문은 앞부분만 본다 */
const BODY_LIMIT = 2_048;
const USER_AGENT = 'scls-status-checker (+cloudflare-workers)';

export type CheckerEnv = {
	DB: D1Database;
	ONSTAGE_URL: string;
	BACKSTAGE_URL: string;
	API_HEALTH_URL: string;
	DB_HEALTH_URL: string;
	STATUS_PAGE_URL: string;
	/** 선택 — 없으면 알림을 건너뛴다 */
	DISCORD_WEBHOOK_URL?: string;
};

export type Target = { component: ComponentKey; kind: CheckKind; url: string; timeoutMs: number };

export function targetsFromEnv(env: CheckerEnv): Target[] {
	return [
		{ component: 'onstage', kind: 'page', url: env.ONSTAGE_URL, timeoutMs: PAGE_TIMEOUT_MS },
		{ component: 'backstage', kind: 'page', url: env.BACKSTAGE_URL, timeoutMs: PAGE_TIMEOUT_MS },
		{ component: 'api', kind: 'health', url: env.API_HEALTH_URL, timeoutMs: PAGE_TIMEOUT_MS },
		{ component: 'db', kind: 'db', url: env.DB_HEALTH_URL, timeoutMs: DB_TIMEOUT_MS }
	];
}

/** 주소 한 번 부르기. 리다이렉트는 따라가지 않는다(3xx도 응답으로 본다) */
export async function probe(
	target: Pick<Target, 'url' | 'kind' | 'timeoutMs'>,
	options: { fetch?: typeof fetch; clock?: () => number } = {}
): Promise<ProbeOutcome> {
	const doFetch = options.fetch ?? fetch;
	const clock = options.clock ?? Date.now;
	const started = clock();
	try {
		const res = await doFetch(target.url, {
			method: 'GET',
			headers: {
				'user-agent': USER_AGENT,
				accept: target.kind === 'page' ? 'text/html' : 'application/json',
				'cache-control': 'no-cache'
			},
			redirect: 'manual',
			signal: AbortSignal.timeout(target.timeoutMs)
		});
		// 본문까지 받아야 응답 시간이 맞다. db만 내용을 읽는다.
		const text = await res.text();
		const responseMs = Math.max(0, Math.round(clock() - started));
		return {
			checkedAt: started,
			httpStatus: res.status,
			responseMs,
			body: target.kind === 'db' ? text.slice(0, BODY_LIMIT) : null
		};
	} catch {
		return { checkedAt: started, httpStatus: null, responseMs: null, body: null };
	}
}

/** 대상 모두 동시에 확인 → 판정 */
export async function checkAll(
	targets: Target[],
	options: { fetch?: typeof fetch; clock?: () => number } = {}
): Promise<ComponentCheck[]> {
	return Promise.all(
		targets.map(async (target) =>
			judgeProbe(target.component, target.kind, await probe(target, options))
		)
	);
}

const STATE_LABEL: Record<Transition['to'], string> = {
	up: '정상',
	degraded: '성능 저하',
	down: '장애'
};

const COMPONENT_LABEL: Record<ComponentKey, string> = {
	onstage: 'Onstage',
	backstage: 'Backstage',
	api: 'API',
	db: 'DB'
};

const CHECK_STATE_LABEL: Record<ComponentCheck['state'], string> = {
	ok: '정상',
	degraded: '느림',
	down: '다운',
	unknown: '판정 보류'
};

export function notificationText(
	transition: Transition,
	checks: ComponentCheck[],
	links: { statusUrl: string; draftId: number | null }
): string {
	const icon = transition.to === 'up' ? '🟢' : transition.to === 'degraded' ? '🟡' : '🔴';
	const lines = [
		`${icon} SCLS 상태: ${STATE_LABEL[transition.from]} → **${STATE_LABEL[transition.to]}**`,
		...checks.map(
			(c) =>
				`- ${COMPONENT_LABEL[c.component]}: ${CHECK_STATE_LABEL[c.state]} (${c.httpStatus ?? '응답 없음'}${
					c.responseMs !== null ? `, ${c.responseMs}ms` : ''
				})`
		)
	];
	if (links.draftId !== null) {
		lines.push(`장애 초안 #${links.draftId}를 만들었습니다(공개 안 함): ${links.statusUrl}/admin`);
	}
	lines.push(links.statusUrl);
	return lines.join('\n');
}

/** 자동 초안 — 다운인 구성 요소로 제목·영향도를 정한다 */
export function draftFor(checks: ComponentCheck[]) {
	const down = COMPONENT_KEYS.filter((key) =>
		checks.some((c) => c.component === key && c.state === 'down')
	);
	const states = Object.fromEntries(checks.map((c) => [c.component, c.state]));
	return {
		title: `${down.map((k) => COMPONENT_LABEL[k]).join('·') || '서비스'} 응답 없음`,
		components: down,
		impact: coreDown(states) ? ('critical' as const) : ('major' as const),
		body: '응답하지 않는 서비스를 감지해 원인을 확인하고 있습니다.'
	};
}

/** 디스코드 웹훅 — 멘션은 막는다 */
export async function sendDiscord(webhookUrl: string, content: string, doFetch = fetch) {
	const res = await doFetch(webhookUrl, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
		signal: AbortSignal.timeout(PAGE_TIMEOUT_MS)
	});
	if (!res.ok) throw new Error(`discord webhook ${res.status}`);
}

export type RunResult =
	| { skipped: true }
	| {
			skipped: false;
			checks: ComponentCheck[];
			transition: Transition | null;
			draftId: number | null;
	  };

export async function runCheck(deps: {
	db: D1Database;
	now: number;
	check: () => Promise<ComponentCheck[]>;
	notify: (text: string) => Promise<void>;
	statusUrl: string;
}): Promise<RunResult> {
	const { db, now } = deps;
	const checks = await deps.check();

	const inserted = await recordRun(db, { checks, now });
	if (!inserted) return { skipped: true };

	const prev = await loadMonitor(db);
	const observed = observedState(checks.map((c) => c.state));
	const { monitor, transition } = nextMonitor(prev.monitor, observed, now);
	let draftId = prev.draftIncidentId;
	let createdDraft: number | null = null;

	if (transition?.to === 'down' && draftId === null) {
		draftId = await createIncident(db, {
			...draftFor(checks),
			status: 'investigating',
			published: false,
			auto: true,
			startedAt: now,
			now
		});
		createdDraft = draftId;
	}
	// 회복하면 초안 연결만 끊는다(초안 자체는 사람이 정리·공개·삭제)
	if (transition?.to === 'up') draftId = null;
	if (monitor) await saveMonitor(db, monitor, draftId);

	if (transition) {
		try {
			await deps.notify(
				notificationText(transition, checks, { statusUrl: deps.statusUrl, draftId: createdDraft })
			);
		} catch (error) {
			console.error('[status-checker] 알림 실패', error);
		}
	}

	if (minuteOf(now) % 60 === 0) await pruneRecords(db, now);

	return { skipped: false, checks, transition, draftId: createdDraft };
}
