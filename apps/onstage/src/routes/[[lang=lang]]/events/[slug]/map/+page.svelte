<script lang="ts">
	// 행사장 지도(2D) — 공식 배치도를 밑그림으로 SCLS가 그린 비공식 지도. 상태별 안내, 부스·무대 검색,
	// 지도(이동·확대, 부스를 누르면 카드)와 같은 내용의 목록 보기(화면 읽기 프로그램·키보드용 대체 보기).
	// 목록은 공식 분류(category)로 묶는다 — 분류가 없는 옛 응답이면 구역(홀)으로. 건물 시설(입구·화장실 등)은
	// 목록에 넣지 않고 지도 위 아이콘 + 지도 아래 범례로만 알린다(오너 결정 2026-12-03). 목록에는 부스와 행사
	// 구역(무대 등)만. 층이 둘 이상이면 층 버튼, 홀이 둘 이상이면 홀 바로 가기 칩을 지도 위에 둔다.
	// 설계: docs/plan/02-users-and-scope.md §2.2.4, docs/devlog/future-feature-discussions.md#record-5.
	import { invalidateAll } from '$app/navigation';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import List from '@lucide/svelte/icons/list';
	import MapIcon from '@lucide/svelte/icons/map';
	import Search from '@lucide/svelte/icons/search';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import X from '@lucide/svelte/icons/x';
	import { localeHref, t, tv } from '$lib/i18n';
	import { safeExternalUrl } from '$lib/url';
	import { contentBounds, shapeBounds } from '$lib/venue-map/geometry';
	import { localizeHallName } from '$lib/venue-map/labels';
	import {
		categoryName,
		eventZones,
		groupBoothsByArea,
		groupBoothsByCategory,
		hasCategories,
		normalizeText,
		searchBooths,
		searchZones
	} from '$lib/venue-map/search';
	import {
		hasDrawnMap,
		knownFeatureKind,
		onFloor,
		type MapRect,
		type VenueMapBooth,
		type VenueMapFeature
	} from '$lib/venue-map/types';
	import BoothCard from '$lib/components/venue-map/BoothCard.svelte';
	import VenueMapLegend from '$lib/components/venue-map/VenueMapLegend.svelte';
	import VenueMapSource from '$lib/components/venue-map/VenueMapSource.svelte';
	import VenueMapStatusNotice from '$lib/components/venue-map/VenueMapStatusNotice.svelte';
	import VenueMapViewer from '$lib/components/venue-map/VenueMapViewer.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let locale = $derived(data.locale);
	let event = $derived(data.event);
	let subtitle = $derived(
		[event.title ?? event.slug, event.venue?.name].filter(Boolean).join(' · ')
	);
	let map = $derived(data.map);
	let drawn = $derived(map !== null && hasDrawnMap(map.status));
	let content = $derived(map && drawn ? contentBounds(map) : null);
	let booths = $derived(map?.booths ?? []);
	let features = $derived(map?.features ?? []);

	// --- 층 ---------------------------------------------------------------------------------------
	// floors가 없거나 하나면 버튼을 숨기고 모든 시설·부스를 한 층으로 그린다. floorKey가 없는 것은 첫 층.
	let floors = $derived(map?.floors ?? []);
	let firstFloor = $derived(floors[0]?.key ?? null);
	let floorChoice = $state<string | null>(null);
	let currentFloor = $derived(
		floors.some((floor) => floor.key === floorChoice) ? floorChoice : firstFloor
	);
	let floorFeatures = $derived(features.filter((item) => onFloor(item, currentFloor, firstFloor)));
	let floorBooths = $derived(booths.filter((item) => onFloor(item, currentFloor, firstFloor)));
	function showFloorOf(item: { floorKey?: string | null }) {
		const key = item.floorKey ?? firstFloor;
		if (key && key !== currentFloor) {
			floorChoice = key;
			hallKey = null;
		}
	}

	// --- 홀 바로 가기 칩 -----------------------------------------------------------------------------
	// 지금 층의 이름 있는 홀(5A홀·5B홀처럼 나뉜 홀도 각각). 둘 이상일 때만 칩을 보인다.
	const hallCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
	let halls = $derived(
		floorFeatures
			.filter((feature) => knownFeatureKind(feature.kind) === 'HALL' && feature.label)
			.map((feature) => ({
				key: feature.id,
				sort: feature.label ?? '',
				label: localizeHallName(locale, feature.label) ?? feature.label ?? '',
				rect: shapeBounds(feature.shape)
			}))
			.sort((a, b) => hallCollator.compare(a.sort, b.sort))
	);
	let hallKey = $state<string | null>(null);
	// 층이 둘 이상이면 그 층에 있는 것만 꽉 차게(2층이 지도 한쪽에만 있을 때 빈 곳이 크게 보이지 않게).
	let floorRect = $derived.by<MapRect | null>(() => {
		if (floors.length < 2) return null;
		const rects = [...floorFeatures, ...floorBooths].map((item) => shapeBounds(item.shape));
		if (rects.length === 0) return null;
		const x = Math.min(...rects.map((rect) => rect.x));
		const y = Math.min(...rects.map((rect) => rect.y));
		const right = Math.max(...rects.map((rect) => rect.x + rect.width));
		const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
		return { x, y, width: right - x, height: bottom - y };
	});
	let fitRect = $derived<MapRect | null>(
		halls.find((hall) => hall.key === hallKey)?.rect ?? floorRect
	);

	// --- 검색·선택 -----------------------------------------------------------------------------------
	let mode = $state<'map' | 'list'>('map');
	let query = $state('');
	let selectedId = $state<string | null>(null);
	let focusRequest = $state<{ rect: MapRect; seq: number } | null>(null);
	let resultsOpen = $state(false);

	let matches = $derived(searchBooths(booths, query));
	// 검색에 무대 포함(오너 결정 2026-12-03) — 무대·이름 있는 구역.
	let zoneMatches = $derived(searchZones(features, query, t(locale, 'venueMap.kind.STAGE')));
	let resultCount = $derived(matches.length + zoneMatches.length);
	let searching = $derived(query.trim() !== '');
	// 맞는 부스만 밝게. 무대·구역만 맞으면 부스는 흐리게 하지 않는다(아무것도 안 맞으면 모두 흐리게).
	let matchIds = $derived(
		searching && (matches.length > 0 || zoneMatches.length === 0)
			? new Set(matches.map((booth) => booth.id))
			: null
	);
	let selected = $derived(floorBooths.find((booth) => booth.id === selectedId) ?? null);
	let categories = $derived(map?.categories ?? []);
	let byCategory = $derived(hasCategories(booths, categories));
	// 목록 묶음: 공식 분류 순서(분류 없는 부스는 '기타'), 분류가 하나도 없는 지도면 구역(홀) 이름으로.
	let groups = $derived.by(() => {
		const list = searching ? matches : booths;
		if (byCategory) {
			return groupBoothsByCategory(list, categories, locale).map((group) => ({
				key: group.key === null ? 'other:' : `category:${group.key}`,
				title: group.name ?? t(locale, 'venueMap.category.other'),
				booths: group.booths
			}));
		}
		return groupBoothsByArea(list).map((group) => ({
			key: group.area === null ? 'none:' : `area:${group.area}`,
			title: localizeHallName(locale, group.area) ?? t(locale, 'venueMap.noArea'),
			booths: group.booths
		}));
	});
	// 목록 보기의 행사 구역: 무대·이름 있는 구역만(검색 중이면 맞는 것만). 건물 시설은 넣지 않는다.
	let listZones = $derived(searching ? zoneMatches : eventZones(features));

	function zoneName(zone: VenueMapFeature) {
		return zone.label ?? t(locale, `venueMap.kind.${knownFeatureKind(zone.kind)}`);
	}

	// --- 지도 칸 크기 ------------------------------------------------------------------------------
	// 지도 전체 화면 — 화면을 덮는 겹침(position: fixed)으로 연다. 휴대폰(특히 iPhone)은 요소 전체 화면
	// API를 쓸 수 없어서 CSS로 한다. 전체 화면에서는 한 손가락으로도 지도를 움직인다.
	let fullscreen = $state(false);
	$effect(() => {
		if (!fullscreen) return;
		const html = document.documentElement;
		const previous = html.style.overflow;
		html.style.overflow = 'hidden';
		const onkeydown = (keyEvent: KeyboardEvent) => {
			if (keyEvent.key === 'Escape' && !selectedId) fullscreen = false;
		};
		window.addEventListener('keydown', onkeydown);
		return () => {
			html.style.overflow = previous;
			window.removeEventListener('keydown', onkeydown);
		};
	});

	// 손가락 화면이면 지도 안내 문구를 "한 손가락은 스크롤, 두 손가락은 지도"로.
	let coarse = $state(false);
	// 휴대폰 세로(좁은 화면): 지도 칸 높이를 보여 줄 범위(전체 또는 고른 홀)의 비율에 맞춘다(오너 결정 B1 —
	// 가로로 긴 지도를 세로로 긴 칸에 넣어 위아래가 비던 문제). 최소 240px, 최대 화면 높이의 75%.
	let narrow = $state(false);
	// 휴대폰에서 지도 아래를 덮는 부스 카드 높이(px).
	let cardHeight = $state(0);
	let landscapePhone = $state(false);
	let viewportHeight = $state(0);
	let frameWidth = $state(0);
	const FIT_PADDING = 16;
	let fittedHeight = $derived.by(() => {
		const rect = fitRect ?? content;
		if (!narrow || landscapePhone || fullscreen || !rect || frameWidth === 0) return null;
		const wanted = ((frameWidth - FIT_PADDING * 2) * rect.height) / rect.width + FIT_PADDING * 2;
		const max = Math.max(viewportHeight * 0.75, 240);
		return Math.round(Math.min(Math.max(wanted, 240), max));
	});

	// 휴대폰 가로 모드: 헤더를 화면에 붙이지 않고(routes/layout.css의 data-venue-map), 돌리는 순간 지도를
	// 화면에 맞춰 보여 준다.
	let mapFrame: HTMLDivElement | undefined = $state();
	$effect(() => {
		const html = document.documentElement;
		html.dataset.venueMap = '';
		const pointer = window.matchMedia('(pointer: coarse)');
		const landscape = window.matchMedia('(orientation: landscape) and (max-height: 540px)');
		const small = window.matchMedia('(max-width: 639px)');
		const sync = () => {
			coarse = pointer.matches;
			narrow = small.matches;
			landscapePhone = landscape.matches;
			viewportHeight = window.innerHeight;
		};
		sync();
		const onrotate = () => {
			sync();
			if (landscape.matches && mode === 'map' && !fullscreen) {
				mapFrame?.scrollIntoView({ block: 'start', behavior: 'instant' });
			}
		};
		pointer.addEventListener('change', sync);
		small.addEventListener('change', sync);
		landscape.addEventListener('change', onrotate);
		window.addEventListener('resize', sync);
		return () => {
			delete html.dataset.venueMap;
			pointer.removeEventListener('change', sync);
			small.removeEventListener('change', sync);
			landscape.removeEventListener('change', onrotate);
			window.removeEventListener('resize', sync);
		};
	});

	// 다른 회차 지도로 옮겨 가면 고른 부스·검색어·층·홀을 비운다.
	let lastSlug = '';
	$effect.pre(() => {
		if (event.slug === lastSlug) return;
		lastSlug = event.slug;
		selectedId = null;
		focusRequest = null;
		query = '';
		mode = 'map';
		fullscreen = false;
		floorChoice = null;
		hallKey = null;
	});

	// 홀 칩을 고른 채 다른 홀의 부스·무대로 옮기면 칩도 그 홀로 바꾼다(어느 홀에도 없으면 '전체').
	// '전체'를 보고 있었으면 그대로 둔다. 가운데 점이 홀 사각 범위 안에 있는지로 본다.
	function hallAt(rect: MapRect): string | null {
		const x = rect.x + rect.width / 2;
		const y = rect.y + rect.height / 2;
		const hall = halls.find(
			(item) =>
				x >= item.rect.x &&
				x <= item.rect.x + item.rect.width &&
				y >= item.rect.y &&
				y <= item.rect.y + item.rect.height
		);
		return hall?.key ?? null;
	}

	function focusOn(rect: MapRect) {
		if (hallKey !== null) hallKey = hallAt(rect);
		focusRequest = { rect, seq: (focusRequest?.seq ?? 0) + 1 };
		resultsOpen = false;
		mode = 'map';
	}

	function choose(booth: VenueMapBooth) {
		showFloorOf(booth);
		selectedId = booth.id;
		focusOn(shapeBounds(booth.shape));
	}

	function chooseZone(zone: VenueMapFeature) {
		showFloorOf(zone);
		selectedId = null;
		focusOn(shapeBounds(zone.shape));
	}

	// 엔터: 무대 이름이 검색어로 시작하면(예: "red") 무대, 아니면 첫 부스, 부스가 없으면 첫 무대·구역.
	function onsearchkeydown(keyEvent: KeyboardEvent) {
		if (keyEvent.key === 'Enter' && resultCount > 0) {
			keyEvent.preventDefault();
			const zone = zoneMatches[0];
			const zoneFirst = zone && normalizeText(zoneName(zone)).startsWith(normalizeText(query));
			if (zone && (zoneFirst || matches.length === 0)) chooseZone(zone);
			else choose(matches[0]);
		} else if (keyEvent.key === 'Escape') {
			resultsOpen = false;
		}
	}

	const MAX_RESULTS = 8;
	const segmentClass =
		'inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors sm:h-9 sm:flex-none';
	const chipClass =
		'inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors';
	const chipOn =
		'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900';
	const chipOff =
		'border-zinc-900/[0.12] bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/[0.12] dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-white/[0.06]';
</script>

<article class="space-y-4">
	<div class="-mt-3 flex">
		<a
			href={localeHref(locale, `/events/${event.slug}`)}
			class="-mb-3 inline-flex items-center gap-1 py-3 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
		>
			<ArrowLeft class="size-4" aria-hidden="true" />
			{t(locale, 'venueMap.backToEvent')}
		</a>
	</div>

	<header class="space-y-1">
		<p class="text-sm text-zinc-600 dark:text-zinc-400">
			{subtitle}
		</p>
		<h1
			class="font-display text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50"
		>
			{t(locale, 'venueMap.title')}
		</h1>
	</header>

	{#if data.mapFailed || !map}
		<div
			role="alert"
			class="rounded-2xl border border-zinc-900/[0.08] bg-white p-5 dark:border-white/[0.08] dark:bg-zinc-900"
		>
			<p class="flex items-start gap-2 text-sm">
				<TriangleAlert class="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
				{t(locale, 'venueMap.loadFailed')}
			</p>
			<button
				type="button"
				onclick={() => invalidateAll()}
				class="mt-3 inline-flex h-11 items-center rounded-lg bg-violet-600 px-4 text-sm font-medium text-white transition-colors hover:bg-violet-700 sm:h-9"
			>
				{t(locale, 'venueMap.retry')}
			</button>
		</div>
	{:else}
		<VenueMapStatusNotice {locale} {map} />

		{#if drawn && content}
			<VenueMapSource {locale} layout={map.layout} />

			<div class="flex flex-col gap-2 sm:flex-row sm:items-start">
				<!-- 검색: 부스와 무대·구역. 맞는 부스는 지도에서 노랗게, 나머지는 흐리게. 결과를 고르면 그곳으로 옮긴다. -->
				<div class="relative min-w-0 flex-1">
					<label for="booth-search" class="sr-only">{t(locale, 'venueMap.search.label')}</label>
					<Search
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400"
						aria-hidden="true"
					/>
					<input
						id="booth-search"
						type="search"
						bind:value={query}
						oninput={() => (resultsOpen = true)}
						onfocus={() => (resultsOpen = true)}
						onkeydown={onsearchkeydown}
						placeholder={t(locale, 'venueMap.search.placeholder')}
						autocomplete="off"
						aria-describedby="booth-search-count"
						class="h-11 w-full rounded-xl border border-zinc-900/[0.1] bg-white pr-11 pl-9 text-base outline-none placeholder:text-zinc-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 sm:h-10 dark:border-white/[0.1] dark:bg-zinc-900 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
					/>
					<!-- 지우기 버튼은 이것 하나 — 브라우저 기본 x는 위 input에서 숨긴다(검색창 버튼이 두 개로 보였다). -->
					{#if searching}
						<button
							type="button"
							onclick={() => {
								query = '';
								resultsOpen = false;
							}}
							aria-label={t(locale, 'venueMap.search.clear')}
							class="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
						>
							<X class="size-4" aria-hidden="true" />
						</button>
					{/if}
					<p id="booth-search-count" class="sr-only" aria-live="polite">
						{#if searching}
							{resultCount > 0
								? tv(locale, 'venueMap.search.results', { n: resultCount })
								: t(locale, 'venueMap.search.none')}
						{/if}
					</p>
					{#if searching && resultsOpen && mode === 'map'}
						<div
							class="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-zinc-900/[0.08] bg-white shadow-lg dark:border-white/[0.1] dark:bg-zinc-900"
						>
							<p class="px-3 pt-2 pb-1 text-xs text-zinc-500 dark:text-zinc-400">
								{resultCount > 0
									? tv(locale, 'venueMap.search.results', { n: resultCount })
									: t(locale, 'venueMap.search.none')}
							</p>
							{#if resultCount > 0}
								<ul class="max-h-72 overflow-y-auto pb-1">
									{#each zoneMatches.slice(0, 3) as zone (zone.id)}
										<li>
											<button
												type="button"
												onclick={() => chooseZone(zone)}
												class="flex min-h-11 w-full items-center gap-3 px-3 py-1.5 text-left text-sm hover:bg-zinc-50 dark:hover:bg-white/[0.06]"
											>
												<MapIcon class="size-4 shrink-0 text-zinc-400" aria-hidden="true" />
												<span class="min-w-0 flex-1 truncate font-medium">{zoneName(zone)}</span>
												<span class="shrink-0 text-xs text-zinc-500 dark:text-zinc-400"
													>{t(locale, 'venueMap.search.zone')}</span
												>
											</button>
										</li>
									{/each}
									{#each matches.slice(0, MAX_RESULTS) as booth (booth.id)}
										<li>
											<button
												type="button"
												onclick={() => choose(booth)}
												class="flex min-h-11 w-full items-center gap-3 px-3 py-1.5 text-left text-sm hover:bg-zinc-50 dark:hover:bg-white/[0.06]"
											>
												<span
													class="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 text-xs font-semibold tabular-nums dark:bg-white/[0.08]"
													>{booth.number}</span
												>
												<span class="min-w-0 flex-1 truncate"
													>{booth.name ?? t(locale, 'venueMap.booth.noName')}</span
												>
												{#if booth.category || booth.area}
													<span class="shrink-0 text-xs text-zinc-500 dark:text-zinc-400"
														>{booth.category
															? categoryName(booth.category, locale)
															: localizeHallName(locale, booth.area)}</span
													>
												{/if}
											</button>
										</li>
									{/each}
								</ul>
							{/if}
						</div>
					{/if}
				</div>

				<!-- 지도 ↔ 목록. 목록은 지도와 같은 내용을 글로 보여 주는 대체 보기다. -->
				<div
					role="group"
					aria-label={t(locale, 'venueMap.view.label')}
					class="flex gap-1 rounded-xl bg-zinc-200/70 p-1 dark:bg-white/[0.06]"
				>
					{#each [{ value: 'map', Icon: MapIcon }, { value: 'list', Icon: List }] as const as option (option.value)}
						<button
							type="button"
							aria-pressed={mode === option.value}
							onclick={() => (mode = option.value)}
							class="{segmentClass} {mode === option.value
								? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
								: 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}"
						>
							<option.Icon class="size-4" aria-hidden="true" />
							{t(locale, `venueMap.view.${option.value}`)}
						</button>
					{/each}
				</div>
			</div>

			{#if mode === 'map'}
				{#if floors.length > 1 || halls.length > 1}
					<!-- 층 버튼(층이 둘 이상일 때)과 홀 바로 가기 칩(홀이 둘 이상일 때). 휴대폰에서는 옆으로 밀어 본다. -->
					<div
						class="-mx-4 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0"
					>
						{#if floors.length > 1}
							<div
								role="group"
								aria-label={t(locale, 'venueMap.floors.label')}
								class="flex shrink-0 gap-1 rounded-full bg-zinc-200/70 p-1 dark:bg-white/[0.06]"
							>
								{#each floors as floor (floor.key)}
									<button
										type="button"
										aria-pressed={currentFloor === floor.key}
										onclick={() => {
											floorChoice = floor.key;
											hallKey = null;
											selectedId = null;
										}}
										class="inline-flex h-7 items-center rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors {currentFloor ===
										floor.key
											? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
											: 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'}"
									>
										{floor.name[locale]}
									</button>
								{/each}
							</div>
						{/if}
						{#if halls.length > 1}
							<div role="group" aria-label={t(locale, 'venueMap.halls.label')} class="flex gap-2">
								<button
									type="button"
									aria-pressed={hallKey === null}
									onclick={() => (hallKey = null)}
									class="{chipClass} {hallKey === null ? chipOn : chipOff}"
								>
									{t(locale, 'venueMap.halls.all')}
								</button>
								{#each halls as hall (hall.key)}
									<button
										type="button"
										aria-pressed={hallKey === hall.key}
										onclick={() => (hallKey = hall.key)}
										class="{chipClass} {hallKey === hall.key ? chipOn : chipOff}"
									>
										{hall.label}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{/if}
				<!-- 휴대폰 세로: 높이를 보여 줄 범위 비율에 맞춘다(fittedHeight). 휴대폰 가로(낮은 화면)에서는 지도가 화면
				     높이를 다 쓴다. 전체 화면이면 화면을 덮는다. -->
				<div
					bind:this={mapFrame}
					bind:clientWidth={frameWidth}
					style:height={fittedHeight !== null ? `${fittedHeight}px` : undefined}
					class={fullscreen
						? 'fixed inset-0 z-50 bg-zinc-100 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] dark:bg-zinc-950'
						: `relative isolate -mx-4 scroll-mt-2 overflow-hidden border-y border-zinc-900/[0.08] sm:mx-0 sm:h-[72dvh] sm:max-h-[56rem] sm:rounded-2xl sm:border dark:border-white/[0.08] [@media(orientation:landscape)_and_(max-height:540px)]:h-[calc(100dvh-1rem)] [@media(orientation:landscape)_and_(max-height:540px)]:min-h-0 ${fittedHeight !== null ? '' : 'h-[68dvh] min-h-80'}`}
					role={fullscreen ? 'dialog' : undefined}
					aria-modal={fullscreen ? 'true' : undefined}
					aria-label={fullscreen ? t(locale, 'venueMap.title') : undefined}
				>
					<VenueMapViewer
						{locale}
						{content}
						features={floorFeatures}
						booths={floorBooths}
						{selectedId}
						{matchIds}
						{focusRequest}
						{fitRect}
						homeRect={floorRect}
						bottomInset={narrow && selected ? cardHeight + 12 : 0}
						onreset={() => (hallKey = null)}
						onselect={(id) => {
							selectedId = id;
							resultsOpen = false;
						}}
						cooperative={!fullscreen}
						{fullscreen}
						onfullscreen={() => (fullscreen = !fullscreen)}
					>
						{#snippet overlay()}
							{#if selected}
								<BoothCard
									{locale}
									booth={selected}
									bind:height={cardHeight}
									onclose={() => (selectedId = null)}
								/>
							{/if}
						{/snippet}
					</VenueMapViewer>
					{#if fullscreen}
						<!-- 전체 화면 범례: 휴대폰은 위(카드가 아래), 넓은 화면은 아래(카드가 위). -->
						<div
							class="pointer-events-none absolute top-[calc(env(safe-area-inset-top)+0.75rem)] left-[calc(env(safe-area-inset-left)+0.75rem)] max-w-[calc(100%-9rem)] rounded-xl bg-white/90 px-3 py-2 shadow-sm backdrop-blur sm:top-auto sm:bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:max-w-[calc(100%-1.5rem)] dark:bg-zinc-900/90"
						>
							<VenueMapLegend {locale} features={floorFeatures} />
						</div>
					{/if}
				</div>
				<VenueMapLegend {locale} features={floorFeatures} />
				<p class="text-xs text-zinc-500 dark:text-zinc-400">
					{t(locale, coarse ? 'venueMap.mapHintTouch' : 'venueMap.mapHint')} ·
					{tv(locale, 'venueMap.boothCount', { n: booths.length })}
				</p>
			{:else}
				<div class="space-y-6">
					{#if booths.length === 0}
						<p class="text-sm text-zinc-500 dark:text-zinc-400">{t(locale, 'venueMap.empty')}</p>
					{:else if searching && resultCount === 0}
						<p class="text-sm text-zinc-500 dark:text-zinc-400">
							{t(locale, 'venueMap.search.none')}
						</p>
					{/if}
					{#if listZones.length > 0}
						<section>
							<h2 class="mb-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
								{t(locale, 'venueMap.eventZones')}
							</h2>
							<ul
								class="divide-y divide-zinc-900/[0.06] rounded-2xl border border-zinc-900/[0.08] bg-white dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-zinc-900"
							>
								{#each listZones as zone (zone.id)}
									<li class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
										<span class="w-20 shrink-0 text-xs text-zinc-500 dark:text-zinc-400"
											>{t(locale, `venueMap.kind.${knownFeatureKind(zone.kind)}`)}</span
										>
										<span class="min-w-0 flex-1 basis-40 break-words">{zoneName(zone)}</span>
										<button
											type="button"
											onclick={() => chooseZone(zone)}
											aria-label="{zoneName(zone)} — {t(locale, 'venueMap.booth.showOnMap')}"
											class="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/[0.08]"
										>
											<MapIcon class="size-3.5" aria-hidden="true" />
											{t(locale, 'venueMap.booth.showOnMap')}
										</button>
									</li>
								{/each}
							</ul>
						</section>
					{/if}
					{#each groups as group (group.key)}
						<section>
							<h2 class="mb-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
								{group.title}
								<span class="font-normal"
									>· {tv(locale, 'venueMap.boothCount', { n: group.booths.length })}</span
								>
							</h2>
							<ul
								class="divide-y divide-zinc-900/[0.06] rounded-2xl border border-zinc-900/[0.08] bg-white dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-zinc-900"
							>
								{#each group.booths as booth (booth.id)}
									{@const href = safeExternalUrl(booth.url)}
									<li class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
										<span class="w-14 shrink-0 font-semibold tabular-nums">{booth.number}</span>
										<!-- 이름 칸이 좁아지면(휴대폰, 버튼 두 개) 버튼이 다음 줄로 내려가게 최소 폭을 둔다. -->
										<span class="min-w-0 flex-1 basis-40">
											<span
												class="break-words {booth.name ? '' : 'text-zinc-500 dark:text-zinc-400'}"
												>{booth.name ?? t(locale, 'venueMap.booth.noName')}</span
											>
											{#if byCategory && booth.area}
												<span
													class="ml-1.5 text-xs whitespace-nowrap text-zinc-500 dark:text-zinc-400"
													>{localizeHallName(locale, booth.area)}</span
												>
											{/if}
										</span>
										<span class="flex shrink-0 items-center gap-1">
											{#if href}
												<a
													{href}
													target="_blank"
													rel="noreferrer"
													class="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-medium text-violet-700 hover:bg-violet-50 dark:text-violet-400 dark:hover:bg-violet-500/10"
												>
													{t(locale, 'venueMap.booth.link')}
													<ExternalLink class="size-3" aria-hidden="true" />
												</a>
											{/if}
											<button
												type="button"
												onclick={() => choose(booth)}
												aria-label="{tv(locale, 'venueMap.booth.number', {
													number: booth.number
												})} — {t(locale, 'venueMap.booth.showOnMap')}"
												class="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/[0.08]"
											>
												<MapIcon class="size-3.5" aria-hidden="true" />
												{t(locale, 'venueMap.booth.showOnMap')}
											</button>
										</span>
									</li>
								{/each}
							</ul>
						</section>
					{/each}
				</div>
			{/if}
			<p class="text-xs text-zinc-500 dark:text-zinc-400">{t(locale, 'venueMap.offlineHint')}</p>
		{/if}
	{/if}
</article>
