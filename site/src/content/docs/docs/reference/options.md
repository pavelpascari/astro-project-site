---
title: Options
description: Every projectSite() option with its type, default and description, generated from options.mjs and index.d.ts.
sidebar:
  order: 1
---

`projectSite(options)` takes one object. It is validated before Astro starts: an unknown key or a wrong type
fails with the field's path (`landing.hero.primary.href: …`, `unknown option "navv"`). Paths (`customCss`,
`components.*`, `ogImageFor`, `versionFrom`, `externalDocs[].dir`, `mirrors[].from`) are relative to the project
root (the folder of `astro.config.mjs`) and may point outside it; local files must exist.

Types and descriptions come from `src/index.d.ts`, defaults and required fields from the zod schema in
`src/options.mjs`; the generator fails if the two disagree on which options exist.

## projectSite()

<!-- gen:options -->
| Option | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | **required** | Project name, shown in the header and titles. |
| `tagline` | `string` | **required** | One line under the name on the landing page and in meta descriptions. |
| `url` | `string` | **required** | Production URL. Also Astro's `site` unless that is set. |
| `repo` | `string` | **required** | Source repository, for "edit this page" and the header link. GitHub URL layout is assumed for file links. |
| `repoBranch` | `string` | `"main"` | Branch that edit links and links to repo files point at. Default `main`. |
| `versionFrom` | `string` |  | A package.json (relative to the project root) whose `version` the header shows. |
| `nav` | `LinkAction[]` |  | Top navigation, shared by every page. Default: Docs, and Gallery unless `gallery: false`. |
| `externalDocs` | `ExternalDocs[]` | `[]` | Markdown folders outside the site, mounted under /docs/&lt;route>/. |
| `docsOrder` | `string[]` | `[]` | The order of the top-level docs sections, in the sidebar and in the docs cards (the /docs/ page and the landing page): mount routes (`externalDocs[].route`, e.g. `reference`) and folders of `src/content/docs/docs/` (e.g. `guide`). Listed sections come first, in this order; the rest follow in the default order (mounts as configured, then your own folders by name). Pages directly in `src/content/docs/docs/` always come first. An unknown name fails the build. Default: none. |
| `mirrors` | `Mirror[]` | `[]` | Static HTML/JS folders copied into the build byte for byte (and served from disk in dev). |
| `install` | `string` |  | Install command shown on the landing page. |
| `favicon` | `string` | `"/favicon.svg"` | Favicon path under public/. Default `/favicon.svg`. |
| `head` | `HeadTag[]` | `[]` | Tags added to the `<head>` of every page: landing, gallery, your BaseLayout pages and docs. |
| `ogImage` | `string` |  | Default social image: a path under public/ (1200×630) or an absolute URL. |
| `ogImageFor` | `string` |  | Module (relative to the project root) whose default export is an `OgImageHook`, for per-page images. |
| `theme` | `object` | `{}` | Accent colour overrides. For more, override the `--site-*` tokens in `customCss`. |
| `theme.accent` | `string` |  |  |
| `theme.accentDark` | `string` |  |  |
| `landing` | `false \| LandingContent` | `{}` | Content of the built-in landing page at `/`, or `false` for none (or add your own src/pages/index.astro). |
| `banner` | `BannerOptions` |  | A one-line notice above the header on every page, docs included, that visitors can dismiss. Default: none. |
| `gallery` | `false \| { route?: string; title?: string; description?: string }` | `{}` | The built-in gallery page, or `false` for none. `route` is its URL path (default `gallery`: /gallery/); `title` and `description` default to the `gallery` and `galleryDescription` labels. |
| `blog` | `boolean \| BlogOptions` | `false` | Posts from src/content/blog/ at /blog/ (list, posts, tags, RSS), or `true` for the defaults. Off unless set. |
| `header` | `object` | `{"search":"compact"}` | The header bar. `search`: how the search shows on the landing page, gallery, blog and your BaseLayout pages: `compact` (default), a small button (magnifier, with the ⌘K / Ctrl K hint on wide screens) that opens the same search dialog, so the nav has the room; `full`, the wide search field the docs pages have. Docs pages always show the full field. On phones the search is a button either way. |
| `header.search` | `'compact' \| 'full'` |  |  |
| `footer` | `object` | `{}` | Footer text. `note`: extra text, e.g. a licence line. `copyright`: the copyright line, with `{year}` (the build year) and `{name}` filled in; default the `copyright` label ("© {year} {name}"); `false` leaves it out. |
| `footer.note` | `string` |  |  |
| `footer.copyright` | `string \| false` |  |  |
| `labels` | `Partial<Labels>` | `{}` | The words the template puts on pages (buttons, screen-reader names, empty states, alert titles), by name. They follow the site's language (Starlight's root or default locale): built in for English, French, German and Spanish, English for anything else. Set any of them here, in any language. |
| `llms` | `boolean` | `true` | Serve /llms.txt and /llms-full.txt. Default `true`. |
| `linksValidator` | `false \| Record<string, unknown>` |  | Options for starlight-links-validator, which fails the build on a broken link in a docs page, or `false` to turn it off. Links to the landing page, the gallery, llms.txt and mirrored folders are always accepted; `exclude` adds to that list. |
| `customCss` | `string[]` | `[]` | Stylesheets (relative to the project root) loaded on every page after theme.css: override tokens here. |
| `components` | `ComponentOverrides` | `{}` | Replace built-in components. |
| `starlight` | `Record<string, unknown>` | `{}` | Extra Starlight options, passed through. List options are appended to the ones projectSite() sets: `sidebar` (after the generated sidebar), `plugins`, `customCss` (docs pages only), `routeMiddleware`, `markdown.processedDirs`. `components` entries override ours (e.g. your own `Header` replaces the shared one). |
| `markdown` | `MarkdownOptions` | `{}` | GitHub-flavoured markdown extras, on every page that renders markdown. Each switch defaults to `true`. |
<!-- /gen -->

When `nav` is not set it defaults to Docs (`/docs/`), plus Gallery (`/gallery/`) unless `gallery: false`.
`url` and `repo` lose any trailing slash.

## ExternalDocs

An entry of `externalDocs`. See [Docs: mounting external markdown](/docs/guides/docs/#mount-markdown-from-elsewhere).

<!-- gen:interface name=ExternalDocs -->
| Field | Type | Required | Description |
|---|---|---|---|
| `dir` | `string` |  | Markdown folder, relative to the project root. May be outside it (`../docs`). Give this or `git`. |
| `git` | `GitSource` |  | A folder of another repository instead of a local one: downloaded at build time (a shallow, sparse fetch with the `git` command), cached in Astro's cache folder, then mounted like `dir`. Links to its files that are not mounted go to that repository at `ref`; "Edit page" goes to its default branch. |
| `route` | `string` | yes | URL segment under /docs/: `reference` → /docs/reference/... |
| `label` | `string` | yes | Sidebar group label. |
| `description` | `string` |  | One sentence on what the section holds: its card on /docs/ and the landing page, and the meta description of its README page. Defaults to the README's frontmatter `description`, then its first paragraph. |
| `order` | `string[]` |  | File names (relative to `dir`, `.md` optional) listed first, in this order. README.md always leads. |
| `exclude` | `string[]` |  | Globs relative to `dir` to leave out, e.g. `['plans/**']`. |
| `include` | `string[]` |  | Globs relative to `dir`; when given, only matching markdown files are mounted. Matched against the whole path (`README.md` is the top-level one only); a glob that matches a folder covers its contents. Lets a mount pick files from the repository root: `{ dir: '..', route: 'project', label: 'Project', include: ['README.md', 'CHANGELOG.md'] }`. The site's own folder, dot-folders and node_modules are never mounted. |
<!-- /gen -->

## Mirror

An entry of `mirrors`. See [Mirrors](/docs/guides/mirrors/).

<!-- gen:interface name=Mirror -->
| Field | Type | Required | Description |
|---|---|---|---|
| `from` | `string` | yes | Folder to serve as-is, relative to the project root. May be outside it (`../`). |
| `to` | `string` | yes | URL prefix: `apps` → /apps/... Nested prefixes (`pixel/src`) work. |
| `include` | `string[]` |  | Globs relative to `from`; when given, only matching paths are mirrored. |
| `exclude` | `string[]` |  | Globs relative to `from`; matching paths are skipped. |
<!-- /gen -->

## LandingContent

The `landing` option. Every part is optional; a section without content is not rendered.
See [Landing page](/docs/guides/landing-page/).

<!-- gen:interface name=LandingContent -->
| Field | Type | Required | Description |
|---|---|---|---|
| `hero` | `object` |  |  |
| `hero.title` | `string` |  | Big heading; defaults to `name`. |
| `hero.lead` | `string` |  | Paragraph under the heading; defaults to `tagline`. |
| `hero.primary` | `LinkAction` |  |  |
| `hero.secondary` | `LinkAction` |  |  |
| `hero.demo` | `HeroDemo` |  | A live example under the hero copy (rendered with `<Live>`). |
| `hero.announcement` | `HeroAnnouncement` |  | A small pill above the title, e.g. "New: v2 is out", optionally a link. |
| `sections` | `LandingSection[]` |  | The sections under the hero, in order: only the listed ones render. Use this or the section keys below (`features`, `docs`, `gallery`, `steps`, `cta`), not both. |
| `features` | `SectionContent<Feature>` |  | Feature cards. Default heading: the `featuresTitle` label ("Why it exists"). |
| `docs` | `false \| { title?: string; intro?: string }` |  | Cards for the top-level docs sections, shown when there are no `features` and the docs have at least two sections. Default heading: the `documentation` label. `false` hides them. |
| `steps` | `SectionContent<Step>` |  | Numbered steps. Default heading: the `stepsTitle` label ("How it works"). |
| `gallery` | `object` |  | The gallery strip: heading, intro and how many items (0 hides it; default 3). |
| `gallery.title` | `string` |  |  |
| `gallery.intro` | `string` |  |  |
| `gallery.limit` | `number` |  |  |
| `cta` | `object` |  |  |
| `cta.title` | `string` | yes |  |
| `cta.body` | `string` |  |  |
| `cta.primary` | `LinkAction` |  |  |
| `cta.secondary` | `LinkAction` |  |  |
<!-- /gen -->

`features` and `steps` take either an array of items or `{ title, intro, items }`. The default headings are
"Why it exists" (with the intro "The short version, for people deciding whether to read on.") and
"How it works".

### Feature

<!-- gen:interface name=Feature -->
| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | yes |  |
| `body` | `string` | yes |  |
| `href` | `string` |  | Makes the whole card a link. |
<!-- /gen -->

### Step

<!-- gen:interface name=Step -->
| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | yes |  |
| `body` | `string` | yes |  |
| `code` | `string` |  | Code shown next to the step, highlighted at build time. |
| `lang` | `string` |  | Shiki language id, e.g. `js`, `ts`, `sh`. |
<!-- /gen -->

### LinkAction

Used by `nav`, `hero.primary`/`secondary` and `cta.primary`/`secondary`.

<!-- gen:interface name=LinkAction -->
| Field | Type | Required | Description |
|---|---|---|---|
| `label` | `string` | yes |  |
| `href` | `string` | yes |  |
<!-- /gen -->

### HeroDemo

`landing.hero.demo`: a [`<Live>`](/docs/reference/live/) example under the hero copy.

<!-- gen:interface name=HeroDemo -->
| Field | Type | Required | Description |
|---|---|---|---|
| `code` | `string` | yes |  |
| `lang` | `string` |  |  |
| `title` | `string` |  |  |
| `caption` | `string` |  |  |
| `mode` | `'inline' \| 'iframe'` |  |  |
| `preview` | `'above' \| 'below' \| 'side'` |  |  |
| `runner` | `string` |  |  |
| `editable` | `boolean` |  |  |
| `options` | `Record<string, unknown>` |  |  |
| `modules` | `string[]` |  |  |
| `base` | `string` |  |  |
| `height` | `number \| string` |  |  |
<!-- /gen -->

### HeroAnnouncement

`landing.hero.announcement`: a small pill above the hero title.

<!-- gen:interface name=HeroAnnouncement -->
| Field | Type | Required | Description |
|---|---|---|---|
| `label` | `string` |  | A short tag before the text, e.g. `New`. |
| `text` | `string` | yes | Inline Markdown (code, links, `**strong**`, `*em*`). |
| `href` | `string` |  | Makes the pill a link. |
<!-- /gen -->

### LandingSection

One `landing.sections` entry: `type` picks the section, and every type takes these fields. Each type's own fields
are the props of its component in [Components](/docs/reference/components/#landing-page-sections) (`type: 'logos'`
takes the props of `Logos`, and so on). Every type, rendered: [Landing sections](/docs/guides/landing-sections/).

<!-- gen:interface name=SectionBase -->
| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` |  | Anchor id of the section, unique among the sections and not `hero`. Default: its type (`steps`: `how-it-works`, `posts`: `latest-posts`); repeats get `-2`, `-3`, skipping ids given explicitly. |
| `title` | `string` |  | Heading. |
| `intro` | `string` |  | Paragraph under the heading. |
| `tone` | `'plain' \| 'surface'` |  | Background: `plain` or `surface` (a tinted band). `gallery` defaults to `surface`; `cta` is a panel and ignores it. |
<!-- /gen -->

The items of `logos`, `stats`, `testimonials`, `bento`, `faq` and `showcase` (`features` and `steps` take
[Feature](#feature) and [Step](#step)):

#### LogoItem

<!-- gen:interface name=LogoItem -->
| Field | Type | Required | Description |
|---|---|---|---|
| `name` | `string` | yes |  |
| `src` | `string` | yes | Image path under public/ or a URL. |
| `href` | `string` |  |  |
| `width` | `number` |  |  |
| `height` | `number` |  |  |
<!-- /gen -->

#### StatItem

<!-- gen:interface name=StatItem -->
| Field | Type | Required | Description |
|---|---|---|---|
| `value` | `string` | yes |  |
| `label` | `string` | yes |  |
| `detail` | `string` |  | Inline Markdown. |
<!-- /gen -->

#### TestimonialItem

<!-- gen:interface name=TestimonialItem -->
| Field | Type | Required | Description |
|---|---|---|---|
| `quote` | `string` | yes | Inline Markdown. |
| `name` | `string` | yes |  |
| `role` | `string` |  |  |
| `avatar` | `string` |  | Picture: a path under public/ or a URL. |
| `href` | `string` |  | Makes the name a link. |
<!-- /gen -->

#### BentoItem

`media` is one of `{ kind: 'image', src, alt }`, `{ kind: 'code', code, lang? }` or `{ kind: 'stat', value, label }`.

<!-- gen:interface name=BentoItem -->
| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | yes |  |
| `body` | `string` | yes | Inline Markdown. |
| `eyebrow` | `string` |  | A small line above the title. |
| `href` | `string` |  |  |
| `media` | `BentoMedia` |  |  |
<!-- /gen -->

#### FaqItem

<!-- gen:interface name=FaqItem -->
| Field | Type | Required | Description |
|---|---|---|---|
| `question` | `string` | yes |  |
| `answer` | `string` | yes | Inline Markdown. |
| `link` | `LinkAction` |  | A "read more" link under the answer. |
<!-- /gen -->

#### ShowcaseItem

<!-- gen:interface name=ShowcaseItem -->
| Field | Type | Required | Description |
|---|---|---|---|
| `title` | `string` | yes |  |
| `body` | `string` | yes | Inline Markdown. |
| `href` | `string` | yes |  |
| `image` | `string` |  | Screenshot: a path under public/ or a URL. |
| `alt` | `string` |  |  |
| `label` | `string` |  | A small tag on the card. |
| `linkLabel` | `string` |  | Text of the card's link. Default: the `visit` label with the link's host ("Visit pixel-studio.sh"). |
<!-- /gen -->

## BannerOptions

The `banner` option: a one-line notice above the header on every page, docs included.

<!-- gen:interface name=BannerOptions -->
| Field | Type | Required | Description |
|---|---|---|---|
| `text` | `string` | yes | Inline Markdown (code, links, `**strong**`, `*em*`). Put the main link in `href`: on phones the text is clamped to two lines, which can cut off a link inside it. |
| `href` | `string` |  | A link after the text. |
| `linkLabel` | `string` |  | Text of that link. Default: the `learnMore` label ("Learn more"). |
| `variant` | `'subtle' \| 'brand'` |  | `subtle` (default): a quiet bar; `brand`: the accent colour. |
| `id` | `string` |  | Key under which a dismissal is remembered. Default: derived from `text`, so a new text shows again. |
| `dismissible` | `boolean` |  | Show a close button. Default `true`. |
<!-- /gen -->

## ComponentOverrides

The `components` option. Values are paths relative to the project root, or package specifiers.
See [Overriding components](/docs/guides/overriding-components/).

<!-- gen:interface name=ComponentOverrides -->
| Field | Type | Required | Description |
|---|---|---|---|
| `Header` | `string` |  | The header bar contents on every page, docs included. Receives the `search`, `theme` and `theme-menu` slots, and `search: 'compact' \| 'full'`: how to show the search (`full` on docs pages, the `header.search` option elsewhere). |
| `Footer` | `string` |  | The footer on every page, docs included. Receives `variant: 'page' \| 'docs'`. |
| `Hero` | `string` |  | The landing page's hero. Receives the Hero props (title, lead, primary, secondary, install) and a `live` slot. |
| `Landing` | `string` |  | The whole landing page body (inside BaseLayout). |
| `GalleryCard` | `string` |  | One gallery card. Receives `item: GalleryEntry` and `headingLevel`. |
| `Gallery` | `string` |  | The whole /gallery/ page body (inside BaseLayout). Receives `items`, `title`, `description`. |
| `BlogIndex` | `string` |  | The post list body (inside BaseLayout): /blog/, /blog/2/, and each /blog/tags/&lt;tag>/. Receives `BlogIndexProps`. |
| `BlogPost` | `string` |  | One post page body (inside BaseLayout). Receives `BlogPostProps`; the rendered post is its default slot. |
| `BlogCard` | `string` |  | One post in a list (blog index, tag pages, landing "Latest posts"). Receives `post: BlogEntry`, `headingLevel`. |
<!-- /gen -->

## OgImageRequest

What an `ogImageFor` module's default export (`OgImageHook`) receives. It returns a root-relative or absolute
image URL, or `undefined` for none.

<!-- gen:interface name=OgImageRequest -->
| Field | Type | Required | Description |
|---|---|---|---|
| `path` | `string` | yes | Path of the page, e.g. `/gallery/` or `/docs/reference/api/`. |
| `title` | `string` | yes |  |
| `description` | `string` | yes |  |
<!-- /gen -->
