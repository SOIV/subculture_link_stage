<script lang="ts">
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import Megaphone from '@lucide/svelte/icons/megaphone';
	import Wrench from '@lucide/svelte/icons/wrench';
	import IncidentCard from '$lib/components/status/IncidentCard.svelte';
	import StatusIcon from '$lib/components/status/StatusIcon.svelte';
	import UptimeBars from '$lib/components/status/UptimeBars.svelte';
	import { t, tv } from '$lib/i18n';
	import { formatAgo, formatDateTime, formatDay, groupPastIncidents } from '$lib/status/format';
	import { PAST_DAYS } from '$lib/status/constants';
	import { levelTone, stateTone, toneBadge, tonePanel } from '$lib/status/tone';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let locale = $derived(data.locale);
	let status = $derived(data.status);

	// "n분 전"이 흘러가게 — 서버가 그린 시각에서 시작해 30초마다 다시 센다.
	let clock = $state<number | null>(null);
	let now = $derived(clock ?? data.now);

	onMount(() => {
		const tick = setInterval(() => (clock = Date.now()), 30_000);
		// 1분마다 새 데이터 (탭이 보일 때만)
		const refresh = setInterval(() => {
			if (document.visibilityState === 'visible') void invalidateAll();
		}, 60_000);
		return () => {
			clearInterval(tick);
			clearInterval(refresh);
		};
	});

	let overallTone = $derived(status ? levelTone[status.overall] : 'unknown');
	let pastByDay = $derived(
		status
			? groupPastIncidents(status.pastIncidents, status.generatedAt)
			: { recent: [], older: [] }
	);
	let hasKoreanText = $derived(
		!!status &&
			(status.notices.length > 0 ||
				status.activeIncidents.length > 0 ||
				status.pastIncidents.length > 0)
	);

	const card =
		'rounded-2xl border border-zinc-900/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/[0.08] dark:bg-zinc-900 dark:shadow-none';
	const sectionTitle =
		'font-display text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl dark:text-zinc-50';
</script>

<div class="mx-auto max-w-4xl space-y-10 sm:space-y-12">
	<div class="space-y-2">
		<h1
			class="font-display text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50"
		>
			{t(locale, 'status.title')}
		</h1>
		<p class="max-w-2xl text-zinc-600 dark:text-zinc-400">{t(locale, 'status.lead')}</p>
	</div>

	{#if !status}
		<!-- D1 칸이 아직 없거나(오너가 만들기 전) 읽기에 실패했다 -->
		<section class="{card} flex items-start gap-4 p-5 sm:p-7" role="status">
			<StatusIcon tone="unknown" size="lg" />
			<div class="space-y-1">
				<h2 class="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
					{t(
						locale,
						data.problem === 'error' ? 'status.loadError.title' : 'status.notConfigured.title'
					)}
				</h2>
				<p class="text-zinc-600 dark:text-zinc-400">
					{t(
						locale,
						data.problem === 'error' ? 'status.loadError.body' : 'status.notConfigured.body'
					)}
				</p>
			</div>
		</section>
	{:else}
		<!-- 전체 상태 -->
		<section
			class="rounded-2xl border p-5 sm:p-7 {tonePanel[overallTone]}"
			aria-labelledby="status-overall"
			aria-live="polite"
		>
			<div class="flex items-center gap-3 sm:gap-4">
				<StatusIcon tone={overallTone} size="lg" />
				<h2
					id="status-overall"
					class="text-xl font-semibold text-balance text-zinc-900 sm:text-2xl dark:text-zinc-50"
				>
					{t(locale, `status.overall.${status.overall}`)}
				</h2>
			</div>
			{#if !status.checkerFresh && status.lastCheckAt !== null}
				<p class="mt-3 text-zinc-700 dark:text-zinc-300">{t(locale, 'status.overall.staleNote')}</p>
			{/if}
			<p
				class="mt-3 flex flex-wrap gap-x-2 gap-y-1 text-sm text-zinc-600 tabular-nums dark:text-zinc-400"
			>
				{#if status.lastCheckAt !== null}
					<time
						datetime={new Date(status.lastCheckAt).toISOString()}
						title={formatDateTime(locale, status.lastCheckAt)}
					>
						{tv(locale, 'status.lastCheck', { ago: formatAgo(locale, status.lastCheckAt, now) })}
					</time>
				{:else}
					<span>{t(locale, 'status.neverChecked')}</span>
				{/if}
				<span aria-hidden="true">·</span>
				<span>{t(locale, 'status.refreshNote')}</span>
			</p>
		</section>

		<!-- 공지 -->
		{#if status.notices.length}
			<section aria-labelledby="status-notices" class="space-y-4">
				<h2 id="status-notices" class={sectionTitle}>{t(locale, 'status.noticesTitle')}</h2>
				<ul class="space-y-3">
					{#each status.notices as notice (notice.id)}
						{@const Icon = notice.kind === 'maintenance' ? Wrench : Megaphone}
						<li class="{card} p-5">
							<div class="flex flex-wrap items-center gap-2 text-xs font-medium">
								<span
									class="inline-flex items-center gap-1.5 rounded-md px-2 py-1 {notice.kind ===
									'maintenance'
										? 'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300'
										: 'bg-zinc-100 text-zinc-700 dark:bg-white/10 dark:text-zinc-200'}"
								>
									<Icon class="size-3.5" aria-hidden="true" />
									{t(locale, `status.noticeKind.${notice.kind}`)}
								</span>
								{#if notice.endsAt}
									<span class="text-zinc-500 dark:text-zinc-400">
										{tv(locale, 'status.noticeUntil', {
											date: formatDateTime(locale, notice.endsAt)
										})}
									</span>
								{/if}
							</div>
							<h3
								class="mt-2 text-base font-semibold text-balance text-zinc-900 sm:text-lg dark:text-zinc-50"
							>
								{notice.title}
							</h3>
							{#if notice.html}
								<div class="status-prose mt-1 text-sm text-zinc-700 dark:text-zinc-300">
									<!-- eslint-disable-next-line svelte/no-at-html-tags -- 서버에서 HTML을 막고 만든 글 ($lib/status/rich-text.ts) -->
									{@html notice.html}
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<!-- 진행 중인 장애 -->
		{#if status.activeIncidents.length}
			<section aria-labelledby="status-active" class="space-y-4">
				<h2 id="status-active" class={sectionTitle}>{t(locale, 'status.activeTitle')}</h2>
				<div class="space-y-3">
					{#each status.activeIncidents as incident (incident.id)}
						<IncidentCard {incident} {locale} active />
					{/each}
				</div>
			</section>
		{/if}

		<!-- 구성 요소 -->
		<section aria-labelledby="status-components" class="space-y-4">
			<h2 id="status-components" class={sectionTitle}>{t(locale, 'status.componentsTitle')}</h2>
			<ul class="{card} divide-y divide-zinc-900/[0.06] dark:divide-white/[0.06]">
				{#each status.components as component (component.key)}
					{@const tone = stateTone[component.state]}
					<li class="p-5 sm:p-6">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<h3 class="font-semibold text-zinc-900 dark:text-zinc-50">
									{t(locale, `status.component.${component.key}`)}
								</h3>
								<p class="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">
									{t(locale, `status.componentDesc.${component.key}`)}
								</p>
							</div>
							<div class="flex shrink-0 flex-col items-end gap-1">
								<span
									class="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap {toneBadge[
										tone
									]}"
								>
									<StatusIcon {tone} />
									{t(locale, `status.componentState.${component.state}`)}
								</span>
								{#if component.responseMs !== null}
									<span class="text-xs text-zinc-500 tabular-nums dark:text-zinc-400">
										{tv(locale, 'status.response', { ms: component.responseMs })}
									</span>
								{/if}
							</div>
						</div>
						<div class="mt-4">
							<UptimeBars
								days={component.days}
								uptime={component.uptime}
								uptimeRecent={component.uptimeRecent}
								{locale}
							/>
						</div>
					</li>
				{/each}
			</ul>
			<!-- 막대 색 설명 -->
			<ul class="flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-500 dark:text-zinc-400">
				{#each [['ok', 'ok'], ['degraded', 'degraded'], ['partial', 'partial'], ['major', 'major'], ['none', 'unknown']] as const as [key, tone] (key)}
					<li class="inline-flex items-center gap-1.5">
						<StatusIcon {tone} />
						{t(locale, `status.legend.${key}`)}
					</li>
				{/each}
			</ul>
		</section>

		<!-- 지난 장애 -->
		<section aria-labelledby="status-past" class="space-y-4">
			<div class="space-y-1">
				<h2 id="status-past" class={sectionTitle}>{t(locale, 'status.pastTitle')}</h2>
				<p class="text-sm text-zinc-500 dark:text-zinc-400">
					{tv(locale, 'status.pastLead', { days: PAST_DAYS })}
				</p>
			</div>
			<div class="space-y-6">
				{#each pastByDay.recent as group (group.day)}
					<div>
						<h3
							class="border-b border-zinc-900/[0.08] pb-2 text-sm font-semibold text-zinc-800 dark:border-white/[0.08] dark:text-zinc-200"
						>
							{formatDay(locale, group.day)}
						</h3>
						{#if group.incidents.length}
							<div class="mt-3 space-y-3">
								{#each group.incidents as incident (incident.id)}
									<IncidentCard {incident} {locale} />
								{/each}
							</div>
						{:else}
							<p class="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
								{t(locale, 'status.noIncidentsDay')}
							</p>
						{/if}
					</div>
				{/each}
			</div>
			{#if pastByDay.older.length}
				<h3 class="pt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
					{t(locale, 'status.olderTitle')}
				</h3>
				<div class="space-y-6">
					{#each pastByDay.older as group (group.day)}
						<div>
							<h4
								class="border-b border-zinc-900/[0.08] pb-2 text-sm font-semibold text-zinc-800 dark:border-white/[0.08] dark:text-zinc-200"
							>
								{formatDay(locale, group.day)}
							</h4>
							<div class="mt-3 space-y-3">
								{#each group.incidents as incident (incident.id)}
									<IncidentCard {incident} {locale} />
								{/each}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>

		<p class="text-sm text-zinc-500 dark:text-zinc-400">
			{t(locale, 'status.kst')}
			{#if hasKoreanText && locale !== 'ko'}
				{t(locale, 'status.koreanOnly')}
			{/if}
		</p>
	{/if}
</div>
