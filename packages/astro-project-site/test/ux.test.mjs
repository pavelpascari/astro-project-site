// Static guards for the responsive/UX work. The browser check itself is test/ux/ux-check.mjs (needs Playwright and
// a running site; see the README's Development section).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { codeComponentModule, vitePluginProjectSite } from '../src/virtual.mjs';
import { parseOptions } from '../src/options.mjs';

const src = (/** @type {string} */ rel) => readFileSync(path.resolve(import.meta.dirname, '../src', rel), 'utf8');

test('<Code> for <Live> comes from Expressive Code directly, not the Starlight barrel (which drags its CSS along)', () => {
  const file = codeComponentModule();
  assert.ok(path.isAbsolute(file) && existsSync(file), file);
  assert.match(file, /astro-expressive-code/);
  const options = parseOptions({ name: 'Lib', tagline: 't', url: 'https://lib.dev', repo: 'https://github.com/me/lib' });
  const plugin = vitePluginProjectSite({
    options,
    paths: { components: {}, customCss: [] },
    version: undefined,
    search: { show: true, Search: 'S', ThemeSelect: 'T' },
  });
  const id = /** @type {string} */ (plugin.resolveId('virtual:astro-project-site/code'));
  assert.equal(plugin.load(id), `export { Code } from ${JSON.stringify(file)};`);
  assert.match(src('components/live/Live.astro'), /from 'virtual:astro-project-site\/code'/);
  assert.doesNotMatch(src('components/live/Live.astro'), /from '@astrojs\/starlight\/components'/);
});

test('the shared stylesheet keeps touch, contrast and focus rules', () => {
  const theme = src('styles/theme.css');
  assert.match(theme, /@media \(pointer: coarse\)[^}]*--sl-menu-button-size: 2\.75rem/);
  assert.match(theme, /@media \(prefers-contrast: more\)/);
  assert.match(theme, /\[data-scroll-region\]:focus-visible/);
});

test('the viewport meta allows zooming', () => {
  const head = src('components/chrome/SiteHead.astro');
  const meta = /<meta name="viewport" content="([^"]+)"/.exec(head)?.[1] ?? '';
  assert.ok(meta.includes('width=device-width'));
  assert.doesNotMatch(meta, /user-scalable=no|maximum-scale/);
});

test('each component slot has its own virtual module, so an override is bundled only where it renders', () => {
  const options = parseOptions({ name: 'Lib', tagline: 't', url: 'https://lib.dev', repo: 'https://github.com/me/lib' });
  const plugin = vitePluginProjectSite({
    options,
    paths: { components: { Landing: '/abs/MyLanding.astro' }, customCss: [] },
    version: undefined,
    search: { show: true, Search: 'S', ThemeSelect: 'T' },
  });
  const load = (/** @type {string} */ id) => String(plugin.load(/** @type {string} */ (plugin.resolveId(id))));
  assert.equal(load('virtual:astro-project-site/components/Landing'), 'export { default } from "/abs/MyLanding.astro";');
  assert.match(load('virtual:astro-project-site/components/Header'), /chrome\/SiteHeader\.astro/);
  for (const file of ['overrides/Header.astro', 'overrides/Footer.astro', 'components/layouts/BaseLayout.astro'])
    assert.doesNotMatch(src(file), /from 'virtual:astro-project-site\/components'/, file);
});

test('OPTION_NAMES lists every top-level option', async () => {
  const { OPTION_NAMES, COMPONENT_NAMES } = await import('../src/index.mjs');
  for (const name of ['name', 'tagline', 'url', 'repo', 'landing', 'components', 'starlight']) assert.ok(OPTION_NAMES.includes(name), name);
  assert.ok(Object.isFrozen(OPTION_NAMES));
  assert.deepEqual([...COMPONENT_NAMES], ['Header', 'Footer', 'Hero', 'Landing', 'GalleryCard', 'Gallery', 'BlogIndex', 'BlogPost', 'BlogCard']);
});

test('base.css element rules only apply to BaseLayout pages, at element specificity', () => {
  const css = src('styles/base.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector] of css.matchAll(/(?:^|})\s*([^{}@]+?)\s*{/g)) {
    for (const part of selector.split(/,(?![^(]*\))/).map((p) => p.trim())) {
      if (part.startsWith('.') || part.startsWith(':root[') || /^(from|to|\d)/.test(part)) continue;
      assert.match(part, /\[data-site-page\]/, `unscoped selector in base.css: ${part}`);
    }
  }
  assert.match(src('components/layouts/BaseLayout.astro'), /<html [^>]*data-site-page/);
});

test('lang/dir come from Starlight locales; `head` reaches docs pages before starlight.head', async () => {
  const { siteLocale } = await import('../src/virtual.mjs');
  assert.deepEqual(siteLocale({}), { lang: 'en', dir: 'ltr' });
  assert.deepEqual(siteLocale({ locales: { root: { label: 'العربية', lang: 'ar', dir: 'rtl' } } }), { lang: 'ar', dir: 'rtl' });
  assert.deepEqual(siteLocale({ defaultLocale: 'fr', locales: { fr: { label: 'Français' }, en: { label: 'English' } } }), { lang: 'fr', dir: 'ltr' });
  const { starlightOptions } = await import('../src/starlight.mjs');
  const options = parseOptions({
    name: 'Lib', tagline: 't', url: 'https://lib.dev', repo: 'https://github.com/me/lib',
    head: [{ tag: 'meta', attrs: { name: 'a', content: '1' } }],
    starlight: { head: [{ tag: 'meta', attrs: { name: 'b', content: '2' } }] },
  });
  const opts = /** @type {any} */ (starlightOptions(options, { customCss: [] }, process.cwd()));
  // First the cascade-layer order (lib/layers.mjs), then the popover fallback (docs/popover-fallback.mjs), then
  // `head`, then `starlight.head`.
  assert.equal(opts.head[0].tag, 'style');
  assert.match(opts.head[0].content, /^@layer project-site\.fallback, starlight\.base, starlight\.reset, starlight\.core/);
  assert.equal(opts.head[1].tag, 'script');
  assert.deepEqual(opts.head.slice(2).map((/** @type {any} */ h) => h.attrs.name), ['a', 'b']);
  assert.match(src('components/chrome/SiteHead.astro'), /site\.head\.map/);
});

test('one glob dialect: {a,b} and [..] work in externalDocs exclude too', async () => {
  const { globToRegExp } = await import('../src/docs/mount.mjs');
  assert.ok(globToRegExp('{drafts,internal}/**').test('internal/a/b.md'));
  assert.ok(globToRegExp('notes-[0-9].md').test('notes-3.md'));
  assert.ok(!globToRegExp('*.md').test('a/b.md'));
});

test('styles use logical directions, so right-to-left pages mirror', () => {
  /** @type {string[]} */
  const offenders = [];
  const walk = (/** @type {string} */ dir) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(astro|css)$/.test(name)) {
        const text = readFileSync(full, 'utf8');
        // Only CSS: <style> blocks in components, whole files for .css.
        const css = name.endsWith('.css') ? text : [...text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
        for (const m of css.matchAll(/^\s*((?:margin|padding|border)-(?:left|right)|left|right|text-align:\s*(?:left|right)|float:\s*(?:left|right))\b[^;]*;/gm)) {
          offenders.push(`${path.relative(path.resolve(import.meta.dirname, '../src'), full)}: ${m[0].trim()}`);
        }
      }
    }
  };
  walk(path.resolve(import.meta.dirname, '../src'));
  assert.deepEqual(offenders, []);
});

test('header search: compact on site pages, the full field on docs, phones unchanged', () => {
  const header = src('components/chrome/SiteHeader.astro');
  // Site pages pass the option; docs pages always ask for the full field.
  assert.match(src('components/layouts/BaseLayout.astro'), /<Header search=\{site\.header\.search\}>/);
  assert.match(src('overrides/Header.astro'), /<Header [^>]*search="full"/);
  // The SiteHeader component on its own (a project's wrapper) keeps the full field unless asked.
  assert.match(header, /Astro\.props\.search === 'compact' \? 'compact' : 'full'/);
  assert.match(header, /data-search=\{hasSearch \? searchStyle : undefined\}/);
  const css = header.slice(header.indexOf('<style>')).replace(/\/\*[\s\S]*?\*\//g, '');
  // Compact styling is restyling of Starlight's own button (same dialog, shortcut and focus handling), on wide
  // screens only: below 50rem Starlight's button is an icon already, and keeps the room the mobile fix gave it.
  const compact = [...css.matchAll(/\[data-search='compact'\][^{]*\{/g)].map((m) => m.index);
  assert.ok(compact.length > 0);
  for (const at of compact) {
    const before = css.slice(0, at);
    const media = before.slice(before.lastIndexOf('@media'));
    assert.match(media, /^@media \((min-width: (50|64)rem|pointer: coarse\) and \(min-width: 50rem)\)/, css.slice(at, at + 80));
  }
  assert.match(css, /button\[data-open-modal\] > span\)[^{]*\{\s*display: none/);
  assert.match(css, /@media \(max-width: 49\.99rem\)[\s\S]*?\.search \{\s*flex: 1 0 auto;/);
  // The overflow check still counts the search, so a full field still moves the nav into the menu when needed.
  assert.match(header, /squeezed\(search\)/);
});

test('banner: dismissal is remembered before paint, and the docs header makes room for it without :has()', async () => {
  const { BANNER_LAYOUT_CSS } = await import('../src/lib/banner.mjs');
  const banner = src('components/chrome/Banner.astro');
  assert.match(banner, /data-banner-hidden/);
  assert.match(banner, /localStorage/);
  // The close button only appears once the script that makes it work has run.
  assert.match(banner, /<button[^>]*aria-label=\{t\('dismissAnnouncement'\)\}[^>]*hidden/);
  // Room for the banner is reserved at build time by the site instance (a banner is known to exist then), not
  // detected with :has(), which older browsers lack.
  assert.match(BANNER_LAYOUT_CSS, /--sl-nav-height: ?calc\(var\(--site-header-height\) \+ var\(--site-banner-height\)\)/);
  assert.match(BANNER_LAYOUT_CSS, /--site-banner-height: ?3\.5rem/);
  assert.match(banner, /siteWide && <style is:inline set:html=\{BANNER_LAYOUT_CSS\}/);
  assert.match(src('styles/theme.css'), /:root\[data-banner-hidden\] \{\s*--site-banner-height: 0rem/);
  for (const css of [BANNER_LAYOUT_CSS, src('styles/theme.css'), banner.slice(banner.indexOf('<style>'))]) {
    assert.doesNotMatch(css, /:has\([^)]*banner|:has\(> \.close/);
  }
  for (const file of ['components/layouts/BaseLayout.astro', 'overrides/Header.astro']) {
    assert.match(src(file), /import Banner from '[^']*chrome\/Banner\.astro'/, file);
    assert.match(src(file), /<Banner \{\.\.\.site\.banner\} siteWide \/>/, file);
  }
});

test('banner: the head script cannot be broken out of by the key', async () => {
  const { bannerScript } = await import('../src/lib/banner.mjs');
  const script = bannerScript('a</script><script>alert(1)//');
  assert.doesNotMatch(script, /<\/script/i);
  assert.doesNotThrow(() => new Function(script));
});

test('banner: dismissing hides that banner; only the site banner uses html[data-banner-hidden]', async () => {
  const { enhanceBanners } = await import('../src/lib/banner.mjs');
  const make = (/** @type {string} */ key, /** @type {boolean} */ site) => {
    /** @type {(() => void) | undefined} */
    let onClick;
    const button = { hidden: true, addEventListener: (/** @type {string} */ _, /** @type {() => void} */ f) => (onClick = f) };
    return {
      hidden: false,
      dataset: { bannerKey: key },
      hasAttribute: (/** @type {string} */ n) => n === 'data-site' && site,
      querySelector: () => button,
      button,
      click: () => onClick?.(),
    };
  };
  /** @type {Set<string>} */
  const rootAttrs = new Set();
  let focused = '';
  const siteBanner = make('site-banner:s', true);
  const own = make('site-banner:own', false);
  const seen = make('site-banner:seen', false);
  const doc = /** @type {any} */ ({
    documentElement: { setAttribute: (/** @type {string} */ n) => rootAttrs.add(n) },
    querySelectorAll: () => [siteBanner, own, seen],
    querySelector: (/** @type {string} */ sel) => (sel.includes('skip-link') ? { focus: () => (focused = 'skip') } : null),
  });
  /** @type {Map<string, string>} */
  const store = new Map([['site-banner:seen', '1']]);
  const storage = { getItem: (/** @type {string} */ k) => store.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => void store.set(k, v) };
  enhanceBanners(doc, storage);
  // A project's own banner dismissed earlier hides itself; the others get their close button.
  assert.equal(seen.hidden, true);
  assert.equal(siteBanner.button.hidden, false);
  assert.equal(own.button.hidden, false);
  own.click();
  assert.equal(own.hidden, true);
  assert.equal(siteBanner.hidden, false, 'another banner stays');
  assert.equal(rootAttrs.size, 0, 'a project banner does not touch <html>');
  assert.equal(store.get('site-banner:own'), '1');
  assert.equal(focused, 'skip');
  siteBanner.click();
  assert.equal(siteBanner.hidden, true);
  assert.ok(rootAttrs.has('data-banner-hidden'));
  // Storage that throws: the banner still goes away.
  const broken = make('site-banner:x', false);
  const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  enhanceBanners(/** @type {any} */ ({ ...doc, querySelectorAll: () => [broken] }), throwing);
  broken.click();
  assert.equal(broken.hidden, true);
});

test('banner: storage key from the id or a hash of the text; the pre-paint script only when it can be dismissed', async () => {
  const { bannerKey, bannerScript } = await import('../src/lib/banner.mjs');
  assert.equal(bannerKey({ text: 'v1 is out', id: 'v1' }), 'site-banner:v1');
  assert.match(bannerKey({ text: 'v1 is out' }), /^site-banner:[0-9a-f]{8}$/);
  assert.equal(bannerKey({ text: 'v1 is out' }), bannerKey({ text: 'v1 is out' }));
  assert.notEqual(bannerKey({ text: 'v1 is out' }), bannerKey({ text: 'v2 is out' }));
  assert.doesNotThrow(() => new Function(bannerScript('site-banner:"x"')));
  assert.match(bannerScript('k'), /try\s*\{[\s\S]*localStorage[\s\S]*\}\s*catch/);

  const { starlightOptions } = await import('../src/starlight.mjs');
  const base = { name: 'Lib', tagline: 't', url: 'https://lib.dev', repo: 'https://github.com/me/lib' };
  const heads = (/** @type {any} */ extra) =>
    /** @type {any} */ (starlightOptions(parseOptions({ ...base, ...extra }), { customCss: [] }, process.cwd())).head;
  const none = heads({});
  const on = heads({ banner: { text: 'v1 is out' } });
  assert.equal(on.length, none.length + 1);
  assert.deepEqual(on[2], { tag: 'script', content: bannerScript(bannerKey({ text: 'v1 is out' })) });
  assert.equal(heads({ banner: { text: 'v1 is out', dismissible: false } }).length, none.length);
});
