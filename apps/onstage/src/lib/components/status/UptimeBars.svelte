<script lang="ts">
	// 90일 가동률 막대. 휴대폰 폭에서는 최근 30일만 보인다(막대가 너무 가늘어지지 않게).
	// 막대 하나하나는 화면 읽기 프로그램이 읽지 않는다 — 묶음 전체에 "최근 n일, 가동률" 한 줄을 붙이고,
	// 날짜별 내용은 마우스를 올리면(title) 보인다.
	import { formatUptime } from 'status-core';
	import { t, tv, type Locale } from '$lib/i18n';
	import { formatDay, formatMinutes } from '$lib/status/format';
	import { dayTone, toneFill } from '$lib/status/tone';
	import type { PublicDay } from '$lib/status/types';

	let {
		days,
		uptime,
		uptimeRecent,
		recentDays = 30,
		locale
	}: {
		days: PublicDay[];
		uptime: number | null;
		uptimeRecent: number | null;
		recentDays?: number;
		locale: Locale;
	} = $props();

	function pct(ratio: number | null) {
		return ratio === null ? t(locale, 'status.uptimeNone') : `${formatUptime(ratio)}%`;
	}

	function dayText(day: PublicDay) {
		const date = formatDay(locale, day.day, 'medium');
		if (day.total === 0) return `${date} · ${t(locale, 'status.day.none')}`;
		const parts: string[] = [];
		if (day.down > 0)
			parts.push(tv(locale, 'status.day.down', { time: formatMinutes(locale, day.down) }));
		if (day.degraded > 0)
			parts.push(tv(locale, 'status.day.degraded', { time: formatMinutes(locale, day.degraded) }));
		return `${date} · ${parts.length ? parts.join(', ') : t(locale, 'status.day.ok')}`;
	}

	let hiddenOnPhone = $derived(Math.max(0, days.length - recentDays));
</script>

<div>
	<ol
		class="flex h-8 items-stretch gap-[2px] sm:gap-[3px]"
		aria-label={tv(locale, 'status.bars.label', { n: days.length, pct: pct(uptime) })}
	>
		{#each days as day, i (day.day)}
			<li
				class="min-w-0 flex-1 rounded-[2px] {toneFill[dayTone[day.level]]} {i < hiddenOnPhone
					? 'max-sm:hidden'
					: ''}"
				title={dayText(day)}
				aria-hidden="true"
			></li>
		{/each}
	</ol>
	<div
		class="mt-2 flex items-center justify-between gap-3 text-xs text-zinc-500 tabular-nums dark:text-zinc-400"
		aria-hidden="true"
	>
		<span class="sm:hidden">{tv(locale, 'status.bars.start', { n: recentDays })}</span>
		<span class="max-sm:hidden">{tv(locale, 'status.bars.start', { n: days.length })}</span>
		<span class="h-px flex-1 bg-zinc-900/[0.08] dark:bg-white/[0.08]"></span>
		<span class="font-medium text-zinc-700 sm:hidden dark:text-zinc-300">
			{uptimeRecent === null
				? t(locale, 'status.uptimeNone')
				: tv(locale, 'status.uptime', { pct: formatUptime(uptimeRecent) })}
		</span>
		<span class="font-medium text-zinc-700 max-sm:hidden dark:text-zinc-300">
			{uptime === null
				? t(locale, 'status.uptimeNone')
				: tv(locale, 'status.uptime', { pct: formatUptime(uptime) })}
		</span>
		<span class="h-px flex-1 bg-zinc-900/[0.08] dark:bg-white/[0.08]"></span>
		<span>{t(locale, 'status.bars.today')}</span>
	</div>
</div>
