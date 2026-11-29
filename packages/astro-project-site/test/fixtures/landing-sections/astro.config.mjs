// @ts-check
// The landing-sections fixture: one `landing.sections` entry of every type, `stats` twice, built by
// test/landing-build.test.mjs, which checks the anchor ids and that no entry field leaks into the markup.
import { defineConfig } from 'astro/config';
import projectSite from 'astro-project-site';

const sections = [
  { type: 'features', items: [{ title: 'Fast', body: 'It is.' }] },
  { type: 'steps', items: [{ title: 'Install', body: 'Add it.', code: 'npm i fixture', lang: 'sh' }] },
  { type: 'docs' },
  { type: 'gallery' },
  { type: 'posts' },
  { type: 'logos', items: [{ name: 'Acme', src: '/acme.svg', href: 'https://acme.example' }], link: { text: 'Using it?', label: 'Tell us', href: '/docs/' } },
  { type: 'stats', items: [{ value: '1', label: 'One', detail: 'A **first** number.' }] },
  { type: 'stats', variant: 'cards', items: [{ value: '2', label: 'Two' }] },
  { type: 'testimonials', variant: 'single', items: [{ quote: 'It *works*.', name: 'Ada' }] },
  {
    type: 'bento',
    items: [
      { title: 'One', body: 'Linked.', href: '/docs/', media: { kind: 'image', src: '/shot.svg', alt: '' } },
      { title: 'Two', body: 'Code.', media: { kind: 'code', code: 'parse(x)', lang: 'js' } },
      { title: 'Three', body: 'A stat.', media: { kind: 'stat', value: '3', label: 'Three' } },
      { title: 'Four', body: 'Plain.' },
    ],
  },
  { type: 'faq', id: 'questions', items: [{ question: 'Why?', answer: 'Because `yes`.' }] },
  { type: 'showcase', items: [{ title: 'Elsewhere', body: 'A site.', href: 'https://elsewhere.example' }] },
  { type: 'cta', title: 'Try it', primary: { label: 'Start', href: '/docs/' } },
];

export default defineConfig({
  integrations: [
    projectSite({
      name: 'Fixture',
      tagline: 'A site with every landing section.',
      url: 'https://fixture.example',
      repo: 'https://github.com/someone/fixture',
      blog: true,
      landing: { sections },
      linksValidator: false,
    }),
  ],
});
