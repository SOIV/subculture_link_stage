<script lang="ts">
	// 좁고 긴 구역의 세로 이름(layoutVerticalZoneLabel). [x, y]는 구역 가운데(미터).
	// upright: 글자를 하나씩 세워 위에서 아래로 — SVG writing-mode·text-orientation 지원이 브라우저마다 달라
	// 글자마다 자리를 직접 준다. 'ー'·괄호 같은 글자는 세로쓰기처럼 90° 돌린다.
	// 여러 열(LABEL의 줄바꿈)이면 글자마다 dx(가로 거리)가 있다 — 첫 줄이 왼쪽 열.
	// rotated: 줄 전체를 시계 방향 90° 돌려 위에서 아래로 읽게(영문·숫자).
	import type { SVGAttributes } from 'svelte/elements';
	import type { VerticalZoneLabel } from '$lib/venue-map/labels';

	let {
		label,
		x,
		y,
		...rest
	}: { label: VerticalZoneLabel; x: number; y: number } & SVGAttributes<SVGTextElement> = $props();
</script>

{#if label.mode === 'rotated'}
	<text
		{...rest}
		{x}
		{y}
		font-size={label.size}
		text-anchor="middle"
		dominant-baseline="central"
		transform="rotate(90 {x} {y})"
		data-vertical="rotated">{label.text}</text
	>
{:else}
	{#each label.chars as char, index (index)}
		<text
			{...rest}
			x={x + (char.dx ?? 0)}
			y={y + char.offset}
			font-size={label.size}
			text-anchor="middle"
			dominant-baseline="central"
			transform={char.rotate ? `rotate(90 ${x + (char.dx ?? 0)} ${y + char.offset})` : undefined}
			data-vertical="upright">{char.text}</text
		>
	{/each}
{/if}
