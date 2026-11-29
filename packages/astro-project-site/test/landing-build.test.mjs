// Builds test/fixtures/landing-sections (one `landing.sections` entry of every type, `stats` twice) with
// `astro build` and checks the landing page: every section has its anchor in list order, no id repeats, and entry
// fields that are not props (`type`, `auto`) never reach the markup. The unit tests cover landingSections(); this
// covers Landing.astro and the components it hands each entry to.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { promisify } from 'node:util';

const fixture = path.resolve(import.meta.dirname, 'fixtures/landing-sections');
const astro = path.join(path.dirname(createRequire(import.meta.url).resolve('astro/package.json')), 'bin/astro.mjs');

/** The sections' anchor ids, in the fixture's order. `faq` has an explicit id. */
const IDS = [
  'features',
  'how-it-works',
  'docs',
  'gallery',
  'latest-posts',
  'logos',
  'stats',
  'stats-2',
  'testimonials',
  'bento',
  'questions',
  'showcase',
  'cta',
];
const TYPES = ['features', 'steps', 'docs', 'gallery', 'posts', 'cta', 'logos', 'stats', 'testimonials', 'bento', 'faq', 'showcase'];

const outDir = mkdtempSync(path.join(tmpdir(), 'project-site-landing-'));
let html = '';

before(async () => {
  await promisify(execFile)(process.execPath, [astro, 'build', '--outDir', outDir], { cwd: fixture, maxBuffer: 64 * 1024 * 1024 });
  html = readFileSync(path.join(outDir, 'index.html'), 'utf8');
});
after(() => rmSync(outDir, { recursive: true, force: true }));

test('every section has its anchor, in list order', () => {
  // `cta` with its default id puts it on the heading only (`cta-title`), as before landing.sections.
  const at = IDS.map((id) => {
    const i = html.search(new RegExp(` id="${id}(-title)?"`));
    assert.ok(i >= 0, `no element with id "${id}" (or "${id}-title")`);
    return i;
  });
  assert.deepEqual(at, [...at].sort((a, b) => a - b), 'sections out of order');
});

test('no id repeats in the page', () => {
  const ids = [...html.matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
  const repeated = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(repeated, []);
});

test('entry fields that are not props stay out of the markup', () => {
  assert.doesNotMatch(html, /\sauto=/);
  const leaked = [...html.matchAll(/\stype="([^"]*)"/g)].map((m) => m[1]).filter((t) => TYPES.includes(t));
  assert.deepEqual(leaked, []);
});
