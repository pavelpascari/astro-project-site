# Landing Sections Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Six new landing section types with variants, a hero announcement, a site-wide banner, an ordered
`landing.sections` list, and a tabbed gallery of the sections on this project's own landing page.

**Architecture:** The zod schema in `src/options.mjs` gains a discriminated `landing.sections` union, `hero.announcement`
and a top-level `banner`. A pure normaliser (`src/lib/landing-sections.mjs`) turns either landing form into one
ordered list; `Landing.astro` renders that list through a type → component map. Each section is an exported Astro
component styled with `--site-*` tokens. Config text fields go through a tiny in-house inline-Markdown renderer.

**Tech Stack:** Astro 7, Starlight 0.43, `astro/zod`, `node:test`, TypeScript check (`tsc`), Node 24
(`export PATH=~/.nvm/versions/node/v24.22.3/bin:$PATH`).

**Spec:** `docs/superpowers/specs/2026-11-29-landing-sections-design.md`

## Global Constraints

- Work in the worktree `/Users/pavelpascari/work/projects/pavelpascari/astro-project-site-landing-sections`, branch `landing-sections`. Never force-push.
- Every existing config renders exactly as before (same sections, same order, same markup).
- Unknown keys fail with the field's path, e.g. `landing.sections[2]: unknown option "varient"`.
- `options.mjs` and `index.d.ts` must agree (`docs:gen` checks); regenerate the options reference with `npm run docs:gen` in `site/`.
- Components: plain block boxes, no transforms or overflow clipping on section roots; scoped `<style>` using `--site-*` tokens; correct in light and dark; no horizontal overflow at 390px.
- No client JS except the banner's dismiss and the site's gallery tabs; both degrade to readable content without JS.
- Config text fields marked *inline md* accept code, links, `**strong**`, `*em*` only; raw HTML is escaped.
- No Tailwind Plus markup, class names or copy. Sample content uses imaginary projects and original SVG wordmarks.
- Commit messages end with:
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_018m2iNhoxvxf8RvG7eqf7zc`.

## Review Focus

1. A `landing.sections` entry with `type: 'gallery'` while `gallery: false` (or `posts` while `blog` is off) → a readable validation error naming `landing.sections[i]`, not an empty section or a crash. Test in Task 2.
2. Config text containing `<script>` or `<img onerror>` → rendered as text. Test in Task 1.
3. Two sections of the same type (two `stats`) → distinct ids (`stats`, `stats-2`), so anchors and `aria-labelledby` stay unique. Test in Task 3.
4. The banner on docs pages with a long text at 390px → the fixed Starlight header and the content below it still line up (no hidden first line of the page). Verified in Task 8, step 5.
5. Dismissing the banner, then changing its text without an `id` → the new banner shows again. Test in Task 8.

---

## File Structure

Package (`packages/astro-project-site/`):
- `src/lib/inline-md.mjs`: `inlineMarkdown(text)`. New.
- `src/options.mjs`: schema additions and cross-field checks. Modified.
- `src/index.d.ts`: types. Modified.
- `src/lib/landing-sections.mjs`: `landingSections(landing, site)`. New.
- `src/components/landing/Landing.astro`: renders the list. Modified.
- `src/components/landing/{Logos,Stats,Testimonials,Faq,Bento,Showcase}.astro`: New.
- `src/components/landing/Hero.astro`: announcement pill. Modified.
- `src/components/chrome/Banner.astro`, `src/components/layouts/BaseLayout.astro`, `src/overrides/Header.astro`, `src/styles/theme.css`: banner. New/modified.
- `src/components/index.ts`: exports. Modified.
- `test/inline-md.test.mjs`, `test/landing-sections.test.mjs`, `test/options.test.mjs`: tests.
- `CHANGELOG.md`: entry.

Site (`site/`):
- `src/content/docs/docs/guides/landing-sections.mdx`: every variant, live, with config. New.
- `src/content/docs/docs/guides/landing-page.mdx`: `sections` form. Modified.
- `src/components/landing/SectionsGallery.astro`: tabbed gallery. New.
- `src/components/landing/samples.ts`: shared sample content for the gallery and the docs page. New.
- `public/landing-assets/logos/*.svg`: five original wordmarks. New.
- `src/components/landing/{Faq,Examples}.astro`: replaced by package components. Deleted.
- `src/components/landing/Landing.astro`: uses the package `Faq`, `Showcase` and the gallery. Modified.

---

### Task 1: Inline Markdown renderer

**Files:**
- Create: `packages/astro-project-site/src/lib/inline-md.mjs`
- Test: `packages/astro-project-site/test/inline-md.test.mjs`

**Interfaces:**
- Produces: `export function inlineMarkdown(text: string): string`, which returns safe HTML for `set:html`.

- [ ] **Step 1: Write the failing tests**

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inlineMarkdown as md } from '../src/lib/inline-md.mjs';

test('escapes HTML', () => {
  assert.equal(md('<script>x</script> & <img onerror=a>'), '&lt;script&gt;x&lt;/script&gt; &amp; &lt;img onerror=a&gt;');
});
test('code, strong, em', () => {
  assert.equal(md('Use `a < b` **now** or *later*'), 'Use <code>a &lt; b</code> <strong>now</strong> or <em>later</em>');
});
test('no formatting inside code', () => {
  assert.equal(md('`**x**`'), '<code>**x**</code>');
});
test('links: relative, https, mailto; others dropped to text', () => {
  assert.equal(md('[Docs](/docs/)'), '<a href="/docs/">Docs</a>');
  assert.equal(md('[x](https://a.dev/?q="1")'), '<a href="https://a.dev/?q=&quot;1&quot;">x</a>');
  assert.equal(md('[bad](javascript:alert(1))'), 'bad');
});
```

- [ ] **Step 2: Run it and confirm it fails.** Run `node --test test/inline-md.test.mjs` in `packages/astro-project-site`. Expected: FAIL (module not found).
- [ ] **Step 3: Implement `inlineMarkdown`.** Split out code spans first, escape everything else (`& < > "`), then apply links, `**…**` and `*…*`. Allowed hrefs start with `/`, `#`, `./`, `../`, `https://`, `http://` or `mailto:`.
- [ ] **Step 4: Run it and confirm it passes.** Same command. Expected: PASS.
- [ ] **Step 5: Commit.** `git add src/lib/inline-md.mjs test/inline-md.test.mjs && git commit -m "Inline Markdown for config text"`

### Task 2: Schema, types and validation

**Files:**
- Modify: `packages/astro-project-site/src/options.mjs` (the `landing` schema at line 49, `optionsSchema`, and the `parseOptions` landing block at line 259)
- Modify: `packages/astro-project-site/src/index.d.ts` (`LandingContent`, `ResolvedLanding`, `ProjectSiteOptions`)
- Test: `packages/astro-project-site/test/options.test.mjs`

**Interfaces:**
- Produces these schema shapes, mirrored in `index.d.ts`. The common fields on every section are `id?: string`, `title?: string`, `intro?: string` and `tone?: 'plain' | 'surface'`.
  - `{ type: 'features', items: Feature[] }`
  - `{ type: 'steps', items: Step[] }`
  - `{ type: 'docs' }`
  - `{ type: 'gallery', limit?: number }`
  - `{ type: 'posts', limit?: number }`
  - `{ type: 'cta', title: string, body?, primary?, secondary? }`
  - `{ type: 'logos', variant?: 'row' | 'grid' (default 'row'), items: { name, src, href?, width?, height? }[] (min 1), link?: { text?, label, href } }`
  - `{ type: 'stats', variant?: 'row' | 'cards' | 'split' (default 'row'), items: { value, label, detail? /* inline md */ }[] (min 1) }`
  - `{ type: 'testimonials', variant?: 'single' | 'grid' (default 'grid'), items: { quote /* inline md */, name, role?, avatar?, href? }[] (min 1) }`
  - `{ type: 'bento', variant?: 'three-column' | 'two-row' (default 'three-column'), items: BentoItem[] }`, where `BentoItem = { title, body /* inline md */, eyebrow?, href?, media?: { kind: 'image', src, alt } | { kind: 'code', code, lang? } | { kind: 'stat', value, label } }`
  - `{ type: 'faq', variant?: 'accordion' | 'columns' (default 'accordion'), items: { question, answer /* inline md */, link?: { label, href } }[] (min 1) }`
  - `{ type: 'showcase', variant?: 'cards', items: { title, body, href, image?, alt?, label?, linkLabel? }[] (min 1) }`
  - `hero.announcement?: { label?: string, text: string /* inline md */, href?: string }`
  - `banner?: { text: string /* inline md */, href?, linkLabel?, variant?: 'subtle' | 'brand' (default 'subtle'), id?, dismissible?: boolean (default true) }`, a top-level option.
- Resolved form: in `sections`, `features` and `steps` get their label titles (`featuresTitle`, `stepsTitle`) and `docs` gets `documentation`, as the keys do today. `posts` gets `title` and `limit` from the resolved `blog.landing` when it doesn't set them.

- [ ] **Step 1: Write failing tests in `options.test.mjs`.**
  - `test('landing.sections: every type parses and keeps its order')`: parse one entry of each of the 12 types (with `blog: true`). Assert `o.landing.sections.map(s => s.type)` equals the input order, and that the `features` entry's `title` is `'Why it exists'`.
  - `test('landing.sections: unknown type and unknown field name the path')`:
    - `{ type: 'pricing' }` gives a problem matching `/^landing\.sections\[0\]/`.
    - `{ type: 'stats', items: [...], varient: 'row' }` matches `/landing\.sections\[0\]: unknown option "varient"/`.
  - `test('landing.sections cannot be mixed with the section keys')`: `{ sections: [], features: [...] }` gives a problem matching `/landing: use either "sections" or features\/docs\/gallery\/steps\/cta, not both/`. `hero` alongside `sections` is accepted.
  - `test('landing.sections: gallery and posts need their features on')`:
    - `gallery: false` with `{ type: 'gallery' }` matches `/landing\.sections\[0\]: .*gallery is false/`.
    - No `blog` with `{ type: 'posts' }` matches `/landing\.sections\[0\]: .*blog/`.
  - `test('variant item counts')`:
    - `testimonials` `single` with 2 items matches `/takes one item/`.
    - `bento` `three-column` needs exactly 4 items; `two-row` needs exactly 5.
  - `test('banner and hero.announcement')`:
    - `banner: { text: 'v1 is out' }` resolves to `{ text: 'v1 is out', variant: 'subtle', dismissible: true }`.
    - `banner: { text: 'x', variant: 'loud' }` matches `/^banner\.variant/`.
    - `hero: { announcement: { text: 'New' } }` parses.
  - The existing `minimal options get defaults` test must still pass unchanged.
- [ ] **Step 2: Run the tests and confirm they fail.** Run `npm test` in `packages/astro-project-site`. Expected: the new tests FAIL and the old ones PASS.
- [ ] **Step 3: Implement the schema.** Use `z.discriminatedUnion('type', [...])` with `z.strictObject` members. Put the mixing, gallery/posts and count checks in `parseOptions` after `safeParse`, as `ProjectSiteOptionsError` problems: they need `gallery` and `blog`, which aren't known inside the landing schema. Copy the existing `section()` titles logic for entries inside `sections`. Add the types to `index.d.ts`: `LandingSection` (the union), `LandingSectionType`, `BannerOptions`, `HeroAnnouncement`, and one interface per item.
- [ ] **Step 4: Run the tests and the type check.** Run `npm test && npm run check` in the package. Expected: all PASS, 0 errors. Then run `npm run docs:gen && npm run docs:check` in `site/`. Expected: the options table regenerates and the check passes.
- [ ] **Step 5: Commit.** Include `site/src/content/docs/docs/reference/options.md`.

### Task 3: One ordered list, rendered by Landing.astro

**Files:**
- Create: `packages/astro-project-site/src/lib/landing-sections.mjs`
- Modify: `packages/astro-project-site/src/components/landing/Landing.astro`
- Test: `packages/astro-project-site/test/landing-sections.test.mjs`

**Interfaces:**
- Consumes: the resolved `landing`, `gallery` and `blog` from Task 2.
- Produces: `export function landingSections(landing: ResolvedLanding, site: { gallery: false | object, blog: false | { landing: false | { title, limit } } }): Array<LandingSection & { id: string, auto?: true }>`.
  - **Keys form:** emits, in today's order, `features`, `docs` (with `auto: true`, and only when there are no features and `docs !== false`), `gallery` (when `site.gallery !== false && landing.gallery?.limit !== 0`), `steps`, `posts` (from `blog.landing` when `limit > 0`), then `cta`.
  - **`sections` form:** emits exactly the listed entries.
  - **Ids:** an entry's `id` defaults to its type, except `features`, which stays `features`, and `steps`, which stays `how-it-works` (today's ids). Repeats get `-2`, `-3`.
- `Landing.astro` keeps the hero as it is and maps each entry to its component through a `Record<type, Component>`. An `auto` docs entry renders only when `childCards('docs')` returns at least 2 cards. A listed docs entry renders when there's at least 1.

- [ ] **Step 1: Write failing tests.**
  - `test('keys form keeps today\'s order and rules')`:
    - With features, steps and cta: `['features', 'gallery', 'steps', 'cta']`.
    - Without features: `['docs', 'gallery', …]`, and the docs entry has `auto: true`.
    - `gallery.limit: 0` drops `gallery`.
  - `test('sections form renders exactly the list')`: `[{type:'faq'}, {type:'stats'}, {type:'stats'}]` gives ids `['faq', 'stats', 'stats-2']`, and there is no `gallery`.
  - `test('explicit id wins')`.
- [ ] **Step 2: Run the tests and confirm they fail.** Run `node --test test/landing-sections.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement `landingSections` and switch `Landing.astro` over to it.** Only the existing types are wired up in this task. New types render nothing until Tasks 4–6 add them to the map.
- [ ] **Step 4: Run the tests, then confirm nothing changed visually.** Run `npm test && npm run check`. Then build `site/` and a starter fixture: `node bin/project-site.mjs init <scratchpad>/starter` (an empty folder gives the example starter), then `npm install` there and `npm install <worktree>/packages/astro-project-site` so it uses this branch. Diff its `dist/index.html` built with `origin/main`'s package against this branch's. Expected: identical, apart from the asset hashes.
- [ ] **Step 5: Commit.**

### Task 4: Logos and Stats

**Files:**
- Create: `packages/astro-project-site/src/components/landing/Logos.astro` and `Stats.astro`
- Modify: `Landing.astro` (map), `src/components/index.ts` (exports)

**Interfaces:**
- Consumes: the `logos` and `stats` types from Task 2, `inlineMarkdown` from Task 1, and `Section.astro`.
- Produces:
  - `Logos` props: `{ id?, title?, intro?, tone?, variant?: 'row' | 'grid', items, link? }`. It renders its own `<Section>`.
  - `Stats` props: the same section props plus `variant?: 'row' | 'cards' | 'split'` and `items`.
  - Both are exported from `astro-project-site/components`.
- Look:
  - `row`: logos centred and wrapping, at a muted opacity, full opacity on hover when linked.
  - `grid`: tiles with hairline borders.
  - `link` renders as a pill line under either variant.
  - Stats `row`: large values with muted labels.
  - Stats `cards`: the same inside surface cards.
  - Stats `split`: the title and intro on the left, with a 2×2 grid of values on the right; it stacks below 50rem.
  - Each value and label pair is a `<dl>`; `<dt>` holds the label and `<dd>` the value, ordered visually with CSS.

- [ ] **Step 1: Write the components and add them to the map and the exports.**
- [ ] **Step 2: Add a scratch fixture.** Create `<scratchpad>/fixture` with `init` into an empty folder, install this branch's package into it (as in Task 3), then set `landing.sections` to one entry per variant of `logos` and `stats` (logos pointing at `site/public/landing-assets/logos/*.svg` copied into its `public/`).
- [ ] **Step 3: Verify.** Run `npm run check` in the package, then `npm run build` in the fixture. Expected: 0 errors. Open the fixture preview and check each variant in light and dark at 1280px and 390px, with no overflow (`document.documentElement.scrollWidth <= innerWidth`).
- [ ] **Step 4: Commit.**

### Task 5: Testimonials and FAQ

Same shape as Task 4.

**Files:**
- Create: `Testimonials.astro` and `Faq.astro`
- Modify: the map and the exports

**Interfaces:**
- `Testimonials` props: the section props plus `variant?: 'single' | 'grid'` and `items`. Each quote is a `<figure>` with a `<blockquote>` and a `<figcaption>`, and the avatar is an `<img>` (alt `""`). `single` is large and centred; `grid` uses `auto-fit` columns with a minimum of 18rem.
- `Faq` props: the section props plus `variant?: 'accordion' | 'columns'` and `items`, where `answer` may also be passed as a slot-free string.
  - `accordion` uses `details`/`summary` with a marker that rotates.
  - `columns` uses two columns of `h3` and `p`, all open, in a single column below 50rem.
  - `link` renders as "→ label" after the answer.

- [ ] Step 1: write the components. Step 2: add them to the fixture. Step 3: verify as in Task 4, plus `details` opening by keyboard (Enter and Space). Step 4: commit.

### Task 6: Bento and Showcase

**Files:**
- Create: `Bento.astro` and `Showcase.astro`
- Modify: the map and the exports

**Interfaces:**
- `Bento` props: the section props plus `variant?: 'three-column' | 'two-row'` and `items`.
  - `three-column` (4 items): a 3-column grid. Item 1 is tall on the left (spans 2 rows), items 2 and 3 are stacked in the middle, and item 4 is tall on the right.
  - `two-row` (5 items): row 1 has items 1 and 2 at 3:2 spans, row 2 has items 3–5 at equal spans.
  - Media: an image renders as `<img>`; code uses `Code` from `astro:components`, as `Steps.astro` does; a stat is a large value with a label.
  - Below 50rem it's a single column in item order.
- `Showcase` props: the section props plus `items`, where `image` may be a string or `ImageMetadata`. Use `<Image>` from `astro:assets` when it's `ImageMetadata` (widths `[480, 800]`) and `<img>` otherwise. The card layout matches the site's current `Examples.astro`: label, title link, body and link text.

- [ ] Step 1: write the components. Step 2: add them to the fixture. Step 3: verify as in Task 4. Step 4: commit.

### Task 7: Hero announcement

**Files:**
- Modify: `Hero.astro` (adding a prop `announcement?: HeroAnnouncement`) and `Landing.astro` (passing `hero.announcement`)

- [ ] **Step 1: Implement.** Render a pill above the title: `label` (accent chip) · `text` (inline md) · `→` when there's an `href`, with the whole pill as a link when `href` is set. Keep the `h1` the first heading.
- [ ] **Step 2: Verify.** Build the fixture with an announcement and confirm the pill renders, the link works, and there's no overflow at 390px. Run `npm run check`.
- [ ] **Step 3: Commit.**

### Task 8: Site-wide banner

**Files:**
- Create: `packages/astro-project-site/src/components/chrome/Banner.astro`
- Modify: `BaseLayout.astro` (render `<Banner>` before `header.site-bar` when `site.banner` is set), `src/overrides/Header.astro` (render it above the header bar on docs pages) and `src/styles/theme.css`
- Test: `packages/astro-project-site/test/ux.test.mjs`

**Interfaces:**
- Produces: `Banner` props `{ text, href?, linkLabel?, variant?, id?, dismissible? }`, exported.
- The storage key is `site-banner:${id ?? hash(text)}`, where `hash` is a short FNV-1a hex of the text computed at build time. An inline `<script>` in the head adds `html[data-banner-hidden]` before paint when the key is set, so a dismissed banner never flashes. The close button sets the key and the attribute.
- Layout:
  - On docs pages, Starlight's header is fixed at `--sl-nav-height: var(--site-header-height)`. While a banner shows, `--sl-nav-height` becomes `calc(var(--site-header-height) + var(--site-banner-height))`.
  - `--site-banner-height` is a fixed height: 2.5rem, or 3.5rem below 40rem, where the text may wrap to two lines and is clamped.
  - `html[data-banner-hidden]` resets the height to 0.
  - On BaseLayout pages the banner is a normal block above the sticky bar.

- [ ] **Step 1: Write failing static tests in `ux.test.mjs`.**
  - `Banner.astro` contains `data-banner-hidden` and `localStorage`.
  - `theme.css` sets `--sl-nav-height` using `--site-banner-height`.
  - `BaseLayout.astro` and `overrides/Header.astro` both import `Banner`.
- [ ] **Step 2: Run the tests and confirm they fail.** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run the tests.** Run `npm test && npm run check`. Expected: PASS.
- [ ] **Step 5: Verify in a browser on the fixture with a long banner text.**
  - On the landing page and on a docs page at 1280px and 390px, the first line of content is not hidden under the header, and the sidebar's top lines up.
  - After dismissing and reloading, the banner stays hidden with no flash.
  - After changing the text and rebuilding, the banner shows again.
  - With JS off, the banner shows and the close button is hidden (`hidden` until the script runs).
- [ ] **Step 6: Commit.**

### Task 9: Docs: the landing guide and a page of every variant

**Files:**
- Create: `site/src/components/landing/samples.ts`, `site/public/landing-assets/logos/{tinyparser,quillstack,orbitdb-lite,fernkit,pebble}.svg`, `site/src/content/docs/docs/guides/landing-sections.mdx`
- Modify: `site/src/content/docs/docs/guides/landing-page.mdx`, `site/docs.config.mjs` (sidebar order if it's set there), `packages/astro-project-site/CHANGELOG.md`, `site/src/components/landing/Kit.astro` (its landing item mentions sections)

**Interfaces:**
- Produces: `samples.ts` exports `logos`, `stats`, `testimonials`, `bento`, `faq` and `showcase`. Each is a config object exactly as it would appear in `landing.sections`, for the imaginary project "Tiny Parser" and friends. The docs page and the gallery (Task 10) both render from these, and print them as config with `JSON`-to-JS formatting (unquoted keys, single quotes), using the existing `lit` helper pattern or a small local formatter.
- Wordmarks: an original simple glyph plus the name in `currentColor`, 160×40 viewBox.

- [ ] **Step 1: Write `landing-sections.mdx`.** It has one `##` per type with a short line on when to use it, then one `###` per variant: the live component, then its config in a code block. A section at the end covers `hero.announcement` and `banner`, with config only, since the banner is site-wide.
- [ ] **Step 2: Update `landing-page.mdx`.** Add the `sections` form with a short example, note that the two forms can't be mixed and that only listed sections render, and link to the new page.
- [ ] **Step 3: Add the CHANGELOG entry** under Unreleased: the new section types, `landing.sections`, `hero.announcement`, `banner`, and the new component exports.
- [ ] **Step 4: Verify.** Run `npm run build && npm run docs:check` in `site/`. Expected: 0 errors and the links validator passes. Check the page in light and dark at 390px.
- [ ] **Step 5: Commit.**

### Task 10: This site's landing page: the gallery, and moving FAQ and Showcase onto the package

**Files:**
- Create: `site/src/components/landing/SectionsGallery.astro`
- Modify: `site/src/components/landing/Landing.astro` and `site/src/styles/landing.css`
- Delete: `site/src/components/landing/Faq.astro` and `Examples.astro`

**Interfaces:**
- Consumes: `samples.ts` (Task 9), and `Faq`, `Showcase`, `Logos`, `Stats`, `Testimonials` and `Bento` from `astro-project-site/components`, plus the site's `CodeToggle.astro`.
- `SectionsGallery`:
  - Renders `<section id="sections">`, headed "Sections you can add", with an intro line.
  - A `<section-tabs>` custom element holds a `role="tablist"` of buttons (Stats, Logos, Testimonials, Bento, FAQ, Showcase). Arrow keys move between tabs, Home and End go to the first and last, and `aria-selected`/`aria-controls` are set.
  - Each `role="tabpanel"` has the component on top and, under it, the config as a code block wrapped in `<CodeToggle show="Show the config" hide="Hide the config">`.
  - It ends with the link "Every variant →" to `/docs/guides/landing-sections/`.
  - Without JS, every panel shows, stacked under its own heading.
  - Placement: after `#one-site`, before `#updates`. Add "Sections" to Kit's links if Kit lists the landing page.
- FAQ: becomes `<Faq id="faq" title="…" items={…} />`, with the current answers rewritten from HTML into inline Markdown and the `href`/`more` pairs turned into `link: { label, href }`.
- Examples: becomes `<Showcase id="examples" …>` with the three `ImageMetadata` imports. `/#examples` must keep working (the header nav links to it).

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify.** Run `npm run build` in `site/`, then check the page in a browser:
  - The tabs switch by mouse and keyboard.
  - The config toggle works.
  - `/#examples` and `/#faq` scroll to their sections.
  - FAQ answers show their code formatting and their links.
  - There's no overflow at 390px, and light and dark both look right.
  - With JS off, all six panels show.
- [ ] **Step 3: Commit.**

### Task 11: Whole-branch verification and PR

- [ ] **Step 1: Run every check.** In the package, run `npm test && npm run check`. In `site/`, run `npm run build && npm run docs:check` and the repo's HTML check (the same one PR #5 used, which reported 0 problems). Expected: everything passes.
- [ ] **Step 2: Run the UX script** (`test/ux/ux-check.mjs`) against `astro preview` of `site/`, as the README's Development section describes. Expected: no new failures.
- [ ] **Step 3: Push the branch and open a PR.** The PR body covers the summary, the spec and plan links, the test plan, and the attribution lines. Wait for the user before merging or deploying.
