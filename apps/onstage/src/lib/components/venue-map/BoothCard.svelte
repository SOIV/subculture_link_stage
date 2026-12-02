<script lang="ts">
	// 지도에서 누른 부스의 카드 — 번호·이름·구역·공식 페이지 링크만 둔다(판매 금액·재고·SNS 내용은
	// 보관하지 않는다, docs/plan/02-users-and-scope.md §2.2.4). 휴대폰에서는 지도 아래쪽에 가로로 꽉 차게,
	// 넓은 화면에서는 왼쪽 아래에 좁게 뜬다.
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import X from '@lucide/svelte/icons/x';
	import { t, tv, type Locale } from '$lib/i18n';
	import { localizeHallName } from '$lib/venue-map/labels';
	import { categoryName } from '$lib/venue-map/search';
	import type { VenueMapBooth } from '$lib/venue-map/types';
	import { safeExternalUrl } from '$lib/url';

	let { locale, booth, onclose }: { locale: Locale; booth: VenueMapBooth; onclose: () => void } =
		$props();

	let href = $derived(safeExternalUrl(booth.url));
	// 홀 이름은 지도 글자와 같게 화면 언어로('Hall 3' → '3홀'), 공식 분류가 있으면 앞에 붙인다.
	let meta = $derived(
		[
			booth.category ? categoryName(booth.category, locale) : null,
			localizeHallName(locale, booth.area)
		]
			.filter(Boolean)
			.join(' · ')
	);
</script>

<section
	aria-label={tv(locale, 'venueMap.booth.number', { number: booth.number })}
	class="absolute inset-x-3 bottom-3 rounded-2xl border border-zinc-900/[0.08] bg-white/95 p-4 shadow-lg backdrop-blur sm:right-auto sm:w-80 dark:border-white/[0.1] dark:bg-zinc-900/95"
>
	<div class="flex items-start gap-3">
		<span
			class="shrink-0 rounded-lg bg-violet-600 px-2 py-1 text-sm font-semibold text-white tabular-nums dark:bg-violet-500"
			>{booth.number}</span
		>
		<div class="min-w-0 flex-1">
			<p class="font-medium break-words {booth.name ? '' : 'text-zinc-500 dark:text-zinc-400'}">
				{booth.name ?? t(locale, 'venueMap.booth.noName')}
			</p>
			{#if meta}
				<p class="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{meta}</p>
			{/if}
		</div>
		<button
			type="button"
			onclick={onclose}
			aria-label={t(locale, 'venueMap.booth.close')}
			class="-mt-2 -mr-2 flex size-10 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
		>
			<X class="size-5" aria-hidden="true" />
		</button>
	</div>
	{#if href}
		<a
			{href}
			target="_blank"
			rel="noreferrer"
			class="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-zinc-900/[0.08] bg-white px-3 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:min-h-9 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:hover:bg-white/[0.08]"
		>
			{t(locale, 'venueMap.booth.link')}
			<ExternalLink class="size-3.5" aria-hidden="true" />
		</a>
	{/if}
</section>
