<script lang="ts">
	// 장애 한 건 — 제목·영향도·영향 구성 요소, 진행 글(최신이 위). 진행 중이면 맨 위 글을 크게 보여 준다.
	import { t, tv, type Locale } from '$lib/i18n';
	import { formatDateTime } from '$lib/status/format';
	import { impactTone, toneBadge, toneStripe } from '$lib/status/tone';
	import type { PublicIncident } from '$lib/status/types';

	let {
		incident,
		locale,
		active = false
	}: { incident: PublicIncident; locale: Locale; active?: boolean } = $props();

	let tone = $derived(active ? impactTone[incident.impact] : 'unknown');
	let affects = $derived(
		incident.components.map((key) => t(locale, `status.component.${key}`)).join(', ')
	);
</script>

<article
	class="relative overflow-hidden rounded-2xl border border-zinc-900/[0.08] bg-white p-5 pl-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)] before:absolute before:inset-y-0 before:left-0 before:w-1 dark:border-white/[0.08] dark:bg-zinc-900 dark:shadow-none {toneStripe[
		tone
	]}"
>
	<div class="flex flex-wrap items-center gap-2 text-xs font-medium">
		{#if active}
			<span class="rounded-md px-2 py-1 {toneBadge[tone]}">
				{t(locale, `status.impact.${incident.impact}`)}
			</span>
		{/if}
		<span
			class="rounded-md bg-zinc-100 px-2 py-1 text-zinc-700 dark:bg-white/10 dark:text-zinc-200"
		>
			{t(locale, `status.incidentStatus.${incident.status}`)}
		</span>
	</div>
	<h3 class="mt-2 text-base font-semibold text-balance text-zinc-900 sm:text-lg dark:text-zinc-50">
		{incident.title}
	</h3>
	<p class="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
		{tv(locale, 'status.incident.started', { time: formatDateTime(locale, incident.startedAt) })}
		{#if incident.resolvedAt}
			· {tv(locale, 'status.incident.resolved', {
				time: formatDateTime(locale, incident.resolvedAt)
			})}
		{/if}
		{#if affects}
			· {tv(locale, 'status.incident.affects', { list: affects })}
		{/if}
	</p>

	{#if incident.updates.length}
		<ol class="mt-4 space-y-4 border-l border-zinc-900/[0.08] pl-4 dark:border-white/[0.1]">
			{#each incident.updates as update (update.id)}
				<li>
					<p class="text-sm font-medium text-zinc-900 dark:text-zinc-100">
						{t(locale, `status.incidentStatus.${update.status}`)}
						<span class="font-normal text-zinc-500 dark:text-zinc-400">
							· {formatDateTime(locale, update.createdAt)}
						</span>
					</p>
					<div class="status-prose mt-1 text-sm text-zinc-700 dark:text-zinc-300">
						<!-- eslint-disable-next-line svelte/no-at-html-tags -- 서버에서 HTML을 막고 만든 글 ($lib/status/rich-text.ts) -->
						{@html update.html}
					</div>
				</li>
			{/each}
		</ol>
	{/if}
</article>
