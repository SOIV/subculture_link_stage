<script lang="ts">
	// 지도에서 누른 구역·시설의 정보 카드 — 이름·종류·설명(API description, 요청 언어). 설명이 있는 시설만
	// 누를 수 있다. 위치·크기·모양은 BoothCard와 같다(휴대폰 아래, PC 왼쪽 위).
	import X from '@lucide/svelte/icons/x';
	import { t, type Locale } from '$lib/i18n';
	import { facilityIcon } from '$lib/venue-map/icons';
	import { knownFeatureKind, type VenueMapFeature } from '$lib/venue-map/types';
	import FacilityIconGlyph from './FacilityIconGlyph.svelte';

	let {
		locale,
		feature,
		onclose,
		height = $bindable(0),
		placement = 'inset-x-3 bottom-3 sm:top-3 sm:right-auto sm:bottom-auto sm:w-80',
		style = ''
	}: {
		locale: Locale;
		feature: VenueMapFeature;
		onclose: () => void;
		height?: number;
		placement?: string;
		style?: string;
	} = $props();

	let kindName = $derived(t(locale, `venueMap.kind.${knownFeatureKind(feature.kind)}`));
	let name = $derived(feature.label ?? kindName);
	let icon = $derived(facilityIcon(feature));
</script>

<section
	bind:clientHeight={height}
	{style}
	aria-label={name}
	aria-live="polite"
	class="absolute {placement} rounded-2xl border border-zinc-900/[0.08] bg-white/95 p-4 shadow-lg backdrop-blur dark:border-white/[0.1] dark:bg-zinc-900/95"
	data-feature-card
>
	<div class="flex items-start gap-3">
		{#if icon}
			<svg viewBox="-1 -1 26 26" class="size-9 shrink-0" aria-hidden="true">
				<FacilityIconGlyph {icon} />
			</svg>
		{/if}
		<div class="min-w-0 flex-1">
			<p class="font-medium break-words">{name}</p>
			{#if feature.label}
				<p class="text-xs text-zinc-500 dark:text-zinc-400">{kindName}</p>
			{/if}
		</div>
		<button
			type="button"
			onclick={onclose}
			aria-label={t(locale, 'venueMap.booth.close')}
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
</section>
