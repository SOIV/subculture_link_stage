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

// --- 부스 글자 배치(2026-12-03 손보기) ---------------------------------------------------------------
// 전에는 글자 크기를 부스 짧은 변 비율로만 정해서, 넓지만 낮은 부스는 이름이 안 보이고 큰 부스는 글자가
// 너무 커서 이름이 잘렸다. 이제는 "화면에서 몇 픽셀로 보이는지"를 기준으로 정한다.
//
// 라벨 규칙(확대 수준 = 1m가 몇 픽셀인지, scale)
// 1. 번호: 부스 안에 9px 이상으로 들어가면 보인다(최대 20px). 안 들어가면 번호·이름 모두 숨긴다.
// 2. 이름: 번호 아래 남은 칸에 9px 이상(최대 15px)으로 한 줄에 다 들어가면 한 줄.
// 3. 한 줄이 안 되면 두 줄로 나눠(띄어쓰기·'/'·'·' 기준, 없으면 글자 가운데) 9px 이상 들어가면 두 줄.
// 4. 그래도 안 되면 9px로 두 줄(높이가 모자라면 한 줄) — 넘치는 줄 끝을 "…"로 줄인다. 줄이고 남는 글자가
//    3자보다 적으면(예: "대…") 그 줄은 그리지 않는다.
// 5. 9px 한 줄도 안 들어가면 이름은 숨기고 번호만(확대하면 보이고, 부스를 누르면 카드에 전체 이름).
export const NUMBER_MAX_PX = 20;
export const NAME_MAX_PX = 15;
export const MIN_VISIBLE_CHARS = 3;

/** 어림한 글자 폭(em). */
export function textEm(text: string): number {
	let width = 0;
	for (const char of text) width += charWidth(char);
	return width;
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
		if (index === chars.length - 1) return;
		// 띄어쓰기는 지우고, 구분 기호는 윗줄 끝에 남긴다.
		const isSpace = /\s/.test(char);
		const isMark = /[/·・:：,、]/.test(char);
		if (!isSpace && !isMark) return;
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
		lines = [chars.slice(0, at).join(''), chars.slice(at).join('')];
	}
	return lines[0] && lines[1] ? lines : null;
}

export type BoothLabelLayout = {
	/** 번호 글자 크기(미터 단위), 세로 가운데 y. */
	number: { text: string; size: number; y: number };
	/** 이름 줄들(0~2줄). */
	name: { lines: { text: string; y: number }[]; size: number } | null;
};

/**
 * 부스 하나의 글자 배치. width·height는 부스 크기(미터, 회전 전), [cx, cy]는 가운데, scale은 1m당 픽셀.
 * 번호가 들어가지 않으면 null.
 */
export function layoutBoothLabel(
	number: string,
	name: string | null,
	width: number,
	height: number,
	[, cy]: [number, number],
	scale: number,
	minPx = MIN_LABEL_PX
): BoothLabelLayout | null {
	if (scale <= 0) return null;
	const min = minPx / scale;
	const availW = width * 0.88;
	const availH = height * 0.86;
	const hasName = Boolean(name && name.trim());
	const numberSize = Math.min(
		NUMBER_MAX_PX / scale,
		availH * (hasName ? 0.42 : 0.7),
		availW / Math.max(textEm(number), 1)
	);
	if (numberSize < min) return null;
	const numberBlock = numberSize * 1.15;

	let nameLayout: { lines: string[]; size: number } | null = null;
	if (hasName && name) {
		const text = name.trim();
		const roomH = availH - numberBlock;
		const max = NAME_MAX_PX / scale;
		const one = Math.min(max, roomH / 1.2, availW / textEm(text));
		const split = splitTwoLines(text);
		const two = split
			? Math.min(max, roomH / 2.4, availW / Math.max(textEm(split[0]), textEm(split[1])))
			: 0;
		if (one >= min && one >= two * 0.8) nameLayout = { lines: [text], size: one };
		else if (split && two >= min) nameLayout = { lines: split, size: two };
		else if (one >= min) nameLayout = { lines: [text], size: one };
		else if (split && roomH / 2.4 >= min) {
			const first = fitLabel(split[0], availW, min);
			// 윗줄부터 잘리면 아랫줄은 뺀다("세가/ 아…"처럼 끊긴 두 줄이 되지 않게).
			nameLayout = {
				lines: first === split[0] ? [first, fitLabel(split[1], availW, min)] : [first],
				size: min
			};
		} else if (roomH / 1.2 >= min) {
			nameLayout = { lines: [fitLabel(text, availW, min)], size: min };
		}
		if (nameLayout) {
			// 줄인 줄에 남는 글자가 MIN_VISIBLE_CHARS보다 적으면(예: "대…") 그 줄은 그리지 않는다.
			const keep: string[] = [];
			for (const line of nameLayout.lines) {
				if (!line) break;
				if (line.endsWith('…') && [...line].length - 1 < MIN_VISIBLE_CHARS) break;
				keep.push(line);
			}
			// 아랫줄을 뺐으면 윗줄 끝에 이어지는 글이 있다는 표시를 붙인다("세가/" → "세가…").
			const last = keep.at(-1);
			if (last && keep.length < nameLayout.lines.length && !last.endsWith('…')) {
				keep[keep.length - 1] = `${last.replace(/[\s/·・:：,、]+$/u, '')}…`;
			}
			nameLayout = keep.length > 0 ? { ...nameLayout, lines: keep } : null;
		}
	}

	const nameBlock = nameLayout ? nameLayout.lines.length * nameLayout.size * 1.2 : 0;
	const top = cy - (numberBlock + nameBlock) / 2;
	return {
		number: { text: number, size: numberSize, y: top + numberBlock / 2 },
		name: nameLayout
			? {
					size: nameLayout.size,
					lines: nameLayout.lines.map((line, index) => ({
						text: line,
						y: top + numberBlock + nameLayout!.size * 1.2 * (index + 0.5)
					}))
				}
			: null
	};
}
