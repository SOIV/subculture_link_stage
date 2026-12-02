<script lang="ts">
	// 행사장 지도 도형 그리기(<svg> 안의 <g>). 좌표는 미터 그대로 쓰고, 선 굵기는 확대와 상관없이 같은
	// 픽셀로 보이게 non-scaling-stroke를 쓴다. 글자 크기는 화면 픽셀 기준으로 정한다(scale = 1m가 몇
	// 픽셀인지 — VenueMapViewer가 넘겨준다). 부스 글자 규칙은 $lib/venue-map/labels.ts의 layoutBoothLabel.
	//
	// 시설은 누를 수 없다(pointer-events 없음). 부스는 data-booth-id로 VenueMapViewer가 누른 부스를 찾는다.
	// 색은 $lib/venue-map/colors.ts(지도 아래 범례와 같은 값).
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
	import {
		fitLabel,
		layoutBoothLabel,
		localizeHallName,
		MIN_LABEL_PX,
		textEm
	} from '$lib/venue-map/labels';
	import {
		knownFeatureKind,
		type ColorHint,
		type Shape,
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

	type Styled = { feature: VenueMapFeature; className: string; tone: ColorHint | null };

	// 시설 색: 무대·행사 구역은 API colorHint(같은 group끼리 같은 색 — $lib/venue-map/colors.ts의
	// resolveTones), 무대는 진하게·딸린 구역과 선은 옅게 점선. 건물 시설은 종류별 고정 색.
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
			return { feature, className, tone };
		})
	);

	type FeatureLabel = {
		text: string;
		size: number;
		x: number;
		y: number;
		anchor: 'start' | 'middle';
		className: string;
		/** 글자 둘레에 배경색 테두리(무대 밖에 적는 이름). */
		halo: boolean;
	};

	const HALL_PX = 13;
	const STAGE_MAX_PX = 15;
	const STAGE_MIN_INSIDE_PX = 10;
	const STAGE_OUTSIDE_PX = 12;
	const FEATURE_MAX_PX = 12;

	/** 글자를 넣을 안쪽 크기(미터) — 사각형은 회전 전 변, 원은 안에 든 정사각형, 다각형은 감싸는 사각형의 80%. */
	function innerSize(shape: Shape): { width: number; height: number } {
		if (shape.type === 'rect') return { width: shape.width, height: shape.height };
		if (shape.type === 'circle') return { width: shape.r * 1.4, height: shape.r * 1.4 };
		const box = shapeBounds(shape);
		return { width: box.width * 0.8, height: box.height * 0.8 };
	}

	// 시설 이름. 홀은 왼쪽 위에 늘 같은 크기로, 무대는 안에 들어가면 안에 흰 글자·안 들어가면 위쪽 바깥에,
	// 나머지는 도형 안에 9px 이상 들어갈 때만(작은 시설은 지도 아래 범례가 색으로 알려 준다).
	function featureLabel({ feature, tone }: Styled): FeatureLabel | null {
		const kind = knownFeatureKind(feature.kind);
		if (kind === 'WALL' || kind === 'PILLAR' || feature.shape.type === 'line') return null;
		const raw =
			feature.label ??
			(kind === 'HALL' || kind === 'AREA' || kind === 'OTHER'
				? null
				: t(locale, `venueMap.kind.${kind}`));
		if (!raw || scale <= 0) return null;
		const box = shapeBounds(feature.shape);
		if (kind === 'HALL') {
			const text = localizeHallName(locale, raw) ?? raw;
			const size = Math.min(HALL_PX / scale, box.height * 0.08);
			if (size * scale < MIN_LABEL_PX) return null;
			// 홀 안쪽 왼쪽 위에 두면 부스·무대와 겹쳐서(휴대폰 전체 보기) 홀 윗변 바로 바깥에 적는다.
			const pad = 6 / scale;
			return {
				text: fitLabel(text, box.width - pad * 2, size),
				size,
				x: box.x + pad,
				y: box.y - 4 / scale - size * 0.5,
				anchor: 'start',
				className: 'fill-zinc-500 font-semibold dark:fill-zinc-400',
				halo: true
			};
		}
		const [x, y] = shapeCenter(feature.shape);
		const { width, height } = innerSize(feature.shape);
		const em = Math.max(textEm(raw), 1);
		if (kind === 'STAGE') {
			const inside = Math.min(STAGE_MAX_PX / scale, height * 0.5, (width * 0.88) / em);
			if (inside * scale >= STAGE_MIN_INSIDE_PX) {
				return {
					text: raw,
					size: inside,
					x,
					y,
					anchor: 'middle',
					className: `font-bold tracking-wide ${STAGE_INSIDE_TEXT_CLASS[tone ?? 'purple']}`,
					halo: false
				};
			}
			// 무대 안에 안 들어가면 무대 바로 아래(객석 쪽)에 — 위쪽은 홀 이름·벽과 겹치기 쉽다.
			const size = STAGE_OUTSIDE_PX / scale;
			return {
				text: raw,
				size,
				x,
				y: box.y + box.height + 4 / scale + size * 0.5,
				anchor: 'middle',
				className: `font-bold tracking-wide ${STAGE_TEXT_CLASS[tone ?? 'purple']}`,
				halo: true
			};
		}
		const size = Math.min(FEATURE_MAX_PX / scale, height * 0.6, (width * 0.9) / em);
		if (size * scale < MIN_LABEL_PX) return null;
		return {
			text: raw,
			size,
			x,
			y,
			anchor: 'middle',
			className: `font-medium ${tone ? STAGE_TEXT_CLASS[tone] : 'fill-zinc-700 dark:fill-zinc-200'}`,
			halo: false
		};
	}

	let featureLabels = $derived(styled.map(featureLabel));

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

	{#each featureLabels as label, index (styled[index].feature.id)}
		{#if label && label.text}
			<text
				x={label.x}
				y={label.y}
				font-size={label.size}
				text-anchor={label.anchor}
				dominant-baseline="central"
				paint-order={label.halo ? 'stroke' : undefined}
				stroke-width={label.halo ? 3 / scale : undefined}
				stroke-linejoin="round"
				class="pointer-events-none {label.className} {label.halo
					? 'stroke-white dark:stroke-zinc-950'
					: 'stroke-none'}">{label.text}</text
			>
		{/if}
	{/each}
</g>
