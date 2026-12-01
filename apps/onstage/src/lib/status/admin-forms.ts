/**
 * 관리 페이지 폼 읽기·검사 — 화면(+page.server.ts)과 떨어뜨려 테스트한다.
 * 시각 입력(datetime-local)은 한국 시간으로 읽는다.
 */
import {
	COMPONENT_KEYS,
	INCIDENT_IMPACTS,
	INCIDENT_STATUSES,
	NOTICE_KINDS,
	type ComponentKey,
	type IncidentImpact,
	type IncidentStatus,
	type NoticeKind
} from 'status-core';

export const TITLE_MAX = 120;
export const BODY_MAX = 5000;

export type FormResult<T> = { ok: true; value: T } | { ok: false; errors: string[] };

function text(form: FormData, name: string): string {
	const v = form.get(name);
	return typeof v === 'string' ? v.trim() : '';
}

function oneOf<T extends string>(value: string, options: readonly T[]): T | null {
	return (options as readonly string[]).includes(value) ? (value as T) : null;
}

/** `2026-11-30T21:00` (한국 시간) → ms. 비었으면 null, 형식이 틀리면 NaN */
export function parseKstDateTime(value: string): number | null {
	if (!value) return null;
	if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return NaN;
	return Date.parse(`${value}:00+09:00`);
}

/** ms → datetime-local 값 (한국 시간) */
export function toKstInput(ms: number): string {
	return new Date(ms + 9 * 3_600_000).toISOString().slice(0, 16);
}

export function parseId(form: FormData): number | null {
	const id = Number(text(form, 'id'));
	return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function title(form: FormData, errors: string[]): string {
	const v = text(form, 'title');
	if (!v) errors.push('제목을 적어 주세요.');
	else if (v.length > TITLE_MAX) errors.push(`제목은 ${TITLE_MAX}자까지예요.`);
	return v;
}

function body(form: FormData, errors: string[], required = true): string {
	const v = text(form, 'body');
	if (required && !v) errors.push('본문을 적어 주세요.');
	else if (v.length > BODY_MAX) errors.push(`본문은 ${BODY_MAX}자까지예요.`);
	return v;
}

function components(form: FormData): ComponentKey[] {
	const picked = form.getAll('components').filter((v): v is string => typeof v === 'string');
	return COMPONENT_KEYS.filter((k) => picked.includes(k));
}

function impact(form: FormData, errors: string[]): IncidentImpact {
	const v = oneOf(text(form, 'impact'), INCIDENT_IMPACTS);
	if (!v) errors.push('영향도를 골라 주세요.');
	return v ?? 'minor';
}

function status(form: FormData, errors: string[]): IncidentStatus {
	const v = oneOf(text(form, 'status'), INCIDENT_STATUSES);
	if (!v) errors.push('상태를 골라 주세요.');
	return v ?? 'investigating';
}

function startedAt(form: FormData, errors: string[], now: number): number {
	const v = parseKstDateTime(text(form, 'startedAt'));
	if (v === null) return now;
	if (Number.isNaN(v)) errors.push('시작 시각 형식이 틀렸어요.');
	else if (v > now + 60_000) errors.push('시작 시각이 미래예요.');
	return v;
}

const done = <T>(errors: string[], value: T): FormResult<T> =>
	errors.length ? { ok: false, errors } : { ok: true, value };

export function parseNewIncident(form: FormData, now: number) {
	const errors: string[] = [];
	return done(errors, {
		title: title(form, errors),
		impact: impact(form, errors),
		status: status(form, errors),
		components: components(form),
		body: body(form, errors),
		published: form.get('publish') === 'on',
		startedAt: startedAt(form, errors, now)
	});
}

export function parseIncidentMeta(form: FormData, now: number) {
	const errors: string[] = [];
	const id = parseId(form);
	if (id === null) errors.push('장애를 찾을 수 없어요.');
	return done(errors, {
		id: id ?? 0,
		title: title(form, errors),
		impact: impact(form, errors),
		components: components(form),
		startedAt: startedAt(form, errors, now)
	});
}

export function parseIncidentUpdate(form: FormData) {
	const errors: string[] = [];
	const id = parseId(form);
	if (id === null) errors.push('장애를 찾을 수 없어요.');
	return done(errors, { id: id ?? 0, status: status(form, errors), body: body(form, errors) });
}

export function parseNotice(form: FormData, now: number) {
	const errors: string[] = [];
	const kind: NoticeKind | null = oneOf(text(form, 'kind'), NOTICE_KINDS);
	if (!kind) errors.push('종류를 골라 주세요.');
	const starts = parseKstDateTime(text(form, 'startsAt'));
	const ends = parseKstDateTime(text(form, 'endsAt'));
	if (Number.isNaN(starts)) errors.push('표시 시작 형식이 틀렸어요.');
	if (Number.isNaN(ends)) errors.push('표시 끝 형식이 틀렸어요.');
	const startsAt = starts ?? now;
	if (ends !== null && !Number.isNaN(ends) && ends <= startsAt) {
		errors.push('표시 끝은 시작보다 뒤여야 해요.');
	}
	return done(errors, {
		kind: kind ?? 'notice',
		title: title(form, errors),
		body: body(form, errors, false),
		startsAt,
		endsAt: ends
	});
}
