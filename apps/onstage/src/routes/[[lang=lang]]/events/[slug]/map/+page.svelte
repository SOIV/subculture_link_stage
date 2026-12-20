<script lang="ts">
	// 행사장 지도(2D) — 공식 배치도를 밑그림으로 SCLS가 그린 비공식 지도. 상태별 안내, 부스·무대 검색,
	// 지도(이동·확대, 부스를 누르면 카드)와 같은 내용의 목록 보기(화면 읽기 프로그램·키보드용 대체 보기).
	// 목록은 공식 분류(category)로 묶는다 — 분류가 없는 옛 응답이면 구역(홀)으로. 건물 시설(입구·화장실 등)은
	// 목록에 넣지 않고 지도 위 아이콘 + 범례로만 알린다(오너 결정 2026-12-03). 목록에는 부스와 행사 구역(무대 등)만.
	// 층이 둘 이상이면 층 버튼, 홀이 둘 이상이면 홀 바로 가기 칩.
	//
	// 휴대폰(세로 640px 미만, 가로는 높이 540px 이하)은 지도 앱처럼 본다(오너 결정 2026-12-03): 지도가 헤더 아래
	// 화면을 꽉 채우고 한 손가락으로 바로 움직이며, 페이지는 스크롤하지 않는다. 검색·목록·출처는 아래에서 끌어
	// 올리는 시트(가로는 왼쪽 패널)에 있다. PC는 지금 배치(지도 칸 + 아래 범례, 지도/목록 전환) 그대로.
	// 설계: docs/plan/02-users-and-scope.md §2.2.4, docs/devlog/future-feature-discussions.md#record-5.
	import { untrack } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import List from '@lucide/svelte/icons/list';
	import MapIcon from '@lucide/svelte/icons/map';
	import Search from '@lucide/svelte/icons/search';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import X from '@lucide/svelte/icons/x';
	import { now } from '$lib/clock.svelte';
	import { eventPeriod } from '$lib/format';
	import { localeHref, t, tv } from '$lib/i18n';
	import { safeExternalUrl } from '$lib/url';
	import {
		boothOnDate,
		dayLabel,
		defaultDate,
		eventDates,
		hasDayEntries,
		isAbsent,
		otherDayMatch
	} from '$lib/venue-map/days';
	import { contentBounds, shapeBounds, unionRects } from '$lib/venue-map/geometry';
	import {
		connectedFloors,
		eventFloors,
		hallsInUse,
		homeRect,
		isConnector,
		startFloor
	} from '$lib/venue-map/floors';
	import { NO_INSETS, type Insets } from '$lib/venue-map/insets';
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
	import MapPreviewBadge from '$lib/components/venue-map/MapPreviewBadge.svelte';
	import BoothCard from '$lib/components/venue-map/BoothCard.svelte';
	import ConnectorCard from '$lib/components/venue-map/ConnectorCard.svelte';
	import FeatureCard from '$lib/components/venue-map/FeatureCard.svelte';
	import VenueMapLegend from '$lib/components/venue-map/VenueMapLegend.svelte';
	import VenueMapLegendToggle from '$lib/components/venue-map/VenueMapLegendToggle.svelte';
	import VenueMapSheet, { type SheetSnap } from '$lib/components/venue-map/VenueMapSheet.svelte';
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
	let eventHref = $derived(localeHref(locale, `/events/${event.slug}`));

	// --- 층 ---------------------------------------------------------------------------------------
	// floors가 없으면 모든 시설·부스를 한 층으로 그린다. floorKey가 없는 것은 첫 층. 층 버튼은 그려진 것이 있는
	// 층 모두(행사가 안 쓰는 위층도 — 오너 결정 2026-12-03), 둘 이상일 때. 처음 층은 행사가 있는 층.
	let allFloors = $derived(map?.floors ?? []);
	let floors = $derived(map ? eventFloors(map) : []);
	let firstFloor = $derived(allFloors[0]?.key ?? null);
	let floorChoice = $state<string | null>(null);
	let currentFloor = $derived(
		floors.some((floor) => floor.key === floorChoice)
			? floorChoice
			: map
				? startFloor(map, floors)
				: firstFloor
	);
	let floorFeatures = $derived(features.filter((item) => onFloor(item, currentFloor, firstFloor)));
	let floorBooths = $derived(booths.filter((item) => onFloor(item, currentFloor, firstFloor)));
	let floorLabels = $derived(
		(map?.labels ?? []).filter((item) => onFloor(item, currentFloor, firstFloor))
	);
	function showFloorOf(item: { floorKey?: string | null }) {
		const key = item.floorKey ?? firstFloor;
		if (key && key !== currentFloor) {
			floorChoice = key;
			hallKey = null;
			selectedFeatureId = null;
		}
	}

	// --- 층을 잇는 시설(계단·에스컬레이터·엘리베이터) --------------------------------------------------
	// 층이 둘 이상인 지도에서만 누를 수 있다. 누르면 카드에 이어지는 층과 그 층 보기 버튼.
	// 설명(description)이 있는 구역·시설도 누를 수 있다 — 누르면 정보 카드에 이름과 설명.
	let selectedFeatureId = $state<string | null>(null);
	let tappableIds = $derived(
		new Set(
			floorFeatures
				.filter(
					(feature) =>
						Boolean(feature.description) || (allFloors.length > 1 && isConnector(feature))
				)
				.map((feature) => feature.id)
		)
	);
	let selectedFeature = $derived(
		(tappableIds && floorFeatures.find((feature) => feature.id === selectedFeatureId)) || null
	);
	let connected = $derived(
		selectedFeature ? connectedFloors(selectedFeature, features, allFloors) : []
	);
	let availableFloors = $derived(new Set(floors.map((floor) => floor.key)));
	function selectFeature(id: string) {
		selectedFeatureId = id;
		selectedId = null;
		resultsOpen = false;
		sheetSnap = 'peek';
	}
	/** 카드의 'n층 보기' — 그 층으로 바꾸고(자동 맞춤), 그 층의 같은 계단·에스컬레이터를 고른 채로 둔다. */
	function goFloor(key: string) {
		const from = selectedFeature;
		floorChoice = key;
		hallKey = null;
		selectedId = null;
		const fromFloor = from ? (from.floorKey ?? firstFloor) : null;
		const counterpart = from
			? features.find(
					(feature) =>
						(feature.floorKey ?? firstFloor) === key &&
						knownFeatureKind(feature.kind) === knownFeatureKind(from.kind) &&
						connectedFloors(feature, features, allFloors).some((floor) => floor.key === fromFloor)
				)
			: undefined;
		selectedFeatureId = counterpart?.id ?? null;
	}

	// --- 날짜 --------------------------------------------------------------------------------------
	// 날마다 다른 부스(dayEntries)가 있는 배치도에서만 날짜를 고른다. 날짜는 행사 기간에서 만들고, 처음은 오늘(행사
	// 현지 날짜, 기간 밖이면 첫날). 화면(칸·목록·검색·카드)에는 고른 날짜의 이름으로 바꾼 dayBooths를 쓴다.
	let period = $derived(eventPeriod(event));
	let dates = $derived(hasDayEntries(booths) ? eventDates(period) : []);
	let dateChoice = $state<string | null>(null);
	let currentDate = $derived(
		dateChoice !== null && dates.includes(dateChoice)
			? dateChoice
			: defaultDate(dates, now(), period.timezone)
	);
	let showDays = $derived(dates.length > 1);
	let dayBooths = $derived(
		currentDate === null ? booths : booths.map((booth) => boothOnDate(booth, currentDate))
	);
	let floorDayBooths = $derived(
		dayBooths.filter((item) => onFloor(item, currentFloor, firstFloor))
	);
	let absentIds = $derived(
		new Set(booths.filter((booth) => isAbsent(booth, currentDate)).map((booth) => booth.id))
	);

	// --- 홀 바로 가기 칩 -----------------------------------------------------------------------------
	// 지금 층에서 행사가 쓰는 이름 있는 홀(5A홀·5B홀처럼 나뉜 홀도 각각). 둘 이상일 때만 칩을 보인다.
	// 로비·통로·건물 밖은 칩에 넣지 않는다(2단계 판단 — 길고 가는 구역이라 꽉 차게 맞추면 띠만 보이고,
	// 부스가 없어 바로 갈 일이 적다. 이동·축소로 본다).
	const hallCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
	// 행사가 없는 층(회의실만 있는 위층)은 칩을 두지 않는다 — 방이 많아 칩만 길어진다. 부스·무대가 하나도 없는
	// 지도는 예전처럼 홀 전부.
	const isEventItem = (feature: VenueMapFeature) =>
		['STAGE', 'AREA'].includes(knownFeatureKind(feature.kind));
	let floorHasEvent = $derived(floorBooths.length > 0 || floorFeatures.some(isEventItem));
	let mapHasEvent = $derived(booths.length > 0 || features.some(isEventItem));
	let halls = $derived(
		(floorHasEvent || !mapHasEvent ? hallsInUse(floorFeatures, floorBooths) : [])
			.filter((feature) => feature.label)
			.map((feature) => ({
				key: feature.id,
				sort: feature.label ?? '',
				label: localizeHallName(locale, feature.label) ?? feature.label ?? '',
				rect: shapeBounds(feature.shape)
			}))
			.sort((a, b) => hallCollator.compare(a.sort, b.sort))
	);
	let hallKey = $state<string | null>(null);
	// 처음 화면·처음 화면 버튼·층 바꿀 때 맞출 범위 — 행사 홀 중심(API focus가 있으면 그것,
	// $lib/venue-map/floors.ts). 로비·통로·건물 밖은 이동·축소하면 보인다.
	// 위층에서 흐리게 겹쳐 보일 첫 층 홀 윤곽(어디쯤인지 감 잡기용). 목록·검색·칩에는 쓰지 않는다.
	let referenceHalls = $derived(
		allFloors.length > 1 && currentFloor !== firstFloor
			? features.filter(
					(feature) =>
						knownFeatureKind(feature.kind) === 'HALL' &&
						(feature.floorKey ?? firstFloor) === firstFloor
				)
			: []
	);
	// 행사가 없는 위층은 그 층 전체 + 아래층 홀 윤곽까지(어디쯤인지 보이게).
	let floorRect = $derived.by<MapRect | null>(() => {
		if (!map) return null;
		if (referenceHalls.length > 0 && !floorHasEvent) {
			return unionRects(
				[...floorFeatures, ...referenceHalls].map((item) => shapeBounds(item.shape))
			);
		}
		return homeRect(map, currentFloor, firstFloor);
	});
	let fitRect = $derived<MapRect | null>(
		halls.find((hall) => hall.key === hallKey)?.rect ?? floorRect
	);
	let showChips = $derived(floors.length > 1 || halls.length > 1);
	// 휴대폰은 날짜 버튼도 배치도 위 칩 줄에 둔다(PC는 검색창 옆).
	let showOverlayChips = $derived(showChips || showDays);

	// --- 검색·선택 -----------------------------------------------------------------------------------
	let mode = $state<'map' | 'list'>('map');
	let query = $state('');
	let selectedId = $state<string | null>(null);
	let focusRequest = $state<{ rect: MapRect; seq: number } | null>(null);
	let resultsOpen = $state(false);

	let matches = $derived(searchBooths(dayBooths, query));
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
	let selected = $derived(floorDayBooths.find((booth) => booth.id === selectedId) ?? null);
	// 지도 위 카드(부스 또는 계단·에스컬레이터)가 떠 있는지.
	let cardOpen = $derived(selected !== null || selectedFeature !== null);
	let categories = $derived(map?.categories ?? []);
	let byCategory = $derived(hasCategories(booths, categories));
	// 목록 묶음: 공식 분류 순서(분류 없는 부스는 '기타'), 분류가 하나도 없는 지도면 구역(홀) 이름으로.
	let groups = $derived.by(() => {
		const list = searching ? matches : dayBooths;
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
	// 목록의 행사 구역: 무대·이름 있는 구역만(검색 중이면 맞는 것만). 건물 시설은 넣지 않는다.
	let listZones = $derived(searching ? zoneMatches : eventZones(features));

	function zoneName(zone: VenueMapFeature) {
		return zone.label ?? t(locale, `venueMap.kind.${knownFeatureKind(zone.kind)}`);
	}

	// --- 화면 종류 ----------------------------------------------------------------------------------
	// 지도 전체 화면 — 화면을 덮는 겹침(position: fixed)으로 연다. 휴대폰(특히 iPhone)은 요소 전체 화면
	// API를 쓸 수 없어서 CSS로 한다. 전체 화면에서는 한 손가락으로도 지도를 움직인다.
	let fullscreen = $state(false);
	// 손가락 화면이면 지도 안내 문구를 "한 손가락은 스크롤, 두 손가락은 지도"로.
	let coarse = $state(false);
	let narrow = $state(false);
	let landscapePhone = $state(false);
	// 휴대폰이면 지도 앱처럼(그려진 지도가 있을 때만).
	let app = $derived(drawn && content !== null && (narrow || landscapePhone));
	// 범례: PC 전체 화면은 펼쳐 두고, 휴대폰은 '범례' 버튼으로 접어 둔다.
	let legendOpen = $state(false);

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
		};
		sync();
		untrack(() => (legendOpen = !narrow && !landscapePhone));
		pointer.addEventListener('change', sync);
		small.addEventListener('change', sync);
		landscape.addEventListener('change', sync);
		return () => {
			delete html.dataset.venueMap;
			pointer.removeEventListener('change', sync);
			small.removeEventListener('change', sync);
			landscape.removeEventListener('change', sync);
		};
	});

	// 전체 화면이나 앱처럼 보는 지도에서는 페이지가 스크롤하지 않는다.
	$effect(() => {
		if (!fullscreen && !app) return;
		const html = document.documentElement;
		const previous = { overflow: html.style.overflow, overscroll: html.style.overscrollBehavior };
		html.style.overflow = 'hidden';
		html.style.overscrollBehavior = 'none';
		window.scrollTo(0, 0);
		return () => {
			html.style.overflow = previous.overflow;
			html.style.overscrollBehavior = previous.overscroll;
		};
	});
	$effect(() => {
		if (!fullscreen) return;
		const onkeydown = (keyEvent: KeyboardEvent) => {
			if (keyEvent.key === 'Escape' && !selectedId && !selectedFeatureId) fullscreen = false;
		};
		window.addEventListener('keydown', onkeydown);
		return () => window.removeEventListener('keydown', onkeydown);
	});

	// 앱처럼 보는 세로 화면: 지도는 고정 헤더 바로 아래부터. 헤더 높이를 잰다(안전 영역 포함).
	let headerOffset = $state(0);
	$effect(() => {
		if (!app || landscapePhone) return;
		const header = document.querySelector<HTMLElement>('[data-site-header]');
		if (!header) return;
		const measure = () => (headerOffset = Math.round(header.getBoundingClientRect().bottom));
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(header);
		window.addEventListener('resize', measure);
		return () => {
			observer.disconnect();
			window.removeEventListener('resize', measure);
		};
	});

	// 시트·카드·칩 줄 크기(지도에서 가려지는 칸을 계산하는 데 쓴다).
	let sheetSnap = $state<SheetSnap>('peek');
	let sheetHeight = $state(0);
	let sidePanelWidth = $state(0);
	let chipsHeight = $state(0);
	let cardHeight = $state(0);
	let overlayChipsVisible = $derived((fullscreen || app) && showOverlayChips);
	let chipsTop = $derived(overlayChipsVisible && chipsHeight > 0 ? chipsHeight + 8 : 0);
	let fullscreenControlsStyle = $derived(
		narrow && showOverlayChips
			? `top: calc(env(safe-area-inset-top) + ${chipsTop + 8}px); right: max(0.75rem, env(safe-area-inset-right))`
			: ''
	);
	let fullscreenCardStyle = $derived(
		!narrow && showOverlayChips && chipsTop > 0
			? `top: calc(env(safe-area-inset-top) + ${chipsTop + 4}px)`
			: ''
	);
	let fullscreenLegendStyle = $derived(
		narrow && showOverlayChips ? `top: calc(env(safe-area-inset-top) + ${chipsTop + 8}px)` : ''
	);
	let insets = $derived.by<Insets>(() => {
		if (fullscreen) {
			return {
				...NO_INSETS,
				top: chipsTop,
				// 휴대폰 세로 전체 화면은 카드가 아래를 덮는다.
				bottom: narrow && cardOpen ? cardHeight + 12 : 0
			};
		}
		if (!app) return NO_INSETS;
		const card = cardOpen ? cardHeight + 12 : 0;
		if (landscapePhone) {
			return {
				top: chipsTop,
				right: 0,
				bottom: card,
				// 왼쪽 패널은 접혀 있어도 왼쪽 위를 차지한다 — 지도는 늘 그 오른쪽에 맞춘다.
				left: sidePanelWidth
			};
		}
		return { top: chipsTop, right: 0, bottom: sheetHeight + card, left: 0 };
	});
	// 시트를 끌어 올리면 부스 카드를 닫는다(시트와 카드가 겹치지 않게).
	$effect(() => {
		if (sheetSnap !== 'peek')
			untrack(() => {
				selectedId = null;
				selectedFeatureId = null;
			});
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
		dateChoice = null;
		hallKey = null;
		selectedFeatureId = null;
		sheetSnap = 'peek';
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
		sheetSnap = 'peek';
		focusRequest = { rect, seq: (focusRequest?.seq ?? 0) + 1 };
		resultsOpen = false;
		mode = 'map';
	}

	function choose(booth: VenueMapBooth) {
		// 다른 날 이름으로 찾은 부스면 그 날짜로 바꿔 찾은 동아리가 보이게.
		const other = searching ? otherDayMatch(booth, query, currentDate) : null;
		if (other) dateChoice = other.date;
		showFloorOf(booth);
		focusOn(shapeBounds(booth.shape));
		selectedId = booth.id;
		selectedFeatureId = null;
	}

	function chooseZone(zone: VenueMapFeature) {
		showFloorOf(zone);
		focusOn(shapeBounds(zone.shape));
		selectedId = null;
		// 설명이 있는 구역이면 정보 카드도 연다.
		selectedFeatureId = zone.description ? zone.id : null;
	}

	function oninput() {
		resultsOpen = true;
		if (app && sheetSnap === 'peek' && searching) sheetSnap = 'half';
	}

	// 엔터: 무대 이름이 검색어로 시작하면(예: "red") 무대, 아니면 첫 부스, 부스가 없으면 첫 무대·구역.
	function onsearchkeydown(keyEvent: KeyboardEvent) {
		if (keyEvent.key === 'Enter' && resultCount > 0) {
			keyEvent.preventDefault();
			const zone = zoneMatches[0];
			const zoneFirst = zone && normalizeText(zoneName(zone)).startsWith(normalizeText(query));
			if (zone && (zoneFirst || matches.length === 0)) chooseZone(zone);
			else choose(matches[0]);
			(keyEvent.currentTarget as HTMLInputElement).blur();
		} else if (keyEvent.key === 'Escape') {
			resultsOpen = false;
		}
	}

	function selectOnMap(id: string | null) {
		selectedId = id;
		selectedFeatureId = null;
		resultsOpen = false;
		if (id) sheetSnap = 'peek';
	}

	const MAX_RESULTS = 8;
	const segmentClass =
		'inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors sm:h-9 sm:flex-none';
	const chipClass =
		'inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm font-medium whitespace-nowrap transition-colors';
	const dayBadgeClass =
		'shrink-0 rounded-md bg-violet-100 px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-violet-700 tabular-nums dark:bg-violet-500/20 dark:text-violet-300';
	const chipOn =
		'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900';
	const chipOff =
		'border-zinc-900/[0.12] bg-white text-zinc-700 hover:bg-zinc-50 dark:border-white/[0.12] dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-white/[0.06]';
	const fullscreenFrame =
		'fixed inset-0 z-50 bg-zinc-100 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] dark:bg-zinc-950';
	// 전체 화면 범례: 휴대폰 세로는 왼쪽 위(카드가 아래), 넓은 화면은 왼쪽 아래(카드가 왼쪽 위)에서 위로 펼친다.
	// 안전 영역(노치·하단 바) 안쪽, 펼친 범례는 화면 폭 안에서 줄을 바꾼다.
	const fullscreenLegend =
		'top-[calc(env(safe-area-inset-top)+0.75rem)] left-[calc(env(safe-area-inset-left)+0.75rem)] max-w-[calc(100%-1.5rem-env(safe-area-inset-left)-env(safe-area-inset-right))] sm:top-auto sm:bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] sm:flex-col-reverse';
</script>

{#snippet searchBox(dropdown: boolean)}
	<!-- 검색: 맞는 부스는 지도에서 노랗게, 나머지는 흐리게. 결과를 고르면 그곳으로 옮긴다. -->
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
			{oninput}
			onfocus={() => (resultsOpen = true)}
			onkeydown={onsearchkeydown}
			placeholder={t(locale, 'venueMap.search.placeholder')}
			autocomplete="off"
			enterkeyhint="search"
			aria-describedby="booth-search-count"
			class="h-11 w-full rounded-xl border border-zinc-900/[0.1] bg-white pr-11 pl-9 text-base outline-none placeholder:text-zinc-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 sm:h-10 dark:border-white/[0.1] dark:bg-zinc-900 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none {app
				? 'h-10 bg-zinc-50 dark:bg-zinc-800/60'
				: ''}"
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
		{#if dropdown && searching && resultsOpen && mode === 'map'}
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
							{@const other = otherDayMatch(booth, query, currentDate)}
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
										>{other?.name ?? booth.name ?? t(locale, 'venueMap.booth.noName')}</span
									>
									{#if other}
										<span class={dayBadgeClass}>{dayLabel(locale, other.date)}</span>
									{:else if currentDate && absentIds.has(booth.id)}
										<span class="shrink-0 text-xs text-zinc-500 dark:text-zinc-400"
											>{tv(locale, 'venueMap.day.absent', {
												date: dayLabel(locale, currentDate)
											})}</span
										>
									{/if}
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
{/snippet}

{#snippet daySwitch(overlay: boolean)}
	<!-- 날짜 전환(날마다 다른 부스가 있는 배치도만). 배치도 위 칩 줄에서는 층 버튼, 그 밖에는 배치도/목록 전환과 같은 모양. -->
	<div
		role="group"
		aria-label={t(locale, 'venueMap.days.label')}
		class="flex gap-1 p-1 {overlay
			? 'shrink-0 rounded-full bg-white/95 shadow-sm backdrop-blur dark:bg-zinc-900/95'
			: 'rounded-xl bg-zinc-200/70 dark:bg-white/[0.06]'}"
	>
		{#each dates as date (date)}
			<button
				type="button"
				aria-pressed={currentDate === date}
				onclick={() => (dateChoice = date)}
				class={overlay
					? `inline-flex h-7 items-center rounded-full px-3 text-sm font-semibold whitespace-nowrap tabular-nums transition-colors ${
							currentDate === date
								? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900'
								: 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
						}`
					: `${segmentClass} whitespace-nowrap tabular-nums ${
							currentDate === date
								? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-50'
								: 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
						}`}
			>
				{dayLabel(locale, date)}
			</button>
		{/each}
	</div>
{/snippet}

{#snippet chipsRow(overlay: boolean)}
	<!-- 층 버튼(층이 둘 이상일 때)과 홀 바로 가기 칩(홀이 둘 이상일 때). 휴대폰에서는 옆으로 밀어 본다. -->
	<div
		class="flex [scrollbar-width:none] items-center gap-2 overflow-x-auto {overlay
			? 'px-3 py-2'
			: '-mx-4 px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:px-0'}"
	>
		{#if overlay && showDays}
			{@render daySwitch(true)}
		{/if}
		{#if floors.length > 1}
			<div
				role="group"
				aria-label={t(locale, 'venueMap.floors.label')}
				class="flex shrink-0 gap-1 rounded-full bg-zinc-200/70 p-1 dark:bg-white/[0.06] {overlay
					? 'bg-white/95 shadow-sm backdrop-blur dark:bg-zinc-900/95'
					: ''}"
			>
				{#each floors as floor (floor.key)}
					<button
						type="button"
						aria-pressed={currentFloor === floor.key}
						onclick={() => {
							floorChoice = floor.key;
							hallKey = null;
							selectedId = null;
							selectedFeatureId = null;
						}}
						class="inline-flex h-7 items-center rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors {currentFloor ===
						floor.key
							? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900'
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
					class="{chipClass} {hallKey === null ? chipOn : chipOff} {overlay
						? 'h-8.5 px-3 shadow-sm'
						: ''}"
				>
					{t(locale, 'venueMap.halls.all')}
				</button>
				{#each halls as hall (hall.key)}
					<button
						type="button"
						aria-pressed={hallKey === hall.key}
						onclick={() => (hallKey = hall.key)}
						class="{chipClass} {hallKey === hall.key ? chipOn : chipOff} {overlay
							? 'h-8.5 px-3 shadow-sm'
							: ''}"
					>
						{hall.label}
					</button>
				{/each}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet fullscreenChips()}
	{#if showOverlayChips}
		<!-- 전체 화면에서도 날짜·층·홀 버튼을 같은 모양으로 띄운다. 넓은 화면은 오른쪽 위 확대·닫기 버튼 자리를 비운다. -->
		<div
			data-map-ui
			class="pointer-events-none absolute top-[env(safe-area-inset-top)] right-[env(safe-area-inset-right)] left-[env(safe-area-inset-left)] sm:right-[calc(env(safe-area-inset-right)+3.25rem)] [&>*]:pointer-events-auto"
			bind:clientHeight={chipsHeight}
		>
			{@render chipsRow(true)}
		</div>
	{/if}
{/snippet}

{#snippet listContent()}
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
						{@const absent = absentIds.has(booth.id)}
						{@const other = searching ? otherDayMatch(booth, query, currentDate) : null}
						<li class="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
							<span class="w-14 shrink-0 font-semibold tabular-nums">{booth.number}</span>
							<!-- 이름 칸이 좁아지면(휴대폰, 버튼 두 개) 버튼이 다음 줄로 내려가게 최소 폭을 둔다. -->
							<span class="min-w-0 flex-1 basis-40">
								<span
									class="break-words {booth.name && !absent
										? ''
										: 'text-zinc-500 dark:text-zinc-400'}"
									>{booth.name ?? t(locale, 'venueMap.booth.noName')}</span
								>
								{#if byCategory && booth.area}
									<span class="ml-1.5 text-xs whitespace-nowrap text-zinc-500 dark:text-zinc-400"
										>{localizeHallName(locale, booth.area)}</span
									>
								{/if}
								{#if absent && currentDate}
									<span class="block text-xs text-zinc-600 dark:text-zinc-300"
										>{tv(locale, 'venueMap.day.absent', {
											date: dayLabel(locale, currentDate)
										})}</span
									>
								{/if}
								{#if other}
									<span class="mt-1 flex items-center gap-1.5">
										<span class={dayBadgeClass}>{dayLabel(locale, other.date)}</span>
										<span class="min-w-0 break-words">{other.name}</span>
									</span>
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
{/snippet}

{#snippet mapViewer(
	viewerInsets: Insets,
	controlsStyle: string,
	cardPlacement: string | undefined,
	cardStyle: string
)}
	<VenueMapViewer
		{locale}
		content={content!}
		features={floorFeatures}
		booths={floorDayBooths}
		{selectedId}
		{matchIds}
		{absentIds}
		{focusRequest}
		{fitRect}
		homeRect={floorRect}
		insets={viewerInsets}
		{controlsStyle}
		onreset={() => (hallKey = null)}
		onselect={selectOnMap}
		{tappableIds}
		{selectedFeatureId}
		onselectfeature={selectFeature}
		reference={referenceHalls}
		labels={floorLabels}
		cooperative={!fullscreen && !app}
		{fullscreen}
		onfullscreen={() => (fullscreen = !fullscreen)}
	>
		{#snippet overlay()}
			{#if selected}
				<BoothCard
					{locale}
					booth={selected}
					date={currentDate}
					{dates}
					bind:height={cardHeight}
					placement={cardPlacement}
					style={cardStyle}
					onclose={() => (selectedId = null)}
				/>
			{:else if selectedFeature && !(allFloors.length > 1 && isConnector(selectedFeature))}
				<FeatureCard
					{locale}
					feature={selectedFeature}
					bind:height={cardHeight}
					placement={cardPlacement}
					style={cardStyle}
					onclose={() => (selectedFeatureId = null)}
				/>
			{:else if selectedFeature}
				<ConnectorCard
					{locale}
					feature={selectedFeature}
					current={allFloors.find((floor) => floor.key === currentFloor) ?? null}
					{connected}
					available={availableFloors}
					ongo={goFloor}
					bind:height={cardHeight}
					placement={cardPlacement}
					style={cardStyle}
					onclose={() => (selectedFeatureId = null)}
				/>
			{/if}
		{/snippet}
	</VenueMapViewer>
{/snippet}

{#if app && map && content}
	<!-- 휴대폰: 지도 앱처럼. 세로는 고정 헤더 아래를 꽉 채우고, 가로는 화면 전체(헤더를 덮는다). -->
	<h1 class="sr-only">{t(locale, 'venueMap.title')} — {subtitle}</h1>
	<div
		class="fixed inset-x-0 bottom-0 bg-zinc-100 dark:bg-zinc-950 {fullscreen
			? 'z-50'
			: landscapePhone
				? 'top-0 z-30'
				: 'z-10'}"
		style={landscapePhone ? '' : `top: ${headerOffset}px`}
	>
		<div
			class={fullscreen ? fullscreenFrame : 'absolute inset-0'}
			role={fullscreen ? 'dialog' : undefined}
			aria-modal={fullscreen ? 'true' : undefined}
			aria-label={fullscreen ? t(locale, 'venueMap.title') : undefined}
		>
			{@render mapViewer(
				insets,
				fullscreen
					? fullscreenControlsStyle
					: `top: ${chipsTop + 8}px; right: max(0.75rem, env(safe-area-inset-right))`,
				fullscreen
					? undefined
					: landscapePhone
						? 'right-[max(0.75rem,env(safe-area-inset-right))] bottom-3 w-80'
						: 'inset-x-3',
				fullscreen ? fullscreenCardStyle : landscapePhone ? '' : `bottom: ${sheetHeight + 8}px`
			)}
			{#if fullscreen}
				{@render fullscreenChips()}
				<VenueMapLegendToggle
					{locale}
					features={floorFeatures}
					bind:open={legendOpen}
					class={fullscreenLegend}
					style={fullscreenLegendStyle}
				/>
			{:else}
				{#if showOverlayChips}
					<div
						class="pointer-events-none absolute top-0 right-0 [&>*]:pointer-events-auto"
						style="left: {landscapePhone ? sidePanelWidth : 0}px"
						bind:clientHeight={chipsHeight}
					>
						{@render chipsRow(true)}
					</div>
				{/if}
				<!-- 범례: 세로는 칩 줄 아래 왼쪽, 가로는 왼쪽 패널 오른쪽 아래(카드는 오른쪽 아래). -->
				<VenueMapLegendToggle
					{locale}
					features={floorFeatures}
					bind:open={legendOpen}
					class={landscapePhone ? 'bottom-3 flex-col-reverse' : ''}
					style={landscapePhone
						? sheetSnap === 'peek'
							? 'left: max(0.75rem, env(safe-area-inset-left)); max-width: calc(100% - 23rem)'
							: `left: ${sidePanelWidth + 4}px; max-width: calc(100% - ${sidePanelWidth + 360}px)`
						: `top: ${chipsTop + 8}px; left: 0.75rem; max-width: calc(100% - 1.5rem)`}
				/>
			{/if}
		</div>
		{#if !fullscreen}
			<VenueMapSheet
				{locale}
				layout={landscapePhone ? 'side' : 'bottom'}
				bind:snap={sheetSnap}
				bind:visibleHeight={sheetHeight}
				bind:panelWidth={sidePanelWidth}
			>
				{#snippet header()}
					<div class="flex items-center gap-2">
						<a
							href={eventHref}
							aria-label={t(locale, 'venueMap.backToEvent')}
							title={t(locale, 'venueMap.backToEvent')}
							class="flex size-10 shrink-0 items-center justify-center rounded-xl text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/[0.08]"
						>
							<ArrowLeft class="size-5" aria-hidden="true" />
						</a>
						{@render searchBox(false)}
					</div>
					<!-- '공식 배치도 기준 · 비공식'과 출처는 접혀 있어도 늘 보인다. -->
					<div class="mt-2">
						<VenueMapSource {locale} layout={map.layout} compact />
					</div>
				{/snippet}
				<div class="space-y-4">
					{#if !searching}
						<div class="space-y-1">
							<p class="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{subtitle}</p>
							<p class="text-xs text-zinc-500 dark:text-zinc-400">
								{t(locale, 'venueMap.unofficialHint')}
							</p>
						</div>
						{#if map.status !== 'READY'}
							<VenueMapStatusNotice {locale} {map} />
						{/if}
					{:else}
						<p class="text-xs text-zinc-500 dark:text-zinc-400" aria-hidden="true">
							{resultCount > 0
								? tv(locale, 'venueMap.search.results', { n: resultCount })
								: t(locale, 'venueMap.search.none')}
						</p>
					{/if}
					{#if showDays}
						{@render daySwitch(false)}
					{/if}
					{@render listContent()}
					<p class="text-xs text-zinc-500 dark:text-zinc-400">
						{tv(locale, 'venueMap.boothCount', { n: booths.length })} · {t(
							locale,
							'venueMap.offlineHint'
						)}
					</p>
				</div>
			</VenueMapSheet>
		{/if}
	</div>
{:else}
	<article class="space-y-4">
		<div class="-mt-3 flex">
			<a
				href={eventHref}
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
					{@render searchBox(true)}

					{#if showDays}
						{@render daySwitch(false)}
					{/if}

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
					{#if showChips}
						{@render chipsRow(false)}
					{/if}
					<!-- 전체 화면이면 화면을 덮는다. 지도 칸은 따로 쌓아(isolate) 고정 헤더 아래로 지나가게. -->
					<div
						class={fullscreen
							? fullscreenFrame
							: 'relative isolate -mx-4 h-[68dvh] min-h-80 scroll-mt-2 overflow-hidden border-y border-zinc-900/[0.08] sm:mx-0 sm:h-[72dvh] sm:max-h-[56rem] sm:rounded-2xl sm:border dark:border-white/[0.08]'}
						role={fullscreen ? 'dialog' : undefined}
						aria-modal={fullscreen ? 'true' : undefined}
						aria-label={fullscreen ? t(locale, 'venueMap.title') : undefined}
					>
						{@render mapViewer(
							insets,
							fullscreen ? fullscreenControlsStyle : '',
							undefined,
							fullscreen ? fullscreenCardStyle : ''
						)}
						{#if fullscreen}
							{@render fullscreenChips()}
							<VenueMapLegendToggle
								{locale}
								features={floorFeatures}
								bind:open={legendOpen}
								class={fullscreenLegend}
								style={fullscreenLegendStyle}
							/>
						{/if}
					</div>
					<VenueMapLegend {locale} features={floorFeatures} />
					<p class="text-xs text-zinc-500 dark:text-zinc-400">
						{t(locale, coarse ? 'venueMap.mapHintTouch' : 'venueMap.mapHint')} ·
						{tv(locale, 'venueMap.boothCount', { n: booths.length })}
					</p>
				{:else}
					{@render listContent()}
				{/if}
				<p class="text-xs text-zinc-500 dark:text-zinc-400">{t(locale, 'venueMap.offlineHint')}</p>
			{/if}
		{/if}
	</article>
{/if}

<!-- 개발 서버 전용: 배치도 에디터 미리보기(?mapPreview=) 표시. 운영 빌드에서는 빠진다. -->
{#if import.meta.env.DEV && data.mapPreview}
	<MapPreviewBadge info={data.mapPreview} />
{/if}
