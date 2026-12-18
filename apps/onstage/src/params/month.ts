import type { ParamMatcher } from '@sveltejs/kit';
import { parseMonth } from '$lib/calendar';

// 행사 달력의 달(/calendar/2026-12). YYYY-MM 형식의 실제 달만 받는다 — 아니면 404.
export const match: ParamMatcher = (param) => parseMonth(param) !== null;
