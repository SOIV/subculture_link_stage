<script lang="ts">
	import { t, tv, type Locale } from '$lib/i18n';
	import type { FormatChip, FormatChips } from '$lib/tags';

	let {
		locale,
		label,
		chips,
		selected,
		total,
		hrefFor
	}: {
		locale: Locale;
		/** 그룹 이름(행사 형식). 칩 줄의 이름으로 화면 읽기 프로그램에 알린다. */
		label: string;
		chips: FormatChips;
		/** 지금 고른 태그 slug. 안 골랐으면 빈 문자열. */
		selected: string;
		/** "전체" 칩에 붙일 행사 수. */
		total: number;
		/** 그 태그를 고른 주소(null이면 형식 조건을 뺀 주소). 다른 조건은 그대로 둔다. */
		hrefFor: (slug: string | null) => string;
	} = $props();

	let activeTopChip = $derived(chips.top.find((chip) => chip.slug === chips.activeTop));

	// 행사 형식은 자주 바꿔 보는 조건이라 필터 시트에 넣지 않고 목록 바로 위에 칩으로 늘어놓는다.
	// 칩은 링크다 — 고른 형식이 주소(?event-format=…)에 남아 공유·뒤로가기가 되고, 자바스크립트가 없어도
	// 동작한다. 행사가 하나도 없는 형식은 흐리게 두고 누를 수 없게 한다(지금 고른 것이면 그대로 둔다).
	const base =
		'inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors sm:h-9 sm:px-3';
	const on =
		'border-violet-600 bg-violet-600 font-medium text-white dark:border-violet-500 dark:bg-violet-500 dark:text-zinc-950';
	const off =
		'border-zinc-900/[0.1] bg-white text-zinc-700 hover:border-zinc-900/[0.2] hover:text-zinc-900 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-zinc-200 dark:hover:border-white/[0.2] dark:hover:text-zinc-50';
	const empty =
		'cursor-default border-dashed border-zinc-900/[0.12] text-zinc-400 dark:border-white/[0.12] dark:text-zinc-500';
	const countOn = 'text-white/80 dark:text-zinc-950/70';
	const countOff = 'text-zinc-400 dark:text-zinc-500';
</script>

{#snippet chip(text: string, slug: string | null, count: number)}
	{@const current = (slug ?? '') === selected}
	<li>
		{#if count === 0 && !current}
			<span
				role="link"
				aria-disabled="true"
				aria-label={tv(locale, 'format.empty', { name: text })}
				class="{base} {empty}"
			>
				{text}
				<span class="tabular-nums" aria-hidden="true">0</span>
			</span>
		{:else}
			<a
				href={hrefFor(slug)}
				aria-current={current ? 'true' : undefined}
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
				class="{base} {current ? on : off}"
			>
				{text}
				<span class="tabular-nums {current ? countOn : countOff}">
					<span class="sr-only">(</span>{count}<span class="sr-only"
						>{t(locale, 'list.count')})</span
					>
				</span>
			</a>
		{/if}
	</li>
{/snippet}

{#snippet row(items: FormatChip[])}
	{#each items as item (item.slug)}
		{@render chip(item.name, item.slug, item.count)}
	{/each}
{/snippet}

<nav aria-label={label} class="space-y-2">
	<ul class="flex flex-wrap gap-2">
		{@render chip(t(locale, 'filter.all'), null, total)}
		{@render row(chips.top)}
	</ul>
	{#if activeTopChip && chips.children.length > 0}
		<!-- 상위 형식(예: 공연)을 고르면 그 아래 세부 형식(단독 라이브 등)을 한 줄 더 보여준다. -->
		<ul
			class="flex flex-wrap gap-2 border-l-2 border-violet-600/30 pl-3 dark:border-violet-400/30"
			aria-label={activeTopChip.name}
		>
			{@render chip(
				tv(locale, 'format.allOf', { name: activeTopChip.name }),
				activeTopChip.slug,
				activeTopChip.count
			)}
			{@render row(chips.children)}
		</ul>
	{/if}
</nav>
