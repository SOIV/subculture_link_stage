<script lang="ts">
	// 행사 상세의 '행사장 지도' 칸. 행사 상세 응답의 요약(venueMap: 상태·갱신 시각)만으로 그리고, 지도
	// 본문은 지도 페이지(/events/{slug}/map)에서 받는다 — 상세 HTML에 부스 수백 개가 실리지 않게.
	//
	// 다만 지도가 그려져 있으면(READY·UPDATING) 화면을 연 뒤 지도 데이터를 미리 받아 둔다. service worker가
	// 그 응답을 저장하므로, 행사장에서 통신이 끊겨도 지도 페이지가 열린다(데이터 절약 모드면 받지 않는다).
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { dev } from '$app/environment';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import MapIcon from '@lucide/svelte/icons/map';
	import { getEventVenueMap } from '$lib/api';
	import { localeHref, t, type Locale } from '$lib/i18n';
	import { hasDrawnMap, type VenueMapStatus } from '$lib/venue-map/types';

	let {
		locale,
		slug,
		status,
		class: className = ''
	}: { locale: Locale; slug: string; status: VenueMapStatus; class?: string } = $props();

	let drawn = $derived(hasDrawnMap(status));
	// 개발 서버의 가짜 지도 미리보기(?mapDemo=)는 지도 페이지로 넘어갈 때도 이어 간다.
	let demo = $derived(dev ? page.url.searchParams.get('mapDemo') : null);
	let href = $derived(
		localeHref(locale, `/events/${slug}/map`) + (demo ? `?mapDemo=${encodeURIComponent(demo)}` : '')
	);

	const STATUS_TEXT: Record<VenueMapStatus, string> = {
		NOT_PUBLISHED: 'venueMap.notPublished.title',
		DRAWING: 'venueMap.drawing.title',
		READY: 'venueMap.unofficial',
		UPDATING: 'venueMap.updating.title'
	};

	onMount(() => {
		if (!drawn || demo) return;
		const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
			.connection;
		if (connection?.saveData) return;
		getEventVenueMap(fetch, slug, locale).catch(() => {});
	});
</script>

<section
	class="rounded-2xl border border-zinc-900/[0.08] bg-white p-5 dark:border-white/[0.08] dark:bg-zinc-900 {className}"
>
	<h2 class="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
		<MapIcon class="size-4" aria-hidden="true" />{t(locale, 'venueMap.title')}
	</h2>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<p
			class="min-w-0 text-sm {status === 'UPDATING'
				? 'font-medium text-amber-800 dark:text-amber-300'
				: 'text-zinc-700 dark:text-zinc-300'}"
		>
			{t(locale, STATUS_TEXT[status])}
		</p>
		<a
			{href}
			class="inline-flex h-11 shrink-0 items-center gap-1 rounded-lg px-4 text-sm font-medium transition-colors sm:h-9 {drawn
				? 'bg-violet-600 text-white hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-400'
				: 'border border-zinc-900/[0.08] bg-white text-zinc-800 hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]'}"
		>
			{t(locale, drawn ? 'venueMap.open' : 'venueMap.details')}
			<ChevronRight class="size-4" aria-hidden="true" />
		</a>
	</div>
</section>
