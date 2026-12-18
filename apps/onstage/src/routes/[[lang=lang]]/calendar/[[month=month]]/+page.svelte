<script lang="ts">
	import { tick } from 'svelte';
	import { page } from '$app/state';
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import EventCard from '$lib/components/EventCard.svelte';
	import EventFormatFilter from '$lib/components/EventFormatFilter.svelte';
	import EventViewSwitch from '$lib/components/EventViewSwitch.svelte';
	import FilterBar from '$lib/components/FilterBar.svelte';
	import {
		addMonths,
		calendarEvents,
		dayToKey,
		eventDayRange,
		eventsInMonth,
		eventsOnDay,
		firstDayOf,
		formatDayLabel,
		formatMonthTitle,
		lastDayOfMonth,
		layoutWeek,
		MAX_LANES,
		monthKey,
		monthOf,
		monthWeeks,
		parseMonth,
		todayNumber,
		weekdayNames,
		type CalendarEvent,
		type Month
	} from '$lib/calendar';
	import { now } from '$lib/clock.svelte';
	import { tagGroupLabel } from '$lib/format';
	import { localeHref, t, tv } from '$lib/i18n';
	import { buildTagIndex, EVENT_FORMAT_GROUP, formatChips, hasTag } from '$lib/tags';
	import { accentColor } from '$lib/theme';
	import { needsTranslationReview } from '$lib/translation';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let locale = $derived(data.locale);
	let tagIndex = $derived(buildTagIndex(data.tagGroups.items));

	// 보는 달은 경로(/calendar/2026-12)에서, 없으면 이번 달(서울 시간 기준, $lib/calendar.ts). 달을 넘겨도
	// load는 다시 돌지 않고 받은 목록을 그 달 칸에 다시 놓기만 한다(+page.ts).
	let today = $derived(todayNumber(now()));
	let month = $derived(parseMonth(page.params.month) ?? monthOf(now()));
	let currentMonthKey = $derived(monthKey(month));
	let monthFirst = $derived(firstDayOf(month));
	let monthLast = $derived(lastDayOfMonth(month));

	// 행사 형식은 목록 화면처럼 API가 아니라 여기서 거르고(+page.ts 참고), 칩의 행사 수는 형식을 뺀 나머지
	// 조건에 맞는 행사 중 이 달에 열리는 것으로 센다. 끝난 행사도 그대로 보여준다 — 지난 날짜 칸이 비어
	// 보이면 안 되고, 지난 달로 넘겨 보는 것이 달력의 쓰임이다(목록의 "종료된 행사 보기"는 달력에 없다).
	let all = $derived(calendarEvents(data.events.items));
	let formatGroup = $derived(
		data.tagGroups.items.find((group) => group.slug === EVENT_FORMAT_GROUP)
	);
	let format = $derived(data.filters.groups[EVENT_FORMAT_GROUP] ?? '');
	let monthAll = $derived(eventsInMonth(all, month));
	let chips = $derived(
		formatGroup
			? formatChips(
					formatGroup,
					tagIndex,
					monthAll.map((item) => item.event),
					format
				)
			: null
	);
	let items = $derived(
		format ? all.filter((item) => hasTag(item.event.tags, tagIndex, format)) : all
	);
	let monthItems = $derived(eventsInMonth(items, month));
	// 시작 날짜가 없는 행사는 칸에 놓을 수 없다. 몇 개인지만 아래에 알린다.
	let undatedCount = $derived(
		data.events.items.filter(
			(event) => !eventDayRange(event) && (!format || hasTag(event.tags, tagIndex, format))
		).length
	);

	let weeks = $derived(
		monthWeeks(month).map((start) => ({ start, layout: layoutWeek(items, start) }))
	);
	let weekdays = $derived(weekdayNames(locale));

	// 누른 날짜. 달을 넘기면 풀린다(그 달의 전체 목록으로 돌아간다). 앞뒤 달 칸의 날짜를 눌러도 그 날을 보여준다.
	let selected = $state<{ month: string; day: number } | null>(null);
	let selectedDay = $derived(selected?.month === currentMonthKey ? selected.day : null);
	let listed = $derived(selectedDay === null ? monthItems : eventsOnDay(items, selectedDay));
	let listHeading: HTMLElement | undefined = $state();

	async function select(day: number) {
		selected = selectedDay === day ? null : { month: currentMonthKey, day };
		// 넓은 화면(lg)은 목록이 달력 옆에 있다. 그보다 좁으면 목록이 달력 아래라, 화면 밖에 있을 때만 그 자리로
		// 내려 준다(보이고 있으면 그대로 두어 다른 날짜를 이어서 누를 수 있게).
		await tick();
		if (!listHeading || window.matchMedia('(min-width: 64rem)').matches) return;
		if (listHeading.getBoundingClientRect().top > window.innerHeight - 96) {
			const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			listHeading.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
		}
	}

	// 달 이동은 지금 조건(?q=…)을 그대로 둔 링크다. 오늘(이번 달)은 달 없는 주소(/calendar)다.
	function monthHref(target: Month | null) {
		return (
			localeHref(locale, target ? `/calendar/${monthKey(target)}` : '/calendar') + page.url.search
		);
	}
	let calendarPath = $derived(page.params.month ? `/calendar/${page.params.month}` : '/calendar');

	function formatHref(slug: string | null) {
		const params = new SvelteURLSearchParams(page.url.search);
		if (slug) params.set(EVENT_FORMAT_GROUP, slug);
		else params.delete(EVENT_FORMAT_GROUP);
		const query = params.toString();
		return page.url.pathname + (query ? `?${query}` : '');
	}

	function eventTitle(item: CalendarEvent) {
		const title = item.event.title ?? item.event.slug;
		// 막대에는 배지가 들어갈 자리가 없어 자동 번역 표시를 글자로 붙인다(목록 카드에는 배지가 있다).
		return needsTranslationReview(item.event.translation, locale)
			? `${title} (${t(locale, 'card.autoTranslated')})`
			: title;
	}

	const navButton =
		'inline-flex h-11 items-center justify-center rounded-lg border border-zinc-900/[0.12] text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-900/[0.04] sm:h-9 dark:border-white/[0.12] dark:text-zinc-200 dark:hover:bg-white/[0.06]';
</script>

<div class="space-y-5 sm:space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h1
			class="font-display text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50"
		>
			{t(locale, 'nav.events')}
		</h1>
		<EventViewSwitch {locale} current="calendar" />
	</div>

	<FilterBar
		{locale}
		tagGroups={data.tagGroups.items}
		filters={data.filters}
		count={monthItems.length}
		invalidFields={data.invalidFields}
		path={calendarPath}
	/>

	{#if formatGroup && chips}
		<EventFormatFilter
			{locale}
			label={tagGroupLabel(locale, formatGroup.slug, formatGroup.name)}
			{chips}
			selected={format}
			total={monthAll.length}
			hrefFor={formatHref}
		/>
	{/if}

	<div class="flex items-center justify-between gap-2">
		<h2
			class="font-display text-xl font-semibold text-zinc-900 tabular-nums sm:text-2xl dark:text-zinc-50"
			aria-live="polite"
		>
			{formatMonthTitle(locale, month)}
		</h2>
		<div class="flex items-center gap-1.5">
			<a
				href={monthHref(null)}
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
				class="{navButton} px-3.5 sm:px-3"
			>
				{t(locale, 'calendar.today')}
			</a>
			<a
				href={monthHref(addMonths(month, -1))}
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
				aria-label={t(locale, 'calendar.prev')}
				class="{navButton} w-11 sm:w-9"
			>
				<ChevronLeft class="size-5" aria-hidden="true" />
			</a>
			<a
				href={monthHref(addMonths(month, 1))}
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
				aria-label={t(locale, 'calendar.next')}
				class="{navButton} w-11 sm:w-9"
			>
				<ChevronRight class="size-5" aria-hidden="true" />
			</a>
		</div>
	</div>

	<div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
		<!-- 달력. 넓은 화면(sm 이상)은 행사를 시작일~마지막 날 가로 막대로, 휴대폰은 날짜 칸에 점으로 보여준다
		     (막대 글자가 들어갈 폭이 없다). 날짜를 누르면 옆(아래) 목록이 그 날 행사로 바뀐다. -->
		<div
			class="overflow-hidden rounded-2xl border border-zinc-900/[0.08] bg-white dark:border-white/[0.08] dark:bg-zinc-900"
		>
			<div
				class="grid grid-cols-7 border-b border-zinc-900/[0.06] text-center text-xs font-medium text-zinc-500 dark:border-white/[0.06] dark:text-zinc-400"
				aria-hidden="true"
			>
				{#each weekdays as name, col (col)}
					<div
						class="py-2 {col === 0
							? 'text-rose-600 dark:text-rose-400'
							: col === 6
								? 'text-sky-600 dark:text-sky-400'
								: ''}"
					>
						{name}
					</div>
				{/each}
			</div>

			{#each weeks as week, row (week.start)}
				<!-- 한 주 = 한 격자. 첫 줄은 날짜 칸(전체 높이를 덮는 버튼), 그 위에 막대 줄 MAX_LANES(3)개와 "+N" 줄을
				     겹쳐 놓는다. 줄 수를 바꾸면 sm:grid-rows의 repeat(3, …)도 같이 바꾼다. -->
				<div
					class="relative grid grid-cols-7 grid-rows-[auto] sm:grid-rows-[2.25rem_repeat(3,1.5rem)_1.5rem] {row >
					0
						? 'border-t border-zinc-900/[0.06] dark:border-white/[0.06]'
						: ''}"
				>
					{#each week.layout.counts as count, col (col)}
						{@const day = week.start + col}
						{@const inMonth = day >= monthFirst && day <= monthLast}
						{@const isToday = day === today}
						{@const isSelected = day === selectedDay}
						{@const dayItems = count > 0 ? eventsOnDay(items, day) : []}
						<button
							type="button"
							onclick={() => select(day)}
							aria-pressed={isSelected}
							aria-label={tv(locale, 'calendar.dayLabel', {
								date: formatDayLabel(locale, day),
								n: count
							})}
							aria-current={isToday ? 'date' : undefined}
							style:grid-column={col + 1}
							class="row-span-full flex min-h-13 flex-col items-center gap-1 px-0.5 pt-1.5 pb-1 text-sm transition-colors sm:items-start sm:px-1.5 {col >
							0
								? 'border-l border-zinc-900/[0.06] dark:border-white/[0.06]'
								: ''} {isSelected
								? 'bg-violet-50 dark:bg-violet-500/10'
								: inMonth
									? 'hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.04]'
									: 'bg-zinc-50/80 hover:bg-zinc-900/[0.04] dark:bg-black/20 dark:hover:bg-white/[0.04]'}"
						>
							<span
								class="flex size-7 items-center justify-center rounded-full tabular-nums {isToday
									? 'bg-violet-600 font-semibold text-white dark:bg-violet-500'
									: isSelected
										? 'font-semibold text-violet-700 ring-1 ring-violet-500 dark:text-violet-300'
										: !inMonth
											? 'text-zinc-400 dark:text-zinc-600'
											: col === 0
												? 'text-rose-600 dark:text-rose-400'
												: col === 6
													? 'text-sky-600 dark:text-sky-400'
													: 'text-zinc-800 dark:text-zinc-200'}"
							>
								{Number(dayToKey(day).slice(8))}
							</span>
							{#if dayItems.length > 0}
								<span class="flex items-center gap-0.5 sm:hidden" aria-hidden="true">
									{#each dayItems.slice(0, 3) as item (item.event.id)}
										<span
											class="size-1.5 rounded-full {inMonth ? '' : 'opacity-50'}"
											style:background-color={accentColor(
												item.event.eventSeries?.slug ?? item.event.slug
											)}
										></span>
									{/each}
									{#if dayItems.length > 3}
										<span class="text-[10px] leading-none text-zinc-500 dark:text-zinc-400">+</span>
									{/if}
								</span>
							{/if}
						</button>
					{/each}

					{#each week.layout.segments as segment (segment.item.event.id)}
						<!-- 막대 색은 카드 맨 위 띠와 같은 시리즈 색이다. 주를 넘어 이어지는 쪽은 모서리를 펴서 이어짐을 보인다. -->
						<a
							href={localeHref(locale, `/events/${segment.item.event.slug}`)}
							title={eventTitle(segment.item)}
							style:grid-column="{segment.startCol + 1} / {segment.endCol + 2}"
							style:grid-row={segment.lane + 2}
							style:--accent={accentColor(
								segment.item.event.eventSeries?.slug ?? segment.item.event.slug
							)}
							class="z-10 mt-0.5 hidden h-5 min-w-0 items-center border-l-[3px] border-[var(--accent)] bg-[color-mix(in_oklch,var(--accent)_16%,transparent)] px-1.5 text-xs leading-5 font-medium text-zinc-800 transition-[filter] hover:brightness-95 sm:flex dark:bg-[color-mix(in_oklch,var(--accent)_28%,transparent)] dark:text-zinc-100 dark:hover:brightness-125 {segment.continuesBefore
								? 'ml-0 border-l-0 pl-2'
								: 'ml-1 rounded-l'} {segment.continuesAfter ? 'mr-0' : 'mr-1 rounded-r'}"
						>
							<span class="truncate">{eventTitle(segment.item)}</span>
						</a>
					{/each}

					{#each week.layout.hidden as hidden, col (col)}
						{#if hidden > 0}
							<button
								type="button"
								onclick={() => select(week.start + col)}
								aria-label={tv(locale, 'calendar.more', { n: hidden })}
								style:grid-column={col + 1}
								style:grid-row={MAX_LANES + 2}
								class="z-10 mx-1 hidden h-5 items-center self-center rounded px-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-900/[0.05] hover:text-zinc-900 sm:flex dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50"
							>
								+{hidden}
							</button>
						{/if}
					{/each}
				</div>
			{/each}
		</div>

		<!-- 누른 날짜의 행사(안 눌렀으면 이 달 전체). 카드는 목록 화면과 같은 EventCard라 이름·번역 표시·기간이 같다. -->
		<section class="space-y-3" aria-labelledby="calendar-list-heading">
			<div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
				<h2
					bind:this={listHeading}
					id="calendar-list-heading"
					class="scroll-mt-24 text-base font-semibold text-zinc-900 dark:text-zinc-50"
				>
					{selectedDay === null
						? t(locale, 'calendar.monthEvents')
						: formatDayLabel(locale, selectedDay)}
					<span class="ml-1 text-sm font-normal text-zinc-500 tabular-nums dark:text-zinc-400">
						{listed.length}{t(locale, 'list.count')}
					</span>
				</h2>
				{#if selectedDay !== null}
					<button
						type="button"
						onclick={() => (selected = null)}
						class="-mr-2 inline-flex h-11 items-center rounded-lg px-2 text-sm font-medium text-violet-700 hover:bg-violet-50 sm:h-8 dark:text-violet-300 dark:hover:bg-violet-500/10"
					>
						{t(locale, 'calendar.showMonth')}
					</button>
				{/if}
			</div>

			{#if listed.length === 0}
				<p
					class="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-zinc-500 dark:border-zinc-700"
				>
					{t(
						locale,
						data.invalidQuery
							? 'list.invalidQuery'
							: selectedDay === null
								? 'calendar.emptyMonth'
								: 'calendar.emptyDay'
					)}
				</p>
			{:else}
				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
					{#each listed as item (item.event.id)}
						<EventCard event={item.event} {locale} {tagIndex} />
					{/each}
				</div>
			{/if}
		</section>
	</div>

	<div class="space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
		<p>{t(locale, 'calendar.dateNote')}</p>
		{#if undatedCount > 0}
			<p>{tv(locale, 'calendar.undated', { n: undatedCount })}</p>
		{/if}
	</div>
</div>
