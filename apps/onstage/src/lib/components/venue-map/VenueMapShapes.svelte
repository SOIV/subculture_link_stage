<script lang="ts">
	// 행사장 지도 도형 그리기(<svg> 안의 <g>). 좌표는 미터 그대로 쓰고, 선 굵기는 확대와 상관없이 같은
	// 픽셀로 보이게 non-scaling-stroke를 쓴다. 글자·아이콘 크기는 화면 확대 수준(scale = 1m가 몇 픽셀인지 —
	// VenueMapViewer가 넘겨준다)으로 정한다. 규칙은 $lib/venue-map/labels.ts.
	//
	// 그리는 순서: 홀·시설 도형 → 부스 → 부스 글자 → 무대·구역 이름 → 시설 아이콘 → 홀 이름.
	// 시설은 누를 수 없다(pointer-events 없음). 부스는 data-booth-id로 VenueMapViewer가 누른 부스를 찾는다.
	import { t, type Locale } from '$lib/i18n';
	import {
		FEATURE_CLASS,
		resolveTones,
		STAGE_AREA_CLASS,
		STAGE_CLASS,
		STAGE_INSIDE_TEXT_CLASS,
		STAGE_TEXT_CLASS
	} from '$lib/venue-map/colors';
	import { pointsAttr, rectTransform, shapeBounds, shapeCenter } from '$lib/venue-map/geometry';
	import { facilityIcon, type FacilityIcon } from '$lib/venue-map/icons';
	import {
		facilityIconPx,
		fitLabel,
		layoutBoothLabel,
		layoutZoneLabel,
		localizeHallName
	} from '$lib/venue-map/labels';
	import {
		knownFeatureKind,
		type ColorHint,
		type Shape,
		type VenueMapBooth,
		type VenueMapFeature
	} from '$lib/venue-map/types';
	import FacilityIconGlyph from './FacilityIconGlyph.svelte';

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

	type Styled = {
		feature: VenueMapFeature;
		className: string;
		tone: ColorHint | null;
		icon: FacilityIcon | null;
	};

	// 무대·행사 구역은 API colorHint(같은 group끼리 같은 색 — resolveTones), 무대는 진하게·딸린 구역과 선은
	// 옅게 점선. 건물 시설은 자리만 옅은 회색이고 그 위에 아이콘.
	let tones = $derived(resolveTones(features));
	let styled = $derived(
		features.map((feature): Styled => {
			const kind = knownFeatureKind(feature.kind);
			const tone = tones.get(feature.id) ?? null;
			const className = tone
				? kind === 'STAGE'
					? STAGE_CLASS[tone]
					: STAGE_AREA_CLASS[tone]
				: FEATURE_CLASS[kind];
			return { feature, className, tone, icon: tone ? null : facilityIcon(feature) };
		})
	);

	/** 글자를 넣을 안쪽 크기(미터) — 사각형은 회전 전 변, 원은 안에 든 정사각형, 다각형은 감싸는 사각형의 80%. */
	function innerSize(shape: Shape): { width: number; height: number } {
		if (shape.type === 'rect') return { width: shape.width, height: shape.height };
		if (shape.type === 'circle') return { width: shape.r * 1.4, height: shape.r * 1.4 };
		const box = shapeBounds(shape);
		return { width: box.width * 0.8, height: box.height * 0.8 };
	}

	// 홀 이름: 늘 13px, 홀 윗변 바로 바깥(홀 안에 두면 부스·무대와 겹친다). 5A·5B홀도 사전대로.
	const HALL_PX = 13;
	let hallLabels = $derived(
		styled.flatMap(({ feature }) => {
			if (knownFeatureKind(feature.kind) !== 'HALL' || !feature.label || scale <= 0) return [];
			const box = shapeBounds(feature.shape);
			const size = Math.min(HALL_PX / scale, box.height * 0.08);
			const pad = 6 / scale;
			const text = localizeHallName(locale, feature.label) ?? feature.label;
			return [
				{
					id: feature.id,
					text: fitLabel(text, box.width - pad * 2, size),
					size,
					x: box.x + pad,
					y: box.y - 4 / scale - size * 0.5
				}
			];
		})
	);

	// 무대·구역 이름: 늘 구역 안에, 안 들어가면 글자를 줄이거나 두 줄로(layoutZoneLabel). 숨기지 않는다.
	let zoneLabels = $derived(
		styled.flatMap(({ feature, tone }) => {
			const kind = knownFeatureKind(feature.kind);
			const isZone = kind === 'STAGE' || kind === 'AREA' || (kind === 'OTHER' && tone !== null);
			if (!isZone || feature.shape.type === 'line') return [];
			const text = feature.label ?? (kind === 'STAGE' ? t(locale, 'venueMap.kind.STAGE') : null);
			if (!text) return [];
			const { width, height } = innerSize(feature.shape);
			const layout = layoutZoneLabel(text, width, height, scale);
			if (!layout) return [];
			const [x, cy] = shapeCenter(feature.shape);
			const lineH = layout.size * 1.2;
			const top = cy - (lineH * layout.lines.length) / 2;
			return [
				{
					id: feature.id,
					x,
					size: layout.size,
					lines: layout.lines.map((line, index) => ({
						text: line,
						y: top + lineH * (index + 0.5)
					})),
					className:
						kind === 'STAGE'
							? `font-bold tracking-wide ${STAGE_INSIDE_TEXT_CLASS[tone ?? 'purple']}`
							: `font-medium ${tone ? STAGE_TEXT_CLASS[tone] : 'fill-zinc-600 dark:fill-zinc-300'}`
				}
			];
		})
	);

	// 시설 아이콘: 도형 가운데, 확대에 따라 13~22px. 이름 있는 입구·안내·기타 시설은 크게 확대했을 때만
	// 아이콘 아래에 이름을 적는다(화장실·계단 같은 것은 아이콘만으로 충분).
	const NAMED_ICONS: ReadonlySet<FacilityIcon> = new Set([
		'entrance',
		'gate',
		'exit',
		'info',
		'storage',
		'nursing',
		'other'
	]);
	const FACILITY_NAME_MIN_SCALE = 5;
	const FACILITY_NAME_PX = 11;
	let iconSize = $derived(scale > 0 ? facilityIconPx(scale) / scale : 0);
	let facilityIcons = $derived(
		styled.flatMap(({ feature, icon }) => {
			if (!icon || scale <= 0) return [];
			const [x, y] = shapeCenter(feature.shape);
			const showName =
				feature.label !== null && NAMED_ICONS.has(icon) && scale >= FACILITY_NAME_MIN_SCALE;
			return [{ id: feature.id, icon, x, y, name: showName ? feature.label : null }];
		})
	);

	let boothCenters = $derived(booths.map((booth) => shapeCenter(booth.shape)));
	let boothLabels = $derived(
		booths.map((booth, index) => {
			const { width, height } = innerSize(booth.shape);
			return layoutBoothLabel(booth.number, booth.name, width, height, boothCenters[index], scale);
		})
	);
</script>

<g class="venue-map-shapes">
	{#each styled as { feature, className, tone } (feature.id)}
		{@const kind = knownFeatureKind(feature.kind)}
		{@const shape = feature.shape}
		<g class="pointer-events-none {className}" data-kind={kind} data-tone={tone}>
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
		{@const label = boothLabels[index]}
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
		{#if label}
			{@const x = boothCenters[index][0]}
			<text
				{x}
				y={label.number.y}
				font-size={label.number.size}
				text-anchor="middle"
				dominant-baseline="central"
				class="pointer-events-none font-semibold tabular-nums {selected
					? 'fill-white'
					: 'fill-zinc-800 dark:fill-zinc-100'} {dimmed ? 'opacity-30' : ''}"
				>{label.number.text}</text
			>
			{#if label.name}
				{#each label.name.lines as line, lineIndex (lineIndex)}
					<text
						{x}
						y={line.y}
						font-size={label.name.size}
						text-anchor="middle"
						dominant-baseline="central"
						class="pointer-events-none {selected
							? 'fill-violet-100'
							: 'fill-zinc-600 dark:fill-zinc-300'} {dimmed ? 'opacity-30' : ''}">{line.text}</text
					>
				{/each}
			{/if}
		{/if}
	{/each}

	{#each zoneLabels as zone (zone.id)}
		{#each zone.lines as line, lineIndex (lineIndex)}
			<text
				x={zone.x}
				y={line.y}
				font-size={zone.size}
				text-anchor="middle"
				dominant-baseline="central"
				class="pointer-events-none {zone.className}">{line.text}</text
			>
		{/each}
	{/each}

	{#each facilityIcons as item (item.id)}
		<g
			class="pointer-events-none"
			data-icon={item.icon}
			transform="translate({item.x} {item.y}) scale({iconSize / 24}) translate(-12 -12)"
		>
			<FacilityIconGlyph icon={item.icon} />
		</g>
		{#if item.name}
			<text
				x={item.x}
				y={item.y + iconSize * 0.5 + (FACILITY_NAME_PX * 0.8) / scale}
				font-size={FACILITY_NAME_PX / scale}
				text-anchor="middle"
				dominant-baseline="central"
				paint-order="stroke"
				stroke-width={3 / scale}
				stroke-linejoin="round"
				class="pointer-events-none fill-zinc-700 stroke-white font-medium dark:fill-zinc-200 dark:stroke-zinc-950"
				>{item.name}</text
			>
		{/if}
	{/each}

	{#each hallLabels as hall (hall.id)}
		<text
			x={hall.x}
			y={hall.y}
			font-size={hall.size}
			dominant-baseline="central"
			paint-order="stroke"
			stroke-width={3 / scale}
			stroke-linejoin="round"
			class="pointer-events-none fill-zinc-500 stroke-zinc-50 font-semibold dark:fill-zinc-400 dark:stroke-zinc-950"
			>{hall.text}</text
		>
	{/each}
</g>
