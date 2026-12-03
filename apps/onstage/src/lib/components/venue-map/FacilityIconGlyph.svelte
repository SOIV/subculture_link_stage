<script lang="ts">
	// 시설 아이콘 하나(24×24 칸) — 진한 동그라미 + 흰 그림. 지도(<svg> 안, 위치·크기는 바깥 transform)와
	// 범례(작은 <svg>)가 같이 쓴다. 그림은 $lib/venue-map/icons.ts.
	import {
		ICON_BADGE_CLASS,
		ICON_PARTS,
		iconGlyphClass,
		type FacilityIcon
	} from '$lib/venue-map/icons';

	let { icon }: { icon: FacilityIcon } = $props();
</script>

<circle
	cx="12"
	cy="12"
	r="12"
	class="{ICON_BADGE_CLASS[icon]} stroke-white dark:stroke-zinc-950"
	stroke-width="1.5"
/>
<g transform="translate(12 12) scale(0.64) translate(-12 -12)" class={iconGlyphClass(icon)}>
	{#each ICON_PARTS[icon] as part, index (index)}
		{#if part.mode === 'fill'}
			<path d={part.d} fill="currentColor" />
		{:else}
			<path
				d={part.d}
				fill="none"
				stroke="currentColor"
				stroke-width="2.2"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
		{/if}
	{/each}
</g>
