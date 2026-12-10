// 지도 위 글자(부스 번호·이름, 시설 이름)의 크기와 줄임. SVG 글자는 줄을 바꾸지 않으므로 도형 폭에 맞춰
// 잘라서 "…"을 붙인다. 글자 폭은 실제로 재지 않고 어림한다(한중일 글자 1em, 나머지 0.6em) — 수백 개를
// 그릴 때마다 글자 폭을 재면 느리고, 약간 넉넉하게 잘려도 부스 카드·목록에서 전체 이름을 볼 수 있다.
import type { Locale } from '$lib/i18n';
import { shapeBounds } from './geometry';
import type { MapRect, VenueMapFeature, VenueMapLabel } from './types';

const WIDE = /[ᄀ-ᇿ⺀-鿿가-힯豈-﫿＀-｠￠-￦]/u;

function charWidth(char: string): number {
	return WIDE.test(char) ? 1 : 0.6;
}

/** 글자 크기(em과 같은 단위)로 폭 maxWidth 안에 들어가게 자른다. 한 글자도 안 들어가면 빈 문자열. */
export function fitLabel(text: string, maxWidth: number, fontSize: number): string {
	if (fontSize <= 0 || maxWidth <= 0) return '';
	const chars = [...text];
	const total = chars.reduce((sum, char) => sum + charWidth(char) * fontSize, 0);
	if (total <= maxWidth) return text;
	const ellipsis = 1 * fontSize;
	let width = 0;
	let out = '';
	for (const char of chars) {
		const next = width + charWidth(char) * fontSize;
		if (next + ellipsis > maxWidth) break;
		width = next;
		out += char;
	}
	return out ? `${out}…` : '';
}

/** 지도 글자를 읽을 수 있는 가장 작은 화면 크기(픽셀). 이보다 작아지면 그리지 않는다. */
export const MIN_LABEL_PX = 9;

/** 공식 배치도 날짜('YYYY-MM-DD') — 날짜만 있는 값이라 시간대 없이 그 날짜 그대로 쓴다. */
export function formatPlainDate(locale: Locale, value: string | null): string | null {
	if (!value) return null;
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
	if (!match) return null;
	const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
	if (Number.isNaN(date.getTime())) return null;
	return new Intl.DateTimeFormat(locale, {
		year: 'numeric',
		month: 'long',
		day: 'numeric',
		timeZone: 'UTC'
	}).format(date);
}

// 홀 이름 — API의 부스 구역(area)은 번역하지 않는 표시('Hall 3', 'Hall 4·5')로 오고, 홀 시설 이름은 요청
// 언어로 온다(ko '3홀'). 카드·목록과 지도 글자가 같은 이름이 되게 'Hall 번호' 꼴은 화면 언어로 바꾼다.
// 'Hall 3' · '3홀' · '3ホール' · 'ホール3' 꼴만 알아보고, 나머지(예: 'Hall A' 외의 이름)는 그대로 둔다.
const HALL_PATTERNS = [
	/^hall\s*([0-9A-Za-z]+(?:\s*[·・,&/-]\s*[0-9A-Za-z]+)*)$/i,
	/^([0-9A-Za-z]+(?:\s*[·・,&/-]\s*[0-9A-Za-z]+)*)\s*(?:홀|ホール)$/,
	/^ホール\s*([0-9A-Za-z]+(?:\s*[·・,&/-]\s*[0-9A-Za-z]+)*)$/
];

/** 'Hall 3' → ko '3홀', en 'Hall 3', ja '3ホール'. 'Hall 4·5' → '4·5홀' / 'Hall 4·5' / '4・5ホール'. */
export function localizeHallName(locale: Locale, value: string | null): string | null {
	if (!value) return value;
	const text = value.normalize('NFKC').trim();
	for (const pattern of HALL_PATTERNS) {
		const match = pattern.exec(text);
		if (!match) continue;
		const parts = match[1].split(/\s*[·・,&/-]\s*/);
		switch (locale) {
			case 'ko':
				return `${parts.join('·')}홀`;
			case 'ja':
				return `${parts.join('・')}ホール`;
			default:
				return `Hall ${parts.join('·')}`;
		}
	}
	return value;
}

// --- 부스 글자 배치(1단계 화면 마무리, 오너 결정 2026-12-03) -------------------------------------------
// 글자 크기는 부스 크기가 아니라 **화면 확대 수준(1m가 몇 픽셀인지)**으로 정한다 — 같은 확대에서는 모든 부스
// 글자가 같은 크기라 공식 배치도처럼 고르게 보인다. 크기는 최소·최대 픽셀로 묶는다(줌을 풀어도 너무 작지
// 않게, 확대해도 너무 크지 않게).
//
// 라벨 규칙
// 1. 번호 boothNumberPx(scale)(10~16px), 이름 boothNamePx(scale)(9~13px).
// 2. 번호가 부스 안에 안 들어가면 9px까지 줄여 본다. 그래도 안 들어가는 아주 작은 부스는 아무것도 쓰지 않는다.
// 3. 이름은 번호 아래에 한 줄 → 안 되면 두 줄(띄어쓰기·'/'·'·'에서 고르게, 안 되면 폭만큼 채워서) →
//    두 줄로도 넘치면 둘째 줄 끝을 "…"로 줄인다. 높이가 한 줄뿐이면 한 줄 + "…".
// 4. 이름이 한 줄도 안 들어가거나 줄이고 남는 글자가 3자보다 적으면(예: "대…") 번호만.
// 전체 이름은 부스를 누르면 카드에, 목록 보기에 늘 있다.
export const NUMBER_MIN_PX = 9;
export const MIN_VISIBLE_CHARS = 3;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** 확대 수준별 부스 번호 크기(px). 1m=1px 안팎(휴대폰 전체 보기) 10px, 1m=6px 이상 16px. */
export function boothNumberPx(scale: number): number {
	return clamp(4 + 2 * scale, 10, 16);
}

/** 확대 수준별 부스 이름 크기(px). 9~13px. */
export function boothNamePx(scale: number): number {
	return clamp(4 + 1.5 * scale, 9, 13);
}

/** 어림한 글자 폭(em). */
export function textEm(text: string): number {
	let width = 0;
	for (const char of text) width += charWidth(char);
	return width;
}

const BREAK = /[\s/·・:：,、]/;

// 영어 등 로마자 단어 글자. 이런 단어는 중간에서 줄을 바꾸지 않고, 한 줄보다 길면 …로 줄인다(오너 결정
// 2026-12-03 — 'Fictiona / l Studio'처럼 끊기면 읽기 어렵다). 한글·일본어는 글자 사이에서 바꿔도 된다.
const LATIN = /[\p{Script=Latin}\p{N}'’&.-]/u;

/** at 앞뒤 글자가 둘 다 로마자 단어 글자면(단어 한가운데) true. */
function insideLatinWord(chars: string[], at: number): boolean {
	return at > 0 && at < chars.length && LATIN.test(chars[at - 1]) && LATIN.test(chars[at]);
}

/** 이름을 두 줄로 — 띄어쓰기·'/'·'·'·':' 중 폭이 가장 고르게 나뉘는 곳, 없으면 글자 폭 가운데. */
export function splitTwoLines(text: string): [string, string] | null {
	const chars = [...text.trim()];
	if (chars.length < 2) return null;
	const total = textEm(text.trim());
	let best: { at: number; skip: number; diff: number } | null = null;
	let width = 0;
	chars.forEach((char, index) => {
		width += charWidth(char);
		if (index === chars.length - 1 || !BREAK.test(char)) return;
		// 띄어쓰기는 지우고, 구분 기호는 윗줄 끝에 남긴다.
		const isSpace = /\s/.test(char);
		const left = isSpace ? width - charWidth(char) : width;
		const diff = Math.abs(total - width - left);
		if (!best || diff < best.diff) best = { at: index + 1, skip: isSpace ? 1 : 0, diff };
	});
	let lines: [string, string];
	if (best) {
		const { at, skip } = best;
		lines = [
			chars
				.slice(0, at - skip)
				.join('')
				.trim(),
			chars.slice(at).join('').trim()
		];
	} else {
		let acc = 0;
		let at = 1;
		for (let i = 0; i < chars.length; i += 1) {
			acc += charWidth(chars[i]);
			if (acc >= total / 2) {
				at = Math.max(1, Math.min(chars.length - 1, i + 1));
				break;
			}
		}
		// 끊을 곳이 영어 단어 한가운데면 나누지 않는다(한 줄로 두고 …로 줄인다).
		if (insideLatinWord(chars, at)) return null;
		lines = [chars.slice(0, at).join(''), chars.slice(at).join('')];
	}
	return lines[0] && lines[1] ? lines : null;
}

/** 폭(em 단위 maxEm)에 들어가는 만큼 윗줄을 채우고 나머지를 돌려준다. 띄어쓰기 등이 뒤쪽 절반에 있으면 거기서 끊는다. */
export function fillLine(text: string, maxEm: number): [string, string] {
	const chars = [...text];
	let width = 0;
	let end = 0;
	while (end < chars.length && width + charWidth(chars[end]) <= maxEm) {
		width += charWidth(chars[end]);
		end += 1;
	}
	if (end >= chars.length) return [text, ''];
	let cut = end;
	for (let i = end; i > Math.floor(end / 2); i -= 1) {
		if (BREAK.test(chars[i - 1]) || BREAK.test(chars[i])) {
			cut = i;
			break;
		}
	}
	if (cut === 0) cut = Math.max(end, 1);
	if (insideLatinWord(chars, cut)) {
		// 영어 단어 한가운데 — 그 단어 앞에서 끊는다. 첫 단어부터 한 줄보다 길면 그 단어를 …로 줄인다.
		let start = cut;
		while (start > 0 && LATIN.test(chars[start - 1])) start -= 1;
		if (start > 0) cut = start;
		else {
			let wordEnd = cut;
			while (wordEnd < chars.length && LATIN.test(chars[wordEnd])) wordEnd += 1;
			return [
				fitLabel(chars.slice(0, wordEnd).join(''), maxEm, 1),
				chars.slice(wordEnd).join('').trim()
			];
		}
	}
	return [chars.slice(0, cut).join('').trim(), chars.slice(cut).join('').trim()];
}

export type BoothLabelLayout = {
	/** 번호 글자 크기(미터 단위), 세로 가운데 y. */
	number: { text: string; size: number; y: number };
	/** 이름 줄들(0~2줄). */
	name: { lines: { text: string; y: number }[]; size: number } | null;
};

/**
 * 부스 하나의 글자 배치. width·height는 부스 크기(미터, 회전 전), [cx, cy]는 가운데, scale은 1m당 픽셀.
 * 번호가 들어가지 않으면 null. 크기는 미터 단위로 돌려준다(SVG 좌표).
 */
export function layoutBoothLabel(
	number: string,
	name: string | null,
	width: number,
	height: number,
	[, cy]: [number, number],
	scale: number
): BoothLabelLayout | null {
	if (scale <= 0) return null;
	const boxW = width * scale * 0.88;
	const boxH = height * scale * 0.86;
	const numberPx = Math.min(boothNumberPx(scale), boxW / Math.max(textEm(number), 1), boxH / 1.15);
	if (numberPx < NUMBER_MIN_PX) return null;
	const numberBlock = numberPx * 1.15;

	let lines: string[] = [];
	const namePx = boothNamePx(scale);
	const text = name?.trim() ?? '';
	const room = boxH - numberBlock;
	const maxLines = Math.min(2, Math.floor(room / (namePx * 1.2)));
	const maxEm = boxW / namePx;
	if (text && maxLines >= 1) {
		if (textEm(text) <= maxEm) lines = [text];
		else if (maxLines === 1) lines = [fitLabel(text, maxEm, 1)];
		else {
			const split = splitTwoLines(text);
			if (split && textEm(split[0]) <= maxEm && textEm(split[1]) <= maxEm) lines = split;
			else {
				const [first, rest] = fillLine(text, maxEm);
				lines = rest ? [first, fitLabel(rest, maxEm, 1)] : [first];
			}
		}
		// 줄인 줄에 남는 글자가 MIN_VISIBLE_CHARS보다 적으면 그 줄부터 그리지 않는다.
		const keep: string[] = [];
		for (const line of lines) {
			if (!line) break;
			if (line.endsWith('…') && [...line].length - 1 < MIN_VISIBLE_CHARS) break;
			keep.push(line);
		}
		const last = keep.at(-1);
		if (last && keep.length < lines.length && !last.endsWith('…')) {
			keep[keep.length - 1] = `${last.replace(/[\s/·・:：,、]+$/u, '')}…`;
		}
		lines = keep;
	}

	const lineH = namePx * 1.2;
	const totalPx = numberBlock + lines.length * lineH;
	const topPx = -totalPx / 2;
	const toM = (px: number) => px / scale;
	return {
		number: { text: number, size: toM(numberPx), y: cy + toM(topPx + numberBlock / 2) },
		name:
			lines.length > 0
				? {
						size: toM(namePx),
						lines: lines.map((line, index) => ({
							text: line,
							y: cy + toM(topPx + numberBlock + lineH * (index + 0.5))
						}))
					}
				: null
	};
}

/** 무대·객석 같은 큰 구역 이름 크기(px) — 확대와 함께 조금 커지되 11~15px. 늘 보인다. */
export function zoneLabelPx(scale: number): number {
	return clamp(9 + scale, 11, 15);
}

/** 시설 아이콘 크기(px) — 13~22px. */
export function facilityIconPx(scale: number): number {
	return clamp(6 + 3 * scale, 13, 22);
}

/**
 * 무대·객석 같은 구역 이름 — 늘 구역 **안**에 보인다(오너 결정 2026-12-03). zoneLabelPx 크기로 한 줄이
 * 안 들어가면 글자를 줄여 맞추고, 두 줄로 나누면 더 크게 들어가면 두 줄로 쓴다. 숨기지 않는다.
 * width·height는 구역 안쪽 크기(미터). 크기는 미터 단위로 돌려준다.
 */
export function layoutZoneLabel(
	text: string,
	width: number,
	height: number,
	scale: number
): { lines: string[]; size: number } | null {
	const value = text.trim();
	if (!value || scale <= 0 || width <= 0 || height <= 0) return null;
	const max = zoneLabelPx(scale) / scale;
	const availW = width * 0.9;
	const availH = height * 0.85;
	const one = Math.min(max, availW / Math.max(textEm(value), 0.6), availH / 1.2);
	const split = splitTwoLines(value);
	const two = split
		? Math.min(max, availW / Math.max(textEm(split[0]), textEm(split[1])), availH / 2.4)
		: 0;
	return split && two > one * 1.15 ? { lines: split, size: two } : { lines: [value], size: one };
}

// --- 게이트·홀 바깥 구역(2단계) -------------------------------------------------------------------------

const GATE_SUFFIX = /\s*(?:gate|게이트|ゲート)$/i;
const GATE_PREFIX = /^(?:gate|게이트|ゲート)\s*/i;

/** 게이트 이름의 짧은 꼴 — '1A GATE' → '1A', 'Gate 2' → '2'. 줄일 수 없으면 그대로. 지도에서 덜 확대했을 때 쓴다. */
export function gateShortLabel(label: string): string {
	const text = label.normalize('NFKC').trim();
	const short = text.replace(GATE_SUFFIX, '').replace(GATE_PREFIX, '').trim();
	// 번호가 든 짧은 꼴('1A')만 — '입장 게이트' → '입장'처럼 뜻이 흐려지는 것은 그대로 둔다.
	return short.length <= 4 && /\d/.test(short) ? short : text;
}

// --- 좁고 긴 구역의 세로 이름(오너 요청 2026-12-09) ------------------------------------------------------
// 세로로 긴 좁은 구역('타치노미존', '먹거리존', '본부석')은 가로로 쓰면 두세 줄로 쪼개지거나 아주 작아져 읽기
// 어렵다. 이럴 때 이름을 세로로 세운다. 가로 규칙(layoutZoneLabel)은 그대로 두고, 아래 조건이 모두 맞을 때만:
// 1. 도형이 세로로 길다 — 높이 ≥ 너비 × VERTICAL_MIN_RATIO.
// 2. 가로 한 줄로는 제 크기(zoneLabelPx)에 못 들어간다.
// 3. 세로로 쓰면 가로(한 줄로 줄이거나 두 줄로 나눈 것)보다 크게 들어간다 — 가로가 한 줄(줄인 것)이면 15%
//    넘게 커야, 두 줄이 띄어쓰기에서 나뉘면 더 커야, 낱말 한가운데서 나뉘면 같기만 해도. 세로로도 안
//    들어가면(더 작아지면) 기존 가로 규칙대로.
// 쓰는 방식은 글자 종류로 고른다:
// - 'upright' 글자를 세워 위에서 아래로(한글·일본어). 한 글자씩 놓으므로 브라우저마다 writing-mode 지원이
//   달라도 같게 보인다. 'ー'·괄호·물결처럼 세로쓰기에서 눕히는 글자는 90° 돌린다.
// - 'rotated' 줄 전체를 시계 방향 90° 돌려 위에서 아래로 읽게(영문·숫자 단어). 로마자·숫자가 3자 넘게 이어지면
//   글자를 하나씩 세우면 읽기 어렵다('FOOD'를 F/O/O/D로). 'A구역'·'2F'처럼 짧은 것은 세운다.
export const VERTICAL_MIN_RATIO = 1.5;

const LATIN_RUN = /[\p{Script=Latin}\p{N}]{3,}/u;
// 세로로 세울 때 90° 돌리는 글자(장음·대시·물결·말줄임·괄호류).
const ROTATE_IN_VERTICAL = /[ー－―‐\-~〜～…‥()（）[\]［］{}｛｝「」『』【】〈〉《》<>＜＞]/u;

export type VerticalZoneLabel =
	| {
			mode: 'upright';
			size: number;
			/** 글자 하나씩. offset은 가운데에서 세로 거리(미터), rotate는 90° 돌려 놓을 글자. */
			chars: { text: string; offset: number; rotate: boolean; dx?: number }[];
	  }
	| { mode: 'rotated'; size: number; text: string };

/** 세로 이름을 어떤 방식으로 쓸지 — 로마자·숫자가 3자 넘게 이어지면 줄째 돌리고, 아니면 글자를 세운다. */
export function verticalMode(text: string): 'upright' | 'rotated' {
	return LATIN_RUN.test(text) ? 'rotated' : 'upright';
}

/**
 * 좁고 긴 구역 이름을 세로로 쓸 배치. 세로가 낫지 않으면 null(그때는 layoutZoneLabel 가로 규칙).
 * width·height는 화면에 보이는 방향 그대로의 안쪽 크기(미터). 크기는 미터 단위로 돌려준다.
 */
export function layoutVerticalZoneLabel(
	text: string,
	width: number,
	height: number,
	scale: number
): VerticalZoneLabel | null {
	const value = text.trim();
	if (!value || scale <= 0 || width <= 0 || height <= 0) return null;
	if (height < width * VERTICAL_MIN_RATIO) return null;
	const max = zoneLabelPx(scale) / scale;
	const availW = width * 0.9;
	const availH = height * 0.85;
	const oneLine = Math.min(max, availW / Math.max(textEm(value), 0.6), availH / 1.2);
	if (oneLine >= max - 1e-9) return null;
	const horizontal = layoutZoneLabel(value, width, height, scale);
	if (!horizontal) return null;
	// 가로 두 줄이 띄어쓰기 등에서 나뉘면('디저트 / 덕후존') 같은 크기일 때 가로를 둔다 — 낱말 한가운데서
	// 나뉠 때('먹거 / 리존')만 같은 크기여도 세로로.
	const splitAtBreak = horizontal.lines.length > 1 && BREAK.test(value);
	const better = (size: number) =>
		horizontal.lines.length > 1
			? splitAtBreak
				? size > horizontal.size * 1.01
				: size >= horizontal.size - 1e-9
			: size > horizontal.size * 1.15;

	if (verticalMode(value) === 'rotated') {
		const size = Math.min(max, availH / textEm(value), availW / 1.2);
		return better(size) ? { mode: 'rotated', size, text: value } : null;
	}
	const size = Math.min(max, availH / stackedEm(value), availW / 1.1);
	if (!better(size)) return null;
	return { mode: 'upright', size, chars: stackChars(value, size) };
}

/** 세로로 쌓은 길이(em) — 글자 하나가 1em 칸, 띄어쓰기는 0.5em 틈. */
function stackedEm(value: string): number {
	return [...value.replace(/\s+/g, ' ')].reduce((sum, char) => sum + (char === ' ' ? 0.5 : 1), 0);
}

/** 글자를 위에서 아래로 쌓은 자리(가운데 기준 세로 거리, 미터). 띄어쓰기는 그리지 않는다. */
function stackChars(
	value: string,
	size: number
): { text: string; offset: number; rotate: boolean }[] {
	let at = -stackedEm(value) / 2;
	const placed: { text: string; offset: number; rotate: boolean }[] = [];
	for (const char of value.replace(/\s+/g, ' ')) {
		if (char !== ' ') {
			placed.push({ text: char, offset: (at + 0.5) * size, rotate: ROTATE_IN_VERTICAL.test(char) });
		}
		at += char === ' ' ? 0.5 : 1;
	}
	return placed;
}

// --- 구역 이름 글자(LABEL, 2026-12-09 계약) ------------------------------------------------------------
// 도형 없이 글자만, shape 상자(미터, 회전 전) 안에 가장 크게. 배치도 에디터(scls-platform apps/map-editor
// label-text.ts)와 같은 규칙: 너비 어림(한중일 1, 띄어쓰기 0.5, 그 밖 0.6), 줄 높이 1.15, 가장자리 여유 0.92.
// - horizontal: 한 줄, 또는 상자가 좁으면 띄어쓰기에서만 줄을 나눈다(줄 수는 글자가 가장 커지는 쪽).
// - vertical: 글자를 위에서 아래로 하나씩 세워 쌓는다(띄어쓰기는 반 칸) — 좁고 긴 구역 세로 이름과 같은 모양.
// 화면에서 MAP_LABEL_MIN_PX보다 작아지면 그리지 않는다(줄 이름 'CA' 같은 작은 글자는 확대하면 보인다).
const MAP_LABEL_LINE = 1.15;
const MAP_LABEL_FILL = 0.92;
export const MAP_LABEL_MIN_PX = MIN_LABEL_PX;

const labelUnits = (text: string) =>
	[...text].reduce((sum, char) => sum + (char === ' ' ? 0.5 : charWidth(char)), 0);

export type MapLabelLayout =
	| { mode: 'horizontal'; size: number; lines: string[] }
	| Extract<VerticalZoneLabel, { mode: 'upright' }>;

/** LABEL 글자 배치. width·height는 상자 크기(미터, 회전 전). 크기는 미터 단위. 글자가 없으면 null. */
export function layoutMapLabel(
	text: string,
	width: number,
	height: number,
	mode: 'horizontal' | 'vertical'
): MapLabelLayout | null {
	const paragraphs = labelParagraphs(text);
	if (paragraphs.length === 0 || width <= 0 || height <= 0) return null;
	if (mode === 'vertical') {
		// 열(줄바꿈 \n마다 한 열) 너비 1em, 열 사이 MAP_LABEL_COLUMN_GAP.
		const across = paragraphs.length + (paragraphs.length - 1) * MAP_LABEL_COLUMN_GAP;
		const tall = Math.max(...paragraphs.map(stackedEm), 1);
		const size = Math.min((width * MAP_LABEL_FILL) / across, (height * MAP_LABEL_FILL) / tall);
		return verticalAt(paragraphs, size);
	}
	if (paragraphs.length > 1) {
		// 줄바꿈(\n)으로 정한 줄 그대로 — 위에서 아래로.
		const widest = Math.max(...paragraphs.map(labelUnits), 0.6);
		const size = Math.min(
			(width * MAP_LABEL_FILL) / widest,
			(height * MAP_LABEL_FILL) / (paragraphs.length * MAP_LABEL_LINE)
		);
		return { mode: 'horizontal', size, lines: paragraphs };
	}
	const value = paragraphs[0];
	const words = value.split(' ');
	let best: { size: number; lines: string[] } = { size: 0, lines: [value] };
	for (let count = 1; count <= words.length; count += 1) {
		const per = Math.ceil(words.length / count);
		const lines: string[] = [];
		for (let i = 0; i < words.length; i += per) lines.push(words.slice(i, i + per).join(' '));
		const widest = Math.max(...lines.map(labelUnits), 0.6);
		const size = Math.min(
			(width * MAP_LABEL_FILL) / widest,
			(height * MAP_LABEL_FILL) / (lines.length * MAP_LABEL_LINE)
		);
		if (size > best.size) best = { size, lines };
	}
	return { mode: 'horizontal', ...best };
}

/** 세로 열 사이 간격(em). */
const MAP_LABEL_COLUMN_GAP = 0.3;

/**
 * LABEL 글자의 줄(\n으로 나눔, 2026-12-10 계약 — '트친\n만남의 광장'). 줄마다 띄어쓰기를 하나로 줄이고
 * 빈 줄은 뺀다. 줄바꿈이 없으면 한 줄.
 */
function labelParagraphs(text: string): string[] {
	return text
		.split(/\r?\n/)
		.map((line) => line.trim().replace(/\s+/g, ' '))
		.filter(Boolean);
}

/** 세로 배치 — 열마다 위에서 아래로 쌓고(열마다 세로 가운데), 첫 줄이 왼쪽 열(오너 결정 2026-12-10). */
function verticalAt(
	paragraphs: string[],
	size: number
): Extract<MapLabelLayout, { mode: 'upright' }> {
	const step = size * (1 + MAP_LABEL_COLUMN_GAP);
	const first = (-(paragraphs.length - 1) * step) / 2;
	const chars = paragraphs.flatMap((column, index) =>
		stackChars(column, size).map((char) =>
			paragraphs.length > 1 ? { ...char, dx: first + index * step } : char
		)
	);
	return { mode: 'upright', size, chars };
}

/**
 * 지금 확대 수준(scale = 1m당 픽셀)에서 그릴 LABEL 배치. 화면에서 MAP_LABEL_MIN_PX(9px)보다 작아지면
 * - 줄 이름('CA' 등, isRowLabel)은 숨긴다(null) — 확대하면 보인다.
 * - 구역 이름은 숨기지 않고 9px로 키워 그린다(가운데 기준, 상자를 조금 넘쳐도 된다 — 오너 결정 2026-12-10).
 *   그래서 구역 이름 LABEL은 늘 보이고, 같은 이름 구역의 자체 이름 글자는 늘 숨는다(zonesNamedByLabels).
 */
export function layoutMapLabelAt(
	text: string,
	width: number,
	height: number,
	mode: 'horizontal' | 'vertical',
	scale: number
): MapLabelLayout | null {
	if (scale <= 0) return null;
	const layout = layoutMapLabel(text, width, height, mode);
	if (!layout) return null;
	const min = MAP_LABEL_MIN_PX / scale;
	if (layout.size >= min) return layout;
	if (isRowLabel(text)) return null;
	if (layout.mode === 'horizontal') return { ...layout, size: min };
	return verticalAt(labelParagraphs(text), min);
}

/** 줄 이름('CA'·'B1'처럼 로마자·숫자 1~4자) — 구역 이름보다 작고 진하지 않게 그린다. */
export function isRowLabel(text: string): boolean {
	return /^[\p{Script=Latin}\p{N}-]{1,4}$/u.test(text.trim());
}

/** 이름 비교용 — NFKC, 띄어쓰기 없앰, 소문자('기업 부스' = '기업부스'). */
export function sameNameKey(text: string): string {
	return text.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}

/**
 * 같은 이름의 LABEL 글자가 안에 있는 구역·시설 id — 지도에서 그 구역 자체 이름 글자는 숨기고 LABEL만 보인다
 * (같은 이름이 두 번 보이지 않게). 구역 목록·검색·정보 카드에는 구역 이름이 그대로 있다.
 * 판단: 이름이 같고(sameNameKey — 띄어쓰기·전각/반각·대소문자 무시) LABEL 상자가 구역을 감싸는 사각형과
 * 겹치거나 LABEL_NEAR_M(5m — 통로 하나) 안에 붙어 있을 때. 공식 배치도처럼 이름 글자를 구역 바로 옆·아래에
 * 두는 경우가 많아서(코믹월드 WINTER 2026: '기업 부스'·'서울디저트페어' 글자가 구역에서 1.5~1.7m 떨어짐)
 * '안에 있을 때'로는 못 잡는다. 이름만 같고 멀리 떨어진 글자(다른 홀의 '기업부스' 등)는 그 구역의 이름이
 * 아니라서 숨기지 않는다. 같은 층에서 지금 화면에 그리는 LABEL만 넘긴다(LABEL이 작아 안 그려질 때는 구역
 * 이름이 대신 보이게).
 */
export function zonesNamedByLabels(
	features: readonly VenueMapFeature[],
	labels: readonly VenueMapLabel[]
): Set<string> {
	const hidden = new Set<string>();
	if (labels.length === 0) return hidden;
	const byName = new Map<string, VenueMapLabel[]>();
	for (const label of labels) {
		const key = sameNameKey(label.label);
		byName.set(key, [...(byName.get(key) ?? []), label]);
	}
	for (const feature of features) {
		if (!feature.label || feature.shape.type === 'line') continue;
		const candidates = byName.get(sameNameKey(feature.label));
		if (!candidates) continue;
		const box = shapeBounds(feature.shape);
		const near = candidates.some((label) => rectGap(box, shapeBounds(label.shape)) <= LABEL_NEAR_M);
		if (near) hidden.add(feature.id);
	}
	return hidden;
}

/** 구역 이름 글자가 그 구역의 이름으로 볼 만큼 가까운 거리(미터). */
export const LABEL_NEAR_M = 5;

/** 두 사각형 사이 거리(미터) — 겹치면 0. */
function rectGap(a: MapRect, b: MapRect): number {
	const dx = Math.max(0, a.x - (b.x + b.width), b.x - (a.x + a.width));
	const dy = Math.max(0, a.y - (b.y + b.height), b.y - (a.y + a.height));
	return Math.hypot(dx, dy);
}
