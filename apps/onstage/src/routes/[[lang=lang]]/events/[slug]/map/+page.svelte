<script lang="ts">
	// 행사장 지도(2D) — 공식 배치도를 밑그림으로 SCLS가 그린 비공식 지도. 상태별 안내, 부스 번호·이름 검색,
	// 지도(이동·확대, 부스를 누르면 카드)와 같은 내용의 목록 보기(화면 읽기 프로그램·키보드용 대체 보기).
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
	import { contentBounds } from '$lib/venue-map/geometry';
	import { groupBoothsByArea, searchBooths } from '$lib/venue-map/search';
	import { hasDrawnMap, knownFeatureKind, type VenueMapBooth } from '$lib/venue-map/types';
	import BoothCard from '$lib/components/venue-map/BoothCard.svelte';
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

	let mode = $state<'map' | 'list'>('map');
	let query = $state('');
	let selectedId = $state<string | null>(null);
	let focusRequest = $state<{ id: string; seq: number } | null>(null);
	let resultsOpen = $state(false);

	let matches = $derived(searchBooths(booths, query));
	let searching = $derived(query.trim() !== '');
	let matchIds = $derived(searching ? new Set(matches.map((booth) => booth.id)) : null);
	let selected = $derived(booths.find((booth) => booth.id === selectedId) ?? null);
	let groups = $derived(groupBoothsByArea(searching ? matches : booths));
	// 목록 보기의 시설: 이름이 있거나 종류로 부를 수 있는 것만(벽·기둥·이름 없는 홀·구역은 뺀다).
	let facilities = $derived(
		(map?.features ?? []).flatMap((feature) => {
			const kind = knownFeatureKind(feature.kind);
			if (kind === 'WALL' || kind === 'PILLAR') return [];
			if (!feature.label && (kind === 'HALL' || kind === 'AREA' || kind === 'OTHER')) return [];
			return [{ id: feature.id, kind, label: feature.label }];
		})
	);

	// 다른 회차 지도로 옮겨 가면 고른 부스·검색어를 비운다.
	let lastSlug = '';
	$effect.pre(() => {
		if (event.slug === lastSlug) return;
		lastSlug = event.slug;
		selectedId = null;
		focusRequest = null;
		query = '';
		mode = 'map';
	});

	function choose(booth: VenueMapBooth) {
		selectedId = booth.id;
		focusRequest = { id: booth.id, seq: (focusRequest?.seq ?? 0) + 1 };
		resultsOpen = false;
		mode = 'map';
	}

	function onsearchkeydown(keyEvent: KeyboardEvent) {
		if (keyEvent.key === 'Enter' && matches.length > 0) {
			keyEvent.preventDefault();
			choose(matches[0]);
		} else if (keyEvent.key === 'Escape') {
			resultsOpen = false;
		}
	}

	const MAX_RESULTS = 8;
	const segmentClass =
		'inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium transition-colors sm:h-9 sm:flex-none';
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
				<!-- 검색: 맞는 부스는 지도에서 노랗게, 나머지는 흐리게. 결과를 고르면 그 부스로 옮겨 카드를 연다. -->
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
						class="h-11 w-full rounded-xl border border-zinc-900/[0.1] bg-white pr-11 pl-9 text-base outline-none placeholder:text-zinc-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 sm:h-10 dark:border-white/[0.1] dark:bg-zinc-900"
					/>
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
							{matches.length > 0
								? tv(locale, 'venueMap.search.results', { n: matches.length })
								: t(locale, 'venueMap.search.none')}
						{/if}
					</p>
					{#if searching && resultsOpen && mode === 'map'}
						<div
							class="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-zinc-900/[0.08] bg-white shadow-lg dark:border-white/[0.1] dark:bg-zinc-900"
						>
							<p class="px-3 pt-2 pb-1 text-xs text-zinc-500 dark:text-zinc-400">
								{matches.length > 0
									? tv(locale, 'venueMap.search.results', { n: matches.length })
									: t(locale, 'venueMap.search.none')}
							</p>
							{#if matches.length > 0}
								<ul class="max-h-72 overflow-y-auto pb-1">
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
												{#if booth.area}
													<span class="shrink-0 text-xs text-zinc-500 dark:text-zinc-400"
														>{booth.area}</span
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
				<div
					class="-mx-4 h-[68dvh] min-h-80 overflow-hidden border-y border-zinc-900/[0.08] sm:mx-0 sm:h-[72dvh] sm:max-h-[56rem] sm:rounded-2xl sm:border dark:border-white/[0.08]"
				>
					<VenueMapViewer
						{locale}
						{content}
						features={map.features}
						{booths}
						{selectedId}
						{matchIds}
						{focusRequest}
						onselect={(id) => {
							selectedId = id;
							resultsOpen = false;
						}}
					>
						{#snippet overlay()}
							{#if selected}
								<BoothCard {locale} booth={selected} onclose={() => (selectedId = null)} />
							{/if}
						{/snippet}
					</VenueMapViewer>
				</div>
				<p class="text-xs text-zinc-500 dark:text-zinc-400">
					{t(locale, 'venueMap.mapHint')} · {tv(locale, 'venueMap.boothCount', {
						n: booths.length
					})}
				</p>
			{:else}
				<div class="space-y-6">
					{#if booths.length === 0}
						<p class="text-sm text-zinc-500 dark:text-zinc-400">{t(locale, 'venueMap.empty')}</p>
					{:else if searching && matches.length === 0}
						<p class="text-sm text-zinc-500 dark:text-zinc-400">
							{t(locale, 'venueMap.search.none')}
						</p>
					{/if}
					{#each groups as group (group.area)}
						<section>
							<h2 class="mb-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
								{group.area ?? t(locale, 'venueMap.noArea')}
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
										<span
											class="min-w-0 flex-1 break-words {booth.name
												? ''
												: 'text-zinc-500 dark:text-zinc-400'}"
											>{booth.name ?? t(locale, 'venueMap.booth.noName')}</span
										>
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
					{#if facilities.length > 0 && !searching}
						<section>
							<h2 class="mb-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
								{t(locale, 'venueMap.facilities')}
							</h2>
							<ul
								class="divide-y divide-zinc-900/[0.06] rounded-2xl border border-zinc-900/[0.08] bg-white dark:divide-white/[0.06] dark:border-white/[0.08] dark:bg-zinc-900"
							>
								{#each facilities as facility (facility.id)}
									<li class="flex items-center gap-3 px-4 py-2.5 text-sm">
										<span class="w-24 shrink-0 text-xs text-zinc-500 dark:text-zinc-400"
											>{t(locale, `venueMap.kind.${facility.kind}`)}</span
										>
										<span>{facility.label ?? t(locale, `venueMap.kind.${facility.kind}`)}</span>
									</li>
								{/each}
							</ul>
						</section>
					{/if}
				</div>
			{/if}
			<p class="text-xs text-zinc-500 dark:text-zinc-400">{t(locale, 'venueMap.offlineHint')}</p>
		{/if}
	{/if}
</article>
