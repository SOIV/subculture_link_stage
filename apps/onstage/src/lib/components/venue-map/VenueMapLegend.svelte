<script lang="ts">
	// 지도 범례 — 건물 시설 아이콘만(오너 결정 2026-12-03). 무대·행사 구역은 넣지 않는다(지도 위 이름과 색으로
	// 구분). 이 지도에 실제로 있는 시설만 보인다. 아이콘은 지도 위와 같다(FacilityIconGlyph).
	// 휴대폰은 글자 11px·아이콘 18px·간격 조금 좁게. 전체 화면·앱처럼 보는 지도에서는 VenueMapLegendToggle이 감싼다.
	import { t, type Locale } from '$lib/i18n';
	import { resolveTones } from '$lib/venue-map/colors';
	import { legendIcons } from '$lib/venue-map/icons';
	import type { VenueMapFeature } from '$lib/venue-map/types';
	import FacilityIconGlyph from './FacilityIconGlyph.svelte';

	let { locale, features }: { locale: Locale; features: VenueMapFeature[] } = $props();

	let icons = $derived(legendIcons(features, new Set(resolveTones(features).keys())));
</script>

{#if icons.length > 0}
	<ul
		aria-label={t(locale, 'venueMap.legend.label')}
		class="flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-600 max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:text-[11px] dark:text-zinc-300 [@media(orientation:landscape)_and_(max-height:540px)]:gap-x-3 [@media(orientation:landscape)_and_(max-height:540px)]:gap-y-1.5 [@media(orientation:landscape)_and_(max-height:540px)]:text-[11px]"
	>
		{#each icons as icon (icon)}
			<li
				class="inline-flex items-center gap-1.5 max-sm:gap-1 [@media(orientation:landscape)_and_(max-height:540px)]:gap-1"
			>
				<svg
					viewBox="-1 -1 26 26"
					class="size-5 shrink-0 max-sm:size-[18px] [@media(orientation:landscape)_and_(max-height:540px)]:size-[18px]"
					aria-hidden="true"
				>
					<FacilityIconGlyph {icon} />
				</svg>
				{t(locale, `venueMap.icon.${icon}`)}
			</li>
		{/each}
	</ul>
{/if}
