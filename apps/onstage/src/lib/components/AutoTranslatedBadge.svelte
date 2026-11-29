<script lang="ts">
	import { t, type Locale } from '$lib/i18n';

	// 제목·이름 바로 뒤에 붙이는 "자동 번역" 표시(행사 카드 제목의 배지와 같은 모양).
	let { locale, class: extra = '' }: { locale: Locale; class?: string } = $props();
</script>

<span
	class="ml-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 align-middle text-[11px] leading-4 font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300 {extra}"
	title={t(locale, 'detail.translationNotice')}
>
	{t(locale, 'card.autoTranslated')}
</span>
