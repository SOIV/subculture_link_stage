/**
 * 체커 Worker 입구 — cron 1분. 배포·로컬 실행은 SCLS 저장소 docs/ops/status-page-setup.md.
 */
import { checkAll, runCheck, sendDiscord, targetsFromEnv, type CheckerEnv } from './check.ts';

export default {
	async scheduled(controller, env) {
		const result = await runCheck({
			db: env.DB,
			now: controller.scheduledTime,
			check: () => checkAll(targetsFromEnv(env)),
			notify: async (text) => {
				if (env.DISCORD_WEBHOOK_URL) await sendDiscord(env.DISCORD_WEBHOOK_URL, text);
			},
			statusUrl: env.STATUS_PAGE_URL
		});
		if (!result.skipped) {
			const summary = result.checks
				.map((c) => `${c.component}=${c.state}(${c.httpStatus ?? 'none'})`)
				.join(' ');
			console.log(
				`[status-checker] ${summary}${
					result.transition ? ` transition=${result.transition.from}->${result.transition.to}` : ''
				}`
			);
		}
	},

	fetch() {
		return new Response('Not found', { status: 404 });
	}
} satisfies ExportedHandler<CheckerEnv>;
