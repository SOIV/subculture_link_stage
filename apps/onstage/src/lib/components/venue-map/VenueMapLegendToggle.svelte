<script lang="ts">
	// 지도 위에 겹쳐 보이는 범례(전체 화면·휴대폰 앱처럼 보는 지도). 화면이 좁으면 '범례' 버튼으로 접어 두고
	// 누르면 펼친다(오너 결정 2026-12-03 — 전체 화면에서 범례가 화면 밖으로 나가거나 지도를 가리던 문제).
	// 펼친 범례는 놓인 칸(maxWidth·maxHeight) 안에서 줄을 바꾸고, 넘치면 범례 안에서 스크롤한다.
	// 위치(안전 영역 포함)는 부르는 쪽이 class·style로 정한다.
	import Layers from '@lucide/svelte/icons/layers';
	import X from '@lucide/svelte/icons/x';
	import { t, type Locale } from '$lib/i18n';
	import { resolveTones } from '$lib/venue-map/colors';
	import { legendEventFacilities, legendIcons, legendZones } from '$lib/venue-map/icons';
	import type { VenueMapFeature } from '$lib/venue-map/types';
	import VenueMapLegend from './VenueMapLegend.svelte';

	let {
		locale,
		features,
		open = $bindable(false),
		class: className = '',
		style = ''
	}: {
		locale: Locale;
		features: VenueMapFeature[];
		open?: boolean;
		class?: string;
		style?: string;
	} = $props();

	let any = $derived(
		legendIcons(features, new Set(resolveTones(features).keys())).length > 0 ||
			legendZones(features).length > 0 ||
			legendEventFacilities(features).length > 0
	);
	const id = `venue-map-legend-${Math.random().toString(36).slice(2, 8)}`;
</script>

{#if any}
	<div data-map-ui class="absolute flex flex-col items-start gap-1.5 {className}" {style}>
		<button
			type="button"
			aria-expanded={open}
			aria-controls={id}
			onclick={() => (open = !open)}
			class="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-zinc-900/[0.08] bg-white/95 px-2.5 text-xs font-medium text-zinc-700 shadow-sm backdrop-blur transition-colors hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-zinc-900/95 dark:text-zinc-200 dark:hover:bg-white/[0.08]"
		>
			{#if open}
				<X class="size-3.5" aria-hidden="true" />
			{:else}
				<Layers class="size-3.5" aria-hidden="true" />
			{/if}
			{t(locale, open ? 'venueMap.legend.hide' : 'venueMap.legend.show')}
		</button>
		{#if open}
			<div
				{id}
				class="max-h-[min(14rem,40dvh)] max-w-full overflow-y-auto overscroll-contain rounded-xl border border-zinc-900/[0.08] bg-white/95 px-3 py-2 shadow-sm backdrop-blur dark:border-white/[0.08] dark:bg-zinc-900/95"
			>
				<VenueMapLegend {locale} {features} />
			</div>
		{/if}
	</div>
{/if}
