<script lang="ts">
	// 지도 범례 — 건물 시설 아이콘(오너 결정 2026-12-03)과, 따로 묶은 '행사 시설'(행사 배치도에서 온 메이크업
	// 탈의실·행사 물품보관소 등 — 지도와 같은 보라 칸 + 이름, 2026-12-04). 무대·행사 구역은 넣지 않는다(지도 위 이름과 색으로
	// 구분). 이 지도에 실제로 있는 시설만 보인다. 아이콘은 지도 위와 같다(FacilityIconGlyph).
	// 휴대폰은 글자 11px·아이콘 18px·간격 조금 좁게. 전체 화면·앱처럼 보는 지도에서는 VenueMapLegendToggle이 감싼다.
	import { t, type Locale } from '$lib/i18n';
	import {
		EVENT_FACILITY_CLASS,
		FEATURE_CLASS,
		OUTDOOR_HATCH_CLASS,
		resolveTones
	} from '$lib/venue-map/colors';
	import { legendEventFacilities, legendIcons, legendZones } from '$lib/venue-map/icons';
	import type { VenueMapFeature } from '$lib/venue-map/types';
	import FacilityIconGlyph from './FacilityIconGlyph.svelte';

	let { locale, features }: { locale: Locale; features: VenueMapFeature[] } = $props();

	let toned = $derived(new Set(resolveTones(features).keys()));
	let icons = $derived(legendIcons(features, toned));
	let eventFacilities = $derived(legendEventFacilities(features, toned));
	// 홀 바깥 구역(2단계) — 지도와 같은 색·빗금의 작은 네모.
	let zones = $derived(legendZones(features));
	const uid = $props.id();
	const hatchId = `venue-map-legend-hatch-${uid}`;
</script>

{#if icons.length > 0 || zones.length > 0 || eventFacilities.length > 0}
	<div>
		{#if icons.length > 0 || zones.length > 0}
			<ul
				aria-label={t(locale, 'venueMap.legend.label')}
				class="flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-600 max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:text-[11px] dark:text-zinc-300 [@media(orientation:landscape)_and_(max-height:540px)]:gap-x-3 [@media(orientation:landscape)_and_(max-height:540px)]:gap-y-1.5 [@media(orientation:landscape)_and_(max-height:540px)]:text-[11px]"
			>
				{#each zones as kind (kind)}
					<li
						class="inline-flex items-center gap-1.5 max-sm:gap-1 [@media(orientation:landscape)_and_(max-height:540px)]:gap-1"
						data-zone={kind}
					>
						<svg
							viewBox="0 0 20 20"
							class="size-5 shrink-0 max-sm:size-[18px] [@media(orientation:landscape)_and_(max-height:540px)]:size-[18px]"
							aria-hidden="true"
						>
							{#if kind === 'OUTDOOR'}
								<defs>
									<pattern
										id={hatchId}
										patternUnits="userSpaceOnUse"
										width="5"
										height="5"
										patternTransform="rotate(45)"
									>
										<line
											x1="0"
											y1="0"
											x2="0"
											y2="5"
											class={OUTDOOR_HATCH_CLASS}
											stroke-width="1.5"
										/>
									</pattern>
								</defs>
							{/if}
							<rect x="1.5" y="3.5" width="17" height="13" rx="2" class={FEATURE_CLASS[kind]} />
							{#if kind === 'OUTDOOR'}
								<rect x="1.5" y="3.5" width="17" height="13" rx="2" fill="url(#{hatchId})" />
							{/if}
						</svg>
						{t(locale, `venueMap.zone.${kind}`)}
					</li>
				{/each}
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
		{#if eventFacilities.length > 0}
			<div
				class="text-xs text-zinc-600 max-sm:text-[11px] dark:text-zinc-300 [@media(orientation:landscape)_and_(max-height:540px)]:text-[11px] {icons.length >
					0 || zones.length > 0
					? 'mt-2 max-sm:mt-1.5'
					: ''}"
			>
				<p class="mb-1 font-medium text-zinc-800 dark:text-zinc-100" id="{uid}-event">
					{t(locale, 'venueMap.legend.eventFacilities')}
				</p>
				<ul
					aria-labelledby="{uid}-event"
					class="flex flex-wrap gap-x-4 gap-y-2 max-sm:gap-x-3 max-sm:gap-y-1.5"
					data-legend="event"
				>
					{#each eventFacilities as item (item.key)}
						<li class="inline-flex items-center gap-1.5 max-sm:gap-1">
							<svg
								viewBox="0 0 20 20"
								class="size-5 shrink-0 max-sm:size-[18px] [@media(orientation:landscape)_and_(max-height:540px)]:size-[18px]"
								aria-hidden="true"
							>
								<rect x="1.5" y="3.5" width="17" height="13" rx="2" class={EVENT_FACILITY_CLASS} />
							</svg>
							{item.label ?? t(locale, `venueMap.kind.${item.kind}`)}
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
{/if}
