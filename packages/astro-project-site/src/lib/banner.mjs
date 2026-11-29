// The `banner` option's dismissal. A dismissed banner is remembered in localStorage under a key from its `id`, or
// from a hash of its text when there is none, so a new announcement shows again by itself. A tiny inline script in
// the <head> of every page (BaseLayout's, and Starlight's `head` for docs) marks <html data-banner-hidden> before
// the first paint, so a dismissed banner never flashes; theme.css then gives it no height. That is the site banner
// only (`data-site`); a project's own <Banner> elsewhere hides itself when its script runs.

/**
 * FNV-1a (32-bit) of a string, as 8 hex digits: short, stable across builds, no dependency.
 * @param {string} text
 */
export function fnv1a(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * The localStorage key a dismissal is remembered under.
 * @param {{ text: string, id?: string }} banner
 */
export const bannerKey = (banner) => `site-banner:${banner.id ?? fnv1a(banner.text)}`;

/**
 * The pre-paint script. localStorage can throw (blocked storage, some private modes): then the banner just shows.
 * @param {string} key
 */
export const bannerScript = (key) =>
  // `<` escaped so a key (from the `id` option) can never close the inline <script> it is written into.
  `try{localStorage.getItem(${JSON.stringify(key).replace(/</g, '\\u003c')})&&document.documentElement.setAttribute('data-banner-hidden','')}catch(e){}`;

/**
 * The pre-paint script for these options, or undefined when there is no banner or it cannot be dismissed.
 * @param {{ text: string, id?: string, dismissible?: boolean } | undefined} banner
 */
export const bannerHeadScript = (banner) => (banner && banner.dismissible !== false ? bannerScript(bannerKey(banner)) : undefined);

/**
 * Room for the site banner, written inline by the site instance (Banner.astro with `siteWide`): a banner is known to
 * exist at build time, so no `:has()` is needed and a site without one gets none of this. Fixed heights, so
 * Starlight's fixed docs header can make room up front: everything Starlight positions under it (content, sidebar,
 * mobile menu, table of contents, scroll padding) follows --sl-nav-height. theme.css sets the height to 0 under
 * html[data-banner-hidden], at a higher specificity than these rules (`:root:root[data-banner-hidden]`).
 */
export const BANNER_LAYOUT_CSS = [
  // `[data-theme]` to beat theme.css's light-theme mapping of --sl-nav-height (this comes later in the page).
  ':root,:root[data-theme]{--site-banner-height:2.5rem;--sl-nav-height: calc(var(--site-header-height) + var(--site-banner-height))}',
  // Below 40rem the text may take two lines.
  '@media (max-width:39.99rem){:root,:root[data-theme]{--site-banner-height: 3.5rem}}',
  // Docs: Starlight's fixed header grows by the banner, which sits at its top; the bar keeps its own padding.
  '.page>.header{padding-top:calc(var(--sl-nav-pad-y) + var(--site-banner-height))}',
  // Starlight centres its mobile menu button in the whole nav height: keep it in the bar, under the banner.
  '.sl-menu-button{top:calc(var(--site-banner-height) + (var(--site-header-height) - var(--sl-menu-button-size)) / 2)}',
].join('');

/**
 * The close buttons (Banner.astro's script; a parameter for the document so tests can pass a stand-in). Every
 * dismissible banner gets its button. A click remembers the key and hides that banner; for the site banner it also
 * sets html[data-banner-hidden], which gives back its room. A project's own banner already dismissed hides itself.
 * @param {Document} doc
 * @param {Pick<Storage, 'getItem' | 'setItem'> | undefined} storage
 */
export function enhanceBanners(doc, storage) {
  const stored = (/** @type {string} */ key) => {
    try {
      return !!storage?.getItem(key);
    } catch {
      return false;
    }
  };
  for (const banner of /** @type {NodeListOf<HTMLElement>} */ (doc.querySelectorAll('.site-banner[data-banner-key]'))) {
    const key = banner.dataset.bannerKey ?? '';
    const site = banner.hasAttribute('data-site');
    if (!site && stored(key)) {
      banner.hidden = true;
      continue;
    }
    const button = /** @type {HTMLButtonElement | null} */ (banner.querySelector('button.close'));
    if (!button) continue;
    button.hidden = false;
    button.addEventListener('click', () => {
      try {
        storage?.setItem(key, '1');
      } catch {
        // Storage blocked: the banner still goes away for this page view.
      }
      // Focus was on the button, which is about to disappear: move it to the start of the page, the skip link
      // (BaseLayout's or Starlight's), so the next Tab goes on to the header.
      const next = /** @type {HTMLElement | null} */ (doc.querySelector('.skip-link, .sl-skip-link') ?? doc.querySelector('main'));
      banner.hidden = true;
      if (site) doc.documentElement.setAttribute('data-banner-hidden', '');
      next?.focus({ preventScroll: true });
    });
  }
}
