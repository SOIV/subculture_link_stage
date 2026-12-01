/**
 * 장애·공지 본문 → HTML. 서버에서만 부른다(공개 데이터에는 HTML로 싣는다).
 *
 * 관리자만 쓰는 글이지만 그래도 막아 둔다 — 쓸 수 있는 서식은 이것뿐이다:
 * - 빈 줄 = 문단, 줄바꿈 = 줄바꿈, `- `로 시작하는 줄들 = 목록
 * - `**굵게**`, `` `코드` ``, `[글자](https://…)`, 그냥 적은 https:// 주소는 링크
 * 그 밖의 HTML·기호는 글자 그대로 보인다. 링크는 http(s)·mailto만, 새 창 + noopener.
 */

const ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

export function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

function safeUrl(href: string): string | null {
	try {
		const url = new URL(href);
		return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
	} catch {
		return null;
	}
}

function link(href: string, text: string): string {
	const url = safeUrl(href);
	if (!url) return escapeHtml(text);
	return `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`;
}

const INLINE =
	/\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)|(https?:\/\/[^\s<>"']*[^\s<>"'.,;:!?)\]])|\*\*([^*\n]+)\*\*|`([^`\n]+)`/g;

function inline(source: string): string {
	let out = '';
	let last = 0;
	for (const match of source.matchAll(INLINE)) {
		out += escapeHtml(source.slice(last, match.index));
		const [whole, linkText, linkHref, bareUrl, bold, code] = match;
		if (linkText !== undefined) out += link(linkHref, linkText);
		else if (bareUrl !== undefined) out += link(bareUrl, bareUrl);
		else if (bold !== undefined) out += `<strong>${escapeHtml(bold)}</strong>`;
		else if (code !== undefined) out += `<code>${escapeHtml(code)}</code>`;
		else out += escapeHtml(whole);
		last = match.index + whole.length;
	}
	return out + escapeHtml(source.slice(last));
}

const LIST_ITEM = /^\s*[-*]\s+/;

export function renderRichText(source: string): string {
	const blocks = source
		.replace(/\r\n?/g, '\n')
		.split(/\n[ \t]*\n/)
		.map((block) => block.replace(/^\n+|\n+$/g, ''))
		.filter((block) => block.trim() !== '');
	return blocks
		.map((block) => {
			const lines = block.split('\n');
			if (lines.every((line) => LIST_ITEM.test(line))) {
				return `<ul>${lines.map((line) => `<li>${inline(line.replace(LIST_ITEM, ''))}</li>`).join('')}</ul>`;
			}
			return `<p>${lines.map(inline).join('<br>')}</p>`;
		})
		.join('');
}
