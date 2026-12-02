<script lang="ts">
	// 행사장 지도 도형 그리기(<svg> 안의 <g>). 좌표는 미터 그대로 쓰고, 선 굵기는 확대와 상관없이 같은
	// 픽셀로 보이게 non-scaling-stroke를 쓴다. 글자는 화면에서 MIN_LABEL_PX보다 작아지면 그리지 않는다
	// (scale = 1m가 몇 픽셀인지 — VenueMapViewer가 넘겨준다).
	//
	// 시설은 누를 수 없다(pointer-events 없음). 부스는 data-booth-id로 VenueMapViewer가 누른 부스를 찾는다.
	import { t, type Locale } from '$lib/i18n';
	import {
		pointsAttr,
		rectTransform,
		shapeBounds,
		shapeCenter,
		shapeLabelSize
	} from '$lib/venue-map/geometry';
	import { fitLabel, MIN_LABEL_PX } from '$lib/venue-map/labels';
	import {
		knownFeatureKind,
		type FeatureKind,
		type VenueMapBooth,
		type VenueMapFeature
	} from '$lib/venue-map/types';

	let {
		locale,
		features,
		booths,
		scale,
		selectedId = null,
		matchIds = null
	}: {
		locale: Locale;
		features: VenueMapFeature[];
		booths: VenueMapBooth[];
		/** 1m가 몇 픽셀인지. */
		scale: number;
		selectedId?: string | null;
		/** 검색 중이면 맞는 부스 id들(나머지는 흐리게), 아니면 null. */
		matchIds?: ReadonlySet<string> | null;
	} = $props();

	// 시설 종류별 색. 부스(흰색·보라 선택)와 섞이지 않게 옅은 색만 쓴다.
	const FEATURE_CLASS: Record<FeatureKind, string> = {
		HALL: 'fill-zinc-100 stroke-zinc-300 dark:fill-zinc-900 dark:stroke-zinc-700',
		AREA: 'fill-zinc-200/60 stroke-zinc-300 [stroke-dasharray:4_3] dark:fill-zinc-800/60 dark:stroke-zinc-600',
		WALL: 'fill-none stroke-zinc-500 dark:stroke-zinc-400',
		PILLAR: 'fill-zinc-400 stroke-none dark:fill-zinc-600',
		ENTRANCE: 'fill-emerald-300 stroke-emerald-600 dark:fill-emerald-700 dark:stroke-emerald-400',
		EXIT: 'fill-rose-300 stroke-rose-600 dark:fill-rose-800 dark:stroke-rose-400',
		TOILET: 'fill-sky-200 stroke-sky-500 dark:fill-sky-900 dark:stroke-sky-500',
		STAIRS: 'fill-zinc-300 stroke-zinc-500 dark:fill-zinc-700 dark:stroke-zinc-500',
		ELEVATOR: 'fill-zinc-300 stroke-zinc-500 dark:fill-zinc-700 dark:stroke-zinc-500',
		ESCALATOR: 'fill-zinc-300 stroke-zinc-500 dark:fill-zinc-700 dark:stroke-zinc-500',
		INFO: 'fill-amber-200 stroke-amber-500 dark:fill-amber-900 dark:stroke-amber-500',
		FIRST_AID: 'fill-rose-200 stroke-rose-500 dark:fill-rose-950 dark:stroke-rose-400',
		STAGE: 'fill-violet-200 stroke-violet-400 dark:fill-violet-950 dark:stroke-violet-500',
		OTHER: 'fill-zinc-200 stroke-zinc-400 dark:fill-zinc-800 dark:stroke-zinc-500'
	};

	// 홀 이름은 홀 왼쪽 위에 크게, 나머지 시설 이름은 가운데 작게.
	function featureLabel(feature: VenueMapFeature) {
		const kind = knownFeatureKind(feature.kind);
		if (kind === 'WALL' || kind === 'PILLAR') return null;
		const text =
			feature.label ??
			(kind === 'HALL' || kind === 'AREA' ? null : t(locale, `venueMap.kind.${kind}`));
		if (!text) return null;
		const box = shapeBounds(feature.shape);
		if (kind === 'HALL') {
			const size = Math.min(Math.max(Math.min(box.width, box.height) * 0.05, 1.5), 4);
			return {
				text,
				size,
				x: box.x + size * 0.6,
				y: box.y + size * 1.4,
				anchor: 'start',
				width: box.width
			};
		}
		const size = Math.min(Math.max(shapeLabelSize(feature.shape) * 0.28, 0.6), 2.4);
		const [x, y] = shapeCenter(feature.shape);
		return { text, size, x, y, anchor: 'middle', width: box.width * 0.95 };
	}

	let featureLabels = $derived(features.map(featureLabel));

	// 부스 글자 크기는 짧은 변에 비례한다(번호 32%, 이름 17%).
	function boothText(booth: VenueMapBooth) {
		const side = shapeLabelSize(booth.shape);
		const box = shapeBounds(booth.shape);
		const width = (booth.shape.type === 'rect' ? booth.shape.width : box.width) * 0.9;
		const [x, y] = shapeCenter(booth.shape);
		return { x, y, numberSize: side * 0.32, nameSize: side * 0.17, width };
	}

	let boothTexts = $derived(booths.map(boothText));
</script>

<g class="venue-map-shapes">
	{#each features as feature (feature.id)}
		{@const kind = knownFeatureKind(feature.kind)}
		{@const shape = feature.shape}
		<g class="pointer-events-none {FEATURE_CLASS[kind]}" data-kind={kind}>
			{#if shape.type === 'rect'}
				<rect
					x={shape.x}
					y={shape.y}
					width={shape.width}
					height={shape.height}
					transform={rectTransform(shape)}
					vector-effect="non-scaling-stroke"
				/>
			{:else if shape.type === 'circle'}
				<circle cx={shape.cx} cy={shape.cy} r={shape.r} vector-effect="non-scaling-stroke" />
			{:else if shape.type === 'polygon'}
				<polygon points={pointsAttr(shape.points)} vector-effect="non-scaling-stroke" />
			{:else}
				<polyline
					points={pointsAttr(shape.points)}
					fill="none"
					stroke-width="2.5"
					stroke-linecap="round"
					stroke-linejoin="round"
					vector-effect="non-scaling-stroke"
				/>
			{/if}
		</g>
	{/each}

	{#each booths as booth, index (booth.id)}
		{@const shape = booth.shape}
		{@const selected = booth.id === selectedId}
		{@const dimmed = matchIds !== null && !matchIds.has(booth.id) && !selected}
		{@const matched = matchIds !== null && matchIds.has(booth.id) && !selected}
		{@const text = boothTexts[index]}
		<g
			data-booth-id={booth.id}
			class="cursor-pointer transition-opacity {dimmed ? 'opacity-30' : ''} {selected
				? 'fill-violet-600 stroke-violet-800 dark:fill-violet-500 dark:stroke-violet-200'
				: matched
					? 'fill-amber-200 stroke-amber-600 dark:fill-amber-500/40 dark:stroke-amber-300'
					: 'fill-white stroke-zinc-400 hover:fill-violet-50 dark:fill-zinc-800 dark:stroke-zinc-500 dark:hover:fill-violet-950'}"
		>
			{#if shape.type === 'rect'}
				<rect
					x={shape.x}
					y={shape.y}
					width={shape.width}
					height={shape.height}
					transform={rectTransform(shape)}
					stroke-width={selected ? 2 : 1}
					vector-effect="non-scaling-stroke"
				/>
			{:else if shape.type === 'circle'}
				<circle
					cx={shape.cx}
					cy={shape.cy}
					r={shape.r}
					stroke-width={selected ? 2 : 1}
					vector-effect="non-scaling-stroke"
				/>
			{:else}
				<!-- 부스가 선(line)으로 오면 닫힌 도형으로 그린다. -->
				<polygon
					points={pointsAttr(shape.points)}
					stroke-width={selected ? 2 : 1}
					vector-effect="non-scaling-stroke"
				/>
			{/if}
		</g>
		{#if text && text.numberSize * scale >= MIN_LABEL_PX}
			{@const showName = booth.name && text.nameSize * scale >= MIN_LABEL_PX}
			{@const name = showName && booth.name ? fitLabel(booth.name, text.width, text.nameSize) : ''}
			<text
				x={text.x}
				y={name ? text.y - text.nameSize * 0.35 : text.y}
				font-size={text.numberSize}
				text-anchor="middle"
				dominant-baseline="central"
				class="pointer-events-none font-semibold tabular-nums {selected
					? 'fill-white'
					: 'fill-zinc-800 dark:fill-zinc-100'} {dimmed ? 'opacity-30' : ''}"
				>{fitLabel(booth.number, text.width, text.numberSize)}</text
			>
			{#if name}
				<text
					x={text.x}
					y={text.y + text.numberSize * 0.75}
					font-size={text.nameSize}
					text-anchor="middle"
					dominant-baseline="central"
					class="pointer-events-none {selected
						? 'fill-violet-100'
						: 'fill-zinc-600 dark:fill-zinc-300'} {dimmed ? 'opacity-30' : ''}">{name}</text
				>
			{/if}
		{/if}
	{/each}

	{#each features as feature, index (feature.id)}
		{@const label = featureLabels[index]}
		{#if label && label.size * scale >= MIN_LABEL_PX}
			{@const text = fitLabel(label.text, label.width, label.size)}
			{#if text}
				<text
					x={label.x}
					y={label.y}
					font-size={label.size}
					text-anchor={label.anchor}
					dominant-baseline="central"
					class="pointer-events-none {knownFeatureKind(feature.kind) === 'HALL'
						? 'fill-zinc-400 font-semibold dark:fill-zinc-500'
						: 'fill-zinc-700 font-medium dark:fill-zinc-200'}">{text}</text
				>
			{/if}
		{/if}
	{/each}
</g>
