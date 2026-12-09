<script lang="ts">
	// 지도에서 누른 계단·에스컬레이터·엘리베이터의 카드 — 이어지는 층을 간단히 알려 주고, 층 버튼이 있는 층이면
	// 그 층으로 바꾸는 버튼을 단다(2단계). 이어지는 층은 다른 층의 같은 자리에 같은 종류가 있는지로 계산한다
	// ($lib/venue-map/floors.ts). 위치·크기는 BoothCard와 같다(휴대폰 아래, PC 왼쪽 위).
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import X from '@lucide/svelte/icons/x';
	import { t, tv, type Locale } from '$lib/i18n';
	import { facilityIcon } from '$lib/venue-map/icons';
	import { knownFeatureKind, type VenueMapFeature, type VenueMapFloor } from '$lib/venue-map/types';
	import FacilityIconGlyph from './FacilityIconGlyph.svelte';

	let {
		locale,
		feature,
		current,
		connected,
		available,
		ongo,
		onclose,
		height = $bindable(0),
		placement = 'inset-x-3 bottom-3 sm:top-3 sm:right-auto sm:bottom-auto sm:w-80',
		style = ''
	}: {
		locale: Locale;
		feature: VenueMapFeature;
		/** 지금 층. */
		current: VenueMapFloor | null;
		/** 이어지는 다른 층(아래층부터). */
		connected: VenueMapFloor[];
		/** 층 버튼이 있는 층 key — 이 층들만 바로 가기 버튼. */
		available: ReadonlySet<string>;
		ongo: (key: string) => void;
		onclose: () => void;
		height?: number;
		placement?: string;
		style?: string;
	} = $props();

	let kindName = $derived(t(locale, `venueMap.kind.${knownFeatureKind(feature.kind)}`));
	let icon = $derived(facilityIcon(feature));
</script>

<section
	bind:clientHeight={height}
	{style}
	aria-label={kindName}
	aria-live="polite"
	class="absolute {placement} rounded-2xl border border-zinc-900/[0.08] bg-white/95 p-4 shadow-lg backdrop-blur dark:border-white/[0.1] dark:bg-zinc-900/95"
>
	<div class="flex items-start gap-3">
		{#if icon}
			<svg viewBox="-1 -1 26 26" class="size-9 shrink-0" aria-hidden="true">
				<FacilityIconGlyph {icon} />
			</svg>
		{/if}
		<div class="min-w-0 flex-1">
			<p class="font-medium break-words">{kindName}</p>
			{#if current}
				<p class="text-xs text-zinc-500 dark:text-zinc-400">
					{tv(locale, 'venueMap.connector.here', { floor: current.name[locale] })}
				</p>
			{/if}
		</div>
		<button
			type="button"
			onclick={onclose}
			aria-label={t(locale, 'venueMap.connector.close')}
			class="-mt-2 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
		>
			<X class="size-5" aria-hidden="true" />
		</button>
	</div>
	{#if feature.description}
		<p class="mt-2 text-sm break-words whitespace-pre-line text-zinc-600 dark:text-zinc-300">
			{feature.description}
		</p>
	{/if}
	{#if connected.length === 0}
		<p class="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
			{t(locale, 'venueMap.connector.none')}
		</p>
	{:else}
		<p class="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
			{tv(locale, 'venueMap.connector.floors', {
				floors: connected.map((floor) => floor.name[locale]).join(' · ')
			})}
		</p>
		{#if connected.some((floor) => available.has(floor.key))}
			<div class="mt-3 flex flex-wrap gap-2">
				{#each connected.filter((floor) => available.has(floor.key)) as floor (floor.key)}
					<button
						type="button"
						onclick={() => ongo(floor.key)}
						class="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-zinc-900/[0.08] bg-white px-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:min-h-9 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]"
					>
						{tv(locale, 'venueMap.connector.go', { floor: floor.name[locale] })}
						<ArrowRight class="size-3.5" aria-hidden="true" />
					</button>
				{/each}
			</div>
		{/if}
	{/if}
</section>
