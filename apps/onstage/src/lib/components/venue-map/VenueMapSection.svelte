<script lang="ts">
	// 행사 상세의 '행사장 지도' 칸. 행사 상세 응답의 요약(venueMap: 상태·갱신 시각)만으로 그리고, 지도
	// 본문은 지도 페이지(/events/{slug}/map)에서 받는다 — 상세 HTML에 부스 수백 개가 실리지 않게.
	//
	// 다만 지도가 그려져 있으면(READY·UPDATING) 화면을 연 뒤 지도 데이터를 미리 받아 둔다. service worker가
	// 그 응답을 저장하므로, 행사장에서 통신이 끊겨도 지도 페이지가 열린다(데이터 절약 모드면 받지 않는다).
	// 받은 지도는 움직이지 않는 미리보기로 보여 준다 — 누르면 지도 페이지로 간다(오너 결정 2026-12-03: 상세에서는
	// 지도를 끌거나 확대하지 않는다. 스크롤하다 지도에 손가락이 걸리지 않게).
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { dev } from '$app/environment';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import MapIcon from '@lucide/svelte/icons/map';
	import { getEventVenueMap } from '$lib/api';
	import { localeHref, t, type Locale } from '$lib/i18n';
	import { contentBounds } from '$lib/venue-map/geometry';
	import { eventFloors, homeRect, startFloor } from '$lib/venue-map/floors';
	import { hasDrawnMap, onFloor, type VenueMap, type VenueMapStatus } from '$lib/venue-map/types';
	import VenueMapShapes from './VenueMapShapes.svelte';

	let {
		locale,
		slug,
		status,
		previewMap = null,
		class: className = ''
	}: {
		locale: Locale;
		slug: string;
		status: VenueMapStatus;
		/** 개발 서버 전용: 배치도 에디터 미리보기(?mapPreview=)로 이미 받은 지도. 있으면 API에서 받지 않는다. */
		previewMap?: VenueMap | null;
		class?: string;
	} = $props();

	let drawn = $derived(hasDrawnMap(status));
	// 개발 서버의 가짜 지도 미리보기(?mapDemo=)는 지도 페이지로 넘어갈 때도 이어 간다.
	let demo = $derived(dev ? page.url.searchParams.get('mapDemo') : null);
	// 배치도 에디터 미리보기(?mapPreview=)도 이어 간다. 운영 빌드에서는 import.meta.env.DEV가 false라 빠진다.
	let editorPreview = $derived(
		import.meta.env.DEV ? page.url.searchParams.get('mapPreview') : null
	);
	let href = $derived.by(() => {
		const query = [
			demo ? `mapDemo=${encodeURIComponent(demo)}` : '',
			import.meta.env.DEV && editorPreview ? `mapPreview=${encodeURIComponent(editorPreview)}` : ''
		]
			.filter(Boolean)
			.join('&');
		return localeHref(locale, `/events/${slug}/map`) + (query ? `?${query}` : '');
	});

	const STATUS_TEXT: Record<VenueMapStatus, string> = {
		NOT_PUBLISHED: 'venueMap.notPublished.title',
		DRAWING: 'venueMap.drawing.title',
		READY: 'venueMap.unofficial',
		UPDATING: 'venueMap.updating.title'
	};

	onMount(() => {
		if (import.meta.env.DEV && (previewMap || editorPreview)) {
			preview = previewMap;
			return;
		}
		if (!drawn || demo) return;
		const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
			.connection;
		if (connection?.saveData) return;
		getEventVenueMap(fetch, slug, locale)
			.then((map) => (preview = map))
			.catch(() => {});
	});

	let preview = $state<VenueMap | null>(null);
	// 행사가 쓰는 층에서, 지도 페이지 처음 화면과 같은 '행사 홀 중심' 범위(homeRect — 쓰는 홀만)를 칸에 맞춰
	// 확대한다(오너 피드백 2026-12-05). 칸 비율이 홀과 달라 남는 자리에는 같은 층의 로비·통로가 보이고, 칸 밖은
	// 잘린다 — 빈 여백 대신 그림이 칸을 채운다. 홀 정보가 없으면 지도 전체.
	let shown = $derived.by(() => {
		if (!preview || !hasDrawnMap(preview.status)) return null;
		const first = preview.floors?.[0]?.key ?? null;
		const floor = startFloor(preview, eventFloors(preview));
		const content = homeRect(preview, floor, first) ?? contentBounds(preview);
		if (!content) return null;
		return {
			content,
			features: preview.features.filter((item) => onFloor(item, floor, first)),
			booths: preview.booths.filter((item) => onFloor(item, floor, first))
		};
	});
	let boxWidth = $state(0);
	let boxHeight = $state(0);
	let previewScale = $derived(
		shown ? Math.min(boxWidth / shown.content.width, boxHeight / shown.content.height) : 1
	);
	// 좁은 화면의 칸 비율 — 홀 범위에 맞춰 그림이 칸 너비를 채우게 한다(너무 길쭉·납작해지지 않게 1.3~2.4로
	// 제한, 지도를 받기 전에는 16:9). 칸 비율이 홀과 달라 남는 자리에는 같은 층의 로비·통로가 조금 보인다.
	let previewRatio = $derived(
		shown ? Math.min(2.4, Math.max(1.3, shown.content.width / shown.content.height)) : 16 / 9
	);
</script>

<!-- 그려진 지도가 있으면 세로 flex로 두어, 넓은 화면의 두 칸 배치에서 미리보기가 칸의 남는 높이를 채운다. -->
<section
	class="rounded-2xl border border-zinc-900/[0.08] bg-white p-5 dark:border-white/[0.08] dark:bg-zinc-900 {drawn
		? 'flex flex-col'
		: ''} {className}"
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
	{#if drawn}
		<!-- 지도를 받기 전·못 받았을 때(데이터 절약 모드 등)도 같은 자리를 지키고, 눌러서 지도 페이지로 갈 수 있다.
		     좁은 화면(쌓인 배치)에서는 높이를 홀 비율(previewRatio)로 정한다. 넓은 화면(md~)은 행사 상세에서 언제나
		     장소·주최 옆 두 칸 배치라, 비율 칸을 숨기고 왼쪽 열이 정한 카드 높이의 남는 부분을 채운다. -->
		<a
			{href}
			aria-label={t(locale, 'venueMap.preview.label')}
			class="relative mt-4 block min-h-0 flex-1 overflow-hidden rounded-xl border border-zinc-900/[0.08] bg-zinc-200/60 transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:outline-none dark:border-white/[0.08] dark:bg-zinc-950"
		>
			<div class="md:hidden" style:aspect-ratio={previewRatio}></div>
			<div
				class="pointer-events-none absolute inset-0"
				bind:clientWidth={boxWidth}
				bind:clientHeight={boxHeight}
			>
				{#if shown && boxWidth > 0}
					<svg
						class="absolute inset-0 size-full"
						viewBox="{shown.content.x} {shown.content.y} {shown.content.width} {shown.content
							.height}"
						preserveAspectRatio="xMidYMid meet"
						aria-hidden="true"
						font-family="ui-sans-serif, system-ui, sans-serif"
					>
						<VenueMapShapes
							{locale}
							features={shown.features}
							booths={shown.booths}
							scale={previewScale}
						/>
					</svg>
				{:else if !shown}
					<MapIcon
						class="absolute top-1/2 left-1/2 size-8 -translate-1/2 text-zinc-400 dark:text-zinc-600"
						aria-hidden="true"
					/>
				{/if}
			</div>
		</a>
	{/if}
</section>
