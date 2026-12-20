/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, renameSync, writeFileSync } from 'node:fs';
import type { Adapter } from '@sveltejs/kit';
import { defineConfig, loadEnv } from 'vite';
import { formatVersion, sameDaySequence, versionChannel, versionDay } from './src/lib/version.ts';

/**
 * adapter-cloudflare가 만든 Worker(.svelte-kit/cloudflare/_worker.js, wrangler.jsonc의 main)를 감싸서
 * 앱 파일(/_app/…)의 404·오류 응답에 붙는 1년 immutable 캐시를 no-store로 바꾼다
 * (src/cloudflare/app-error-cache.js). 원래 Worker와 도우미는 정적 파일로 올라가지 않게 cloudflare-tmp에 둔다.
 * 운영 빌드 명령(`pnpm exec vite build`)도 이 설정을 거친다.
 */
function withAppErrorCacheFix(base: Adapter): Adapter {
	return {
		...base,
		async adapt(builder) {
			await base.adapt(builder);
			const worker = '.svelte-kit/cloudflare/_worker.js';
			const tmp = '.svelte-kit/cloudflare-tmp';
			if (!existsSync(worker))
				throw new Error(`${worker}가 없다 — 어댑터 출력 위치가 바뀌었는지 확인`);
			// 원래 Worker의 상대 경로(./../output/…, ./../cloudflare-tmp/…)는 cloudflare-tmp에서도 그대로 맞는다.
			renameSync(worker, `${tmp}/sveltekit-worker.js`);
			copyFileSync('src/cloudflare/app-error-cache.js', `${tmp}/app-error-cache.js`);
			writeFileSync(
				worker,
				[
					"import worker from '../cloudflare-tmp/sveltekit-worker.js';",
					"import { withoutErrorCache } from '../cloudflare-tmp/app-error-cache.js';",
					'',
					'export default {',
					'  async fetch(request, env, ctx) {',
					'    return withoutErrorCache(request, await worker.fetch(request, env, ctx));',
					'  }',
					'};',
					''
				].join('\n')
			);
		}
	};
}

/**
 * 앱 버전(YYMMDD.채널.순번 — 규칙은 src/lib/version.ts). kit.version.name에 넣어 화면·x-scls-version·service
 * worker가 모두 이 값 하나를 쓴다. SCLS_VERSION 환경 변수가 있으면 그 값을 그대로 쓴다(새 버전 재현 도구 등).
 * git을 못 쓰면 빌드 시각의 날짜와 순번 1로 만든다.
 */
function appVersion(env: Record<string, string | undefined>): string {
	if (env.SCLS_VERSION) return env.SCLS_VERSION;
	const channel = versionChannel(env);
	const git = (...args: string[]) =>
		execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
	// 빌드한 커밋부터 첫 부모만 따라간 커밋 시각(최근 것부터). 하루 커밋이 200개를 넘을 일은 없다.
	const commitTimes = () =>
		git('log', '--first-parent', '--format=%cI', '-n', '200', 'HEAD')
			.split('\n')
			.filter(Boolean)
			.map((line) => new Date(line));
	try {
		let times = commitTimes();
		// 얕게 받은 저장소(clone depth)라 그날 커밋이 잘렸을 수 있으면 조금 더 받아 온다. 못 받으면 있는 만큼 센다.
		const cut = () => times.length > 0 && sameDaySequence(times) === times.length;
		if (cut() && git('rev-parse', '--is-shallow-repository') === 'true') {
			try {
				git('fetch', '--quiet', '--deepen=200');
				times = commitTimes();
			} catch {
				console.warn('[SCLS 버전] 얕은 저장소를 더 받지 못해 그날 순번이 실제보다 작을 수 있어요.');
			}
		}
		const sequence = sameDaySequence(times);
		const version = formatVersion(versionDay(times[0] ?? new Date()), channel, sequence);
		console.info(
			`[SCLS 버전] ${version} (커밋 ${git('rev-parse', '--short', 'HEAD')}, ` +
				`브랜치 ${env.WORKERS_CI_BRANCH ?? '로컬'}, 그날 ${sequence}번째 커밋)`
		);
		return version;
	} catch {
		const version = formatVersion(versionDay(new Date()), channel, 1);
		console.warn(`[SCLS 버전] git 정보를 읽지 못해 ${version}으로 빌드해요.`);
		return version;
	}
}

export default defineConfig(({ command, mode }) => {
	// 콘텐츠 보안 정책의 connect-src에 공개 API 주소를 넣는다(.env 또는 빌드 환경 변수).
	const env = { ...loadEnv(mode, process.cwd(), 'PUBLIC_'), ...process.env };
	const apiOrigin = env.PUBLIC_API_BASE_URL
		? (new URL(env.PUBLIC_API_BASE_URL).origin as `${string}://${string}.${string}`)
		: undefined;
	// 개발 서버에서만: 배치도 에디터 미리보기(?mapPreview=, $lib/venue-map/preview.ts)를 브라우저에서도 받을 수
	// 있게 이 컴퓨터(localhost·127.0.0.1)의 아무 포트를 connect-src에 더한다. 운영 빌드에는 들어가지 않는다.
	const devConnect: ('http://localhost:*' | 'http://127.0.0.1:*')[] =
		command === 'serve' ? ['http://localhost:*', 'http://127.0.0.1:*'] : [];
	// 한 빌드에서 설정을 여러 번 읽어도(SvelteKit·service worker 빌드) git은 한 번만 읽고 같은 값을 쓴다.
	const version = (process.env.SCLS_VERSION = appVersion(process.env));

	return {
		plugins: [
			tailwindcss(),
			sveltekit({
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},
				// 개발 서버(pnpm dev)의 platform.env는 wrangler.jsonc의 env.local을 쓴다 — 상태 페이지 로컬 D1(DB)이
				// 거기에만 있다(운영 D1 칸은 오너가 만든 뒤 넣는다 — wrangler.jsonc 주석).
				adapter: withAppErrorCacheFix(adapter({ platformProxy: { environment: 'local' } })),
				// 상태 페이지 공통 로직(packages/status-core)과 체커 Worker(workers/status-checker)도 같이 타입 검사한다.
				typescript: {
					config(config) {
						config.include = [
							...(config.include ?? []),
							'../packages/*/src/**/*.ts',
							'../workers/*/src/**/*.ts'
						];
					}
				},
				// 앱 파일 주소를 절대 경로(/_app/…)로 쓴다. 오프라인용 앱 껍데기(src/routes/app-shell)는 다른
				// 주소(/events/… 등)의 응답으로 쓰이는데, 상대 경로(./_app/…)면 그 주소 기준으로 풀려 못 찾는다.
				paths: { relative: false },
				// 앱 버전 하나를 화면(설정 메뉴)·HTML 응답의 x-scls-version·service worker 캐시 이름이 같이 쓴다.
				version: { name: version },
				// 콘텐츠 보안 정책. 스크립트는 이 사이트 것과 SvelteKit이 nonce를 붙인 인라인(테마 결정 스크립트
				// 포함, src/app.html)만 실행된다. 스타일은 Svelte의 style 속성(시리즈 색)·Tailwind 때문에 인라인을
				// 허용하고, 글꼴은 Google Fonts만 받는다. 다른 사이트가 이 페이지를 iframe에 넣지 못하게 한다.
				// 이미지는 https 주소도 허용한다 — 행사장 지도의 공식 배치도는 이용 조건이 허용한 행사만 원본 주소
				// 그대로 띄우는데(API의 imageUrl), 주최측 사이트가 행사마다 달라 주소를 미리 정할 수 없다.
				csp: {
					mode: 'auto',
					directives: {
						'default-src': ['self'],
						'script-src': ['self'],
						'style-src': ['self', 'unsafe-inline', 'https://fonts.googleapis.com'],
						'font-src': ['self', 'https://fonts.gstatic.com'],
						'img-src': ['self', 'data:', 'https:'],
						'connect-src': ['self', ...(apiOrigin ? [apiOrigin] : []), ...devConnect],
						'manifest-src': ['self'],
						'worker-src': ['self'],
						'object-src': ['none'],
						'base-uri': ['self'],
						'form-action': ['self'],
						'frame-ancestors': ['none']
					}
				}
			})
		],
		test: {
			include: ['src/**/*.test.ts', 'packages/*/src/**/*.test.ts', 'workers/*/src/**/*.test.ts'],
			environment: 'node',
			// 날짜 계산이 실행 환경 시간대에 기대지 않는지 보려고 서버(Cloudflare Workers)와 같은 UTC로 돌린다.
			env: { TZ: 'UTC' }
		}
	};
});
