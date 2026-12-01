/**
 * 상태 → 색 (Tailwind 클래스). 정상은 초록(emerald), 느림은 노랑(amber), 일부 장애는 주황(orange),
 * 큰 장애는 빨강(rose), 모름·기록 없음은 무채색 — 행사 회차 배지(EditionPhaseBadge)와 같은 계열이다.
 * 색만으로 구분하지 않게 화면에는 늘 글자·아이콘 모양을 같이 둔다.
 * 클래스 이름은 Tailwind가 찾을 수 있게 글자 그대로 적는다.
 */
import type { ComponentState, DayLevel, IncidentImpact, Level } from 'status-core';

export type Tone = 'ok' | 'degraded' | 'partial' | 'major' | 'unknown';

export const levelTone: Record<Level, Tone> = {
	operational: 'ok',
	degraded: 'degraded',
	partial: 'partial',
	major: 'major',
	unknown: 'unknown'
};

export const stateTone: Record<ComponentState, Tone> = {
	ok: 'ok',
	degraded: 'degraded',
	down: 'major',
	unknown: 'unknown'
};

export const impactTone: Record<IncidentImpact, Tone> = {
	minor: 'degraded',
	major: 'partial',
	critical: 'major'
};

export const dayTone: Record<DayLevel, Tone> = {
	none: 'unknown',
	ok: 'ok',
	degraded: 'degraded',
	partial: 'partial',
	major: 'major'
};

/** 막대·점 (채운 색) */
export const toneFill: Record<Tone, string> = {
	ok: 'bg-emerald-500 dark:bg-emerald-400',
	degraded: 'bg-amber-400 dark:bg-amber-300',
	partial: 'bg-orange-500 dark:bg-orange-400',
	major: 'bg-rose-600 dark:bg-rose-500',
	unknown: 'bg-zinc-200 dark:bg-zinc-700'
};

/** 아이콘 글자색 */
export const toneText: Record<Tone, string> = {
	ok: 'text-emerald-600 dark:text-emerald-400',
	degraded: 'text-amber-600 dark:text-amber-300',
	partial: 'text-orange-600 dark:text-orange-400',
	major: 'text-rose-600 dark:text-rose-400',
	unknown: 'text-zinc-400 dark:text-zinc-500'
};

/** 옅게 깐 배지 (글자 + 배경) */
export const toneBadge: Record<Tone, string> = {
	ok: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
	degraded: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
	partial: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300',
	major: 'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
	unknown: 'bg-zinc-100 text-zinc-600 dark:bg-white/10 dark:text-zinc-300'
};

/** 전체 상태 카드 — 옅은 면 + 테두리 */
export const tonePanel: Record<Tone, string> = {
	ok: 'border-emerald-600/20 bg-emerald-50 dark:border-emerald-400/20 dark:bg-emerald-500/[0.08]',
	degraded: 'border-amber-500/25 bg-amber-50 dark:border-amber-300/20 dark:bg-amber-400/[0.08]',
	partial: 'border-orange-500/25 bg-orange-50 dark:border-orange-400/20 dark:bg-orange-500/[0.08]',
	major: 'border-rose-600/25 bg-rose-50 dark:border-rose-400/25 dark:bg-rose-500/[0.1]',
	unknown: 'border-zinc-900/[0.08] bg-white dark:border-white/[0.08] dark:bg-zinc-900'
};

/** 장애 카드 왼쪽 띠 */
export const toneStripe: Record<Tone, string> = {
	ok: 'before:bg-emerald-500',
	degraded: 'before:bg-amber-400',
	partial: 'before:bg-orange-500',
	major: 'before:bg-rose-600',
	unknown: 'before:bg-zinc-300 dark:before:bg-zinc-600'
};
