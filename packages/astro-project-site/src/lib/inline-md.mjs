// A tiny inline-Markdown renderer for config text (taglines, card bodies) that lands in `set:html`. Supports code
// spans, links, **strong** and *em*; everything else is HTML-escaped, and link hrefs are allowlisted, so the output
// is safe to inject.

/** @param {string} s */
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const SAFE_HREF = /^(?:\/|#|\.\/|\.\.\/|https:\/\/|http:\/\/|mailto:)/i;
const LINK = /\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g;

/** @param {string} s already-escaped text */
const emphasis = (s) => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');

/**
 * Links first (stashed behind placeholders so emphasis markers in an href are left alone), then emphasis.
 * @param {string} escaped already-escaped text
 * @param {boolean} [plainLinks] keep only the link text (for output that already sits inside an `<a>`)
 */
function formatText(escaped, plainLinks = false) {
  /** @type {string[]} */
  const links = [];
  const stashed = escaped.replace(LINK, (_, label, href) => {
    if (plainLinks || !SAFE_HREF.test(href)) return emphasis(label);
    links.push(`<a href="${href}">${emphasis(label)}</a>`);
    return `\u0001${links.length - 1}\u0001`;
  });
  return emphasis(stashed).replace(/\u0001(\d+)\u0001/g, (_, i) => links[Number(i)]);
}

/**
 * @param {string} text
 * @param {boolean} [plainLinks]
 * @returns {string} safe HTML
 */
export function inlineMarkdown(text, plainLinks = false) {
  return String(text)
    .replace(/\u0001/g, '')
    .split(/(`[^`]*`)/)
    .map((part, i) => (i % 2 ? `<code>${escapeHtml(part.slice(1, -1))}</code>` : formatText(escapeHtml(part), plainLinks)))
    .join('');
}

/**
 * Like `inlineMarkdown` but links are reduced to their text, so the result can sit inside an `<a>` without nesting.
 * @param {string} text
 * @returns {string} safe HTML
 */
export const inlineMarkdownText = (text) => inlineMarkdown(text, true);
