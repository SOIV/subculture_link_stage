/**
 * 장애·공지 입력 검사 — 비상용 관리 페이지(/status/admin, 폼)와 서버 간 관리 API(/api/status/manage, JSON)가
 * **같은 규칙**을 쓴다. 입력 모양만 다르다:
 * - 폼(formFields): 시각은 datetime-local(한국 시간), 체크박스는 'on'
 * - JSON(jsonFields): 시각은 ISO 8601 문자열(또는 null), 참거짓은 true/false
 * 화면(+page.server.ts)·라우트와 떨어뜨려 테스트한다.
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

/** 입력 읽기 — 폼·JSON 공통 */
export type Fields = {
	text(name: string): string;
	list(name: string): string[];
	flag(name: string): boolean;
	/** 시각 → ms. 비었으면 null, 형식이 틀리면 NaN */
	time(name: string): number | null;
	has(name: string): boolean;
};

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

const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;

/** ISO 8601(시간대 포함) → ms. null·빈 문자열은 null, 그 밖의 모양은 NaN */
export function parseIsoTime(value: unknown): number | null {
	if (value === null || value === undefined || value === '') return null;
	if (typeof value !== 'string' || value.length > 40 || !ISO_TIME.test(value)) return NaN;
	const ms = Date.parse(value);
	return Number.isFinite(ms) ? ms : NaN;
}

export function formFields(form: FormData): Fields {
	const text = (name: string) => {
		const v = form.get(name);
		return typeof v === 'string' ? v.trim() : '';
	};
	return {
		text,
		list: (name) => form.getAll(name).filter((v): v is string => typeof v === 'string'),
		flag: (name) => form.get(name) === 'on',
		time: (name) => parseKstDateTime(text(name)),
		has: (name) => form.has(name)
	};
}

export function jsonFields(body: Record<string, unknown>): Fields {
	return {
		text: (name) => (typeof body[name] === 'string' ? (body[name] as string).trim() : ''),
		list: (name) =>
			Array.isArray(body[name])
				? (body[name] as unknown[]).filter((v): v is string => typeof v === 'string')
				: [],
		flag: (name) => body[name] === true,
		time: (name) => parseIsoTime(body[name]),
		has: (name) => Object.hasOwn(body, name)
	};
}

function oneOf<T extends string>(value: string, options: readonly T[]): T | null {
	return (options as readonly string[]).includes(value) ? (value as T) : null;
}

export function parseId(form: FormData): number | null {
	return parseIdText(formFields(form).text('id'));
}

export function parseIdText(value: string): number | null {
	if (!/^\d{1,15}$/.test(value)) return null;
	const id = Number(value);
	return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function title(f: Fields, errors: string[]): string {
	const v = f.text('title');
	if (!v) errors.push('제목을 적어 주세요.');
	else if (v.length > TITLE_MAX) errors.push(`제목은 ${TITLE_MAX}자까지예요.`);
	return v;
}

function body(f: Fields, errors: string[], required = true): string {
	const v = f.text('body');
	if (required && !v) errors.push('본문을 적어 주세요.');
	else if (v.length > BODY_MAX) errors.push(`본문은 ${BODY_MAX}자까지예요.`);
	return v;
}

/** 모르는 구성 요소 키는 버린다 */
function components(f: Fields): ComponentKey[] {
	const picked = f.list('components');
	return COMPONENT_KEYS.filter((k) => picked.includes(k));
}

function impact(f: Fields, errors: string[]): IncidentImpact {
	const v = oneOf(f.text('impact'), INCIDENT_IMPACTS);
	if (!v) errors.push('영향도를 골라 주세요.');
	return v ?? 'minor';
}

function status(f: Fields, errors: string[]): IncidentStatus {
	const v = oneOf(f.text('status'), INCIDENT_STATUSES);
	if (!v) errors.push('상태를 골라 주세요.');
	return v ?? 'investigating';
}

function startedAt(f: Fields, errors: string[], now: number): number {
	const v = f.time('startedAt');
	if (v === null) return now;
	if (Number.isNaN(v)) errors.push('시작 시각 형식이 틀렸어요.');
	else if (v > now + 60_000) errors.push('시작 시각이 미래예요.');
	return v;
}

const done = <T>(errors: string[], value: T): FormResult<T> =>
	errors.length ? { ok: false, errors } : { ok: true, value };

/* ── 공통 규칙 (Fields) ─────────────────────────────────────── */

export function validateNewIncident(f: Fields, now: number) {
	const errors: string[] = [];
	return done(errors, {
		title: title(f, errors),
		impact: impact(f, errors),
		status: status(f, errors),
		components: components(f),
		body: body(f, errors),
		published: f.flag('publish'),
		startedAt: startedAt(f, errors, now)
	});
}

export function validateIncidentMeta(f: Fields, now: number) {
	const errors: string[] = [];
	return done(errors, {
		title: title(f, errors),
		impact: impact(f, errors),
		components: components(f),
		startedAt: startedAt(f, errors, now)
	});
}

export function validateIncidentUpdate(f: Fields) {
	const errors: string[] = [];
	return done(errors, { status: status(f, errors), body: body(f, errors) });
}

export function validateNotice(f: Fields, now: number) {
	const errors: string[] = [];
	const kind: NoticeKind | null = oneOf(f.text('kind'), NOTICE_KINDS);
	if (!kind) errors.push('종류를 골라 주세요.');
	const starts = f.time('startsAt');
	const ends = f.time('endsAt');
	if (Number.isNaN(starts)) errors.push('표시 시작 형식이 틀렸어요.');
	if (Number.isNaN(ends)) errors.push('표시 끝 형식이 틀렸어요.');
	const startsAt = starts ?? now;
	if (ends !== null && !Number.isNaN(ends) && ends <= startsAt) {
		errors.push('표시 끝은 시작보다 뒤여야 해요.');
	}
	return done(errors, {
		kind: kind ?? 'notice',
		title: title(f, errors),
		body: body(f, errors, false),
		startsAt,
		endsAt: ends
	});
}

/* ── 비상용 관리 페이지 폼 ───────────────────────────────────── */

const withId = <T>(id: number | null, result: FormResult<T>): FormResult<T & { id: number }> => {
	if (id === null) {
		return { ok: false, errors: ['장애를 찾을 수 없어요.', ...(result.ok ? [] : result.errors)] };
	}
	return result.ok ? { ok: true, value: { ...result.value, id } } : result;
};

export function parseNewIncident(form: FormData, now: number) {
	return validateNewIncident(formFields(form), now);
}

export function parseIncidentMeta(form: FormData, now: number) {
	return withId(parseId(form), validateIncidentMeta(formFields(form), now));
}

export function parseIncidentUpdate(form: FormData) {
	return withId(parseId(form), validateIncidentUpdate(formFields(form)));
}

export function parseNotice(form: FormData, now: number) {
	return validateNotice(formFields(form), now);
}
