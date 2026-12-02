<script lang="ts">
	// 지도 아래 범례 — 건물 시설은 종류별 고정 색, 무대는 이름별 색(오너 결정 2026-12-03). 이 지도에 실제로
	// 있는 것만 보인다. 색은 지도 도형과 같은 값($lib/venue-map/colors.ts).
	import { t, type Locale } from '$lib/i18n';
	import { LEGEND_SWATCH, legendItems, STAGE_SWATCH } from '$lib/venue-map/colors';
	import type { VenueMapFeature } from '$lib/venue-map/types';

	let { locale, features }: { locale: Locale; features: VenueMapFeature[] } = $props();

	let items = $derived(legendItems(features));
</script>

{#if items.length > 0}
	<ul
		aria-label={t(locale, 'venueMap.legend.label')}
		class="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-300"
	>
		{#each items as item (item.type === 'stage' ? `stage-${item.id}` : item.key)}
			<li class="inline-flex items-center gap-1.5">
				<span
					aria-hidden="true"
					class="size-3 shrink-0 rounded-[3px] border {item.type === 'stage'
						? STAGE_SWATCH[item.tone]
						: LEGEND_SWATCH[item.key]}"
				></span>
				{item.type === 'stage'
					? (item.label ?? t(locale, 'venueMap.legend.stage'))
					: t(locale, `venueMap.legend.${item.key}`)}
			</li>
		{/each}
	</ul>
{/if}
