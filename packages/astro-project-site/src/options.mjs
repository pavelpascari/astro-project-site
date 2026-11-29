// Options for projectSite(): the schema, validation with readable errors, and path resolution.
// Pure (node: modules and astro/zod only) so it can be unit-tested without Astro running.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { z } from 'astro/zod';
import { BLOG_DEFAULTS, blogOptionSchema, resolveBlog, routeSchema } from './blog/options.mjs';
import { EN, format, resolveLabels, siteLocale } from './labels.mjs';

const link = z.strictObject({ label: z.string().min(1), href: z.string().min(1) });

/** A feature/step list: either the items, or `{ title, intro, items }` to also set the section heading. */
/**
 * @param {import('astro/zod').ZodType} item
 * The heading defaults to a label in the site's language (filled in by parseOptions).
 */
const section = (/** @type {import('astro/zod').ZodType} */ item) =>
  z
    .union([z.array(item), z.strictObject({ title: z.string().optional(), intro: z.string().optional(), items: z.array(item) })])
    .transform((v) => (Array.isArray(v) ? { items: v } : v));

/** One label: a string, or plural forms (`other` required). */
const labelValue = z.union([
  z.string(),
  z.strictObject({
    other: z.string(),
    zero: z.string().optional(),
    one: z.string().optional(),
    two: z.string().optional(),
    few: z.string().optional(),
    many: z.string().optional(),
  }),
]);

const demo = z.strictObject({
  code: z.string(),
  lang: z.string().optional(),
  title: z.string().optional(),
  caption: z.string().optional(),
  mode: z.enum(['inline', 'iframe']).optional(),
  preview: z.enum(['above', 'below', 'side']).optional(),
  runner: z.string().optional(),
  editable: z.boolean().optional(),
  options: z.record(z.string(), z.unknown()).optional(),
  modules: z.array(z.string()).optional(),
  base: z.string().optional(),
  height: z.union([z.number(), z.string()]).optional(),
});

const feature = z.strictObject({ title: z.string(), body: z.string(), href: z.string().optional() });
const step = z.strictObject({ title: z.string(), body: z.string(), code: z.string().optional(), lang: z.string().optional() });

// ── landing.sections: an ordered list of sections, discriminated by `type` ──
// Fields marked "inline md" are stored as written and rendered with lib/inline-md.mjs.

const nonEmpty = z.string().min(1);

/** Fields every section takes. */
const common = {
  id: z.string().min(1).optional(),
  title: z.string().optional(),
  intro: z.string().optional(),
  tone: z.enum(['plain', 'surface']).optional(),
};
const sectionOf = (/** @type {string} */ type, /** @type {Record<string, import('astro/zod').ZodType>} */ fields = {}) =>
  z.strictObject({ type: z.literal(type), ...common, ...fields });

const landingSection = z.discriminatedUnion(
  'type',
  [
    sectionOf('features', { items: z.array(feature) }),
    sectionOf('steps', { items: z.array(step) }),
    sectionOf('docs'),
    sectionOf('gallery', { limit: z.number().int().min(0).optional() }),
    sectionOf('posts', { limit: z.number().int().min(0).optional() }),
    sectionOf('cta', { title: z.string(), body: z.string().optional(), primary: link.optional(), secondary: link.optional() }),
    sectionOf('logos', {
      variant: z.enum(['row', 'grid']).default('row'),
      items: z
        .array(
          z.strictObject({
            name: nonEmpty,
            src: nonEmpty,
            href: nonEmpty.optional(),
            width: z.number().positive().optional(),
            height: z.number().positive().optional(),
          }),
        )
        .min(1),
      link: z.strictObject({ text: z.string().optional(), label: nonEmpty, href: nonEmpty }).optional(),
    }),
    sectionOf('stats', {
      variant: z.enum(['row', 'cards', 'split']).default('row'),
      items: z.array(z.strictObject({ value: nonEmpty, label: nonEmpty, detail: z.string().optional() })).min(1),
    }),
    sectionOf('testimonials', {
      variant: z.enum(['single', 'grid']).default('grid'),
      items: z
        .array(
          z.strictObject({ quote: nonEmpty, name: nonEmpty, role: z.string().optional(), avatar: nonEmpty.optional(), href: nonEmpty.optional() }),
        )
        .min(1),
    }),
    sectionOf('bento', {
      variant: z.enum(['three-column', 'two-row']).default('three-column'),
      items: z.array(
        z.strictObject({
          title: nonEmpty,
          body: z.string(),
          eyebrow: z.string().optional(),
          href: nonEmpty.optional(),
          media: z
            .discriminatedUnion('kind', [
              z.strictObject({ kind: z.literal('image'), src: nonEmpty, alt: z.string() }),
              z.strictObject({ kind: z.literal('code'), code: z.string(), lang: z.string().optional() }),
              z.strictObject({ kind: z.literal('stat'), value: nonEmpty, label: nonEmpty }),
            ], { error: 'expected { kind: "image" | "code" | "stat", ... }' })
            .optional(),
        }),
      ),
    }),
    sectionOf('faq', {
      variant: z.enum(['accordion', 'columns']).default('accordion'),
      items: z.array(z.strictObject({ question: nonEmpty, answer: nonEmpty, link: link.optional() })).min(1),
    }),
    sectionOf('showcase', {
      variant: z.literal('cards').optional(),
      items: z
        .array(
          z.strictObject({
            title: nonEmpty,
            body: z.string(),
            href: nonEmpty,
            image: nonEmpty.optional(),
            alt: z.string().optional(),
            label: z.string().optional(),
            linkLabel: z.string().optional(),
          }),
        )
        .min(1),
    }),
  ],
  { error: 'unknown section type: expected features, steps, docs, gallery, posts, cta, logos, stats, testimonials, bento, faq or showcase' },
);

/** How many items a variant lays out: a different count would leave holes in its grid. */
const VARIANT_ITEMS = /** @type {Record<string, Record<string, [number, string]>>} */ ({
  testimonials: { single: [1, 'takes one item'] },
  bento: { 'three-column': [4, 'takes exactly 4 items'], 'two-row': [5, 'takes exactly 5 items'] },
});

/** The existing section keys; `sections` replaces them all. */
const SECTION_KEYS = ['features', 'docs', 'gallery', 'steps', 'cta'];

const landing = z.strictObject({
  hero: z
    .strictObject({
      title: z.string().optional(),
      lead: z.string().optional(),
      primary: link.optional(),
      secondary: link.optional(),
      demo: demo.optional(),
      // A small pill above the title ("New: v2 is out"). `text` is inline md.
      announcement: z.strictObject({ label: z.string().optional(), text: nonEmpty, href: nonEmpty.optional() }).optional(),
    })
    .optional(),
  sections: z.array(landingSection).optional(),
  features: section(feature).optional(),
  // The cards for the top-level docs sections, shown when there are no `features` (and at least two sections).
  docs: z.union([z.literal(false), z.strictObject({ title: z.string().optional(), intro: z.string().optional() })]).optional(),
  steps: section(step).optional(),
  gallery: z.strictObject({ title: z.string().optional(), intro: z.string().optional(), limit: z.number().int().min(0).optional() }).optional(),
  cta: z
    .strictObject({ title: z.string(), body: z.string().optional(), primary: link.optional(), secondary: link.optional() })
    .optional(),
});

// A one-line notice above the header on every page, docs included. `text` is inline md.
const banner = z.strictObject({
  text: nonEmpty,
  href: nonEmpty.optional(),
  linkLabel: z.string().optional(),
  variant: z.enum(['subtle', 'brand']).default('subtle'),
  // Dismissal is remembered under this key; default: derived from the text, so a new text shows again.
  id: nonEmpty.optional(),
  dismissible: z.boolean().default(true),
});

/** Component slots a project can replace. Values are paths relative to the project root, or package specifiers. */
export const COMPONENT_NAMES = /** @type {const} */ ([
  'Header',
  'Footer',
  'Hero',
  'Landing',
  'GalleryCard',
  'Gallery',
  'BlogIndex',
  'BlogPost',
  'BlogCard',
]);

/**
 * `externalDocs[].git`: a folder of another repository, fetched at build time (see docs/git-source.mjs). The values
 * end up as git arguments, so each is limited to what it can legitimately be (never starting with `-`).
 */
const gitSource = z.strictObject({
  repo: z
    .string()
    .regex(/^(https?:\/\/|ssh:\/\/|file:\/\/|git@)[^\s]+$/, 'must be a git URL: https://…, ssh://…, git@host:owner/repo or file://…')
    // It is printed in build logs and errors: credentials belong in GITHUB_TOKEN or a git credential helper.
    .refine((r) => !/^https?:\/\/[^/]*@/.test(r), 'must not contain credentials (`user:token@`); for a private repository on github.com set GITHUB_TOKEN, elsewhere use ssh or a git credential helper'),
  ref: z
    .string()
    .regex(/^(?!-)(?!.*\.\.)[\w./-]+$/, 'must be a tag, branch or full commit SHA (letters, digits, `.`, `_`, `-`, `/`)'),
  path: z
    .string()
    .refine((p) => !p.startsWith('/') && p.split('/').every((s) => s !== '..' && !s.startsWith('-')), 'must be a folder inside the repository, like `docs`')
    .transform((p) => p.split('/').filter((s) => s && s !== '.').join('/'))
    .default(''),
});

export const optionsSchema = z.strictObject({
  name: z.string().min(1),
  tagline: z.string(),
  url: z.url().transform((u) => u.replace(/\/+$/, '')),
  repo: z.url().transform((u) => u.replace(/\/+$/, '')),
  repoBranch: z.string().min(1).default('main'),
  versionFrom: z.string().optional(),
  nav: z.array(link).optional(),
  externalDocs: z
    .array(
      z.strictObject({
        dir: z.string().min(1).optional(),
        git: gitSource.optional(),
        route: z.string().refine((r) => r.split('/').some(Boolean), 'must not be empty'),
        label: z.string().min(1),
        description: z.string().min(1).optional(),
        order: z.array(z.string()).optional(),
        exclude: z.array(z.string()).optional(),
        include: z.array(z.string().min(1)).min(1).optional(),
      }).refine((d) => (d.dir === undefined) !== (d.git === undefined), {
        message: 'give either `dir` (a local folder) or `git` (a folder of another repository), not both',
      }),
    )
    .default([]),
  docsOrder: z.array(z.string().min(1)).default([]),
  mirrors: z
    .array(
      z.strictObject({
        from: z.string().min(1),
        to: z
          .string()
          .refine(
            (to) => {
              const clean = to.replace(/^\/+|\/+$/g, '');
              return !!clean && clean.split('/').every((s) => s && s !== '.' && s !== '..' && !s.startsWith('.'));
            },
            'must be a URL prefix like "apps" or "pixel/src"',
          ),
        include: z.array(z.string()).optional(),
        exclude: z.array(z.string()).optional(),
      }),
    )
    .default([]),
  install: z.string().optional(),
  favicon: z.string().default('/favicon.svg'),
  ogImage: z.string().optional(),
  ogImageFor: z.string().optional(),
  theme: z.strictObject({ accent: z.string().optional(), accentDark: z.string().optional() }).default({}),
  landing: z.union([z.literal(false), landing]).default({}),
  banner: banner.optional(),
  gallery: z
    .union([
      z.literal(false),
      z.strictObject({ route: routeSchema.optional(), title: z.string().optional(), description: z.string().optional() }),
    ])
    .default({}),
  // Posts in src/content/blog/, at /<route>/ (see blog/options.mjs). Off unless set; `true` uses the defaults.
  blog: blogOptionSchema.default(false),
  // The header bar. `search`: how the search shows outside the docs (docs pages always have the full field).
  header: z.strictObject({ search: z.enum(['compact', 'full']).default('compact') }).default({ search: 'compact' }),
  footer: z
    .strictObject({ note: z.string().optional(), copyright: z.union([z.literal(false), z.string()]).optional() })
    .default({}),
  // Words the template puts on pages, by name (see src/labels.mjs). Built-in translations follow the site's language.
  labels: z.strictObject(Object.fromEntries(Object.keys(EN).map((k) => [k, labelValue.optional()]))).default({}),
  llms: z.boolean().default(true),
  linksValidator: z.union([z.literal(false), z.record(z.string(), z.unknown())]).optional(),
  customCss: z.array(z.string()).default([]),
  // Tags added to the <head> of every page, docs included (same shape as Starlight's `head`).
  head: z
    .array(
      z.strictObject({
        tag: z.enum(['title', 'base', 'link', 'style', 'meta', 'script', 'noscript', 'template']),
        attrs: z.record(z.string(), z.union([z.string(), z.boolean(), z.undefined()])).optional(),
        content: z.string().optional(),
      }),
    )
    .default([]),
  components: z.strictObject(Object.fromEntries(COMPONENT_NAMES.map((n) => [n, z.string().min(1).optional()]))).default({}),
  starlight: z.record(z.string(), z.unknown()).default({}),

  // ── markdown (src/markdown/): GitHub-flavoured rendering switches, all on by default ──
  markdown: z
    .strictObject({
      alerts: z.boolean().optional(),
      emoji: z.boolean().optional(),
      math: z.boolean().optional(),
      mermaid: z.boolean().optional(),
      headingLinks: z.boolean().optional(),
      codeWrapToggle: z.boolean().optional(),
    })
    .default({}),
});

/** Every top-level option projectSite() accepts, for tools that check a config without hardcoding the list. */
export const OPTION_NAMES = /** @type {readonly string[]} */ (Object.freeze(Object.keys(optionsSchema.shape)));

export class ProjectSiteOptionsError extends Error {
  /** @param {string[]} problems */
  constructor(problems) {
    super(`Invalid projectSite() options:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.name = 'ProjectSiteOptionsError';
    this.problems = problems;
  }
}

/** Human-readable path of an issue: `landing.hero.primary.href`, `mirrors[0].to`. */
function issuePath(/** @type {PropertyKey[]} */ p) {
  return p.reduce((/** @type {string} */ s, k) => (typeof k === 'number' ? `${s}[${k}]` : s ? `${s}.${String(k)}` : String(k)), '');
}

function describeIssue(/** @type {any} */ issue) {
  const where = issuePath(issue.path ?? []);
  if (issue.code === 'unrecognized_keys') {
    const keys = issue.keys.map((/** @type {string} */ k) => `"${k}"`).join(', ');
    return `${where ? `${where}: ` : ''}unknown option${issue.keys.length > 1 ? 's' : ''} ${keys}`;
  }
  if (issue.code === 'invalid_union' && Array.isArray(issue.errors)) {
    // Report the branch that got furthest (deepest issue path) instead of "invalid input".
    const depth = (/** @type {any[]} */ branch) => Math.max(...branch.map((i) => i.path?.length ?? 0));
    const best = [...issue.errors].sort((/** @type {any[]} */ a, /** @type {any[]} */ b) => depth(b) - depth(a) || a.length - b.length)[0];
    // Nothing deeper: a branch that failed on something other than its type (e.g. an unknown key in the object
    // form of `true | { ... }`) says more than "expected boolean".
    const telling = best && depth(best) > 0 ? best : issue.errors.find((/** @type {any[]} */ b) => b.some((i) => !/^invalid_(type|value)$/.test(i.code)));
    if (telling?.length) {
      return telling.map((/** @type {any} */ i) => describeIssue({ ...i, path: [...(issue.path ?? []), ...(i.path ?? [])] })).join('; ');
    }
  }
  return `${where || '(options)'}: ${issue.message}`;
}

/**
 * Validates and normalises projectSite() options. Throws ProjectSiteOptionsError naming every bad field.
 * @param {unknown} input
 * @returns {import('./index').ResolvedOptions}
 */
export function parseOptions(input) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new ProjectSiteOptionsError(['projectSite() expects an options object with at least name, tagline, url and repo.']);
  }
  const result = optionsSchema.safeParse(input);
  if (!result.success) throw new ProjectSiteOptionsError(result.error.issues.map(describeIssue));
  const options = /** @type {any} */ (result.data);
  const { lang } = siteLocale(options.starlight);
  const labels = resolveLabels(lang, options.labels);
  options.labels = labels;
  const text = (/** @type {keyof typeof EN} */ name) => format(labels[name], {}, lang);
  options.blog = resolveBlog(options.blog, options.tagline, { blog: text('blog'), latestPosts: text('latestPosts') });
  if (options.gallery !== false) {
    options.gallery = {
      ...options.gallery,
      route: options.gallery.route ?? 'gallery',
      title: options.gallery.title ?? text('gallery'),
      description: options.gallery.description ?? text('galleryDescription'),
    };
  }
  if (options.landing?.sections) {
    const l = options.landing;
    const mixed = SECTION_KEYS.filter((k) => l[k] !== undefined);
    /** @type {string[]} */
    const problems = [];
    if (mixed.length) problems.push(`landing: use either "sections" or features/docs/gallery/steps/cta, not both (found ${mixed.join(', ')})`);
    // In the sections form only listed sections render; blog.landing values are the posts entry's defaults.
    const posts = options.blog && options.blog.landing ? options.blog.landing : { title: text('latestPosts'), limit: BLOG_DEFAULTS.landing.limit };
    /** @type {Map<string, number>} Explicit section ids so far, to the index that took each. */
    const ids = new Map();
    l.sections = l.sections.map((/** @type {any} */ s, /** @type {number} */ i) => {
      const where = `landing.sections[${i}]`;
      // A section's heading gets `<id>-title`, so `hero` would repeat the hero's own `hero-title`.
      if (s.id === 'hero') problems.push(`${where}.id: "hero" is taken by the hero; choose another id`);
      else if (s.id !== undefined && ids.has(s.id)) problems.push(`${where}.id: "${s.id}" is already used by landing.sections[${ids.get(s.id)}]`);
      else if (s.id !== undefined) ids.set(s.id, i);
      if (s.type === 'gallery' && options.gallery === false) problems.push(`${where}: a gallery section needs the gallery page, but gallery is false`);
      if (s.type === 'posts' && !options.blog) problems.push(`${where}: a posts section needs the blog; set blog: true (or a blog object)`);
      const [count, rule] = VARIANT_ITEMS[s.type]?.[s.variant] ?? [];
      if (count !== undefined && s.items.length !== count) {
        problems.push(`${where}: ${s.type} "${s.variant}" ${rule} (got ${s.items.length})`);
      }
      if (s.type === 'features') return { title: text('featuresTitle'), ...s };
      if (s.type === 'steps') return { title: text('stepsTitle'), ...s };
      if (s.type === 'docs') return { title: text('documentation'), ...s };
      if (s.type === 'posts') return { title: posts.title, limit: posts.limit, ...s };
      return s;
    });
    if (problems.length) throw new ProjectSiteOptionsError(problems);
  } else if (options.landing) {
    const l = options.landing;
    if (l.features) l.features = { title: text('featuresTitle'), ...l.features };
    if (l.steps) l.steps = { title: text('stepsTitle'), ...l.steps };
    if (l.docs !== false) l.docs = { title: text('documentation'), ...l.docs };
  }
  options.nav ??= [
    { label: text('docs'), href: '/docs/' },
    ...(options.gallery === false ? [] : [{ label: options.gallery.title, href: `/${options.gallery.route}/` }]),
    ...(options.blog ? [{ label: options.blog.title, href: `/${options.blog.route}/` }] : []),
  ];
  return options;
}

/** A path option: relative (`./x`, `../x`) or absolute paths resolve against `root`; anything else is a package specifier. */
export function resolveModulePath(/** @type {string} */ id, /** @type {string} */ root) {
  if (id.startsWith('.') || path.isAbsolute(id)) return path.resolve(root, id);
  return id;
}

/**
 * Resolves every file path in the options against the project root and checks that local files exist.
 * @param {import('./index').ResolvedOptions} options
 * @param {string} root absolute project root
 */
export function resolveOptionPaths(options, root) {
  /** @type {string[]} */
  const problems = [];
  const local = (/** @type {string} */ field, /** @type {string} */ id) => {
    const resolved = resolveModulePath(id, root);
    if (path.isAbsolute(resolved) && !existsSync(resolved)) {
      problems.push(`${field}: "${id}" resolves to ${resolved}, which does not exist (paths are relative to the project root)`);
    }
    return resolved;
  };
  /** @type {Record<string, string>} */
  const components = {};
  for (const [name, id] of Object.entries(options.components)) if (id) components[name] = local(`components.${name}`, id);
  const resolved = {
    components,
    customCss: options.customCss.map((id, i) => local(`customCss[${i}]`, id)),
    ogImageFor: options.ogImageFor ? local('ogImageFor', options.ogImageFor) : undefined,
    versionFrom: options.versionFrom ? local('versionFrom', options.versionFrom) : undefined,
  };
  // `git` entries have a `dir` once fetchGitDocs has downloaded them.
  options.externalDocs.forEach((d, i) => d.dir !== undefined && !d.git && local(`externalDocs[${i}].dir`, d.dir));
  if (problems.length) throw new ProjectSiteOptionsError(problems);
  return resolved;
}
