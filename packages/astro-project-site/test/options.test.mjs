import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { parseOptions, ProjectSiteOptionsError, resolveModulePath, resolveOptionPaths } from '../src/options.mjs';
import { fixture } from './helpers.mjs';

const base = { name: 'Lib', tagline: 'Does a thing.', url: 'https://lib.dev/', repo: 'https://github.com/me/lib' };

/** The problems a call reports, or [] when it passes. */
function problems(/** @type {unknown} */ input) {
  try {
    parseOptions(input);
    return [];
  } catch (error) {
    assert.ok(error instanceof ProjectSiteOptionsError, String(error));
    return error.problems;
  }
}

test('minimal options get defaults', () => {
  const o = parseOptions(base);
  assert.equal(o.url, 'https://lib.dev');
  assert.equal(o.repoBranch, 'main');
  assert.deepEqual(o.nav, [{ label: 'Docs', href: '/docs/' }, { label: 'Gallery', href: '/gallery/' }]);
  assert.deepEqual(o.externalDocs, []);
  assert.deepEqual(o.mirrors, []);
  assert.equal(o.favicon, '/favicon.svg');
  assert.equal(o.llms, true);
  assert.deepEqual(o.landing, { docs: { title: 'Documentation' } });
  assert.deepEqual(o.gallery, { route: 'gallery', title: 'Gallery', description: 'Demos, examples and tools, running live.' });
});

test('header.search: compact outside the docs unless set to full', () => {
  assert.deepEqual(parseOptions(base).header, { search: 'compact' });
  assert.deepEqual(parseOptions({ ...base, header: {} }).header, { search: 'compact' });
  assert.deepEqual(parseOptions({ ...base, header: { search: 'full' } }).header, { search: 'full' });
  assert.match(problems({ ...base, header: { search: 'hidden' } }).join('\n'), /^header\.search: /);
  assert.match(problems({ ...base, header: { searchStyle: 'full' } }).join('\n'), /header: unknown option "searchStyle"/);
});

test('gallery: false drops the Gallery nav default', () => {
  assert.deepEqual(parseOptions({ ...base, gallery: false }).nav, [{ label: 'Docs', href: '/docs/' }]);
});

test('non-object input is rejected with a hint', () => {
  assert.match(problems(undefined)[0], /expects an options object/);
  assert.match(problems([])[0], /expects an options object/);
});

test('missing required fields are each named', () => {
  const p = problems({ name: 'Lib' });
  assert.ok(p.some((m) => m.startsWith('tagline:')), p.join('\n'));
  assert.ok(p.some((m) => m.startsWith('url:')));
  assert.ok(p.some((m) => m.startsWith('repo:')));
});

test('unknown options are named, at any depth', () => {
  assert.deepEqual(problems({ ...base, navv: [] }), ['unknown option "navv"']);
  assert.deepEqual(problems({ ...base, landing: { hero: { titel: 'x' } } }), ['landing.hero: unknown option "titel"']);
  assert.deepEqual(problems({ ...base, components: { Navbar: './x.astro' } }), ['components: unknown option "Navbar"']);
});

test('nested type errors name the path', () => {
  const p = problems({ ...base, landing: { hero: { primary: { label: 'Go' } } } });
  assert.equal(p.length, 1);
  assert.match(p[0], /^landing\.hero\.primary\.href: /);
  assert.match(problems({ ...base, url: 'not a url' })[0], /^url: /);
});

test('mirror prefixes must stay inside the site', () => {
  for (const to of ['', '/', '..', 'a/../b', '.hidden', 'a//b']) {
    const p = problems({ ...base, mirrors: [{ from: './x', to }] });
    assert.match(p[0] ?? '', /^mirrors\[0\]\.to: /, `to=${JSON.stringify(to)}`);
  }
  assert.deepEqual(problems({ ...base, mirrors: [{ from: './x', to: '/pixel/src/' }] }), []);
});

test('landing: false and the section shorthand', () => {
  assert.equal(parseOptions({ ...base, landing: false }).landing, false);
  const o = parseOptions({ ...base, landing: { features: [{ title: 'A', body: 'b' }], steps: { title: 'Steps', items: [] } } });
  assert.ok(o.landing);
  // No default intro: a default would put words on the page the site never wrote.
  assert.deepEqual(o.landing.features, { title: 'Why it exists', items: [{ title: 'A', body: 'b' }] });
  assert.deepEqual(o.landing.steps, { title: 'Steps', items: [] });
});

test('a bad union member reports the closest branch, not "invalid input"', () => {
  const p = problems({ ...base, landing: { features: { items: [{ title: 'A' }] } } });
  assert.equal(p.length, 1);
  assert.match(p[0], /^landing\.features\.items\[0\]\.body: /);
});

test('starlight options pass through untouched', () => {
  const starlight = { sidebar: [{ label: 'Extra', link: '/x/' }], pagefind: false };
  assert.deepEqual(parseOptions({ ...base, starlight }).starlight, starlight);
});

test('resolveModulePath: relative and absolute paths resolve, specifiers stay', () => {
  assert.equal(resolveModulePath('./src/A.astro', '/proj'), path.resolve('/proj/src/A.astro'));
  assert.equal(resolveModulePath('../shared/A.astro', '/proj'), path.resolve('/shared/A.astro'));
  assert.equal(resolveModulePath('/abs/A.astro', '/proj'), '/abs/A.astro');
  assert.equal(resolveModulePath('some-pkg/A.astro', '/proj'), 'some-pkg/A.astro');
});

test('resolveOptionPaths: resolves against the root and names missing files', () => {
  const root = fixture({ 'src/Header.astro': '', 'src/site.css': '', 'package.json': '{}' });
  const ok = resolveOptionPaths(
    parseOptions({ ...base, components: { Header: './src/Header.astro' }, customCss: ['./src/site.css'], versionFrom: './package.json' }),
    root,
  );
  assert.equal(ok.components.Header, path.join(root, 'src/Header.astro'));
  assert.deepEqual(ok.customCss, [path.join(root, 'src/site.css')]);
  assert.equal(ok.versionFrom, path.join(root, 'package.json'));

  assert.throws(
    () => resolveOptionPaths(parseOptions({ ...base, components: { Footer: './src/Nope.astro' }, externalDocs: [{ dir: './docs', route: 'r', label: 'R' }] }), root),
    (error) => {
      assert.ok(error instanceof ProjectSiteOptionsError);
      assert.match(error.problems[0], /^components\.Footer: "\.\/src\/Nope\.astro" resolves to .*Nope\.astro, which does not exist/);
      assert.match(error.problems[1], /^externalDocs\[0\]\.dir: /);
      return true;
    },
  );
});

test('landing.docs: a title and intro, or false', () => {
  const landing = (/** @type {unknown} */ input) => /** @type {any} */ (parseOptions({ ...base, landing: input }).landing);
  assert.deepEqual(landing({ docs: { title: 'Read the docs', intro: 'i' } }).docs, { title: 'Read the docs', intro: 'i' });
  assert.equal(landing({ docs: false }).docs, false);
});

test('gallery.route moves the gallery and its nav link', () => {
  const o = /** @type {any} */ (parseOptions({ ...base, gallery: { route: '/showcase/' } }));
  assert.equal(o.gallery.route, 'showcase');
  assert.deepEqual(o.nav.at(-1), { label: 'Gallery', href: '/showcase/' });
  assert.ok(problems({ ...base, gallery: { route: '../x' } }).some((p) => p.startsWith('gallery.route')));
});

test('footer.copyright: a string or false', () => {
  assert.equal(parseOptions({ ...base, footer: { copyright: '© {year} Ada' } }).footer.copyright, '© {year} Ada');
  assert.equal(parseOptions({ ...base, footer: { copyright: false } }).footer.copyright, false);
});

test('labels: the site language picks the defaults; unknown names are refused', () => {
  const fr = /** @type {any} */ (parseOptions({ ...base, starlight: { locales: { root: { label: 'Français', lang: 'fr' } } } }));
  assert.equal(fr.labels.copy, 'Copier');
  assert.deepEqual(fr.nav, [{ label: 'Docs', href: '/docs/' }, { label: 'Galerie', href: '/gallery/' }]);
  assert.equal(fr.gallery.title, 'Galerie');
  assert.equal(fr.landing.docs.title, 'Documentation');
  const custom = parseOptions({ ...base, labels: { copy: 'Grab it', pageCount: { one: 'one page', other: '{n} pages' } } });
  assert.equal(custom.labels.copy, 'Grab it');
  assert.equal(custom.labels.copied, 'Copied');
  assert.ok(problems({ ...base, labels: { copyy: 'x' } }).some((p) => /unknown option "copyy"/.test(p)));
  assert.ok(problems({ ...base, labels: { pageCount: { one: 'x' } } }).length > 0, 'plural forms need `other`');
});

// ── landing.sections, hero.announcement, banner ──

/** One entry of every section type, in a deliberately mixed order. */
const everySection = [
  { type: 'stats', variant: 'cards', items: [{ value: '3 kB', label: 'gzipped', detail: 'no *deps*' }] },
  { type: 'features', items: [{ title: 'A', body: 'b' }] },
  { type: 'logos', variant: 'grid', items: [{ name: 'Acme', src: '/acme.svg', width: 120 }], link: { text: 'And more.', label: 'See all', href: '/users/' } },
  { type: 'steps', items: [{ title: 'Install', body: 'Run it.', code: 'npm i x', lang: 'sh' }] },
  { type: 'docs', intro: 'Start here.' },
  { type: 'testimonials', variant: 'single', items: [{ quote: 'It *works*.', name: 'Ada', role: 'Maintainer' }] },
  { type: 'gallery', limit: 6 },
  {
    type: 'bento',
    items: [
      { title: 'One', body: 'b', media: { kind: 'image', src: '/a.png', alt: 'A' } },
      { title: 'Two', body: 'b', media: { kind: 'code', code: 'x()', lang: 'js' } },
      { title: 'Three', body: 'b', media: { kind: 'stat', value: '10x', label: 'faster' } },
      { title: 'Four', body: 'b', eyebrow: 'New', href: '/four/' },
    ],
  },
  { type: 'posts', limit: 2 },
  { type: 'faq', variant: 'columns', items: [{ question: 'Why?', answer: 'Because `x`.', link: { label: 'More', href: '/why/' } }] },
  { type: 'showcase', items: [{ title: 'Site', body: 'Built with it.', href: 'https://example.com', image: '/s.png', alt: 'Site' }] },
  { type: 'cta', title: 'Try it', tone: 'surface', primary: { label: 'Start', href: '/docs/' } },
];

const withSections = (/** @type {unknown[]} */ sections, extra = {}) => ({ ...base, landing: { sections }, ...extra });

test('landing.sections: every type parses and keeps its order', () => {
  const o = /** @type {any} */ (parseOptions(withSections(everySection, { blog: true })));
  assert.deepEqual(
    o.landing.sections.map((/** @type {any} */ s) => s.type),
    everySection.map((s) => s.type),
  );
  const by = (/** @type {string} */ type) => o.landing.sections.find((/** @type {any} */ s) => s.type === type);
  assert.equal(by('features').title, 'Why it exists');
  assert.equal(by('steps').title, 'How it works');
  assert.equal(by('docs').title, 'Documentation');
  // posts: its own limit wins, the title comes from blog.landing.
  assert.equal(by('posts').title, 'Latest posts');
  assert.equal(by('posts').limit, 2);
  // Variant defaults.
  assert.equal(by('bento').variant, 'three-column');
  assert.equal(by('logos').variant, 'grid');
  const faq = /** @type {any} */ (parseOptions(withSections([{ type: 'faq', items: [{ question: 'q', answer: 'a' }] }])));
  assert.equal(faq.landing.sections[0].variant, 'accordion');
  // The sections form gets no docs default: only listed sections render.
  assert.deepEqual(Object.keys(o.landing), ['sections']);
});

test('landing.sections: posts takes blog.landing values as its defaults', () => {
  const o = /** @type {any} */ (parseOptions(withSections([{ type: 'posts' }], { blog: { landing: { title: 'News', limit: 5 } } })));
  assert.deepEqual(o.landing.sections[0], { type: 'posts', title: 'News', limit: 5 });
  const off = /** @type {any} */ (parseOptions(withSections([{ type: 'posts', title: 'Notes' }], { blog: { landing: false } })));
  assert.deepEqual(off.landing.sections[0], { type: 'posts', title: 'Notes', limit: 3 });
});

test('landing.sections: unknown type and unknown field name the path', () => {
  assert.match(problems(withSections([{ type: 'pricing' }])).join('\n'), /^landing\.sections\[0\]/);
  assert.match(
    problems(withSections([{ type: 'stats', items: [{ value: '1', label: 'x' }], varient: 'row' }])).join('\n'),
    /landing\.sections\[0\]: unknown option "varient"/,
  );
  assert.match(problems(withSections([{ type: 'stats', items: [] }])).join('\n'), /^landing\.sections\[0\]\.items: /);
  assert.match(
    problems(withSections([{ type: 'bento', items: [{ title: 't', body: 'b', media: { kind: 'video', src: 'x' } }] }])).join('\n'),
    /^landing\.sections\[0\]\.items\[0\]\.media/,
  );
});

test('landing.sections cannot be mixed with the section keys', () => {
  assert.match(
    problems({ ...base, landing: { sections: [], features: [{ title: 'A', body: 'b' }] } }).join('\n'),
    /landing: use either "sections" or features\/docs\/gallery\/steps\/cta, not both/,
  );
  assert.match(problems({ ...base, landing: { sections: [], docs: false } }).join('\n'), /not both/);
  const o = /** @type {any} */ (parseOptions({ ...base, landing: { hero: { title: 'Hi' }, sections: [{ type: 'docs' }] } }));
  assert.deepEqual(o.landing.hero, { title: 'Hi' });
});

test('landing.sections: gallery and posts need their features on', () => {
  assert.match(problems(withSections([{ type: 'gallery' }], { gallery: false })).join('\n'), /landing\.sections\[0\]: .*gallery is false/);
  assert.match(problems(withSections([{ type: 'faq', items: [{ question: 'q', answer: 'a' }] }, { type: 'posts' }])).join('\n'), /landing\.sections\[1\]: .*blog/);
  assert.deepEqual(problems(withSections([{ type: 'gallery' }, { type: 'posts' }], { blog: true })), []);
});

test('landing.sections: explicit ids are unique and not "hero"', () => {
  const faq = { type: 'faq', items: [{ question: 'q', answer: 'a' }] };
  assert.deepEqual(
    problems(withSections([{ ...faq, id: 'help' }, { type: 'docs' }, { ...faq, id: 'help' }])),
    ['landing.sections[2].id: "help" is already used by landing.sections[0]'],
  );
  assert.deepEqual(problems(withSections([{ type: 'docs', id: 'hero' }])), ['landing.sections[0].id: "hero" is taken by the hero; choose another id']);
  // A default id equal to an explicit one is not a problem: landingSections moves the default along.
  assert.deepEqual(problems(withSections([faq, { ...faq, id: 'faq' }])), []);
});

test('variant item counts', () => {
  const quote = { quote: 'q', name: 'n' };
  assert.match(problems(withSections([{ type: 'testimonials', variant: 'single', items: [quote, quote] }])).join('\n'), /^landing\.sections\[0\]: .*takes one item/);
  assert.deepEqual(problems(withSections([{ type: 'testimonials', items: [quote, quote] }])), []);
  const tile = { title: 't', body: 'b' };
  const bento = (/** @type {string | undefined} */ variant, /** @type {number} */ n) =>
    problems(withSections([{ type: 'bento', ...(variant ? { variant } : {}), items: Array(n).fill(tile) }]));
  assert.deepEqual(bento(undefined, 4), []);
  assert.deepEqual(bento('three-column', 4), []);
  assert.match(bento('three-column', 3).join('\n'), /^landing\.sections\[0\]: .*4 items/);
  assert.match(bento(undefined, 5).join('\n'), /4 items/);
  assert.deepEqual(bento('two-row', 5), []);
  assert.match(bento('two-row', 4).join('\n'), /^landing\.sections\[0\]: .*5 items/);
});

test('banner and hero.announcement', () => {
  assert.deepEqual(parseOptions({ ...base, banner: { text: 'v1 is out' } }).banner, { text: 'v1 is out', variant: 'subtle', dismissible: true });
  assert.equal('banner' in parseOptions(base), false);
  assert.match(problems({ ...base, banner: { text: 'x', variant: 'loud' } }).join('\n'), /^banner\.variant/);
  assert.match(problems({ ...base, banner: { text: 'x', dismissable: false } }).join('\n'), /^banner: unknown option "dismissable"/);
  const o = /** @type {any} */ (parseOptions({ ...base, landing: { hero: { announcement: { text: 'New' } } } }));
  assert.deepEqual(o.landing.hero.announcement, { text: 'New' });
  assert.match(problems({ ...base, landing: { hero: { announcement: { label: 'New' } } } }).join('\n'), /^landing\.hero\.announcement\.text: /);
});
