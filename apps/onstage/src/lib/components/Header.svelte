<script lang="ts">
	import { page } from '$app/state';
	import { localeHref, stripLocale, t, type Locale } from '$lib/i18n';
	import SettingsMenu from './SettingsMenu.svelte';

	let { locale }: { locale: Locale } = $props();

	// 메뉴 두 개: 시리즈 묶음인 "행사 목록"(/series)과 회차를 날짜순으로 보는 "행사 일정 목록"(/events).
	// "행사 일정 목록"은 그 목록 화면(/events)에서만 켠다. 행사 한 건의 상세(/events/{slug})와 행사장 지도
	// (/events/{slug}/map)는 행사(시리즈의 한 회차) 정보라 "행사 목록"을 켠다(오너 피드백 2026-12-03 —
	// 상세·지도에서 "행사 일정 목록"이 켜져 보이는 게 어색하다). 휴대폰 폭(360px)에서는 두 이름이 다
	// 들어가지 않아 짧은 이름을 쓴다 — 보이는 이름만 화면 읽기 프로그램이 읽도록 숨김은 display로 한다.
	let basePath = $derived(stripLocale(page.url.pathname));
	let items = $derived([
		{
			path: '/series',
			label: t(locale, 'nav.series'),
			short: t(locale, 'nav.series.short'),
			current:
				basePath === '/series' || basePath.startsWith('/series/') || basePath.startsWith('/events/')
		},
		{
			path: '/events',
			label: t(locale, 'nav.events'),
			short: t(locale, 'nav.events.short'),
			// 행사 달력(/calendar, /calendar/2026-12)은 같은 일정을 달력으로 보는 화면이라 이 메뉴를 켠다.
			current:
				basePath === '/events' || basePath === '/calendar' || basePath.startsWith('/calendar/')
		}
	]);
</script>

<!-- 화면 위에 붙이지 않고 본문과 같은 폭의 막대를 살짝 띄워 둔다. 바깥 래퍼는 투명해서
	스크롤하면 위쪽 틈으로 본문이 비친다. 막대 양 끝은 본문 카드의 양 끝과 맞춘다. -->
<!-- 홈 화면 앱(PWA)으로 열면 상태 막대 밑으로 들어갈 수 있어 안전 영역만큼 더 내린다. -->
<!-- data-site-header: 행사장 지도 화면은 휴대폰 가로 모드에서 이 막대를 붙이지 않는다(routes/layout.css). -->
<header
	data-site-header
	class="sticky top-0 z-20 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4"
>
	<div class="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
		<div
			class="flex h-14 items-center justify-between gap-2 rounded-2xl border border-zinc-900/[0.08] bg-white/85 pr-2 pl-4 shadow-[0_8px_24px_rgba(0,0,0,0.06)] backdrop-blur-md sm:pl-5 dark:border-white/[0.08] dark:bg-zinc-900/80 dark:shadow-[0_8px_24px_rgba(0,0,0,0.3)]"
		>
			<a
				href={localeHref(locale, '/')}
				class="-my-2 shrink-0 rounded-md py-3 font-display text-lg leading-none font-semibold tracking-tight whitespace-nowrap text-zinc-900 dark:text-zinc-50"
			>
				{t(locale, 'site.name')}
			</a>
			<div class="flex min-w-0 items-center gap-0.5 sm:gap-1">
				<nav class="flex items-center gap-0.5" aria-label={t(locale, 'nav.label')}>
					{#each items as item (item.path)}
						<a
							href={localeHref(locale, item.path)}
							aria-current={item.current ? 'page' : undefined}
							class="flex h-11 items-center rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition-colors sm:h-9 sm:px-3 {item.current
								? 'bg-zinc-900/[0.06] text-zinc-900 dark:bg-white/[0.08] dark:text-zinc-50'
								: 'text-zinc-600 hover:bg-zinc-900/[0.04] hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-white/[0.06] dark:hover:text-zinc-50'}"
						>
							<span class="sm:hidden">{item.short}</span>
							<span class="hidden sm:inline">{item.label}</span>
						</a>
					{/each}
				</nav>
				<span
					class="mx-1 hidden h-5 w-px bg-zinc-900/10 sm:block dark:bg-white/10"
					aria-hidden="true"
				></span>
				<SettingsMenu {locale} />
			</div>
		</div>
	</div>
</header>
