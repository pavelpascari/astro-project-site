import type { AstroIntegration } from 'astro';

export type { LiveContext, LiveExampleElement, LiveMode, LiveProps, LivePreviewPosition, LiveRunner, LiveRunResult, LiveStatusLevel } from './components/live/types';

/** A link with a label: nav items, hero and call-to-action buttons. */
export interface LinkAction {
  label: string;
  href: string;
}

export interface Feature {
  title: string;
  body: string;
  /** Makes the whole card a link. */
  href?: string;
}

export interface Step {
  title: string;
  body: string;
  /** Code shown next to the step, highlighted at build time. */
  code?: string;
  /** Shiki language id, e.g. `js`, `ts`, `sh`. */
  lang?: string;
}

/** A list of items, or `{ title, intro, items }` to also set the section heading. */
export type SectionContent<T> = T[] | { title?: string; intro?: string; items: T[] };

/** A live example in the hero: the same props as the `<Live>` component, minus the ones that make no sense there. */
export interface HeroDemo {
  code: string;
  lang?: string;
  title?: string;
  caption?: string;
  mode?: 'inline' | 'iframe';
  preview?: 'above' | 'below' | 'side';
  runner?: string;
  editable?: boolean;
  options?: Record<string, unknown>;
  modules?: string[];
  base?: string;
  height?: number | string;
}

/** Content of the built-in landing page. Every part is optional; a section without content is not rendered. */
export interface LandingContent {
  hero?: {
    /** Big heading; defaults to `name`. */
    title?: string;
    /** Paragraph under the heading; defaults to `tagline`. */
    lead?: string;
    primary?: LinkAction;
    secondary?: LinkAction;
    /** A live example under the hero copy (rendered with `<Live>`). */
    demo?: HeroDemo;
    /** A small pill above the title, e.g. "New: v2 is out", optionally a link. */
    announcement?: HeroAnnouncement;
  };
  /**
   * The sections under the hero, in order: only the listed ones render. Use this or the section keys below
   * (`features`, `docs`, `gallery`, `steps`, `cta`), not both.
   */
  sections?: LandingSection[];
  /** Feature cards. Default heading: the `featuresTitle` label ("Why it exists"). */
  features?: SectionContent<Feature>;
  /**
   * Cards for the top-level docs sections, shown when there are no `features` and the docs have at least two
   * sections. Default heading: the `documentation` label. `false` hides them.
   */
  docs?: false | { title?: string; intro?: string };
  /** Numbered steps. Default heading: the `stepsTitle` label ("How it works"). */
  steps?: SectionContent<Step>;
  /** The gallery strip: heading, intro and how many items (0 hides it; default 3). */
  gallery?: { title?: string; intro?: string; limit?: number };
  cta?: { title: string; body?: string; primary?: LinkAction; secondary?: LinkAction };
}

/** `landing.hero.announcement`: a small pill above the hero title. */
export interface HeroAnnouncement {
  /** A short tag before the text, e.g. `New`. */
  label?: string;
  /** Inline Markdown (code, links, `**strong**`, `*em*`). */
  text: string;
  /** Makes the pill a link. */
  href?: string;
}

/** The `banner` option: a one-line notice above the header on every page, docs included. */
export interface BannerOptions {
  /**
   * Inline Markdown (code, links, `**strong**`, `*em*`). Put the main link in `href`: on phones the text is clamped
   * to two lines, which can cut off a link inside it.
   */
  text: string;
  /** A link after the text. */
  href?: string;
  /** Text of that link. Default: the `learnMore` label ("Learn more"). */
  linkLabel?: string;
  /** `subtle` (default): a quiet bar; `brand`: the accent colour. */
  variant?: 'subtle' | 'brand';
  /** Key under which a dismissal is remembered. Default: derived from `text`, so a new text shows again. */
  id?: string;
  /** Show a close button. Default `true`. */
  dismissible?: boolean;
}

/** Every `landing.sections` entry's `type`. */
export type LandingSectionType = LandingSection['type'];

/** Fields every `landing.sections` entry takes. */
export interface SectionBase {
  /**
   * Anchor id of the section, unique among the sections and not `hero`. Default: its type (`steps`: `how-it-works`,
   * `posts`: `latest-posts`); repeats get `-2`, `-3`, skipping ids given explicitly.
   */
  id?: string;
  /** Heading. */
  title?: string;
  /** Paragraph under the heading. */
  intro?: string;
  /** Background: `plain` or `surface` (a tinted band). `gallery` defaults to `surface`; `cta` is a panel and ignores it. */
  tone?: 'plain' | 'surface';
}

export interface FeaturesSection extends SectionBase {
  type: 'features';
  items: Feature[];
}

export interface StepsSection extends SectionBase {
  type: 'steps';
  items: Step[];
}

/** Cards for the top-level docs sections. */
export interface DocsSection extends SectionBase {
  type: 'docs';
}

/** The first few gallery items. Needs the gallery (`gallery` not `false`). */
export interface GallerySection extends SectionBase {
  type: 'gallery';
  /** How many items. Default 3. */
  limit?: number;
}

/** The latest posts. Needs `blog`; `title` and `limit` default to `blog.landing`'s. */
export interface PostsSection extends SectionBase {
  type: 'posts';
  limit?: number;
}

export interface CtaSection extends SectionBase {
  type: 'cta';
  title: string;
  body?: string;
  primary?: LinkAction;
  secondary?: LinkAction;
}

export interface LogoItem {
  name: string;
  /** Image path under public/ or a URL. */
  src: string;
  href?: string;
  width?: number;
  height?: number;
}

/** "Used by" or sponsor logos. */
export interface LogosSection extends SectionBase {
  type: 'logos';
  /** Default `row`. */
  variant?: 'row' | 'grid';
  items: LogoItem[];
  /** A line under the logos ending in a link, e.g. "And many more. See who uses it". `text` is inline Markdown. */
  link?: { text?: string; label: string; href: string };
}

export interface StatItem {
  value: string;
  label: string;
  /** Inline Markdown. */
  detail?: string;
}

/** Numbers that matter. */
export interface StatsSection extends SectionBase {
  type: 'stats';
  /** Default `row`. */
  variant?: 'row' | 'cards' | 'split';
  items: StatItem[];
}

export interface TestimonialItem {
  /** Inline Markdown. */
  quote: string;
  name: string;
  role?: string;
  /** Picture: a path under public/ or a URL. */
  avatar?: string;
  /** Makes the name a link. */
  href?: string;
}

/** Quotes. `single` takes exactly one item. */
export interface TestimonialsSection extends SectionBase {
  type: 'testimonials';
  /** Default `grid`. */
  variant?: 'single' | 'grid';
  items: TestimonialItem[];
}

/** What a bento tile shows besides its text. */
export type BentoMedia =
  | { kind: 'image'; src: string; alt: string }
  | { kind: 'code'; code: string; lang?: string }
  | { kind: 'stat'; value: string; label: string };

export interface BentoItem {
  title: string;
  /** Inline Markdown. */
  body: string;
  /** A small line above the title. */
  eyebrow?: string;
  href?: string;
  media?: BentoMedia;
}

/** Mixed feature tiles. `three-column` takes exactly 4 items, `two-row` exactly 5. */
export interface BentoSection extends SectionBase {
  type: 'bento';
  /** Default `three-column`. */
  variant?: 'three-column' | 'two-row';
  items: BentoItem[];
}

export interface FaqItem {
  question: string;
  /** Inline Markdown. */
  answer: string;
  /** A "read more" link under the answer. */
  link?: LinkAction;
}

/** Questions and answers. */
export interface FaqSection extends SectionBase {
  type: 'faq';
  /** `accordion` (default): each answer opens on its own; `columns`: two columns, all open. */
  variant?: 'accordion' | 'columns';
  items: FaqItem[];
}

export interface ShowcaseItem {
  title: string;
  /** Inline Markdown. */
  body: string;
  href: string;
  /** Screenshot: a path under public/ or a URL. */
  image?: string;
  alt?: string;
  /** A small tag on the card. */
  label?: string;
  /** Text of the card's link. Default: the `visit` label with the link's host ("Visit pixel-studio.sh"). */
  linkLabel?: string;
}

/** Sites or projects built with it. */
export interface ShowcaseSection extends SectionBase {
  type: 'showcase';
  variant?: 'cards';
  items: ShowcaseItem[];
}

/** One `landing.sections` entry. */
export type LandingSection =
  | FeaturesSection
  | StepsSection
  | DocsSection
  | GallerySection
  | PostsSection
  | CtaSection
  | LogosSection
  | StatsSection
  | TestimonialsSection
  | BentoSection
  | FaqSection
  | ShowcaseSection;

/** A `landing.sections` entry after defaults: `variant` is set where it has a default; `features`, `steps`, `docs`
 * and `posts` have their `title` (and `posts` its `limit`). */
export type ResolvedLandingSection =
  | (FeaturesSection & { title: string })
  | (StepsSection & { title: string })
  | (DocsSection & { title: string })
  | GallerySection
  | (PostsSection & { title: string; limit: number })
  | CtaSection
  | (LogosSection & { variant: NonNullable<LogosSection['variant']> })
  | (StatsSection & { variant: NonNullable<StatsSection['variant']> })
  | (TestimonialsSection & { variant: NonNullable<TestimonialsSection['variant']> })
  | (BentoSection & { variant: NonNullable<BentoSection['variant']> })
  | (FaqSection & { variant: NonNullable<FaqSection['variant']> })
  | ShowcaseSection;

/** Where `externalDocs[].git` downloads from. */
export interface GitSource {
  /** Clone URL: `https://…`, `ssh://…`, `git@host:owner/repo.git` or `file://…`. For a private repository on
   * github.com over https, the build sends `GITHUB_TOKEN` from the environment when it is set. */
  repo: string;
  /**
   * A tag, a branch or a full 40-character commit SHA. A tag or commit is fetched once and cached; a branch is
   * fetched on every build (with a warning: the docs change when it moves).
   */
  ref: string;
  /** The markdown folder inside the repository, e.g. `docs`. Default: the repository root. */
  path?: string;
}

export interface ExternalDocs {
  /** Markdown folder, relative to the project root. May be outside it (`../docs`). Give this or `git`. */
  dir?: string;
  /**
   * A folder of another repository instead of a local one: downloaded at build time (a shallow, sparse fetch with
   * the `git` command), cached in Astro's cache folder, then mounted like `dir`. Links to its files that are not
   * mounted go to that repository at `ref`; "Edit page" goes to its default branch.
   * @example git: { repo: 'https://github.com/org/lib', ref: 'v1.4.0', path: 'docs' }
   */
  git?: GitSource;
  /** URL segment under /docs/: `reference` → /docs/reference/... */
  route: string;
  /** Sidebar group label. */
  label: string;
  /**
   * One sentence on what the section holds: its card on /docs/ and the landing page, and the meta description of its
   * README page. Defaults to the README's frontmatter `description`, then its first paragraph.
   */
  description?: string;
  /** File names (relative to `dir`, `.md` optional) listed first, in this order. README.md always leads. */
  order?: string[];
  /** Globs relative to `dir` to leave out, e.g. `['plans/**']`. */
  exclude?: string[];
  /**
   * Globs relative to `dir`; when given, only matching markdown files are mounted. Matched against the whole path
   * (`README.md` is the top-level one only); a glob that matches a folder covers its contents. Lets a mount pick
   * files from the repository root: `{ dir: '..', route: 'project', label: 'Project', include: ['README.md',
   * 'CHANGELOG.md'] }`. The site's own folder, dot-folders and node_modules are never mounted.
   */
  include?: string[];
}

export interface Mirror {
  /** Folder to serve as-is, relative to the project root. May be outside it (`../`). */
  from: string;
  /** URL prefix: `apps` → /apps/... Nested prefixes (`pixel/src`) work. */
  to: string;
  /** Globs relative to `from`; when given, only matching paths are mirrored. */
  include?: string[];
  /** Globs relative to `from`; matching paths are skipped. */
  exclude?: string[];
}

/** Components a project can replace. Values are paths relative to the project root (or package specifiers). */
export interface ComponentOverrides {
  /**
   * The header bar contents on every page, docs included. Receives the `search`, `theme` and `theme-menu` slots, and
   * `search: 'compact' | 'full'`: how to show the search (`full` on docs pages, the `header.search` option elsewhere).
   */
  Header?: string;
  /** The footer on every page, docs included. Receives `variant: 'page' | 'docs'`. */
  Footer?: string;
  /** The landing page's hero. Receives the Hero props (title, lead, primary, secondary, install) and a `live` slot. */
  Hero?: string;
  /** The whole landing page body (inside BaseLayout). */
  Landing?: string;
  /** One gallery card. Receives `item: GalleryEntry` and `headingLevel`. */
  GalleryCard?: string;
  /** The whole /gallery/ page body (inside BaseLayout). Receives `items`, `title`, `description`. */
  Gallery?: string;
  /** The post list body (inside BaseLayout): /blog/, /blog/2/, and each /blog/tags/<tag>/. Receives `BlogIndexProps`. */
  BlogIndex?: string;
  /** One post page body (inside BaseLayout). Receives `BlogPostProps`; the rendered post is its default slot. */
  BlogPost?: string;
  /** One post in a list (blog index, tag pages, landing "Latest posts"). Receives `post: BlogEntry`, `headingLevel`. */
  BlogCard?: string;
}

/** Someone who writes posts: the values of the `blog.authors` option. */
export interface BlogAuthor {
  name: string;
  /** Their site or profile: the name becomes a link. */
  url?: string;
  /** Picture: a path under public/ or a full URL. */
  avatar?: string;
}

/** The `blog` option in object form. */
export interface BlogOptions {
  /** URL segment of the blog. Default `blog` (→ /blog/). */
  route?: string;
  /** Heading of the post list and its nav label. Default `Blog`. */
  title?: string;
  /** Text under the heading and the feed description. Default: `tagline`. */
  description?: string;
  /** People posts can name in `authors` frontmatter, by key. Names not listed here are shown as written. */
  authors?: Record<string, BlogAuthor>;
  /** Posts per list page; more pages at /blog/2/, /blog/3/, ... Default 10. */
  postsPerPage?: number;
  /** /blog/rss.xml, linked from every page with `<link rel="alternate">`. Default `true`. */
  rss?: boolean;
  /** "Latest posts" section on the built-in landing page, or `false`. Default `{ title: 'Latest posts', limit: 3 }`. */
  landing?: false | { title?: string; limit?: number };
}

/** The blog option after defaults. */
export interface ResolvedBlog {
  route: string;
  title: string;
  description: string;
  authors: Record<string, BlogAuthor>;
  postsPerPage: number;
  rss: boolean;
  landing: false | { title: string; limit: number };
  /** "Edit" link base for files under the site folder (set by the integration when the repo layout is known). */
  editBase?: string;
}

/** Frontmatter of a post (src/content/blog/**\/*.{md,mdx}). */
export interface BlogPostData {
  title: string;
  description: string;
  date: Date;
  updated?: Date;
  /** Keys of `blog.authors`, or plain names. */
  authors: string[];
  tags: string[];
  /** Built only in dev, where it carries a "Draft" badge. */
  draft: boolean;
  /** Image next to the post file, optimised at build time; also the post's social image. */
  image?: import('astro').ImageMetadata;
  imageAlt?: string;
  /** Canonical URL when the post was first published elsewhere. */
  canonical?: string;
}

/** One post, as `getCollection('blog')` returns it. `id` is its path under src/content/blog/ without extension. */
export interface BlogEntry {
  id: string;
  collection: 'blog';
  data: BlogPostData;
  body?: string;
  filePath?: string;
}

/** A post with what the blog pages compute for it. */
export interface BlogPostInfo {
  post: BlogEntry;
  /** /blog/<id>/ */
  href: string;
  /** Minutes, computed from the body at build time. */
  readingTime: number;
  authors: BlogAuthor[];
}

/** Props of the `BlogIndex` slot. */
export interface BlogIndexProps {
  /** The posts on this page, newest first. */
  posts: BlogEntry[];
  title: string;
  description: string;
  /** Set on tag pages. */
  tag?: { tag: string; slug: string; count: number };
  /** Every tag, most used first. */
  tags: { tag: string; slug: string; count: number }[];
  /** Pagination (1-based). Tag pages are a single page. */
  page: { current: number; last: number; total: number; prev?: string; next?: string };
}

/** Props of the `BlogPost` slot. */
export interface BlogPostProps {
  post: BlogEntry;
  readingTime: number;
  authors: BlogAuthor[];
  /** "Edit this post" link, when the repository layout is known. */
  editUrl?: string;
  newer?: BlogEntry;
  older?: BlogEntry;
}

export interface ProjectSiteOptions {
  /** Project name, shown in the header and titles. */
  name: string;
  /** One line under the name on the landing page and in meta descriptions. */
  tagline: string;
  /** Production URL. Also Astro's `site` unless that is set. */
  url: string;
  /** Source repository, for "edit this page" and the header link. GitHub URL layout is assumed for file links. */
  repo: string;
  /** Branch that edit links and links to repo files point at. Default `main`. */
  repoBranch?: string;
  /** A package.json (relative to the project root) whose `version` the header shows. */
  versionFrom?: string;
  /** Top navigation, shared by every page. Default: Docs, and Gallery unless `gallery: false`. */
  nav?: LinkAction[];
  /** Markdown folders outside the site, mounted under /docs/<route>/. */
  externalDocs?: ExternalDocs[];
  /**
   * The order of the top-level docs sections, in the sidebar and in the docs cards (the /docs/ page and the landing
   * page): mount routes (`externalDocs[].route`, e.g. `reference`) and folders of `src/content/docs/docs/` (e.g.
   * `guide`). Listed sections come first, in this order; the rest follow in the default order (mounts as configured,
   * then your own folders by name). Pages directly in `src/content/docs/docs/` always come first. An unknown name
   * fails the build. Default: none.
   * @example docsOrder: ['guide', 'reference']
   */
  docsOrder?: string[];
  /** Static HTML/JS folders copied into the build byte for byte (and served from disk in dev). */
  mirrors?: Mirror[];
  /** Install command shown on the landing page. */
  install?: string;
  /** Favicon path under public/. Default `/favicon.svg`. */
  favicon?: string;
  /** Tags added to the `<head>` of every page: landing, gallery, your BaseLayout pages and docs. */
  head?: HeadTag[];
  /** Default social image: a path under public/ (1200×630) or an absolute URL. */
  ogImage?: string;
  /** Module (relative to the project root) whose default export is an `OgImageHook`, for per-page images. */
  ogImageFor?: string;
  /** Accent colour overrides. For more, override the `--site-*` tokens in `customCss`. */
  theme?: { accent?: string; accentDark?: string };
  /** Content of the built-in landing page at `/`, or `false` for none (or add your own src/pages/index.astro). */
  landing?: false | LandingContent;
  /** A one-line notice above the header on every page, docs included, that visitors can dismiss. Default: none. */
  banner?: BannerOptions;
  /**
   * The built-in gallery page, or `false` for none. `route` is its URL path (default `gallery`: /gallery/); `title`
   * and `description` default to the `gallery` and `galleryDescription` labels.
   */
  gallery?: false | { route?: string; title?: string; description?: string };
  /**
   * Posts from src/content/blog/ at /blog/ (list, posts, tags, RSS), or `true` for the defaults. Off unless set.
   */
  blog?: boolean | BlogOptions;
  /**
   * The header bar. `search`: how the search shows on the landing page, gallery, blog and your BaseLayout pages:
   * `compact` (default), a small button (magnifier, with the ⌘K / Ctrl K hint on wide screens) that opens the same
   * search dialog, so the nav has the room; `full`, the wide search field the docs pages have. Docs pages always
   * show the full field. On phones the search is a button either way.
   */
  header?: { search?: 'compact' | 'full' };
  /**
   * Footer text. `note`: extra text, e.g. a licence line. `copyright`: the copyright line, with `{year}` (the build
   * year) and `{name}` filled in; default the `copyright` label ("© {year} {name}"); `false` leaves it out.
   */
  footer?: { note?: string; copyright?: string | false };
  /**
   * The words the template puts on pages (buttons, screen-reader names, empty states, alert titles), by name.
   * They follow the site's language (Starlight's root or default locale): built in for English, French, German
   * and Spanish, English for anything else. Set any of them here, in any language.
   */
  labels?: Partial<Labels>;
  /** Serve /llms.txt and /llms-full.txt. Default `true`. */
  llms?: boolean;
  /**
   * Options for starlight-links-validator, which fails the build on a broken link in a docs page, or `false` to
   * turn it off. Links to the landing page, the gallery, llms.txt and mirrored folders are always accepted;
   * `exclude` adds to that list.
   */
  linksValidator?: false | Record<string, unknown>;
  /** Stylesheets (relative to the project root) loaded on every page after theme.css: override tokens here. */
  customCss?: string[];
  /** Replace built-in components. */
  components?: ComponentOverrides;
  /**
   * Extra Starlight options, passed through. List options are appended to the ones projectSite() sets:
   * `sidebar` (after the generated sidebar), `plugins`, `customCss` (docs pages only), `routeMiddleware`,
   * `markdown.processedDirs`. `components` entries override ours (e.g. your own `Header` replaces the shared one).
   */
  starlight?: Record<string, unknown>;

  // ── markdown ──
  /** GitHub-flavoured markdown extras, on every page that renders markdown. Each switch defaults to `true`. */
  markdown?: MarkdownOptions;
}

/** Switches for the markdown extras (src/markdown/). All default to `true`. */
export interface MarkdownOptions {
  /** `> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]` blockquotes as callouts. */
  alerts?: boolean;
  /** `:tada:` shortcodes (GitHub's names) as emoji. */
  emoji?: boolean;
  /** `$…$`, `$$…$$` and ```` ```math ```` blocks rendered with KaTeX; its CSS loads only on pages with math. */
  math?: boolean;
  /** ```` ```mermaid ```` diagrams, rendered in the browser; Mermaid loads only on pages with diagrams. */
  mermaid?: boolean;
  /** Anchor links on headings in markdown outside the docs (Starlight adds its own on docs pages). */
  headingLinks?: boolean;
  /** A "wrap lines" button on code blocks whose lines overflow. */
  codeWrapToggle?: boolean;
}

/** The options after validation and defaults (what projectSite() works with internally). */
export interface ResolvedOptions extends Omit<ProjectSiteOptions, 'landing' | 'externalDocs' | 'mirrors' | 'blog' | 'banner'> {
  repoBranch: string;
  nav: LinkAction[];
  externalDocs: ExternalDocs[];
  docsOrder: string[];
  mirrors: Mirror[];
  favicon: string;
  theme: { accent?: string; accentDark?: string };
  landing: false | ResolvedLanding;
  banner?: BannerOptions & { variant: 'subtle' | 'brand'; dismissible: boolean };
  gallery: false | { route: string; title: string; description: string };
  blog: false | ResolvedBlog;
  header: { search: 'compact' | 'full' };
  footer: { note?: string; copyright?: string | false };
  labels: Labels;
  llms: boolean;
  customCss: string[];
  head: HeadTag[];
  components: ComponentOverrides;
  starlight: Record<string, unknown>;
  markdown: MarkdownOptions;
}

/** A label: text with `{name}` placeholders, or plural forms by Intl.PluralRules category (`other` required). */
export type Label = string | { other: string; zero?: string; one?: string; two?: string; few?: string; many?: string };

/** Every label the template uses, by name. The English defaults are in `src/labels.mjs`. */
export type Labels = { [K in keyof typeof import('./labels.mjs').EN]: Label };

/** A `<head>` tag, same shape as Starlight's `head` entries. */
export interface HeadTag {
  tag: 'title' | 'base' | 'link' | 'style' | 'meta' | 'script' | 'noscript' | 'template';
  attrs?: Record<string, string | boolean | undefined>;
  content?: string;
}

export interface ResolvedLanding extends Omit<LandingContent, 'features' | 'steps' | 'docs'> {
  docs?: false | { title: string; intro?: string };
  features?: { title?: string; intro?: string; items: Feature[] };
  steps?: { title?: string; intro?: string; items: Step[] };
  /** With defaults: `features`, `steps` and `docs` have their label titles, `posts` its `title` and `limit`. */
  sections?: ResolvedLandingSection[];
}

/** What components get from `virtual:astro-project-site/config` (or `astro-project-site/config`). */
/** An `externalDocs` entry as the site sees it: a `git` entry has been downloaded, so every entry has a `dir`. */
export interface MountedDocs extends ExternalDocs {
  /** The markdown folder, relative to the project root: as configured, or where a `git` source was downloaded. */
  dir: string;
  /** For a `git` entry: where its files came from (links and edit links use it). */
  source?: {
    /** The downloaded repository's folder, relative to the project root. */
    root: string;
    /** Its browser URL (`https://host/owner/repo`); none for `file://` sources. */
    web?: string;
    ref: string;
    /** The commit `ref` pointed at when it was downloaded. */
    commit: string;
    /** Its default branch, where "Edit page" goes. */
    editBranch?: string;
  };
}

export interface SiteConfig
  extends Omit<ResolvedOptions, 'components' | 'starlight' | 'customCss' | 'ogImageFor' | 'mirrors' | 'externalDocs'> {
  externalDocs: MountedDocs[];
  /** `version` read from `versionFrom` at startup. */
  version?: string;
  /** Language of the non-docs pages: Starlight's root (or default) locale, else `en`. */
  lang: string;
  /** Text direction of that locale. */
  dir: 'ltr' | 'rtl';
}

export interface OgImageRequest {
  /** Path of the page, e.g. `/gallery/` or `/docs/reference/api/`. */
  path: string;
  title: string;
  description: string;
}

/** Returns the social image (absolute or root-relative URL) for a page, or undefined for none. */
export type OgImageHook = (page: OgImageRequest) => string | undefined;

/** Frontmatter/data of one gallery item (src/content/gallery/*.{yaml,json,md}). */
export interface GalleryData {
  title: string;
  description: string;
  /** Where the card links: a site path or a full URL. */
  href: string;
  /** Free-form category used by the filter. Default `example`. */
  kind: string;
  /** Poster next to the entry file, optimised at build time. */
  poster?: import('astro').ImageMetadata;
  /** Poster served as-is: a public/ or mirrored path, or a full URL. */
  posterUrl?: string;
  /** Alt text for the poster; empty (default) marks it decorative. */
  posterAlt: string;
  /** Crisp pixel-art scaling. */
  pixelated: boolean;
  tags: string[];
  /** Ascending; ties sort by title. Default 100. */
  order: number;
  /** Adds an "external site" marker. */
  external: boolean;
  draft: boolean;
}

/** One gallery item, as `getCollection('gallery')` returns it. */
export interface GalleryEntry {
  id: string;
  collection: 'gallery';
  data: GalleryData;
  body?: string;
  filePath?: string;
}

/** The integration. Add it to `integrations` in astro.config.mjs; it sets up Starlight itself. */
export default function projectSite(options: ProjectSiteOptions): AstroIntegration;

/** The static-apps mirror on its own (projectSite() already includes it). */
export function mirror(entries?: Mirror[]): AstroIntegration;
/** Every top-level option name `projectSite()` accepts (`name`, `tagline`, … `starlight`). */
export const OPTION_NAMES: readonly (keyof ProjectSiteOptions)[];
/** The component slots `components` can replace. */
export const COMPONENT_NAMES: readonly (keyof ComponentOverrides)[];
