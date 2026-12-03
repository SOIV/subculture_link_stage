<script lang="ts">
	// 지도에서 누른 부스의 카드 — 로고·번호·이름·분류·홀·공식 페이지 링크만 둔다(판매 금액·재고·SNS 내용은
	// 보관하지 않는다, docs/plan/02-users-and-scope.md §2.2.4). 휴대폰에서는 지도 아래쪽에 가로로 꽉 차게,
	// 넓은 화면에서는 지도 왼쪽 **위**에 좁게 뜬다(오너 결정 C1, 2026-12-03 — 아래에 두면 PC에서 지도 아래쪽이
	// 화면 밖이라 카드가 안 보였다).
	//
	// 로고는 API의 logoUrl(공식 사이트 이미지 링크 — SCLS가 저장하지 않는다)을 그대로 보여 준다. https만 쓰고,
	// 없거나 불러오지 못하면 부스 이름 첫 글자로 대신한다. 이미지 주소는 CSP img-src의 https:로 허용돼 있다.
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import X from '@lucide/svelte/icons/x';
	import { t, tv, type Locale } from '$lib/i18n';
	import { localizeHallName } from '$lib/venue-map/labels';
	import { categoryName } from '$lib/venue-map/search';
	import type { VenueMapBooth } from '$lib/venue-map/types';
	import { safeExternalUrl } from '$lib/url';

	let {
		locale,
		booth,
		onclose,
		height = $bindable(0),
		placement = 'inset-x-3 bottom-3 sm:top-3 sm:right-auto sm:bottom-auto sm:w-80',
		style = ''
	}: {
		locale: Locale;
		booth: VenueMapBooth;
		onclose: () => void;
		/** 카드 높이(px) — 휴대폰에서 지도가 카드에 가린 부스를 비켜 맞출 때 쓴다. */
		height?: number;
		/** 위치 클래스(앱처럼 보는 휴대폰 지도는 시트 위·오른쪽 아래). */
		placement?: string;
		style?: string;
	} = $props();

	let href = $derived(safeExternalUrl(booth.url));
	let logo = $derived.by(() => {
		const url = safeExternalUrl(booth.logoUrl ?? null);
		return url && url.startsWith('https:') ? url : null;
	});
	// 로고를 못 불러온 주소(부스가 바뀌면 새로 시도한다).
	let failedLogo = $state<string | null>(null);
	let showLogo = $derived(logo !== null && failedLogo !== logo);
	// 대신 쓰는 첫 글자 — 이름의 첫 글자(없으면 번호 첫 글자). 이모지·결합 문자도 한 글자로 센다.
	let initial = $derived.by(() => {
		const source = (booth.name ?? booth.number).trim();
		const segmenter = new Intl.Segmenter(locale, { granularity: 'grapheme' });
		const first = segmenter.segment(source)[Symbol.iterator]().next().value?.segment ?? '';
		return first.toLocaleUpperCase(locale);
	});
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
	bind:clientHeight={height}
	{style}
	aria-label={tv(locale, 'venueMap.booth.number', { number: booth.number })}
	class="absolute {placement} rounded-2xl border border-zinc-900/[0.08] bg-white/95 p-4 shadow-lg backdrop-blur dark:border-white/[0.1] dark:bg-zinc-900/95"
>
	<div class="flex items-start gap-3">
		<!-- 로고 칸(48px). 로고가 있으면 흰 바탕에 맞춰 넣고, 없으면 첫 글자. -->
		<div
			class="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-900/[0.08] {showLogo
				? 'bg-white'
				: 'bg-violet-100 dark:bg-violet-500/20'} dark:border-white/[0.1]"
		>
			{#if showLogo && logo}
				<img
					src={logo}
					alt={tv(locale, 'venueMap.booth.logoAlt', { name: booth.name ?? booth.number })}
					referrerpolicy="no-referrer"
					loading="lazy"
					decoding="async"
					class="size-full object-contain p-1"
					onerror={() => (failedLogo = logo)}
				/>
			{:else}
				<span
					aria-hidden="true"
					class="text-xl font-semibold text-violet-700 dark:text-violet-300"
					data-testid="booth-initial">{initial}</span
				>
			{/if}
		</div>
		<div class="min-w-0 flex-1">
			<p class="flex flex-wrap items-center gap-x-2 gap-y-0.5">
				<span
					class="rounded-md bg-violet-600 px-1.5 py-0.5 text-xs font-semibold text-white tabular-nums dark:bg-violet-500"
					>{booth.number}</span
				>
				{#if meta}
					<span class="text-xs text-zinc-500 dark:text-zinc-400">{meta}</span>
				{/if}
			</p>
			<p
				class="mt-1 font-medium break-words {booth.name ? '' : 'text-zinc-500 dark:text-zinc-400'}"
			>
				{booth.name ?? t(locale, 'venueMap.booth.noName')}
			</p>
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
