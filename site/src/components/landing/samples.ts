// Sample `landing.sections` entries, one per variant, for the imaginary project "Tiny Parser" and its friends
// (Quillstack, OrbitDB Lite, Fernkit, Pebble). The landing sections guide renders each one and prints it as config,
// and the sections gallery reuses them, so the page and the code under it can't disagree.
//
// Every entry is exactly what goes in `landing.sections` (with its `type`); `asProps()` drops the `type` to pass
// one to the matching component. Images are paths under public/landing-assets/, as config takes them.
import type {
  BannerOptions,
  BentoSection,
  FaqSection,
  HeroAnnouncement,
  LogoItem,
  LogosSection,
  ShowcaseSection,
  StatItem,
  StatsSection,
  TestimonialItem,
  TestimonialsSection,
} from 'astro-project-site';

const asset = (path: string) => `/landing-assets/${path}`;

const friends: LogoItem[] = [
  { name: 'Quillstack', src: asset('logos/quillstack.svg'), href: 'https://quillstack.example' },
  { name: 'OrbitDB Lite', src: asset('logos/orbitdb-lite.svg'), href: 'https://orbitdb-lite.example' },
  { name: 'Fernkit', src: asset('logos/fernkit.svg'), href: 'https://fernkit.example' },
  { name: 'Pebble', src: asset('logos/pebble.svg'), href: 'https://pebble.example' },
];

export const logos = {
  row: {
    type: 'logos',
    title: 'Used by',
    items: friends,
    link: { text: 'Using Tiny Parser?', label: 'Add your project', href: '/docs/' },
  },
  grid: {
    type: 'logos',
    variant: 'grid',
    title: 'Sponsors',
    intro: 'These projects pay for the CI minutes.',
    items: friends,
    link: { text: 'Tiny Parser is free to use.', label: 'Become a sponsor', href: '/docs/' },
  },
} satisfies Record<string, LogosSection>;

const numbers: StatItem[] = [
  { value: '12k', label: 'Weekly downloads', detail: 'From **npm**, last 30 days.' },
  { value: '0', label: 'Runtime dependencies' },
  { value: '4.2 kB', label: 'Gzipped', detail: 'Measured with `esbuild --minify`.' },
  { value: '98%', label: 'Test coverage', detail: 'Lines, on every pull request.' },
];

export const stats = {
  row: { type: 'stats', title: 'By the numbers', items: numbers },
  cards: { type: 'stats', variant: 'cards', title: 'By the numbers', items: numbers },
  split: {
    type: 'stats',
    variant: 'split',
    title: 'Small, fast and tested',
    intro: 'Numbers from the latest release, checked in CI.',
    items: numbers,
  },
} satisfies Record<string, StatsSection>;

const quotes: TestimonialItem[] = [
  {
    quote: 'We swapped our hand-written tokenizer for Tiny Parser and deleted **400 lines**.',
    name: 'Ada Quill',
    role: 'Maintainer, Quillstack',
    avatar: asset('avatars/ada-quill.svg'),
  },
  {
    quote: 'The error messages point at the right column. That alone saved us a week.',
    name: 'Bo Fern',
    role: 'Fernkit',
    avatar: asset('avatars/bo-fern.svg'),
  },
  {
    quote: 'It runs in the browser and in a worker, with no build step. `parse()` and done.',
    name: 'Cy Pebble',
    role: 'Pebble',
    avatar: asset('avatars/cy-pebble.svg'),
  },
];

export const testimonials = {
  single: {
    type: 'testimonials',
    variant: 'single',
    items: [
      {
        quote: 'Tiny Parser is the rare library that does *one* thing and does it well. Our query language went from a regex pile to a grammar we can read.',
        name: 'Dee Orbit',
        role: 'Core team, OrbitDB Lite',
        avatar: asset('avatars/dee-orbit.svg'),
      },
    ],
  },
  grid: { type: 'testimonials', title: 'What people say', items: quotes },
} satisfies Record<string, TestimonialsSection>;

export const faq = {
  accordion: {
    type: 'faq',
    title: 'Questions',
    items: [
      {
        question: 'Does it need a build step?',
        answer: 'No. It is one ES module; import it from npm or a CDN.',
      },
      {
        question: 'Which grammars does it ship with?',
        answer: 'Arithmetic, JSON and a small query language. Write your own with `grammar()`.',
        link: { label: 'Read the grammar guide', href: '/docs/' },
      },
      {
        question: 'Can it parse a stream?',
        answer: 'Yes: feed chunks to `parser.push()` and read nodes as they complete.',
      },
    ],
  },
  columns: {
    type: 'faq',
    variant: 'columns',
    title: 'Questions',
    items: [
      { question: 'Does it need a build step?', answer: 'No. It is one ES module; import it from npm or a CDN.' },
      { question: 'Is it typed?', answer: 'Yes. The package ships its own `.d.ts` files.' },
      { question: 'Can it parse a stream?', answer: 'Yes: feed chunks to `parser.push()`.' },
      { question: 'What licence?', answer: 'MIT, with **no** runtime dependencies.' },
    ],
  },
} satisfies Record<string, FaqSection>;

export const bento = {
  'three-column': {
    type: 'bento',
    title: 'Everything in one module',
    items: [
      {
        eyebrow: 'Docs',
        title: 'A guide for every grammar',
        body: 'Each built-in grammar has a page with examples you can edit.',
        href: '/docs/',
        media: { kind: 'image', src: asset('shots/tinyparser.svg'), alt: 'The Tiny Parser docs home page.' },
      },
      {
        eyebrow: 'Size',
        title: 'Small',
        body: 'No dependencies, **no** polyfills.',
        media: { kind: 'stat', value: '4.2 kB', label: 'gzipped' },
      },
      {
        title: 'One call',
        body: 'Parse a string, get a tree.',
        media: { kind: 'code', lang: 'js', code: "import { parse } from 'tiny-parser';\nparse('1 + 2 * 3');" },
      },
      {
        eyebrow: 'Playground',
        title: 'Try it in the browser',
        body: 'Type an expression and watch the tree update.',
        media: { kind: 'image', src: asset('shots/quillstack.svg'), alt: 'The playground with an editor and a tree view.' },
      },
    ],
  },
  'two-row': {
    type: 'bento',
    variant: 'two-row',
    title: 'Everything in one module',
    items: [
      {
        eyebrow: 'Errors',
        title: 'Errors that point at the column',
        body: 'Every error carries a line, a column and the expected tokens.',
        media: { kind: 'image', src: asset('shots/orbitdb-lite.svg'), alt: 'An error message under a highlighted column.' },
      },
      {
        title: 'Tested',
        body: 'Every grammar is checked in CI.',
        media: { kind: 'stat', value: '98%', label: 'line coverage' },
      },
      {
        title: 'Install',
        body: 'One command.',
        media: { kind: 'code', lang: 'sh', code: 'npm i tiny-parser' },
      },
      { title: 'Streaming', body: 'Feed chunks with `parser.push()`.' },
      {
        eyebrow: 'Grammars',
        title: 'Write your own',
        body: 'A grammar is a plain object. See [the docs](/docs/).',
        media: { kind: 'image', src: asset('shots/fernkit.svg'), alt: 'A grammar definition next to its output.' },
      },
    ],
  },
} satisfies Record<string, BentoSection>;

export const showcase = {
  cards: {
    type: 'showcase',
    title: 'Built with Tiny Parser',
    items: [
      {
        label: 'Editor',
        title: 'Quillstack',
        body: 'A Markdown editor that parses formulas as you type.',
        href: 'https://quillstack.example',
        image: asset('shots/quillstack.svg'),
        alt: 'Quillstack’s landing page.',
      },
      {
        label: 'Database',
        title: 'OrbitDB Lite',
        body: 'Its query language is a Tiny Parser grammar.',
        href: 'https://orbitdb-lite.example',
        image: asset('shots/orbitdb-lite.svg'),
        alt: 'OrbitDB Lite’s landing page.',
      },
      {
        label: 'Game',
        title: 'Pebble',
        body: 'Level scripts, parsed in the browser.',
        href: 'https://pebble.example',
        image: asset('shots/pebble.svg'),
        alt: 'Pebble’s landing page.',
        linkLabel: 'Play Pebble',
      },
    ],
  },
} satisfies Record<string, ShowcaseSection>;

/** `landing.hero.announcement`. */
export const announcement: HeroAnnouncement = { label: 'New', text: 'Streaming input in `2.0`', href: '/blog/' };

/** The top-level `banner` option. */
export const banner: BannerOptions = {
  text: 'Tiny Parser **2.0** is out, with streaming input.',
  href: '/blog/',
  linkLabel: 'Read the post',
};

/** A section entry without its `type`, as the component's props. */
export function asProps<T extends { type: string }>({ type: _, ...rest }: T): Omit<T, 'type'> {
  return rest;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;
/** Single quotes, or double quotes when the text has a single quote and no double one (as Prettier does). */
function quote(s: string) {
  const q = s.includes("'") && !s.includes('"') ? '"' : "'";
  return q + s.replace(/\\/g, '\\\\').replaceAll(q, `\\${q}`).replace(/\n/g, '\\n') + q;
}

/**
 * A value as a JS literal, the way it is written in astro.config.mjs: unquoted keys, single quotes, 2-space indent,
 * trailing commas. An object or array stays on one line when it fits in `width` columns.
 */
export function toJs(value: unknown, indent = 0, width = 80): string {
  if (typeof value === 'string') return quote(value);
  if (value === null || typeof value !== 'object') return String(value);
  const entries = Array.isArray(value)
    ? value.map((v) => ({ key: '', v }))
    : Object.entries(value)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => ({ key: `${IDENT.test(k) ? k : quote(k)}: `, v }));
  const [open, close] = Array.isArray(value) ? ['[', ']'] : ['{', '}'];
  if (!entries.length) return open + close;
  const inner = entries.map(({ key, v }) => key + toJs(v, indent + 2, width));
  const pad = Array.isArray(value) ? '' : ' ';
  const flat = `${open}${pad}${inner.join(', ')}${pad}${close}`;
  if (!flat.includes('\n') && indent + flat.length <= width) return flat;
  const space = ' '.repeat(indent + 2);
  return `${open}\n${inner.map((line) => `${space}${line},`).join('\n')}\n${' '.repeat(indent)}${close}`;
}
