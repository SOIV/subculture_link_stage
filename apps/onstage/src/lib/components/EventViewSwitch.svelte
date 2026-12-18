<script lang="ts">
	import { page } from '$app/state';
	import CalendarDays from '@lucide/svelte/icons/calendar-days';
	import List from '@lucide/svelte/icons/list';
	import { localeHref, t, type Locale } from '$lib/i18n';

	// 행사 일정을 목록(/events)과 달력(/calendar)으로 바꿔 보는 두 칸짜리 스위치. 둘은 같은 검색·필터 조건을
	// 쓰므로 지금 주소의 조건(?q=…&country=…)을 그대로 들고 간다. 칸은 링크다 — 자바스크립트 없이도 동작하고
	// 뒤로 가기로 돌아올 수 있다. 달력은 이번 달부터 연다.
	let { locale, current }: { locale: Locale; current: 'list' | 'calendar' } = $props();

	let options = $derived([
		{ view: 'list', path: '/events', label: t(locale, 'view.list'), Icon: List },
		{ view: 'calendar', path: '/calendar', label: t(locale, 'view.calendar'), Icon: CalendarDays }
	] as const);
</script>

<nav
	aria-label={t(locale, 'view.label')}
	class="inline-flex shrink-0 rounded-xl border border-zinc-900/[0.08] bg-white p-1 dark:border-white/[0.08] dark:bg-zinc-900"
>
	{#each options as option (option.view)}
		<a
			href={localeHref(locale, option.path) + page.url.search}
			aria-current={option.view === current ? 'page' : undefined}
			class="inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition-colors sm:h-8 sm:px-3 {option.view ===
			current
				? 'bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/[0.1] dark:text-zinc-50'
				: 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50'}"
		>
			<option.Icon class="size-4" aria-hidden="true" />
			{option.label}
		</a>
	{/each}
</nav>
