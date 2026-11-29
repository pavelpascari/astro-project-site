# Landing sections: more section types, an ordered list, and a gallery of them

Date: 2026-11-29. Status: draft for approval.

## Why

Sites built with astro-project-site get a landing page from config. The set of sections is small (hero,
features, docs cards, gallery strip, steps, latest posts, call to action) and rendered in a fixed order. The
project's own landing page has outgrown it: its FAQ and "Built with it" grid are local components nobody else can
use. Pavel looked at Tailwind UI's marketing catalog for the section types open-source project sites actually
need, and wants all the relevant ones added, each with a few alternative looks, plus a gallery of them on this
site's landing page so people can see what they can put on theirs.

This is a first pass ("start with B and iterate later"): the API shape may change after it is seen in use.

## Goals

- New landing section types, each with alternative looks (`variant`):
  - **logos**: "used by" / sponsors. Variants: `row`, `grid`, `row` with a link line under it.
  - **stats**: big numbers with labels. Variants: `row`, `cards`, `split` (heading and text beside the numbers).
  - **testimonials**: quotes. Variants: `single` (one large quote), `grid`.
  - **bento**: mixed feature tiles (text, image, code, stat). Variants: `three-column`, `two-row`.
  - **faq**: questions and answers. Variants: `accordion` (details/summary), `columns` (two columns, all open).
  - **showcase**: sites or projects built with the thing, with screenshots. One variant to start: `cards`.
- **Hero announcement**: an optional pill above the hero title (`label`, `text`, `href`), e.g.
  "What's new · Just shipped v1.0 →".
- **Site-wide banner**: an optional dismissible strip on every page (landing, docs, blog, gallery), variants
  `subtle` and `brand`. A top-level `banner` option, not part of `landing`.
- **Ordered sections**: `landing.sections`, a list rendered in the order written. Each entry has a `type` and
  that type's fields. Existing section kinds (features, docs, gallery, steps, posts, cta) are types too, so
  anything can be reordered.
- Every new section is also an exported component (`Logos`, `Stats`, `Testimonials`, `Bento`, `Faq`, `Showcase`,
  `Banner`) for people who write their own `src/pages/index.astro`.
- **A components gallery on this site's landing page**: a section with tabs (Stats, Logos, Testimonials, Bento,
  FAQ, Showcase); the selected tab renders the real component, with its config behind a "Show the config" toggle
  (the existing `CodeToggle` pattern), and a link to a docs page listing every variant.
- **A docs page with every variant** (Guides → Landing sections), each rendered live with its config.
- This site's own FAQ and "Built with it" sections move onto the package's `Faq` and `Showcase`.

## Non-goals

- Pricing, contact, team, newsletter, 404 sections (not useful for open-source project sites, or need a backend).
- Fetching numbers (stars, downloads) at build time. Stats are static values in config.
- Image optimisation for images given in config: logos and screenshots are strings (a path in `public/` or a
  URL), rendered as `<img>` with width and height when given. Components used from code may take an
  `ImageMetadata` import and use `astro:assets`.
- Mixing your own components into `landing.sections` (possible later iteration).
- Deprecating the existing fixed keys in this pass.

## Anti-goals

- Copying Tailwind Plus markup, class names or text. It is a paid, licensed product: we take section ideas and
  layout patterns only, and write our own markup and CSS on the existing tokens.
- Breaking existing sites: every current config must render exactly as before.
- Sections that only look right in light mode, or that overflow at 390px wide.
- Client JavaScript for things CSS and HTML do (FAQ is details/summary; the banner's dismiss is the only script,
  and the banner still shows and reads fine without it).

## Constraints

- Options are validated with zod (`src/options.mjs`) and mirrored in `index.d.ts`; `docs:gen` fails if they
  disagree, and generates the options reference from the schema. Unknown keys must still fail with the field's
  path (`landing.sections[2].variant`).
- Section components are plain block boxes (no transforms or overflow clipping), styled with `--site-*` tokens in
  scoped `<style>`, light and dark, like `Features` and `Section`.
- Default section headings come from labels (`labels.mjs`) so non-English sites get them translated.
- The landing page on this site is its own `src/pages/index.astro`; the package's `Landing.astro` renders the
  config for everyone else.
- Starlight pages render the header through the package's `Header` override; Starlight also has a `Banner`
  component slot and a per-page `banner` frontmatter field, which must keep working.

## Approaches considered

- **A. More fixed keys** (`landing.stats`, `landing.logos`, …) in a fixed order. Smallest change, matches today,
  but nobody can reorder without writing their own page.
- **B. An ordered `landing.sections` list** with a `type` per entry, validated per type. Existing keys keep
  working. Bigger schema change and a rewrite of the landing guide. **Chosen** ("closer to what I want; start
  with B and iterate later").
- **C. Components only**, exported for your own page, no config. Least work, but most config-built sites never
  see them.

## Decided

- `landing.sections` is an array of objects discriminated by `type`: `features`, `docs`, `gallery`, `steps`,
  `posts`, `cta`, `logos`, `stats`, `testimonials`, `bento`, `faq`, `showcase`. Each takes optional `id`,
  `title`, `intro`, `tone` (`plain` | `surface`) and `variant` where it has variants, plus its own fields.
- A config uses either `sections` or the existing section keys (`features`, `docs`, `gallery`, `steps`, `cta`),
  not both: mixing them is a validation error that says so. `hero` stays a key in both forms (it is always
  first). With the existing keys, rendering is exactly as today.
- `hero.announcement`: `{ label?, text, href? }`.
- Top-level `banner`: `{ text, href?, linkLabel?, variant?: 'subtle' | 'brand', id?, dismissible?: boolean }`.
  Dismissal is remembered in `localStorage` under the banner's `id` (default: derived from the text), so a new
  banner shows again.
- Exported components take the same fields as props.
- The gallery on this site's landing page, and the docs page of variants, render the package components with
  sample content written for an imaginary project (no real company logos).

## Settled after review (Claude's calls, for Pavel to check)

- **In the `sections` form only listed sections render.** Docs cards, the gallery strip and latest posts no longer
  appear on their own. A listed `docs` entry renders whether or not features are listed. A `posts` entry takes
  `title` and `limit`; `blog.landing` keeps applying to the existing-keys form only, and setting it alongside
  `sections` is not an error (the `posts` entry's fields win; `blog.landing` values are its defaults).
- **Banner placement:** full-width at the very top of every page, docs included, above the header (rendered via
  the package's layout and Header override rather than Starlight's `Banner` slot). Starlight's per-page `banner`
  frontmatter keeps working as it does today, in its own place; the two are independent.
- **Text in config:** body-like fields (FAQ answers, quotes, bento and stat descriptions, banner and
  announcement text) accept inline Markdown: code, links, emphasis. No raw HTML. FAQ items also take an optional
  `link: { label, href }` for a "read more".
- **Showcase** is config-only (`items[]` with `title`, `body`, `href`, `image`, `alt`, `label`). This site keeps
  its optimised screenshots by using the exported `Showcase` component from code with `ImageMetadata` imports.

## Left to the builder

- Exact field names inside each type (e.g. `logos.items[].src/alt/href`, `stats.items[].value/label/detail`,
  `testimonials.items[].quote/name/role/avatar/href`, `bento.items[].kind` and tile spans).
- Visual details of each variant within the existing design language.
- Where the gallery sits on this landing page (proposed: after "One site", before "Updates"), and the tab
  mechanism (radio-based CSS tabs or a small custom element; must be keyboard accessible).
- Sample logos: simple original SVG wordmarks for the imaginary projects.
- Tests: schema tests in `options.test.mjs` (accept each type, reject unknown types and fields with readable
  paths, reject mixing forms), and a build of a fixture using every section type.
