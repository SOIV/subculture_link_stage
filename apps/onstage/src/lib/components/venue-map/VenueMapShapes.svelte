<script lang="ts">
	// 행사장 지도 도형 그리기(<svg> 안의 <g>). 좌표는 미터 그대로 쓰고, 선 굵기는 확대와 상관없이 같은
	// 픽셀로 보이게 non-scaling-stroke를 쓴다. 글자·아이콘 크기는 화면 확대 수준(scale = 1m가 몇 픽셀인지 —
	// VenueMapViewer가 넘겨준다)으로 정한다. 규칙은 $lib/venue-map/labels.ts.
	//
	// 그리는 순서: 홀 바깥 구역(로비·통로·건물 밖) → 홀·시설 도형 → 출입구 틈 → 부스 → 부스 글자 → 무대·구역 이름 →
	// 시설 아이콘(게이트 이름) → 홀 이름. 홀 바깥 구역은 이름을 적지 않는다(오너 결정 2026-12-03 —
	// 색·빗금과 범례로만 구분).
	// 시설은 누를 수 없다(pointer-events 없음) — 계단·에스컬레이터·엘리베이터 아이콘만(tappableIds) 누르면
	// 이어지는 층을 알려 준다. 부스는 data-booth-id, 그 아이콘은 data-feature-id로 VenueMapViewer가 찾는다.
	import { t, type Locale } from '$lib/i18n';
	import {
		doorGapClass,
		EVENT_FACILITY_CLASS,
		EVENT_FACILITY_GAP_CLASS,
		EVENT_FACILITY_TEXT_CLASS,
		FEATURE_CLASS,
		OUTDOOR_HATCH_CLASS,
		resolveTones,
		STAGE_AREA_CLASS,
		STAGE_CLASS,
		STAGE_INSIDE_TEXT_CLASS,
		STAGE_TEXT_CLASS
	} from '$lib/venue-map/colors';
	import {
		doorSegment,
		pointsAttr,
		rectTransform,
		shapeBounds,
		shapeCenter
	} from '$lib/venue-map/geometry';
	import { facilityIcon, mergeToiletIcons, type FacilityIcon } from '$lib/venue-map/icons';
	import {
		facilityIconPx,
		fitLabel,
		gateShortLabel,
		layoutBoothLabel,
		layoutVerticalZoneLabel,
		layoutZoneLabel,
		isRowLabel,
		layoutMapLabelAt,
		localizeHallName,
		zonesNamedByLabels,
		type VerticalZoneLabel
	} from '$lib/venue-map/labels';
	import {
		isEventFacility,
		isOutsideZone,
		knownFeatureKind,
		type ColorHint,
		type Shape,
		type VenueMapBooth,
		type VenueMapFeature,
		type VenueMapLabel
	} from '$lib/venue-map/types';
	import FacilityIconGlyph from './FacilityIconGlyph.svelte';
	import VerticalLabel from './VerticalLabel.svelte';

	let {
		locale,
		features,
		booths,
		scale,
		selectedId = null,
		matchIds = null,
		absentIds = null,
		tappableIds = null,
		selectedFeatureId = null,
		reference = [],
		labels = []
	}: {
		locale: Locale;
		features: VenueMapFeature[];
		booths: VenueMapBooth[];
		/** 1m가 몇 픽셀인지. */
		scale: number;
		selectedId?: string | null;
		/** 검색 중이면 맞는 부스 id들(나머지는 흐리게), 아니면 null. */
		matchIds?: ReadonlySet<string> | null;
		/** 고른 날짜에 참가하지 않는 부스 id(흐리게). */
		absentIds?: ReadonlySet<string> | null;
		/** 누를 수 있는 시설 아이콘(층을 잇는 계단·에스컬레이터·엘리베이터) id. */
		tappableIds?: ReadonlySet<string> | null;
		/** 지금 고른 시설(아이콘에 고리를 두른다). */
		selectedFeatureId?: string | null;
		/** 위층에서 흐리게 겹쳐 보일 아래층 홀(참고 윤곽). */
		reference?: VenueMapFeature[];
		/** 구역 이름 글자(LABEL) — 도형 없이 글자만. */
		labels?: VenueMapLabel[];
	} = $props();

	// 건물 밖 빗금 무늬 id(페이지에 지도가 둘이어도 겹치지 않게).
	const uid = $props.id();
	const hatchId = `venue-map-hatch-${uid}`;

	type Styled = {
		feature: VenueMapFeature;
		className: string;
		tone: ColorHint | null;
		icon: FacilityIcon | null;
	};

	// 무대·행사 구역은 API colorHint(같은 group끼리 같은 색 — resolveTones), 무대는 진하게·딸린 구역과 선은
	// 옅게 점선. 건물 시설은 자리만 옅은 회색이고 그 위에 아이콘.
	let tones = $derived(resolveTones(features));
	// 홀 바깥 구역은 늘 맨 아래에 — API가 홀보다 뒤에 보내도 홀·시설을 덮지 않게(나머지 순서는 그대로).
	let ordered = $derived([
		...features.filter((feature) => isOutsideZone(knownFeatureKind(feature.kind))),
		...features.filter((feature) => !isOutsideZone(knownFeatureKind(feature.kind)))
	]);
	let styled = $derived(
		ordered.map((feature): Styled => {
			const kind = knownFeatureKind(feature.kind);
			const tone = tones.get(feature.id) ?? null;
			const className = tone
				? kind === 'STAGE'
					? STAGE_CLASS[tone]
					: STAGE_AREA_CLASS[tone]
				: isEventFacility(feature)
					? EVENT_FACILITY_CLASS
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

	/** 화면에 보이는 방향의 안쪽 크기 — 사각형이 90°(270°) 가까이 돌아가 있으면 가로·세로를 바꾼다(세로 이름 판단용). */
	function screenInnerSize(shape: Shape): { width: number; height: number } {
		const inner = innerSize(shape);
		if (shape.type !== 'rect' || !shape.rotation) return inner;
		const turn = (((shape.rotation % 180) + 180) % 180) - 90;
		return Math.abs(turn) <= 20 ? { width: inner.height, height: inner.width } : inner;
	}

	// 홀 이름: 큰 홀은 늘 13px로 홀 윗변 바로 바깥(홀 안에 두면 부스·무대와 겹친다). 5A·5B홀도 사전대로.
	// 회의실(202호 등)처럼 작은 방(짧은 변 40m 미만)은 줄지어 붙어 있어 바깥 글자가 겹치므로 방 **안** 가운데에.
	const HALL_PX = 13;
	const SMALL_ROOM_M = 40;

	// 구역 이름 글자(LABEL): 상자 안 가장 크게(layoutMapLabel), 상자 회전만큼 글자도 돈다. 화면에서 9px보다
	// 작으면 줄 이름은 숨기고 구역 이름은 9px로 키운다(layoutMapLabelAt). 구역 이름('청년부스')은 반투명 굵은 글자로 부스·시설 위에 얹고(가리지 않게),
	// 줄 이름('CA')은 작은 회색 글자.
	let mapLabels = $derived(
		scale <= 0
			? []
			: labels.flatMap((item) => {
					const layout = layoutMapLabelAt(
						item.label,
						item.shape.width,
						item.shape.height,
						item.writingMode,
						scale
					);
					if (!layout) return [];
					const [x, y] = shapeCenter(item.shape);
					const lineH = layout.size * 1.15;
					return [
						{
							id: item.id,
							x,
							y,
							layout,
							row: isRowLabel(item.label),
							transform: rectTransform(item.shape),
							lines:
								layout.mode === 'horizontal'
									? layout.lines.map((line, index) => ({
											text: line,
											y: y - (lineH * layout.lines.length) / 2 + lineH * (index + 0.5)
										}))
									: []
						}
					];
				})
	);

	// 같은 이름의 LABEL 글자가 붙어 있는 구역은 구역 자체 이름을 지도에 쓰지 않는다(zonesNamedByLabels) —
	// 지금 그리는 LABEL만 따진다(작아서 숨긴 LABEL이면 구역 이름이 대신 보인다).
	let namedByLabel = $derived(
		zonesNamedByLabels(
			features,
			labels.filter((item) => mapLabels.some((drawn) => drawn.id === item.id))
		)
	);

	type TextLines = { text: string; y: number }[];
	type HallText = {
		id: string;
		inside: boolean;
		size: number;
		x: number;
		cy: number;
		/** 좁고 긴 방이면 세로 이름(lines는 비어 있다). */
		vertical: VerticalZoneLabel | null;
		lines: TextLines;
	};
	let hallLabels = $derived(
		styled.flatMap(({ feature }): HallText[] => {
			if (knownFeatureKind(feature.kind) !== 'HALL' || !feature.label || scale <= 0) return [];
			if (namedByLabel.has(feature.id)) return [];
			const box = shapeBounds(feature.shape);
			const text = localizeHallName(locale, feature.label) ?? feature.label;
			if (Math.min(box.width, box.height) < SMALL_ROOM_M && feature.shape.type !== 'line') {
				const [x, cy] = shapeCenter(feature.shape);
				const screen = screenInnerSize(feature.shape);
				const vertical = layoutVerticalZoneLabel(text, screen.width, screen.height, scale);
				if (vertical) {
					return [
						{ id: feature.id, inside: true, size: vertical.size, x, cy, vertical, lines: [] }
					];
				}
				const inner = innerSize(feature.shape);
				const layout = layoutZoneLabel(text, inner.width, inner.height, scale);
				if (!layout || layout.size * scale < 8) return [];
				const lineH = layout.size * 1.2;
				const top = cy - (lineH * layout.lines.length) / 2;
				return [
					{
						id: feature.id,
						inside: true,
						size: layout.size,
						x,
						cy,
						vertical: null,
						lines: layout.lines.map((line, index) => ({
							text: line,
							y: top + lineH * (index + 0.5)
						}))
					}
				];
			}
			const size = Math.min(HALL_PX / scale, box.height * 0.08);
			const pad = 6 / scale;
			return [
				{
					id: feature.id,
					inside: false,
					size,
					x: box.x + pad,
					cy: 0,
					vertical: null,
					lines: [
						{
							text: fitLabel(text, box.width - pad * 2, size),
							y: box.y - 4 / scale - size * 0.5
						}
					]
				}
			];
		})
	);

	// 위층에서 참고로 보이는 아래층(첫 층) 홀 윤곽 — 흐린 점선과 흐린 이름. 누를 수 없고 목록·검색에 없다.
	let referenceLabels = $derived(
		scale <= 0
			? []
			: reference.flatMap((feature) => {
					if (!feature.label) return [];
					const box = shapeBounds(feature.shape);
					const size = Math.min(12 / scale, box.height * 0.1);
					const text = localizeHallName(locale, feature.label) ?? feature.label;
					const [x, y] = shapeCenter(feature.shape);
					return [{ id: feature.id, x, y, size, text: fitLabel(text, box.width * 0.9, size) }];
				})
	);

	// 무대·구역 이름: 늘 구역 안에, 안 들어가면 글자를 줄이거나 두 줄로(layoutZoneLabel). 숨기지 않는다.
	// 행사 시설(행사 배치도에서 온 메이크업 탈의실 등)도 아이콘 대신 이름을 안에 적는다.
	type ZoneText = {
		id: string;
		x: number;
		cy: number;
		size: number;
		/** 좁고 긴 구역이면 세로 이름(lines는 비어 있다). */
		vertical: VerticalZoneLabel | null;
		lines: TextLines;
		className: string;
	};
	let zoneLabels = $derived(
		styled.flatMap(({ feature, tone }): ZoneText[] => {
			const kind = knownFeatureKind(feature.kind);
			const eventFacility = tone === null && isEventFacility(feature);
			const isZone =
				kind === 'STAGE' || kind === 'AREA' || (kind === 'OTHER' && tone !== null) || eventFacility;
			if (!isZone || feature.shape.type === 'line') return [];
			if (namedByLabel.has(feature.id)) return [];
			const text =
				feature.label ??
				(kind === 'STAGE' || eventFacility ? t(locale, `venueMap.kind.${kind}`) : null);
			if (!text) return [];
			const className =
				kind === 'STAGE'
					? `font-bold tracking-wide ${STAGE_INSIDE_TEXT_CLASS[tone ?? 'purple']}`
					: `font-medium ${tone ? STAGE_TEXT_CLASS[tone] : eventFacility ? EVENT_FACILITY_TEXT_CLASS : 'fill-zinc-600 dark:fill-zinc-300'}`;
			const [x, cy] = shapeCenter(feature.shape);
			// 좁고 긴 구역은 세로로(세로가 낫지 않으면 null → 아래 가로 규칙).
			const screen = screenInnerSize(feature.shape);
			const vertical = layoutVerticalZoneLabel(text, screen.width, screen.height, scale);
			if (vertical) {
				return [{ id: feature.id, x, cy, size: vertical.size, vertical, lines: [], className }];
			}
			const { width, height } = innerSize(feature.shape);
			const layout = layoutZoneLabel(text, width, height, scale);
			if (!layout) return [];
			const lineH = layout.size * 1.2;
			const top = cy - (lineH * layout.lines.length) / 2;
			return [
				{
					id: feature.id,
					x,
					cy,
					size: layout.size,
					vertical: null,
					lines: layout.lines.map((line, index) => ({
						text: line,
						y: top + lineH * (index + 0.5)
					})),
					className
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
	// 게이트 이름('1A GATE')은 길 찾기에 중요해서 덜 확대해도 짧게('1A') 적는다.
	const GATE_SHORT_MIN_SCALE = 1.5;
	const FACILITY_NAME_PX = 11;
	let iconSize = $derived(scale > 0 ? facilityIconPx(scale) / scale : 0);
	let facilityIconsAll = $derived(
		styled.flatMap(({ feature, icon }) => {
			if (!icon || scale <= 0) return [];
			const [x, y] = shapeCenter(feature.shape);
			let name: string | null = null;
			if (feature.label !== null && NAMED_ICONS.has(icon)) {
				if (scale >= FACILITY_NAME_MIN_SCALE) name = feature.label;
				else if (icon === 'gate' && scale >= GATE_SHORT_MIN_SCALE)
					name = gateShortLabel(feature.label);
			}
			return [
				{
					id: feature.id,
					icon,
					x,
					y,
					name,
					tappable: tappableIds?.has(feature.id) ?? false,
					selected: feature.id === selectedFeatureId
				}
			];
		})
	);

	// 붙어 있는 화장실 칸(남·여·공용·장애인)의 아이콘이 겹치면 하나로 합친다(mergeToiletIcons).
	let facilityIcons = $derived(mergeToiletIcons(facilityIconsAll, iconSize * 1.05));

	// 출입구(doors): 방 모양 시설 벽을 그 자리만 채움색 선으로 지워 틈으로 보인다(네이버 실내 지도처럼).
	// 틈 길이는 1.4m(확대를 풀면 화면에서 6px 이상), 모든 도형을 그린 뒤 덮어 옆 공간과 맞닿은 벽도 함께 지운다.
	let doorGaps = $derived.by(() => {
		if (scale <= 0) return [];
		const length = Math.max(1.4, 6 / scale);
		return styled.flatMap(({ feature, tone }) => {
			if (tone || !feature.doors?.length) return [];
			const kind = knownFeatureKind(feature.kind);
			return feature.doors.flatMap((door, index) => {
				const segment = doorSegment(feature.shape, door, length);
				return segment
					? [
							{
								id: `${feature.id}:${index}`,
								segment,
								className: isEventFacility(feature) ? EVENT_FACILITY_GAP_CLASS : doorGapClass(kind)
							}
						]
					: [];
			});
		});
	});

	let boothCenters = $derived(booths.map((booth) => shapeCenter(booth.shape)));
	let boothLabels = $derived(
		booths.map((booth, index) => {
			const { width, height } = innerSize(booth.shape);
			return layoutBoothLabel(booth.number, booth.name, width, height, boothCenters[index], scale);
		})
	);
</script>

<g class="venue-map-shapes">
	{#if scale > 0}
		<defs>
			<!-- 건물 밖 빗금: 화면에서 7px 간격, 45도. -->
			<pattern
				id={hatchId}
				patternUnits="userSpaceOnUse"
				width={7 / scale}
				height={7 / scale}
				patternTransform="rotate(45)"
			>
				<line
					x1="0"
					y1="0"
					x2="0"
					y2={7 / scale}
					class={OUTDOOR_HATCH_CLASS}
					stroke-width="1.5"
					vector-effect="non-scaling-stroke"
				/>
			</pattern>
		</defs>
	{/if}
	{#each reference as feature (feature.id)}
		{@const shape = feature.shape}
		<g
			class="pointer-events-none fill-none stroke-zinc-400/70 [stroke-dasharray:6_4] dark:stroke-zinc-600"
			data-reference
		>
			{#if shape.type === 'rect'}
				<rect
					x={shape.x}
					y={shape.y}
					width={shape.width}
					height={shape.height}
					transform={rectTransform(shape)}
					vector-effect="non-scaling-stroke"
				/>
			{:else if shape.type === 'polygon'}
				<polygon points={pointsAttr(shape.points)} vector-effect="non-scaling-stroke" />
			{/if}
		</g>
	{/each}
	{#each referenceLabels as item (item.id)}
		<text
			x={item.x}
			y={item.y}
			font-size={item.size}
			text-anchor="middle"
			dominant-baseline="central"
			class="pointer-events-none fill-zinc-400/80 font-semibold dark:fill-zinc-500"
			>{item.text}</text
		>
	{/each}

	{#each styled as { feature, className, tone } (feature.id)}
		{@const kind = knownFeatureKind(feature.kind)}
		{@const shape = feature.shape}
		<!-- 출입구가 있는 방은 벽을 조금 굵게(1.5px) — 틈이 잘 보이게. -->
		{@const tappable = shape.type !== 'line' && (tappableIds?.has(feature.id) ?? false)}
		<g
			class="{tappable ? 'cursor-pointer' : 'pointer-events-none'} {className}"
			data-feature-id={tappable ? feature.id : undefined}
			data-kind={kind}
			data-tone={tone}
			stroke-width={feature.doors?.length ? 1.5 : undefined}
		>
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
		{#if kind === 'OUTDOOR' && shape.type !== 'line' && scale > 0}
			<g class="pointer-events-none" fill="url(#{hatchId})" stroke="none" data-hatch>
				{#if shape.type === 'rect'}
					<rect
						x={shape.x}
						y={shape.y}
						width={shape.width}
						height={shape.height}
						transform={rectTransform(shape)}
					/>
				{:else if shape.type === 'circle'}
					<circle cx={shape.cx} cy={shape.cy} r={shape.r} />
				{:else}
					<polygon points={pointsAttr(shape.points)} />
				{/if}
			</g>
		{/if}
	{/each}

	<!-- 고른 시설(설명 카드가 열린 구역 등)은 테두리를 보라색으로. -->
	{#each styled as { feature } (feature.id)}
		{#if feature.id === selectedFeatureId && feature.shape.type !== 'line'}
			{@const shape = feature.shape}
			<g
				class="pointer-events-none fill-violet-500/10 stroke-violet-600 dark:stroke-violet-300"
				stroke-width="2.5"
				data-selected-feature
			>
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
				{:else}
					<polygon points={pointsAttr(shape.points)} vector-effect="non-scaling-stroke" />
				{/if}
			</g>
		{/if}
	{/each}

	{#each doorGaps as gap (gap.id)}
		<line
			x1={gap.segment[0][0]}
			y1={gap.segment[0][1]}
			x2={gap.segment[1][0]}
			y2={gap.segment[1][1]}
			stroke-width="3"
			vector-effect="non-scaling-stroke"
			class="pointer-events-none {gap.className}"
			data-door
		/>
	{/each}

	{#each booths as booth, index (booth.id)}
		{@const shape = booth.shape}
		{@const selected = booth.id === selectedId}
		{@const absent = absentIds?.has(booth.id) ?? false}
		{@const dimmed = !selected && (absent || (matchIds !== null && !matchIds.has(booth.id)))}
		<!-- 그날 참가하지 않는 부스는 골라도 조금 흐리게. -->
		{@const opacity = dimmed ? 'opacity-30' : absent ? 'opacity-60' : ''}
		{@const matched = matchIds !== null && matchIds.has(booth.id) && !selected}
		{@const label = boothLabels[index]}
		<g
			data-booth-id={booth.id}
			class="cursor-pointer transition-opacity {opacity} {selected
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
					: 'fill-zinc-800 dark:fill-zinc-100'} {opacity}">{label.number.text}</text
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
							: 'fill-zinc-600 dark:fill-zinc-300'} {opacity}">{line.text}</text
					>
				{/each}
			{/if}
		{/if}
	{/each}

	{#each mapLabels as item (item.id)}
		<g
			transform={item.transform}
			class="pointer-events-none {item.row
				? 'fill-zinc-500 font-semibold dark:fill-zinc-400'
				: 'fill-zinc-500/45 font-bold dark:fill-zinc-300/35'}"
			data-map-label={item.id}
		>
			{#if item.layout.mode === 'horizontal'}
				{#each item.lines as line, lineIndex (lineIndex)}
					<text
						x={item.x}
						y={line.y}
						font-size={item.layout.size}
						text-anchor="middle"
						dominant-baseline="central">{line.text}</text
					>
				{/each}
			{:else}
				<VerticalLabel label={item.layout} x={item.x} y={item.y} />
			{/if}
		</g>
	{/each}

	{#each zoneLabels as zone (zone.id)}
		{#if zone.vertical}
			<VerticalLabel
				label={zone.vertical}
				x={zone.x}
				y={zone.cy}
				class="pointer-events-none {zone.className}"
			/>
		{/if}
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
			class={item.tappable ? 'cursor-pointer' : 'pointer-events-none'}
			data-icon={item.icon}
			data-feature-id={item.tappable ? item.id : undefined}
			transform="translate({item.x} {item.y}) scale({iconSize / 24}) translate(-12 -12)"
		>
			{#if item.tappable}
				<!-- 손가락으로 누르기 쉽게 보이지 않는 넓은 원(아이콘의 1.6배). -->
				<circle cx="12" cy="12" r="19" fill="transparent" />
			{/if}
			{#if item.selected}
				<circle
					cx="12"
					cy="12"
					r="16"
					class="fill-violet-500/20 stroke-violet-600 dark:stroke-violet-300"
					stroke-width="2.5"
				/>
			{/if}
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
		{#if hall.vertical}
			<VerticalLabel
				label={hall.vertical}
				x={hall.x}
				y={hall.cy}
				paint-order="stroke"
				stroke-width={3 / scale}
				stroke-linejoin="round"
				class="pointer-events-none fill-zinc-600 stroke-zinc-100 font-semibold dark:fill-zinc-300 dark:stroke-zinc-900"
			/>
		{/if}
		{#each hall.lines as line, lineIndex (lineIndex)}
			<text
				x={hall.x}
				y={line.y}
				font-size={hall.size}
				text-anchor={hall.inside ? 'middle' : 'start'}
				dominant-baseline="central"
				paint-order="stroke"
				stroke-width={3 / scale}
				stroke-linejoin="round"
				class="pointer-events-none font-semibold {hall.inside
					? 'fill-zinc-600 stroke-zinc-100 dark:fill-zinc-300 dark:stroke-zinc-900'
					: 'fill-zinc-500 stroke-zinc-50 dark:fill-zinc-400 dark:stroke-zinc-950'}"
				>{line.text}</text
			>
		{/each}
	{/each}
</g>
