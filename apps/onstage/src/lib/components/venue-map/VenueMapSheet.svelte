<script lang="ts" module>
	export type SheetSnap = 'peek' | 'half' | 'full';
</script>

<script lang="ts">
	// 휴대폰 지도 화면의 아래 시트(지도 앱처럼, 오너 결정 2026-12-03) — 검색·검색 결과·목록을 담는다.
	// 세로 화면: 아래에서 끌어 올리는 시트(접힘·반·전체 세 단계). 접힘에는 머리(검색창·출처 줄)만 보인다.
	// 가로 화면(낮은 화면): 왼쪽 패널(접힘 = 머리만, 펼침 = 위아래 꽉).
	// 손잡이는 버튼이다 — 누르면 접힘↔반, 방향키 위·아래로 단계, Esc로 접는다. 접혀 있을 때 목록은 inert.
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import type { Snippet } from 'svelte';
	import { t, type Locale } from '$lib/i18n';

	let {
		locale,
		layout,
		snap = $bindable('peek'),
		// 부모가 bind:로 읽는다(이 안에서는 쓰기만 한다).
		// eslint-disable-next-line no-useless-assignment
		visibleHeight = $bindable(0),
		// eslint-disable-next-line no-useless-assignment
		panelWidth = $bindable(0),
		header,
		children
	}: {
		locale: Locale;
		/** bottom = 세로 화면 아래 시트, side = 가로 화면 왼쪽 패널. */
		layout: 'bottom' | 'side';
		snap?: SheetSnap;
		/** 멈춰 있을 때 지도를 가리는 높이(px, bottom). 끄는 동안에는 바뀌지 않는다(지도가 따라 흔들리지 않게). */
		visibleHeight?: number;
		/** 왼쪽 패널 폭 + 여백(px, side). 접혀 있어도 머리가 같은 폭으로 왼쪽 위에 있다. */
		panelWidth?: number;
		header: Snippet;
		children: Snippet;
	} = $props();

	const contentId = `venue-map-sheet-${Math.random().toString(36).slice(2, 8)}`;
	let areaHeight = $state(0);
	let areaWidth = $state(0);
	let headerHeight = $state(0);
	let handle: HTMLButtonElement | undefined = $state();

	const TOP_GAP = 12;
	let heights = $derived({
		peek: headerHeight,
		half: Math.max(headerHeight, Math.round(areaHeight * 0.5)),
		full: Math.max(headerHeight, areaHeight - TOP_GAP)
	});
	let expanded = $derived(snap !== 'peek');
	let sideWidth = $derived(Math.min(340, Math.round(areaWidth * 0.42)));

	// 끄는 중이면 그 높이, 아니면 단계 높이.
	let dragHeight = $state<number | null>(null);
	let shown = $derived(dragHeight ?? heights[snap]);

	$effect(() => {
		visibleHeight = layout === 'bottom' ? heights[snap] : 0;
		panelWidth = layout === 'side' ? sideWidth + 8 : 0;
	});

	let drag: { startY: number; startHeight: number; moved: boolean; id: number } | null = null;

	function onpointerdown(event: PointerEvent) {
		if (layout !== 'bottom') return;
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		drag = { startY: event.clientY, startHeight: heights[snap], moved: false, id: event.pointerId };
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}
	function onpointermove(event: PointerEvent) {
		if (!drag || event.pointerId !== drag.id) return;
		const dy = event.clientY - drag.startY;
		if (!drag.moved && Math.abs(dy) < 6) return;
		drag.moved = true;
		dragHeight = Math.min(Math.max(drag.startHeight - dy, heights.peek), heights.full);
	}
	function onpointerup(event: PointerEvent) {
		if (!drag || event.pointerId !== drag.id) return;
		const moved = drag.moved;
		const start = drag.startHeight;
		drag = null;
		if (!moved || dragHeight === null) {
			dragHeight = null;
			return; // 눌렀을 뿐이면 click이 접힘↔반을 바꾼다.
		}
		const now = dragHeight;
		dragHeight = null;
		// 가장 가까운 단계로. 조금(40px)이라도 그 방향으로 끌었으면 다음 단계로 넘어간다.
		const order: SheetSnap[] = ['peek', 'half', 'full'];
		const nearest = order.reduce((best, key) =>
			Math.abs(heights[key] - now) < Math.abs(heights[best] - now) ? key : best
		);
		if (nearest !== snap) snap = nearest;
		else if (now - start > 40) snap = order[Math.min(order.indexOf(snap) + 1, 2)];
		else if (start - now > 40) snap = order[Math.max(order.indexOf(snap) - 1, 0)];
		suppressClick = true;
	}
	let suppressClick = false;
	function onhandleclick() {
		if (suppressClick) {
			suppressClick = false;
			return;
		}
		if (layout === 'side') snap = expanded ? 'peek' : 'full';
		else snap = snap === 'peek' ? 'half' : 'peek';
	}
	function onhandlekeydown(event: KeyboardEvent) {
		const order: SheetSnap[] = layout === 'side' ? ['peek', 'full'] : ['peek', 'half', 'full'];
		const index = order.indexOf(snap === 'half' && layout === 'side' ? 'full' : snap);
		if (event.key === 'ArrowUp') snap = order[Math.min(index + 1, order.length - 1)];
		else if (event.key === 'ArrowDown') snap = order[Math.max(index - 1, 0)];
		else return;
		event.preventDefault();
	}
	function onpanelkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && expanded) {
			snap = 'peek';
			handle?.focus();
			event.stopPropagation();
		}
	}
</script>

<!-- 지도 위 전체를 덮는 투명한 틀(시트 위치 계산용) — 틀 자체는 누를 수 없고 시트만 누른다. -->
<div
	class="pointer-events-none absolute inset-0 z-20"
	bind:clientHeight={areaHeight}
	bind:clientWidth={areaWidth}
>
	<!-- 시트 안 어디서든 Esc로 접는다(키보드 사용자용). -->
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<section
		aria-label={t(locale, 'venueMap.sheet.label')}
		onkeydown={onpanelkeydown}
		class="pointer-events-auto absolute flex flex-col overflow-hidden border-zinc-900/[0.08] bg-white shadow-[0_-8px_24px_rgba(0,0,0,0.12)] dark:border-white/[0.1] dark:bg-zinc-900 {layout ===
		'bottom'
			? 'inset-x-0 bottom-0 rounded-t-2xl border-t'
			: 'top-2 left-[max(0.5rem,env(safe-area-inset-left))] rounded-2xl border shadow-lg'} {dragHeight ===
		null
			? 'transition-[height] duration-200 ease-out motion-reduce:transition-none'
			: ''}"
		style={layout === 'bottom'
			? `height: ${shown}px`
			: `width: ${sideWidth}px; ${expanded ? 'bottom: 0.5rem' : ''}`}
	>
		<div bind:clientHeight={headerHeight} class="shrink-0">
			<!-- 손잡이: 끌어 올리고 내리기(세로), 누르면 펼침·접힘. -->
			<button
				bind:this={handle}
				type="button"
				aria-expanded={expanded}
				aria-controls={contentId}
				aria-label={t(locale, expanded ? 'venueMap.sheet.collapse' : 'venueMap.sheet.expand')}
				onclick={onhandleclick}
				onkeydown={onhandlekeydown}
				{onpointerdown}
				{onpointermove}
				{onpointerup}
				onpointercancel={onpointerup}
				class="flex w-full items-center justify-center text-zinc-400 outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-inset {layout ===
				'bottom'
					? 'h-6 cursor-grab touch-none'
					: 'h-7 gap-1 text-xs font-medium text-zinc-500 dark:text-zinc-400'}"
			>
				{#if layout === 'bottom'}
					<span class="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-600" aria-hidden="true"
					></span>
				{:else}
					{t(locale, expanded ? 'venueMap.sheet.collapse' : 'venueMap.sheet.expand')}
					{#if expanded}
						<ChevronUp class="size-3.5" aria-hidden="true" />
					{:else}
						<ChevronDown class="size-3.5" aria-hidden="true" />
					{/if}
				{/if}
			</button>
			<div class="px-3 pb-2">
				{@render header()}
			</div>
		</div>
		<div
			id={contentId}
			inert={!expanded}
			class="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-zinc-900/[0.06] px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-white/[0.06] {layout ===
				'side' && !expanded
				? 'hidden'
				: ''}"
		>
			{@render children()}
		</div>
	</section>
</div>
