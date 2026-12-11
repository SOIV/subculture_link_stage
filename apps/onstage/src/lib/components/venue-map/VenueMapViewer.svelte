<script lang="ts">
	// 이동·확대할 수 있는 행사장 지도. 한 손가락(마우스)으로 끌면 이동, 두 손가락 벌리기·휠로 확대·축소,
	// 오른쪽 위 버튼(확대·축소·전체 보기), 지도에 초점이 있을 때 방향키·+/−·0 키. 끌지 않고 누르면 그
	// 자리 부스를 고른다(빈 곳을 누르면 선택을 푼다).
	//
	// 터치 화면에서 페이지 안에 놓인 지도(cooperative)는 한 손가락은 페이지 스크롤, 두 손가락은 지도 이동·확대다
	// (Google 지도·Mapbox 임베드와 같은 방식 — 지도 위에서 스크롤이 갇히지 않게). 한 손가락으로 끌면 안내를
	// 잠깐 띄운다. 전체 화면(cooperative=false)에서는 한 손가락으로도 지도를 움직인다.
	//
	// 화면 상태는 "가운데 점 + 1m가 몇 픽셀인지"($lib/venue-map/geometry.ts). 브라우저가 SVG를 다시
	// 그리는 일은 viewBox만 바꿔서 한다 — 도형은 그대로이고 글자만 배율에 따라 보이고 숨는다.
	import Expand from '@lucide/svelte/icons/expand';
	import Maximize from '@lucide/svelte/icons/maximize';
	import Shrink from '@lucide/svelte/icons/shrink';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { untrack, type Snippet } from 'svelte';
	import { t, tv, type Locale } from '$lib/i18n';
	import {
		clampView,
		fitView,
		focusView,
		lerpView,
		panBy,
		shapeBounds,
		scaleLimits,
		viewBoxOf,
		zoomAt,
		type MapView
	} from '$lib/venue-map/geometry';
	import type {
		MapRect,
		Point,
		VenueMapBooth,
		VenueMapFeature,
		VenueMapLabel
	} from '$lib/venue-map/types';
	import { NO_INSETS, type Insets } from '$lib/venue-map/insets';
	import VenueMapShapes from './VenueMapShapes.svelte';

	let {
		locale,
		content,
		features,
		booths,
		selectedId = null,
		matchIds = null,
		absentIds = null,
		focusRequest = null,
		fitRect = null,
		homeRect = null,
		insets = NO_INSETS,
		controlsStyle = '',
		onreset,
		onselect,
		tappableIds = null,
		selectedFeatureId = null,
		onselectfeature,
		reference = [],
		labels = [],
		overlay,
		cooperative = false,
		fullscreen = false,
		onfullscreen
	}: {
		locale: Locale;
		/** 지도 전체 범위(미터). */
		content: MapRect;
		features: VenueMapFeature[];
		booths: VenueMapBooth[];
		selectedId?: string | null;
		matchIds?: ReadonlySet<string> | null;
		/** 고른 날짜에 참가하지 않는 부스 id(흐리게). */
		absentIds?: ReadonlySet<string> | null;
		/**
		 * 이 범위(부스·무대 등)로 화면을 옮긴다. seq가 바뀔 때마다 다시 옮긴다(같은 것을 또 골라도).
		 * 이미 더 크게 보고 있으면 배율은 줄이지 않는다(focusView).
		 */
		focusRequest?: { rect: MapRect; seq: number } | null;
		/**
		 * "지금 보여 줄 범위" — 홀 바로 가기 칩으로 고른 홀이나 지금 층. 바뀌면 그 범위가 꽉 차게 옮기고,
		 * 움직이기 전에 화면 크기가 바뀌면(지도 칸 높이 변화·회전) 다시 맞춘다. null이면 지도 전체.
		 */
		fitRect?: MapRect | null;
		/** 전체 보기 버튼이 돌아갈 범위(층이 여럿이면 지금 층). null이면 지도 전체. */
		homeRect?: MapRect | null;
		/**
		 * 지도 위를 덮는 화면 요소(시트·부스 카드·칩 줄)가 가리는 폭(px). 전체 보기·부스로 옮기기는 이 안쪽,
		 * 실제로 보이는 칸을 기준으로 맞춘다. 고른 부스가 아래쪽에 가리면 위로 비켜 맞춘다(오너 결정 2026-12-03).
		 */
		insets?: Insets;
		/** 확대·축소 버튼 묶음 위치를 바꿀 때(앱처럼 보는 휴대폰 지도 — 칩 줄 아래). */
		controlsStyle?: string;
		/** 전체 보기 버튼을 눌렀을 때(홀 칩을 '전체'로 되돌리게 — 그러면 fitRect가 homeRect가 된다). */
		onreset?: () => void;
		onselect: (id: string | null) => void;
		/** 누를 수 있는 시설(층을 잇는 계단·에스컬레이터·엘리베이터) id. */
		tappableIds?: ReadonlySet<string> | null;
		selectedFeatureId?: string | null;
		/** 누를 수 있는 시설을 눌렀을 때. */
		onselectfeature?: (id: string) => void;
		/** 위층에서 흐리게 겹쳐 보일 아래층 홀(참고 윤곽, 누를 수 없음). */
		reference?: VenueMapFeature[];
		/** 구역 이름 글자(LABEL). */
		labels?: VenueMapLabel[];
		/** 지도 위에 겹쳐 놓을 것(부스 카드). */
		overlay?: Snippet;
		/** 터치에서 한 손가락은 페이지 스크롤, 두 손가락은 지도(페이지 안에 놓인 지도). */
		cooperative?: boolean;
		/** 지금 전체 화면인지(버튼 모양·이름). */
		fullscreen?: boolean;
		/** 있으면 전체 화면 켜고 끄는 버튼을 단다. */
		onfullscreen?: () => void;
	} = $props();

	let width = $state(0);
	let height = $state(0);
	// 보이는 칸 크기(가리는 것 뺀 것).
	let visible = $derived({
		width: Math.max(width - insets.left - insets.right, 60),
		height: Math.max(height - insets.top - insets.bottom, 60)
	});
	/** rect가 보이는 칸에 꽉 차게(가운데 점은 보이는 칸 가운데에 rect 가운데가 오도록 옮긴다). */
	function fitVisible(rect: MapRect, size = screen): MapView {
		const inner = {
			width: Math.max(size.width - insets.left - insets.right, 60),
			height: Math.max(size.height - insets.top - insets.bottom, 60)
		};
		return shiftToVisible(fitView(rect, inner));
	}
	/** 보이는 칸 가운데에 target.cx·cy가 오도록 지도 가운데 점을 옮긴다. */
	function shiftToVisible(target: MapView): MapView {
		return {
			...target,
			cx: target.cx - (insets.left - insets.right) / 2 / target.scale,
			cy: target.cy - (insets.top - insets.bottom) / 2 / target.scale
		};
	}
	/** 가운데 점 한계 — 가리는 폭만큼 지도 범위를 넓혀, 가장자리 부스도 보이는 칸까지 옮길 수 있게. */
	function paddedContent(scale: number): MapRect {
		const pad = Math.max(insets.top, insets.right, insets.bottom, insets.left) / scale;
		return {
			x: content.x - pad,
			y: content.y - pad,
			width: content.width + pad * 2,
			height: content.height + pad * 2
		};
	}
	let view = $state<MapView | null>(null);
	let screen = $derived({ width, height });
	let limits = $derived(scaleLimits(content, screen));
	let viewBox = $derived.by(() => {
		if (!view || width === 0 || height === 0) return null;
		const box = viewBoxOf(view, screen);
		return `${box.x} ${box.y} ${box.width} ${box.height}`;
	});
	// 글자를 보일지 정하는 배율. 조금씩 바뀔 때마다 부스 글자 수백 개를 다시 따지지 않게 5% 단위로 끊는다.
	let labelScale = $derived(
		view ? Math.pow(1.05, Math.round(Math.log(view.scale) / Math.log(1.05))) : 0
	);

	let container: HTMLDivElement | undefined = $state();

	// 사용자가 지도를 움직였는지. 움직이기 전에는 화면 크기가 바뀌어도(휴대폰 회전, 첫 그리기 뒤 주소창
	// 접힘) 전체 보기를 다시 맞춘다.
	let touched = false;

	function setView(next: MapView) {
		touched = true;
		view = clampView(next, paddedContent(next.scale), limits);
	}

	// 처음 크기를 알게 되면 전체가 보이게 맞춘다. 움직인 뒤 화면 크기가 바뀌면 보던 곳은 두고 한계만 다시
	// 맞춘다. 지도 범위가 바뀌면(다른 회차로 이동) 다시 전체 보기.
	// view는 여기서 읽고 쓰므로 untrack으로 읽는다(아니면 자기가 바꾼 값 때문에 끝없이 다시 돈다).
	// 가리는 폭(insets)이 바뀌어도(시트를 올리고 내림·칩 줄) 움직이기 전이면 보이는 칸에 다시 맞춘다.
	// 움직인 뒤 회전·크기 변경이면 보던 가운데·배율을 그대로 둔다.
	let fittedFor: MapRect | null = null;
	$effect(() => {
		const size = { width, height };
		const target = content;
		const edges = `${insets.top} ${insets.right} ${insets.bottom} ${insets.left}`;
		if (size.width === 0 || size.height === 0 || !edges) return;
		untrack(() => {
			if (!view || fittedFor !== target || !touched) {
				if (fittedFor !== target) touched = false;
				fittedFor = target;
				// 홀 칩을 고르면 칸 높이도 바뀐다 — 옛 크기로 돌던 옮기기 애니메이션을 멈추고 새 크기로 맞춘다.
				stopAnimation();
				const fitted = fitVisible(fitRect ?? target, size);
				view = clampView(fitted, paddedContent(fitted.scale), scaleLimits(target, size));
				return;
			}
			view = clampView(view, paddedContent(view.scale), scaleLimits(target, size));
		});
	});

	// 홀 칩으로 기본 범위가 바뀌면 그 범위로 옮긴다(움직이지 않은 것으로 쳐서 칸 높이가 바뀌면 다시 맞춘다).
	let lastFitRect: MapRect | null | undefined = undefined;
	// 마지막으로 처리한 focusRequest.seq.
	let handledFocusSeq = -1;
	$effect(() => {
		const rect = fitRect;
		untrack(() => {
			if (lastFitRect === undefined || !view || width === 0) {
				lastFitRect = rect;
				return;
			}
			if (rect === lastFitRect) return;
			lastFitRect = rect;
			// 부스·무대로 옮기면서 칩이 바뀐 것이면(같은 순간에 새 focusRequest) 홀 전체로 옮기지 않는다 —
			// 바로 아래 효과가 그 부스로 옮긴다.
			if (focusRequest && focusRequest.seq !== handledFocusSeq) return;
			animateTo(fitVisible(rect ?? content));
			touched = false;
		});
	});

	// --- 움직임(부스로 옮기기·버튼 확대) ------------------------------------------------------------
	let frame = 0;
	// 지금 옮겨 가는 곳(애니메이션 중일 때만). 카드 비켜 맞추기가 도착 지점을 기준으로 계산한다.
	let animTarget: MapView | null = null;
	function stopAnimation() {
		cancelAnimationFrame(frame);
		animTarget = null;
	}
	function prefersReducedMotion() {
		return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	}
	function animateTo(target: MapView) {
		touched = true;
		stopAnimation();
		const from = view;
		const to = clampView(target, paddedContent(target.scale), limits);
		if (!from || prefersReducedMotion()) {
			view = to;
			return;
		}
		animTarget = to;
		const start = performance.now();
		const duration = 240;
		const step = (now: number) => {
			const progress = Math.min((now - start) / duration, 1);
			// ease-out(빠르게 출발해 부드럽게 멈춤)
			const eased = 1 - Math.pow(1 - progress, 3);
			view = lerpView(from, to, eased);
			if (progress < 1) frame = requestAnimationFrame(step);
			else animTarget = null;
		};
		frame = requestAnimationFrame(step);
	}
	$effect(() => () => cancelAnimationFrame(frame));

	// 요청(focusRequest)이 바뀔 때만 돈다 — 화면 상태는 untrack으로 읽는다.
	$effect(() => {
		const request = focusRequest;
		if (!request) return;
		untrack(() => {
			handledFocusSeq = request.seq;
			if (!view || width === 0) return;
			// 보이는 칸(시트·카드에 가리지 않는 곳) 가운데로.
			animateTo(shiftToVisible(focusView(view, request.rect, visible, limits)));
		});
	});

	// 휴대폰: 고른 부스가 아래 카드에 가리면(카드가 처음 뜨거나 높이가 바뀔 때도) 지도를 위로 비켜 부스를
	// 카드 위 보이는 칸 가운데에 둔다. 배율은 그대로. 지도 아래 끝 부스도 올라오게 가운데 점 한계를 늘린다.
	$effect(() => {
		const id = selectedId;
		const inset = insets.bottom;
		untrack(() => {
			if (!id || inset <= 0 || !view || height === 0) return;
			const booth = booths.find((item) => item.id === id);
			if (!booth) return;
			const base = animTarget ?? view;
			const rect = shapeBounds(booth.shape);
			const bottom = (rect.y + rect.height - base.cy) * base.scale + height / 2;
			// 카드·시트에 가리거나 바로 위에 붙어 있으면(16px 안쪽) 옮긴다.
			if (bottom <= height - inset - 16) return;
			const centerY = rect.y + rect.height / 2;
			const visibleMid = insets.top + (height - insets.top - inset) / 2;
			animateTo({ ...base, cy: centerY - (visibleMid - height / 2) / base.scale });
		});
	});

	function zoomButton(factor: number) {
		if (!view) return;
		animateTo(zoomAt(view, screen, factor, [width / 2, height / 2], limits));
	}
	function resetView() {
		// onreset 뒤 fitRect는 homeRect가 된다 — 위 효과가 한 번 더 옮기지 않게 미리 맞춰 둔다.
		lastFitRect = homeRect;
		onreset?.();
		animateTo(fitVisible(homeRect ?? content));
		touched = false;
	}

	// --- 손가락·마우스 --------------------------------------------------------------------------
	const TAP_SLOP_PX = 8;
	// 화면에 그리지 않는 손가락 위치 기록이라 반응형일 필요가 없다(움직일 때마다 화면을 다시 계산하지 않게).
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const pointers = new Map<number, Point>();
	let gesture: {
		startX: number;
		startY: number;
		moved: boolean;
		boothId: string | null;
		featureId: string | null;
		multi: boolean;
	} | null = null;
	let dragging = $state(false);

	function localPoint(event: PointerEvent | WheelEvent): Point {
		const rect = container!.getBoundingClientRect();
		return [event.clientX - rect.left, event.clientY - rect.top];
	}

	function onpointerdown(event: PointerEvent) {
		if (event.pointerType === 'mouse' && event.button !== 0) return;
		// 겹쳐 놓은 부스 카드·버튼은 지도 조작이 아니다.
		if ((event.target as Element).closest('[data-map-ui]')) return;
		stopAnimation();
		const point = localPoint(event);
		pointers.set(event.pointerId, point);
		container!.setPointerCapture(event.pointerId);
		if (pointers.size === 1) {
			const booth = (event.target as Element).closest('[data-booth-id]');
			const feature = (event.target as Element).closest('[data-feature-id]');
			gesture = {
				startX: point[0],
				startY: point[1],
				moved: false,
				boothId: booth?.getAttribute('data-booth-id') ?? null,
				featureId: feature?.getAttribute('data-feature-id') ?? null,
				multi: false
			};
		} else if (gesture) {
			gesture.multi = true;
		}
	}

	function onpointermove(event: PointerEvent) {
		const previous = pointers.get(event.pointerId);
		if (!previous || !view) return;
		const point = localPoint(event);
		// 한 손가락 터치는 페이지 스크롤에 맡긴다(브라우저가 스크롤을 시작하면 pointercancel이 온다).
		if (pointers.size === 1 && cooperative && event.pointerType === 'touch') {
			if (
				gesture &&
				Math.hypot(point[0] - gesture.startX, point[1] - gesture.startY) >= TAP_SLOP_PX
			) {
				gesture.moved = true;
				showHint();
			}
			// 두 번째 손가락이 닿을 때 확대 계산이 튀지 않게 위치는 계속 적어 둔다.
			pointers.set(event.pointerId, point);
			return;
		}
		if (pointers.size === 1) {
			if (gesture && !gesture.moved) {
				const distance = Math.hypot(point[0] - gesture.startX, point[1] - gesture.startY);
				if (distance < TAP_SLOP_PX) return;
				gesture.moved = true;
				dragging = true;
			}
			pointers.set(event.pointerId, point);
			setView(panBy(view, point[0] - previous[0], point[1] - previous[1]));
			return;
		}
		// 두 손가락: 벌린 비율만큼 확대하고, 두 손가락 가운데가 움직인 만큼 이동한다.
		const others = [...pointers.entries()].filter(([id]) => id !== event.pointerId);
		const other = others[0]?.[1];
		pointers.set(event.pointerId, point);
		if (!other) return;
		const before = Math.hypot(previous[0] - other[0], previous[1] - other[1]);
		const after = Math.hypot(point[0] - other[0], point[1] - other[1]);
		const midBefore: Point = [(previous[0] + other[0]) / 2, (previous[1] + other[1]) / 2];
		const midAfter: Point = [(point[0] + other[0]) / 2, (point[1] + other[1]) / 2];
		let next = before > 0 ? zoomAt(view, screen, after / before, midAfter, limits) : view;
		next = panBy(next, midAfter[0] - midBefore[0], midAfter[1] - midBefore[1]);
		if (gesture) gesture.moved = true;
		dragging = true;
		setView(next);
	}

	function onpointerup(event: PointerEvent) {
		if (!pointers.has(event.pointerId)) return;
		pointers.delete(event.pointerId);
		if (pointers.size > 0) return;
		if (gesture && !gesture.moved && !gesture.multi && event.type === 'pointerup') {
			// 아이콘은 부스 위에 그려지므로 시설 아이콘이 먼저다.
			if (gesture.featureId && onselectfeature) onselectfeature(gesture.featureId);
			else onselect(gesture.boothId);
		}
		gesture = null;
		dragging = false;
	}

	// 두 손가락으로 지도를 움직일 때 페이지가 같이 스크롤·확대되지 않게 막는다(터치 이벤트만 막을 수 있다).
	// 한 손가락은 막지 않는다 — 페이지 스크롤.
	$effect(() => {
		const element = container;
		if (!element) return;
		const ontouchmove = (event: TouchEvent) => {
			if (event.touches.length >= 2 && event.cancelable) event.preventDefault();
		};
		element.addEventListener('touchmove', ontouchmove, { passive: false });
		return () => element.removeEventListener('touchmove', ontouchmove);
	});

	// "두 손가락으로 움직여요" 안내 — 한 손가락으로 지도를 끌려고 할 때 잠깐.
	let hintVisible = $state(false);
	let hintTimer: ReturnType<typeof setTimeout> | undefined;
	function showHint() {
		hintVisible = true;
		clearTimeout(hintTimer);
		hintTimer = setTimeout(() => (hintVisible = false), 1600);
	}
	$effect(() => () => clearTimeout(hintTimer));

	// 휠은 브라우저 스크롤을 막아야 해서(passive: false) 직접 단다. 트랙패드 두 손가락 확대도 ctrl+휠로 온다.
	$effect(() => {
		const element = container;
		if (!element) return;
		const onwheel = (event: WheelEvent) => {
			if (!view) return;
			event.preventDefault();
			stopAnimation();
			const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
			const factor = Math.exp((-event.deltaY * unit) / (event.ctrlKey ? 100 : 500));
			setView(zoomAt(view, screen, factor, localPoint(event), limits));
		};
		element.addEventListener('wheel', onwheel, { passive: false });
		return () => element.removeEventListener('wheel', onwheel);
	});

	function onkeydown(event: KeyboardEvent) {
		if (!view || event.target !== container) return;
		const step = Math.min(width, height) * 0.2;
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [step, 0],
			ArrowRight: [-step, 0],
			ArrowUp: [0, step],
			ArrowDown: [0, -step]
		};
		if (event.key in moves) {
			const [dx, dy] = moves[event.key];
			animateTo(panBy(view, dx, dy));
		} else if (event.key === '+' || event.key === '=') {
			zoomButton(1.5);
		} else if (event.key === '-' || event.key === '_') {
			zoomButton(1 / 1.5);
		} else if (event.key === '0') {
			resetView();
		} else if (event.key === 'Escape' && (selectedId || selectedFeatureId)) {
			onselect(null);
		} else {
			return;
		}
		event.preventDefault();
	}

	const controlClass =
		// 휴대폰(세로 640px 미만·가로 높이 540px 이하)은 34px로 작게(오너 결정 2026-12-03 — 지도를 덜 가리게),
		// PC는 40px 그대로.
		'flex size-10 items-center justify-center text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 max-sm:size-8.5 [@media(orientation:landscape)_and_(max-height:540px)]:size-8.5 dark:text-zinc-200 dark:hover:bg-white/[0.08]';
</script>

<!-- 지도 영역 자체가 조작 대상이다(끌기·확대·방향키) — 지도 앱처럼 role="application"으로 두고 키보드 초점을
	받는다. Svelte는 application을 상호작용 역할로 보지 않아 경고를 끈다. 같은 내용은 목록 보기로도 볼 수 있다. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	bind:this={container}
	bind:clientWidth={width}
	bind:clientHeight={height}
	role="application"
	tabindex="0"
	aria-label={tv(locale, 'venueMap.mapLabel', { n: booths.length })}
	aria-roledescription={t(locale, 'venueMap.title')}
	aria-describedby="venue-map-keyboard-hint"
	class="relative size-full {cooperative
		? '[touch-action:pan-x_pan-y]'
		: 'touch-none'} overflow-hidden bg-zinc-200/60 outline-none select-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-inset dark:bg-zinc-950 {dragging
		? 'cursor-grabbing'
		: 'cursor-grab'}"
	{onpointerdown}
	{onpointermove}
	{onpointerup}
	onpointercancel={onpointerup}
	{onkeydown}
>
	{#if viewBox}
		<svg
			class="absolute inset-0 size-full"
			{viewBox}
			preserveAspectRatio="xMidYMid meet"
			aria-hidden="true"
			font-family="ui-sans-serif, system-ui, sans-serif"
		>
			<VenueMapShapes
				{locale}
				{features}
				{booths}
				scale={labelScale}
				{selectedId}
				{matchIds}
				{absentIds}
				{tappableIds}
				{selectedFeatureId}
				{reference}
				{labels}
			/>
		</svg>
	{/if}

	<!-- 휴대폰 세로는 오른쪽 16px — 지도는 화면 끝까지 넓지만 고정 헤더 막대는 16px 안쪽이라, 8px이면 스크롤할 때
	     버튼이 헤더 막대 옆으로 삐져나와 헤더 위에 뜬 것처럼 보였다. -->
	<div
		data-map-ui
		style={controlsStyle}
		class="absolute top-2 right-4 flex divide-x divide-y-0 divide-zinc-900/[0.08] overflow-hidden rounded-xl border border-zinc-900/[0.08] bg-white/95 shadow-sm backdrop-blur max-sm:rounded-lg sm:top-3 sm:right-3 sm:flex-col sm:divide-x-0 sm:divide-y dark:divide-white/[0.08] dark:border-white/[0.08] dark:bg-zinc-900/95 [@media(orientation:landscape)_and_(max-height:540px)]:top-2 [@media(orientation:landscape)_and_(max-height:540px)]:right-2 [@media(orientation:landscape)_and_(max-height:540px)]:rounded-lg"
	>
		<button
			type="button"
			class={controlClass}
			aria-label={t(locale, 'venueMap.zoomIn')}
			title={t(locale, 'venueMap.zoomIn')}
			disabled={!view || view.scale >= limits.max}
			onclick={() => zoomButton(1.5)}
		>
			<Plus
				class="size-5 max-sm:size-4 [@media(orientation:landscape)_and_(max-height:540px)]:size-4"
				aria-hidden="true"
			/>
		</button>
		<button
			type="button"
			class={controlClass}
			aria-label={t(locale, 'venueMap.zoomOut')}
			title={t(locale, 'venueMap.zoomOut')}
			disabled={!view || view.scale <= limits.min}
			onclick={() => zoomButton(1 / 1.5)}
		>
			<Minus
				class="size-5 max-sm:size-4 [@media(orientation:landscape)_and_(max-height:540px)]:size-4"
				aria-hidden="true"
			/>
		</button>
		<button
			type="button"
			class={controlClass}
			aria-label={t(locale, 'venueMap.reset')}
			title={t(locale, 'venueMap.reset')}
			disabled={!view}
			onclick={resetView}
		>
			<Maximize
				class="size-4.5 max-sm:size-3.5 [@media(orientation:landscape)_and_(max-height:540px)]:size-3.5"
				aria-hidden="true"
			/>
		</button>
		{#if onfullscreen}
			{@const label = t(
				locale,
				fullscreen ? 'venueMap.fullscreen.exit' : 'venueMap.fullscreen.enter'
			)}
			<button
				type="button"
				class={controlClass}
				aria-label={label}
				title={label}
				aria-pressed={fullscreen}
				onclick={onfullscreen}
			>
				{#if fullscreen}
					<Shrink
						class="size-4.5 max-sm:size-3.5 [@media(orientation:landscape)_and_(max-height:540px)]:size-3.5"
						aria-hidden="true"
					/>
				{:else}
					<Expand
						class="size-4.5 max-sm:size-3.5 [@media(orientation:landscape)_and_(max-height:540px)]:size-3.5"
						aria-hidden="true"
					/>
				{/if}
			</button>
		{/if}
	</div>

	{#if cooperative}
		<div
			aria-hidden="true"
			class="pointer-events-none absolute inset-0 flex items-center justify-center bg-zinc-950/45 p-6 text-center text-sm font-medium text-white transition-opacity duration-200 {hintVisible
				? 'opacity-100'
				: 'opacity-0'}"
		>
			{t(locale, 'venueMap.twoFingerHint')}
		</div>
	{/if}

	{#if overlay}
		<div data-map-ui class="contents">{@render overlay()}</div>
	{/if}
</div>
<p id="venue-map-keyboard-hint" class="sr-only">{t(locale, 'venueMap.keyboardHint')}</p>
