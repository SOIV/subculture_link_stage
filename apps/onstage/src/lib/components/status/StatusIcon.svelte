<script lang="ts">
	// 상태마다 색과 함께 모양도 다르게 둔다(색을 구분하기 어려워도 알아볼 수 있게).
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import CircleDashed from '@lucide/svelte/icons/circle-dashed';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { toneText, type Tone } from '$lib/status/tone';

	let { tone, size = 'sm' }: { tone: Tone; size?: 'sm' | 'md' | 'lg' } = $props();

	const ICON = {
		ok: CircleCheck,
		degraded: TriangleAlert,
		partial: CircleAlert,
		major: CircleX,
		unknown: CircleDashed
	} as const;
	const SIZE = { sm: 'size-4', md: 'size-5', lg: 'size-7 sm:size-8' } as const;

	let Icon = $derived(ICON[tone]);
</script>

<Icon class="shrink-0 {SIZE[size]} {toneText[tone]}" aria-hidden="true" strokeWidth={2.25} />
