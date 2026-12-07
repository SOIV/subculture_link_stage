<script lang="ts">
	import { page } from '$app/state';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Link from '@lucide/svelte/icons/link';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Mic from '@lucide/svelte/icons/mic';
	import Tag from '@lucide/svelte/icons/tag';
	import Ticket from '@lucide/svelte/icons/ticket';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import {
		audienceLabel,
		formatPrices,
		formatSchedule,
		scheduleQualifier,
		scheduleStatusLabel,
		scheduleTypeLabel,
		statusLabel,
		urlTypeLabel
	} from '$lib/format';
	import { localeHref, t } from '$lib/i18n';
	import { venueMapLinks } from '$lib/map';
	import { organizerRoleLabel } from '$lib/organizers';
	import { eventJsonLd, jsonLdScript } from '$lib/seo';
	import { accentColor } from '$lib/theme';
	import { needsTranslationReview } from '$lib/translation';
	import { safeExternalUrl } from '$lib/url';
	import CountryBadge from '$lib/components/CountryBadge.svelte';
	import VenueMapSection from '$lib/components/venue-map/VenueMapSection.svelte';
	import MapPreviewBadge from '$lib/components/venue-map/MapPreviewBadge.svelte';
	import { hasDrawnMap, VENUE_MAP_STATUSES } from '$lib/venue-map/types';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let locale = $derived(data.locale);
	let event = $derived(data.event);
	let jsonLd = $derived.by(() => {
		const data = eventJsonLd(event, page.url.origin + localeHref(locale, `/events/${event.slug}`));
		return data ? jsonLdScript(data) : null;
	});
	// 공식 표기가 없는 언어라 이 화면이 직접 옮긴 제목/설명·시리즈 이름 — 번역 검수 전이라는 표시.
	// 상단 안내문은 둘 중 하나라도 해당하면 보인다. 장소 이름은 표시하지 않는다(2026-12-01 결정 —
	// API의 venue.translation은 하위 호환을 위해 그대로 오지만 화면에서는 쓰지 않는다).
	let needsReview = $derived(
		needsTranslationReview(event.translation, locale) ||
			needsTranslationReview(event.eventSeries?.translation, locale)
	);
	// 시리즈 단위로 같은 색이 나오게 한다(목록 카드와 동일한 기준) — 단독 행사는 자기 slug로 대신한다.
	let accent = $derived(accentColor(event.eventSeries?.slug ?? event.slug));
	// API가 정렬을 보장하지 않으므로(§public-events.ts) 화면에서 시간순으로 정렬한다. 같은 시각이면 국내 →
	// 해외 → 대상 없음(전체) 순이다(같은 시각에 열리는 판매처별 일정이 있을 때 순서가 흔들리지 않게).
	const audienceRank = { DOMESTIC: 0, OVERSEAS: 1 } as const;
	let sortedSchedules = $derived(
		[...event.schedules].sort(
			(a, b) =>
				(a.startsAt ?? '').localeCompare(b.startsAt ?? '') ||
				(a.audience ? audienceRank[a.audience] : 2) - (b.audience ? audienceRank[b.audience] : 2)
		)
	);
	// 예매처는 국내 → 해외 순으로 묶어 보여준다. 대상이 늘면 이 배열에 추가한다.
	const audienceOrder = ['DOMESTIC', 'OVERSEAS'] as const;
	let channelGroups = $derived(
		audienceOrder
			.map((audience) => ({
				audience,
				channels: event.ticket.channels.filter((channel) => channel.audience === audience)
			}))
			.filter((group) => group.channels.length > 0)
	);
	let hasTicketInfo = $derived(event.ticket.types.length > 0 || event.ticket.channels.length > 0);
	let mapLinks = $derived(venueMapLinks(event.venue, event.countryCode));
	// 행사장 지도 요약. 지도가 없거나(null) 이 칸이 생기기 전 API(undefined), 모르는 상태 값이면 칸을 숨긴다.
	let venueMapStatus = $derived(
		event.venueMap && VENUE_MAP_STATUSES.includes(event.venueMap.status)
			? event.venueMap.status
			: null
	);
	// 그려진 지도(READY·UPDATING)가 있을 때만 장소·주최와 배치도 미리보기를 넓은 화면에서 두 칸으로 놓는다.
	// 지도가 없거나 아직 그리는 중이면 예전 모습 그대로(장소·주최 두 칸, 지도 칸은 그 아래 한 줄).
	let mapBeside = $derived(hasDrawnMap(venueMapStatus));
	// API에서 온 외부 주소는 http(s)일 때만 링크로 만든다($lib/url.ts).
	let links = $derived(
		event.urls.flatMap((link) => {
			const href = safeExternalUrl(link.url);
			return href ? [{ ...link, href }] : [];
		})
	);
	let officialHref = $derived(safeExternalUrl(event.officialUrl));

	const linkButtonClass =
		'inline-flex h-11 items-center rounded-lg border border-zinc-900/[0.08] bg-white px-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:h-9 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]';
	const infoCardClass =
		'rounded-2xl border border-zinc-900/[0.08] bg-white p-5 dark:border-white/[0.08] dark:bg-zinc-900';
	const sectionHeadingClass =
		'mb-3 flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400';
</script>

<svelte:head>
	{#if jsonLd}
		<!-- jsonLdScript가 `<`를 이스케이프하므로 데이터가 </script>로 빠져나갈 수 없다. -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html jsonLd}
	{/if}
</svelte:head>

{#snippet venueCard()}
	<section class={infoCardClass}>
		<h2 class={sectionHeadingClass}>
			<MapPin class="size-4" aria-hidden="true" />{t(locale, 'detail.venue')}
		</h2>
		{#if event.venue}
			<p class="font-medium">{event.venue.name}</p>
			{#if event.venue.address}
				<p class="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{event.venue.address}</p>
			{/if}
			{#if mapLinks.length === 1}
				<a
					href={mapLinks[0].href}
					target="_blank"
					rel="noreferrer"
					class="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-violet-700 transition-colors hover:text-violet-900 sm:mt-2 sm:min-h-0 dark:text-violet-400 dark:hover:text-violet-300"
				>
					{t(locale, 'detail.map')}
				</a>
			{:else if mapLinks.length > 1}
				<div class="mt-3 flex flex-wrap items-center gap-2">
					<span class="text-xs text-zinc-500 dark:text-zinc-400">{t(locale, 'detail.map')}</span>
					{#each mapLinks as link (link.provider)}
						<a
							href={link.href}
							target="_blank"
							rel="noreferrer"
							class="inline-flex h-10 items-center rounded-lg border border-zinc-900/[0.08] bg-white px-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:h-8 sm:px-2.5 sm:text-xs dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]"
						>
							{t(locale, `map.${link.provider}`)}
						</a>
					{/each}
				</div>
			{/if}
		{:else}
			<p class="text-sm text-zinc-500 dark:text-zinc-400">{t(locale, 'card.venueUnknown')}</p>
		{/if}
	</section>
{/snippet}

{#snippet organizersCard(extraClass = '')}
	<section class="{infoCardClass} {extraClass}">
		<h2 class={sectionHeadingClass}>
			<Mic class="size-4" aria-hidden="true" />{t(locale, 'detail.organizers')}
		</h2>
		{#if event.organizers.length > 0}
			<ul class="space-y-1 text-sm">
				{#each event.organizers as organizer (organizer.id)}
					<li>
						<span class="font-medium">{organizer.name}</span>
						<span class="text-zinc-400">· {organizerRoleLabel(locale, organizer.role)}</span>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="text-sm text-zinc-500 dark:text-zinc-400">—</p>
		{/if}
	</section>
{/snippet}

<article class="space-y-8">
	<!-- 누르는 영역은 위아래로 넓히되(py-3) 음수 여백으로 줄 간격은 그대로 둔다. -->
	<div class="-mt-3 flex">
		<a
			href={localeHref(locale, '/events')}
			class="-mb-3 inline-flex items-center gap-1 py-3 text-sm font-medium text-zinc-600 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
		>
			<ArrowLeft class="size-4" aria-hidden="true" />
			{t(locale, 'detail.backToList')}
		</a>
	</div>

	<!-- 시리즈 색은 목록 카드처럼 맨 위 얇은 띠에만 쓴다. -->
	<header
		style:--accent={accent}
		class="overflow-hidden rounded-2xl border border-zinc-900/[0.08] bg-white dark:border-white/[0.08] dark:bg-zinc-900"
	>
		<div class="h-1 w-full bg-[var(--accent)]"></div>
		<div class="space-y-3 p-5 sm:p-8">
			<div class="flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-300">
				<!-- 연혁에서 끝난·취소 회차도 열리므로(2026-11-26 API) 취소·연기는 색으로 구분한다. -->
				<span
					class="rounded-md px-2 py-1 {event.status === 'CANCELLED'
						? 'bg-rose-100 font-medium text-rose-800 dark:bg-rose-500/15 dark:text-rose-300'
						: event.status === 'POSTPONED'
							? 'bg-amber-100 font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
							: 'bg-zinc-100 dark:bg-white/[0.08]'}">{statusLabel(locale, event.status)}</span
				>
				<span class="rounded-md bg-zinc-100 px-2 py-1 dark:bg-white/[0.08]">
					<CountryBadge {locale} countryCode={event.countryCode} isOnline={event.isOnline} />
				</span>
				{#if event.eventSeries}
					<!-- 시리즈 상세(연혁)로 가는 링크. 칩은 작지만 누르는 영역은 위아래로 넓혀 40px을 맞춘다(after). -->
					<a
						href={localeHref(locale, `/series/${event.eventSeries.slug}`)}
						class="relative inline-flex items-center gap-0.5 rounded-md bg-zinc-100 px-2 py-1 transition-colors after:absolute after:inset-x-0 after:-inset-y-2 hover:bg-zinc-200 hover:text-zinc-900 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] dark:hover:text-zinc-50"
					>
						<!-- 새 API는 요청 언어의 시리즈 이름을 행사 응답에 함께 준다. 이전 응답이면 시리즈 목록에서 찾는다. -->
						{t(locale, 'detail.series')} · {event.eventSeries.title ??
							data.seriesTitles.get(event.eventSeries.slug) ??
							event.eventSeries.slug}
						<ChevronRight class="size-3.5" aria-hidden="true" />
					</a>
				{/if}
			</div>
			<h1
				class="font-display text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50"
			>
				{event.title ?? event.slug}
			</h1>
			{#if event.summary}
				<p class="max-w-3xl text-lg text-zinc-600 dark:text-zinc-300">{event.summary}</p>
			{/if}
			{#if event.status === 'CANCELLED' || event.status === 'ENDED'}
				<!-- 취소·종료 회차는 아래 일정·티켓 정보가 더는 쓸모없다는 것을 먼저 알린다. -->
				<p
					class="flex items-center gap-1.5 text-sm font-medium {event.status === 'CANCELLED'
						? 'text-rose-700 dark:text-rose-400'
						: 'text-zinc-600 dark:text-zinc-400'}"
				>
					<TriangleAlert class="size-4 shrink-0" aria-hidden="true" />
					{t(
						locale,
						event.status === 'CANCELLED' ? 'detail.cancelledNotice' : 'detail.endedNotice'
					)}
				</p>
			{/if}
			{#if needsReview}
				<p class="flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
					<TriangleAlert class="size-3.5 shrink-0" aria-hidden="true" />
					{t(locale, 'detail.translationNotice')}
				</p>
			{/if}
		</div>
	</header>

	<p class="max-w-3xl leading-relaxed whitespace-pre-line text-zinc-700 dark:text-zinc-300">
		{event.description ?? t(locale, 'detail.noDescription')}
	</p>

	{#if mapBeside && venueMapStatus}
		<!-- 넓은 화면: 왼쪽에 장소·주최(제목·설명과 같은 읽는 순서), 오른쪽에 배치도 미리보기, 가로 1:1.
		     높이는 왼쪽 열이 정한다(오너 피드백 2026-12-05) — 장소는 내용만큼, 주최는 최소 높이(md:min-h-48)에
		     내용이 많으면 늘어나고, 오른쪽 카드 아래 선은 왼쪽 열 아래 선과 맞으며 미리보기 그림이 그 높이를 채운다.
		     좁은 화면: 장소·주최 → 배치도 순으로 쌓인다. 장소 바로 옆·아래 — 행사장에서 부스를 찾는 사람이 가장 먼저 찾는 곳. -->
		<div class="grid gap-4 md:grid-cols-2">
			<div class="grid content-start gap-4 sm:grid-cols-2 md:grid-cols-1">
				{@render venueCard()}
				{@render organizersCard('md:min-h-48')}
			</div>
			<VenueMapSection
				{locale}
				slug={event.slug}
				status={venueMapStatus}
				previewMap={import.meta.env.DEV ? data.mapPreview?.map : null}
			/>
		</div>
	{:else}
		<div class="grid gap-4 sm:grid-cols-2">
			{@render venueCard()}
			{@render organizersCard()}
		</div>

		{#if venueMapStatus}
			<!-- 장소 바로 아래 — 행사장에서 부스를 찾는 사람이 가장 먼저 찾는 곳. -->
			<VenueMapSection
				{locale}
				slug={event.slug}
				status={venueMapStatus}
				previewMap={import.meta.env.DEV ? data.mapPreview?.map : null}
			/>
		{/if}
	{/if}

	<section class={infoCardClass}>
		<h2 class={sectionHeadingClass}>
			<CalendarDays class="size-4" aria-hidden="true" />{t(locale, 'detail.schedule')}
		</h2>
		<ul class="divide-y divide-zinc-900/[0.06] dark:divide-white/[0.06]">
			{#each sortedSchedules as schedule, index (index)}
				{@const qualifier = scheduleQualifier(locale, schedule)}
				{@const statusText = scheduleStatusLabel(locale, schedule.status)}
				<!-- 끝났거나 취소된 일정은 흐리게 하고 상태를 붙인다(진행 중인 판매가 눈에 먼저 띄도록). -->
				<li
					class="flex flex-wrap items-center justify-between gap-2 py-3 text-sm {statusText &&
					schedule.status !== 'POSTPONED'
						? 'opacity-55'
						: ''}"
				>
					<span class="min-w-0">
						<span class="flex flex-wrap items-center gap-1.5 font-medium"
							>{scheduleTypeLabel(locale, schedule.type)}
							{#if statusText}
								<span
									class="rounded-md bg-zinc-100 px-1.5 py-0.5 text-xs font-normal text-zinc-600 dark:bg-white/[0.08] dark:text-zinc-300"
									>{statusText}</span
								>
							{/if}
						</span>
						{#if qualifier}
							<span class="block text-xs text-zinc-500 dark:text-zinc-400">{qualifier}</span>
						{/if}
					</span>
					<span class="text-zinc-600 tabular-nums dark:text-zinc-400"
						>{formatSchedule(locale, schedule)}</span
					>
				</li>
			{/each}
		</ul>
		<!-- 일정·가격을 보는 순간 함께 보이도록 일정 카드 맨 아래에 작게 둔다. -->
		<p class="mt-3 text-xs text-zinc-500 dark:text-zinc-400">{t(locale, 'detail.changeNotice')}</p>
	</section>

	{#if hasTicketInfo}
		<section class={infoCardClass}>
			<h2 class={sectionHeadingClass}>
				<Ticket class="size-4" aria-hidden="true" />{t(locale, 'detail.ticket')}
			</h2>

			{#if event.ticket.types.length > 0}
				<h3 class="mb-1 text-xs text-zinc-500 dark:text-zinc-400">
					{t(locale, 'ticket.types')}
				</h3>
				<ul class="divide-y divide-zinc-900/[0.06] dark:divide-white/[0.06]">
					{#each event.ticket.types as ticketType (ticketType.id)}
						<li
							class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5 text-sm"
						>
							<span class="min-w-0">
								<span class="block font-medium">{ticketType.name}</span>
								{#if ticketType.note}
									<span class="block text-xs text-zinc-500 dark:text-zinc-400"
										>{ticketType.note}</span
									>
								{/if}
							</span>
							<span class="font-medium tabular-nums">
								{formatPrices(locale, ticketType.prices) ?? t(locale, 'ticket.priceTbd')}
							</span>
						</li>
					{/each}
				</ul>
			{/if}

			{#each channelGroups as group (group.audience)}
				<h3 class="mt-4 mb-2 text-xs text-zinc-500 dark:text-zinc-400">
					{t(locale, 'ticket.channels')} · {audienceLabel(locale, group.audience)}
				</h3>
				<ul class="flex flex-wrap gap-x-3 gap-y-2">
					{#each group.channels as channel (channel.id)}
						{@const channelHref = safeExternalUrl(channel.url)}
						<li class="text-sm">
							{#if channelHref}
								<a href={channelHref} target="_blank" rel="noreferrer" class={linkButtonClass}>
									{channel.name}
								</a>
							{:else}
								<span
									class="inline-flex h-11 items-center rounded-lg border border-dashed border-zinc-900/[0.12] px-3 text-sm text-zinc-600 sm:h-9 dark:border-white/[0.12] dark:text-zinc-300"
								>
									{channel.name}
								</span>
							{/if}
							{#if channel.note}
								<span class="mt-0.5 block px-1 text-xs text-zinc-500 dark:text-zinc-400"
									>{channel.note}</span
								>
							{/if}
						</li>
					{/each}
				</ul>
			{/each}
		</section>
	{/if}

	{#if event.tags.length > 0}
		<section>
			<h2 class={sectionHeadingClass}>
				<Tag class="size-4" aria-hidden="true" />{t(locale, 'detail.tags')}
			</h2>
			<div class="flex flex-wrap gap-2">
				{#each event.tags as slug (slug)}
					<span
						class="rounded-md bg-zinc-100 px-2 py-1 text-xs text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-200"
					>
						{data.tagNames.get(slug) ?? slug}
					</span>
				{/each}
			</div>
		</section>
	{/if}

	<section>
		<h2 class={sectionHeadingClass}>
			<Link class="size-4" aria-hidden="true" />{t(locale, 'detail.links')}
		</h2>
		<div class="flex flex-wrap gap-2">
			{#if links.length > 0}
				{#each links as link (link.href)}
					<a href={link.href} target="_blank" rel="noreferrer" class={linkButtonClass}>
						{link.label ?? urlTypeLabel(locale, link.type)}
					</a>
				{/each}
			{:else if officialHref}
				<a href={officialHref} target="_blank" rel="noreferrer" class={linkButtonClass}>
					{urlTypeLabel(locale, 'OFFICIAL_SITE')}
				</a>
			{:else}
				<p class="text-sm text-zinc-500 dark:text-zinc-400">—</p>
			{/if}
		</div>
	</section>
</article>

<!-- 개발 서버 전용: 배치도 에디터 미리보기(?mapPreview=) 표시. 운영 빌드에서는 빠진다. -->
{#if import.meta.env.DEV && data.mapPreview}
	<MapPreviewBadge info={data.mapPreview} />
{/if}
