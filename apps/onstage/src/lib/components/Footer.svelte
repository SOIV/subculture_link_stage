<script lang="ts">
	import CalendarPlus from '@lucide/svelte/icons/calendar-plus';
	import { icsUrl } from '$lib/api';
	import { localeHref, t, type Locale } from '$lib/i18n';
	import SubscribeMenu from './SubscribeMenu.svelte';

	let { locale }: { locale: Locale } = $props();

	// 빌드(서버 렌더) 시점의 연도를 쓴다.
	const year = new Date().getFullYear();
	const linkClass =
		'inline-flex min-h-11 items-center transition-colors hover:text-zinc-900 sm:min-h-0 dark:hover:text-zinc-100';
</script>

<footer class="mt-24 border-t border-zinc-900/[0.08] dark:border-white/[0.08]">
	<!-- 아래쪽은 아이폰 홈 바 영역만큼 더 비운다. -->
	<div
		class="mx-auto flex max-w-7xl flex-col gap-4 px-4 pt-10 pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-sm text-zinc-500 sm:flex-row sm:items-start sm:justify-between sm:px-6 lg:px-8 dark:text-zinc-400"
	>
		<div class="max-w-xl space-y-2">
			<p class="font-display text-base font-semibold text-balance text-zinc-800 dark:text-zinc-100">
				{t(locale, 'footer.siteName')}
			</p>
			<p>{t(locale, 'footer.about')}</p>
			<!-- 넓은 화면은 '© 연도 SOIV Studio | 상표 안내' 한 줄, 좁은 화면은 구분자 없이 두 줄로 나눠
			     '|'가 줄 끝이나 줄 시작에 혼자 남지 않게 한다. -->
			<p class="text-xs">
				<span class="block whitespace-nowrap sm:inline">© {year} SOIV Studio</span><span
					class="hidden sm:inline"
					aria-hidden="true">&nbsp;|</span
				>
				{t(locale, 'footer.trademark')}
			</p>
		</div>
		<!-- 글자 링크도 손가락으로 누르기 쉽게 위아래 여백을 눌리는 영역에 넣는다(-my로 줄 간격은 그대로). -->
		<div class="-my-2 flex flex-col sm:my-0 sm:items-end sm:gap-2">
			<div class="flex flex-wrap gap-x-6 sm:justify-end">
				<SubscribeMenu
					{locale}
					url={icsUrl('all', { locale }).toString()}
					name="SCLS"
					placement="up"
					triggerClass="inline-flex min-h-11 items-center gap-2 transition-colors hover:text-zinc-900 sm:min-h-0 dark:hover:text-zinc-100"
				>
					<CalendarPlus class="size-4" aria-hidden="true" />
					{t(locale, 'footer.icsAll')}
				</SubscribeMenu>
				<a
					class={linkClass}
					href="https://github.com/SOIV/subculture_link_stage"
					target="_blank"
					rel="noreferrer"
				>
					{t(locale, 'footer.sourceLink')}
				</a>
				<a class={linkClass} href={localeHref(locale, '/status')}>{t(locale, 'footer.status')}</a>
			</div>
			<div class="flex flex-wrap items-center gap-x-3 sm:justify-end">
				<span class="text-zinc-400 dark:text-zinc-500">{t(locale, 'footer.contact')}</span>
				<a class={linkClass} href="mailto:biz@soiv-studio.xyz">biz@soiv-studio.xyz</a>
				<a
					class={linkClass}
					href="https://github.com/SOIV/subculture_link_stage/issues"
					target="_blank"
					rel="noreferrer">{t(locale, 'footer.issues')}</a
				>
			</div>
		</div>
	</div>
</footer>
