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
