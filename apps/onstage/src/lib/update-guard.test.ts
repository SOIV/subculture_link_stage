import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
	APP_START_TIMEOUT_MS,
	APP_STARTED_ATTR,
	DEBUG_ATTR,
	UPDATE_DEBUG_KEY,
	UPDATE_DIAG_KEY,
	UPDATE_RELOADED_ATTR,
	UPDATE_RELOAD_KEY,
	UPDATE_RELOAD_WINDOW_MS,
	markAppStarted,
	markUpdateReload,
	whenActivated
} from './update-guard';

// src/app.html의 보호 스크립트를 그대로 꺼내 가짜 브라우저 전역으로 돌린다.
const html = readFileSync(new URL('../app.html', import.meta.url), 'utf8');
const script = /<script[^>]*data-scls-update-guard[^>]*>([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

const NOW = 1_000_000;
const ORIGIN = 'https://onstage.example';

type Listener = (event: unknown) => void;

function runGuard(
	options: {
		stored?: string | null;
		diag?: string | null;
		started?: boolean;
		bodyText?: string;
		storageThrows?: boolean;
		search?: string;
		debugOn?: boolean;
	} = {}
) {
	const store = new Map<string, string>();
	if (options.stored != null) store.set(UPDATE_RELOAD_KEY, options.stored);
	if (options.diag != null) store.set(UPDATE_DIAG_KEY, options.diag);
	if (options.debugOn) store.set(UPDATE_DEBUG_KEY, '1');
	const sessionStorage = {
		getItem: (key: string) => {
			if (options.storageThrows) throw new Error('SecurityError');
			return store.get(key) ?? null;
		},
		removeItem: (key: string) => void store.delete(key),
		setItem: (key: string, value: string) => void store.set(key, value)
	};
	const listeners: Record<string, Listener[]> = {};
	const window = {
		sessionStorage,
		addEventListener: (type: string, fn: Listener) => (listeners[type] ??= []).push(fn)
	};
	let timers: Array<{ fn: () => void; ms: number }> = [];
	const setTimeout = (fn: () => void, ms: number) => timers.push({ fn, ms });
	const reload = vi.fn();
	const warn = vi.fn();
	const info = vi.fn();
	const attrs = new Map<string, string>(options.started ? [[APP_STARTED_ATTR, '']] : []);
	const document = {
		documentElement: {
			hasAttribute: (name: string) => attrs.has(name),
			setAttribute: (name: string, value: string) => void attrs.set(name, value)
		},
		body: { innerText: options.bodyText ?? '페이지 내용' }
	};
	new Function(
		'window',
		'setTimeout',
		'document',
		'location',
		'navigator',
		'console',
		'Date',
		script
	)(
		window,
		setTimeout,
		document,
		{ reload, origin: ORIGIN, search: options.search ?? '' },
		{ serviceWorker: { controller: {} } },
		{ warn, info },
		{ now: () => NOW }
	);
	/** 지금까지 걸린 타이머를 모두 돌린다(돌리는 중에 걸린 것은 다음 번에). */
	const flush = () => {
		const due = timers;
		timers = [];
		for (const timer of due) timer.fn();
	};
	const emit = (type: string, event: unknown) => listeners[type]?.forEach((fn) => fn(event));
	return { store, reload, warn, info, attrs, flush, emit, timers: () => timers, listeners };
}

const freshMark = (via = 'controllerchange') => JSON.stringify({ at: NOW - 2_000, via });

describe('app.html 새 버전 새로고침 보호', () => {
	it('스크립트가 있고 상수가 update-guard.ts와 같다', () => {
		expect(script).toContain(`'${UPDATE_RELOAD_KEY}'`);
		expect(script).toContain(`'${UPDATE_DIAG_KEY}'`);
		expect(script).toContain(`'${APP_STARTED_ATTR}'`);
		expect(script).toContain(`'${UPDATE_DEBUG_KEY}'`);
		expect(script).toContain(`'${UPDATE_RELOADED_ATTR}'`);
		expect(script).toContain(`'${DEBUG_ATTR}'`);
		expect(script).toContain(String(UPDATE_RELOAD_WINDOW_MS));
		expect(script).toContain(String(APP_START_TIMEOUT_MS));
		expect(html).toMatch(/<script nonce="%sveltekit.nonce%" data-scls-update-guard>/);
	});

	it('표시가 없으면(보통 방문) 아무것도 하지 않는다', () => {
		const { timers, reload, listeners, warn } = runGuard();
		expect(timers()).toHaveLength(0);
		expect(listeners.error).toBeUndefined();
		expect(reload).not.toHaveBeenCalled();
		expect(warn).not.toHaveBeenCalled();
	});

	it('앱이 8초 안에 시작하지 못하면 원인을 남기고 한 번만 다시 새로 고친다', () => {
		const { store, timers, reload, warn, flush } = runGuard({ stored: freshMark() });
		// 표시는 바로 지운다 — 다시 열린 화면에서는 돌지 않는다(무한 새로고침 없음).
		expect(store.has(UPDATE_RELOAD_KEY)).toBe(false);
		expect(timers().map((t) => t.ms)).toEqual([APP_START_TIMEOUT_MS]);
		flush();
		expect(reload).toHaveBeenCalledTimes(1);
		const diag = JSON.parse(store.get(UPDATE_DIAG_KEY) ?? '{}');
		expect(diag).toMatchObject({ stage: 'not-started', via: 'controllerchange', controlled: true });
		expect(warn).toHaveBeenCalledTimes(1);

		// 다시 열린 화면: 지난 원인을 콘솔에 보여주고 지운다. 새로고침 표시가 없으니 보호는 돌지 않는다.
		const again = runGuard({ diag: store.get(UPDATE_DIAG_KEY) ?? null });
		expect(again.warn).toHaveBeenCalledWith(
			expect.stringContaining('[SCLS 새 버전]'),
			expect.any(String)
		);
		expect(again.store.has(UPDATE_DIAG_KEY)).toBe(false);
		expect(again.timers()).toHaveLength(0);
	});

	it('앱 파일 로드가 실패하면 8초를 기다리지 않고 곧 다시 새로 고친다', () => {
		const { store, reload, flush, emit, timers } = runGuard({ stored: freshMark() });
		emit('error', {
			target: { tagName: 'SCRIPT', src: `${ORIGIN}/_app/immutable/chunks/abc.js?v=1` }
		});
		expect(timers().map((t) => t.ms)).toEqual([APP_START_TIMEOUT_MS, 1500]);
		timers()[1].fn();
		flush(); // 8초 타이머가 나중에 돌아도 두 번 새로 고치지 않는다.
		expect(reload).toHaveBeenCalledTimes(1);
		const diag = JSON.parse(store.get(UPDATE_DIAG_KEY) ?? '{}');
		// 주소는 경로만 남긴다(사이트 주소·검색어 지움).
		expect(diag.stage).toBe('load-failed');
		expect(diag.errors).toEqual(['load /_app/immutable/chunks/abc.js']);
	});

	it('동적 import 실패도 곧 다시 새로 고친다', () => {
		const { store, reload, emit, timers } = runGuard({ stored: freshMark('no-waiting') });
		emit('unhandledrejection', {
			reason: new TypeError(
				`Failed to fetch dynamically imported module: ${ORIGIN}/_app/immutable/nodes/2.x.js`
			)
		});
		const quick = timers().find((t) => t.ms === 1500);
		quick?.fn();
		expect(reload).toHaveBeenCalledTimes(1);
		const diag = JSON.parse(store.get(UPDATE_DIAG_KEY) ?? '{}');
		expect(diag).toMatchObject({ stage: 'load-failed', via: 'no-waiting' });
		expect(diag.errors[0]).toContain('/_app/immutable/nodes/2.x.js');
		expect(diag.errors[0]).not.toContain(ORIGIN);
	});

	it('앱이 시작했고 화면에 내용이 있으면 새로 고치지 않는다', () => {
		const { reload, flush, emit } = runGuard({ stored: freshMark(), started: true });
		emit('error', { target: { tagName: 'LINK', href: `${ORIGIN}/_app/immutable/x.css` } });
		flush();
		expect(reload).not.toHaveBeenCalled();
	});

	it('앱이 시작했어도 화면이 비어 있으면 한 번 다시 새로 고친다', () => {
		const { store, reload, flush } = runGuard({
			stored: freshMark(),
			started: true,
			bodyText: '  '
		});
		flush();
		expect(reload).toHaveBeenCalledTimes(1);
		expect(JSON.parse(store.get(UPDATE_DIAG_KEY) ?? '{}').stage).toBe('blank');
	});

	it('오래된 표시(30초 넘음)나 잘못된 값은 무시하고 지운다', () => {
		const stale = JSON.stringify({ at: NOW - UPDATE_RELOAD_WINDOW_MS - 1, via: 'x' });
		for (const stored of [stale, 'abc', '0', '{}']) {
			const { store, timers, reload } = runGuard({ stored });
			expect(timers()).toHaveLength(0);
			expect(store.has(UPDATE_RELOAD_KEY)).toBe(false);
			expect(reload).not.toHaveBeenCalled();
		}
	});

	it('새 버전 새로고침으로 열린 화면이면 <html>에 그 경로를 단다(앱이 진단 안내를 다시 띄우지 않게)', () => {
		const { attrs } = runGuard({ stored: freshMark('no-waiting'), started: true });
		expect(attrs.get(UPDATE_RELOADED_ATTR)).toBe('no-waiting');
	});

	it('?debug=update면 이 탭에 진단을 켜고, 정상 시작도 콘솔에 남긴다(새로 고치지는 않음)', () => {
		const { store, attrs, flush, info, reload } = runGuard({
			search: '?q=x&debug=update',
			started: true
		});
		expect(store.get(UPDATE_DEBUG_KEY)).toBe('1');
		expect(attrs.has(DEBUG_ATTR)).toBe(true);
		flush();
		expect(info).toHaveBeenCalledWith(expect.stringContaining('정상 시작'), expect.any(String));
		expect(reload).not.toHaveBeenCalled();
	});

	it('진단만 켠 보통 방문에서 앱이 시작하지 못하면 기록만 남기고 새로 고치지 않는다', () => {
		const { flush, warn, reload } = runGuard({ debugOn: true });
		flush();
		expect(warn).toHaveBeenCalledWith(expect.stringContaining('진단'), expect.any(String));
		expect(reload).not.toHaveBeenCalled();
	});

	it('?debug=off면 진단을 끈다', () => {
		const { store, attrs, timers } = runGuard({ debugOn: true, search: '?debug=off' });
		expect(store.has(UPDATE_DEBUG_KEY)).toBe(false);
		expect(attrs.has(DEBUG_ATTR)).toBe(false);
		expect(timers()).toHaveLength(0);
	});

	it('sessionStorage를 쓸 수 없으면 조용히 넘어간다', () => {
		const { timers, reload } = runGuard({ stored: freshMark(), storageThrows: true });
		expect(timers()).toHaveLength(0);
		expect(reload).not.toHaveBeenCalled();
	});
});

describe('update-guard 도우미', () => {
	it('markUpdateReload는 지금 시각과 경로를 적고, 저장이 실패해도 던지지 않는다', () => {
		const setItem = vi.fn();
		markUpdateReload({ setItem }, 'controllerchange', 123);
		expect(setItem).toHaveBeenCalledWith(
			UPDATE_RELOAD_KEY,
			JSON.stringify({ at: 123, via: 'controllerchange' })
		);
		expect(() =>
			markUpdateReload(
				{
					setItem: () => {
						throw new Error('QuotaExceededError');
					}
				},
				'no-waiting'
			)
		).not.toThrow();
	});

	it('markAppStarted는 <html>에 시작 표시를 단다', () => {
		const setAttribute = vi.fn();
		markAppStarted({ setAttribute } as unknown as Element);
		expect(setAttribute).toHaveBeenCalledWith(APP_STARTED_ATTR, '');
	});

	function fakeWorker(state: ServiceWorkerState) {
		const listeners = new Set<() => void>();
		const worker = {
			state,
			addEventListener: (_: string, fn: () => void) => listeners.add(fn),
			removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
			set: (next: ServiceWorkerState) => {
				worker.state = next;
				listeners.forEach((fn) => fn());
			},
			listeners
		};
		return worker;
	}

	it('whenActivated는 새 worker가 활성화를 마치면 넘어간다', async () => {
		const worker = fakeWorker('activating');
		let resolved = false;
		const waiting = whenActivated(worker as unknown as ServiceWorker, 10_000).then(() => {
			resolved = true;
		});
		await Promise.resolve();
		expect(resolved).toBe(false);
		worker.set('activated');
		await waiting;
		expect(resolved).toBe(true);
		expect(worker.listeners.size).toBe(0);
	});

	it('whenActivated는 이미 활성화됐거나 worker가 없으면 바로, 오래 걸리면 시간이 지나 넘어간다', async () => {
		await whenActivated(null);
		await whenActivated(fakeWorker('activated') as unknown as ServiceWorker);
		vi.useFakeTimers();
		try {
			const waiting = whenActivated(fakeWorker('activating') as unknown as ServiceWorker, 3_000);
			vi.advanceTimersByTime(3_000);
			await waiting;
		} finally {
			vi.useRealTimers();
		}
	});
});
