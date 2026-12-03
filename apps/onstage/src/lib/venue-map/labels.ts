// 지도 위 글자(부스 번호·이름, 시설 이름)의 크기와 줄임. SVG 글자는 줄을 바꾸지 않으므로 도형 폭에 맞춰
// 잘라서 "…"을 붙인다. 글자 폭은 실제로 재지 않고 어림한다(한중일 글자 1em, 나머지 0.6em) — 수백 개를
// 그릴 때마다 글자 폭을 재면 느리고, 약간 넉넉하게 잘려도 부스 카드·목록에서 전체 이름을 볼 수 있다.
import type { Locale } from '$lib/i18n';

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
