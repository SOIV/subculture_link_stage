<script lang="ts">
	// 개발 서버 전용: 배치도 에디터 미리보기(?mapPreview=) 중임을 화면 구석에 알린다. 받지 못했으면 이유도.
	// 화면 문구는 개발자용이라 번역하지 않는다. 지도를 만지는 데 걸리지 않게 누를 수 없는 표시로 둔다.
	// 페이지에서는 import.meta.env.DEV 분기 안에서만 그린다 — 운영 빌드에서는 빠진다.
	import type { MapPreviewInfo } from '$lib/venue-map/preview';

	let { info }: { info: MapPreviewInfo } = $props();

	let host = $derived.by(() => {
		try {
			return new URL(info.source).host;
		} catch {
			return info.source;
		}
	});
</script>

<div
	role="status"
	class="pointer-events-none fixed bottom-2 left-2 z-[60] max-w-[min(22rem,calc(100vw-1rem))] rounded-lg border border-dashed px-2.5 py-1.5 font-mono text-[11px] leading-snug shadow-sm backdrop-blur {info.error
		? 'border-red-500 bg-red-50/95 text-red-800 dark:bg-red-950/90 dark:text-red-200'
		: 'border-amber-500 bg-amber-50/90 text-amber-900 dark:bg-amber-950/80 dark:text-amber-200'}"
	title={info.source}
>
	<p class="font-semibold">DEV · 배치도 에디터 미리보기</p>
	<p class="truncate opacity-80">{host}</p>
	{#if info.error}
		<p class="mt-0.5 break-words">못 받음: {info.error}</p>
	{/if}
</div>
