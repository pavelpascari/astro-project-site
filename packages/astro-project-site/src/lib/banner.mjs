// The `banner` option's dismissal. A dismissed banner is remembered in localStorage under a key from its `id`, or
// from a hash of its text when there is none, so a new announcement shows again by itself. A tiny inline script in
// the <head> of every page (BaseLayout's, and Starlight's `head` for docs) marks <html data-banner-hidden> before
// the first paint, so a dismissed banner never flashes; theme.css then gives it no height.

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
  `try{localStorage.getItem(${JSON.stringify(key)})&&document.documentElement.setAttribute('data-banner-hidden','')}catch(e){}`;

/**
 * The pre-paint script for these options, or undefined when there is no banner or it cannot be dismissed.
 * @param {{ text: string, id?: string, dismissible?: boolean } | undefined} banner
 */
export const bannerHeadScript = (banner) => (banner && banner.dismissible !== false ? bannerScript(bannerKey(banner)) : undefined);
