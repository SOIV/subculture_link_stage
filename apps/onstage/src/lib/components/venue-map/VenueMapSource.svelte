<script lang="ts">
	// 그려진 지도(READY·UPDATING)에 늘 붙는 출처 줄: "공식 배치도 기준 · 비공식", 기준 배치도 날짜, 공식
	// 배치도 링크. UPDATING이어도 여기는 지금 지도가 따른 (이전) 배치도다 — 새 배치도는 상태 안내에 있다.
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Info from '@lucide/svelte/icons/info';
	import { t, tv, type Locale } from '$lib/i18n';
	import { formatPlainDate } from '$lib/venue-map/labels';
	import type { VenueMapLayout } from '$lib/venue-map/types';
	import { safeExternalUrl } from '$lib/url';

	let {
		locale,
		layout,
		compact = false
	}: {
		locale: Locale;
		layout: VenueMapLayout | null;
		/** 한 줄로(휴대폰 지도 시트 머리) — 설명 문장은 빼고 배지에 title로만. */
		compact?: boolean;
	} = $props();

	let href = $derived(safeExternalUrl(layout?.url));
	let date = $derived(formatPlainDate(locale, layout?.publishedOn ?? null));
</script>

<div
	class="flex flex-wrap items-center gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400 {compact
		? 'gap-x-2'
		: 'gap-x-3'}"
>
	<span
		class="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-1 font-medium text-amber-900 dark:bg-amber-500/15 dark:text-amber-200"
		title={t(locale, 'venueMap.unofficialHint')}
	>
		<Info class="size-3.5" aria-hidden="true" />
		{t(locale, 'venueMap.unofficial')}
	</span>
	{#if date}
		<span>{tv(locale, 'venueMap.layoutDate', { date })}</span>
	{/if}
	{#if href}
		<a
			{href}
			target="_blank"
			rel="noreferrer"
			class="relative inline-flex items-center gap-1 font-medium text-violet-700 underline-offset-2 after:absolute after:inset-x-0 after:-inset-y-3 hover:underline dark:text-violet-400"
		>
			{t(locale, 'venueMap.source')}
			<ExternalLink class="size-3" aria-hidden="true" />
		</a>
	{/if}
</div>
{#if !compact}
	<p class="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
		{t(locale, 'venueMap.unofficialHint')}
	</p>
{/if}
