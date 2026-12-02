<script lang="ts">
	// 지도 상태별 안내(docs/devlog/future-feature-discussions.md#record-5의 상태별 화면):
	// ① NOT_PUBLISHED: 공식 배치도 미공개(예정일을 알면 함께)
	// ② DRAWING: 공식 배치도 공개, SCLS 지도 작업 중 — 공식 배치도 링크·기준 날짜
	// ③ READY: 안내 없음(지도 위 출처 줄만)
	// ④ UPDATING: 공식 배치도가 바뀌어 갱신 중 — 기존 지도는 그대로, 새 공식 배치도 링크
	// 공식 배치도 이미지는 이용 조건이 허용한 곳(imageUrl이 있을 때)만 띄우고, 기본은 링크다.
	import CalendarClock from '@lucide/svelte/icons/calendar-clock';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import PencilRuler from '@lucide/svelte/icons/pencil-ruler';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import { t, tv, type Locale } from '$lib/i18n';
	import { formatPlainDate } from '$lib/venue-map/labels';
	import type { VenueMap, VenueMapLayout } from '$lib/venue-map/types';
	import { safeExternalUrl } from '$lib/url';

	let { locale, map }: { locale: Locale; map: VenueMap } = $props();

	let expected = $derived(formatPlainDate(locale, map.expectedPublishOn));
	let layout = $derived(map.status === 'UPDATING' ? map.newLayout : map.layout);

	function layoutLink(value: VenueMapLayout | null) {
		if (!value) return null;
		const href = safeExternalUrl(value.url);
		if (!href) return null;
		return {
			href,
			image: safeExternalUrl(value.imageUrl),
			date: formatPlainDate(locale, value.publishedOn)
		};
	}
	let link = $derived(layoutLink(layout));

	const linkClass =
		'inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-zinc-900/[0.08] bg-white px-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:min-h-9 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]';
</script>

{#if map.status !== 'READY'}
	<div
		role="status"
		class="rounded-2xl border p-4 sm:p-5 {map.status === 'UPDATING'
			? 'border-amber-300/60 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10'
			: 'border-zinc-900/[0.08] bg-white dark:border-white/[0.08] dark:bg-zinc-900'}"
	>
		<p class="flex items-start gap-2 font-medium">
			{#if map.status === 'NOT_PUBLISHED'}
				<CalendarClock class="mt-0.5 size-5 shrink-0 text-zinc-500" aria-hidden="true" />
				{t(locale, 'venueMap.notPublished.title')}
			{:else if map.status === 'DRAWING'}
				<PencilRuler
					class="mt-0.5 size-5 shrink-0 text-violet-600 dark:text-violet-400"
					aria-hidden="true"
				/>
				{t(locale, 'venueMap.drawing.title')}
			{:else}
				<RefreshCw
					class="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400"
					aria-hidden="true"
				/>
				{t(locale, 'venueMap.updating.title')}
			{/if}
		</p>
		<div class="mt-1 space-y-1 pl-7 text-sm text-zinc-600 dark:text-zinc-300">
			{#if map.status === 'NOT_PUBLISHED'}
				{#if expected}
					<p class="font-medium text-zinc-800 dark:text-zinc-100">
						{tv(locale, 'venueMap.notPublished.expected', { date: expected })}
					</p>
				{/if}
				<p>{t(locale, 'venueMap.notPublished.body')}</p>
			{:else if map.status === 'DRAWING'}
				<p>{t(locale, 'venueMap.drawing.body')}</p>
			{:else}
				<p>{t(locale, 'venueMap.updating.body')}</p>
			{/if}
		</div>
		{#if link && map.status !== 'NOT_PUBLISHED'}
			<div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 pl-7">
				<a href={link.href} target="_blank" rel="noreferrer" class={linkClass}>
					{t(locale, map.status === 'UPDATING' ? 'venueMap.openNewLayout' : 'venueMap.openLayout')}
					<ExternalLink class="size-3.5" aria-hidden="true" />
				</a>
				{#if link.date}
					<span class="text-xs text-zinc-500 dark:text-zinc-400"
						>{tv(locale, 'venueMap.layoutDate', { date: link.date })}</span
					>
				{/if}
			</div>
			{#if link.image && map.status === 'DRAWING'}
				<!-- 이용 조건이 이미지 표시를 허용한 공식 배치도만(API가 imageUrl을 줄 때). 원본 주소를 그대로 띄운다. -->
				<a href={link.href} target="_blank" rel="noreferrer" class="mt-3 block pl-7">
					<img
						src={link.image}
						alt={t(locale, 'venueMap.layoutImageAlt')}
						loading="lazy"
						referrerpolicy="no-referrer"
						class="max-h-[60dvh] w-full rounded-lg border border-zinc-900/[0.08] bg-white object-contain dark:border-white/[0.08]"
					/>
				</a>
			{/if}
		{/if}
	</div>
{/if}
