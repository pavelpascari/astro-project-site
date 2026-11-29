import assert from 'node:assert/strict';
import { test } from 'node:test';
import { landingSections } from '../src/lib/landing-sections.mjs';

const feature = { title: 'Fast', body: 'It is.' };
const step = { title: 'Install', body: 'npm i lib' };
/** @type {import('../src/lib/landing-sections.mjs').LandingSite} */
const site = { gallery: {}, blog: false };

/** @param {ReturnType<typeof landingSections>} list */
const ids = (list) => list.map((s) => s.id);
/** @param {ReturnType<typeof landingSections>} list */
const types = (list) => list.map((s) => s.type);

test("keys form keeps today's order and rules", () => {
  const full = {
    features: { title: 'Why', items: [feature] },
    docs: { title: 'Documentation' },
    steps: { title: 'How', items: [step] },
    cta: { title: 'Try it' },
  };
  assert.deepEqual(types(landingSections(full, site)), ['features', 'gallery', 'steps', 'cta']);
  // Today's anchor ids.
  assert.deepEqual(ids(landingSections(full, site)), ['features', 'gallery', 'how-it-works', 'cta']);

  const noFeatures = landingSections({ docs: { title: 'Documentation' }, cta: { title: 'Try it' } }, site);
  assert.deepEqual(types(noFeatures), ['docs', 'gallery', 'cta']);
  assert.equal(noFeatures[0].auto, true);

  assert.deepEqual(types(landingSections({ ...full, gallery: { limit: 0 } }, site)), ['features', 'steps', 'cta']);
  assert.deepEqual(types(landingSections(full, { gallery: false, blog: false })), ['features', 'steps', 'cta']);
  // Empty item lists and `docs: false` render nothing, as before.
  assert.deepEqual(types(landingSections({ features: { items: [] }, docs: false }, site)), ['gallery']);
});

test('keys form takes the posts entry from blog.landing', () => {
  const blog = { landing: { title: 'News', limit: 2 } };
  const list = landingSections({ cta: { title: 'Try it' } }, { gallery: false, blog });
  assert.deepEqual(types(list), ['posts', 'cta']);
  assert.deepEqual(list[0], { type: 'posts', id: 'latest-posts', title: 'News', limit: 2 });
  assert.deepEqual(ids(landingSections({}, { gallery: false, blog: { landing: { title: 'News', limit: 0 } } })), []);
  assert.deepEqual(ids(landingSections({}, { gallery: false, blog: { landing: false } })), []);
});

test('sections form renders exactly the list', () => {
  const list = landingSections(
    { sections: [{ type: 'faq', variant: 'accordion', items: [] }, { type: 'stats', variant: 'row', items: [] }, { type: 'stats', variant: 'row', items: [] }] },
    site,
  );
  assert.deepEqual(ids(list), ['faq', 'stats', 'stats-2']);
  assert.ok(!list.some((s) => s.type === 'gallery'));
  assert.ok(!list.some((s) => s.auto));
  assert.deepEqual(ids(landingSections({ sections: [{ type: 'steps', title: 'How', items: [step] }] }, site)), ['how-it-works']);
  const posts = landingSections({ sections: [{ type: 'posts', title: 'News', limit: 2 }, { type: 'posts', title: 'More', limit: 2 }] }, site);
  assert.deepEqual(ids(posts), ['latest-posts', 'latest-posts-2']);
});

test('explicit id wins', () => {
  const list = landingSections(
    {
      sections: [
        { type: 'stats', variant: 'row', items: [], id: 'numbers' },
        { type: 'stats', variant: 'row', items: [] },
        { type: 'steps', title: 'How', items: [step], id: 'setup' },
      ],
    },
    site,
  );
  assert.deepEqual(ids(list), ['numbers', 'stats', 'setup']);
});

test('a default id skips explicit ids, even ones later in the list', () => {
  const list = landingSections(
    {
      sections: [
        { type: 'stats', variant: 'row', items: [] },
        { type: 'stats', variant: 'row', items: [] },
        { type: 'faq', variant: 'accordion', items: [], id: 'stats-2' },
        { type: 'faq', variant: 'accordion', items: [], id: 'stats' },
      ],
    },
    site,
  );
  assert.deepEqual(ids(list), ['stats-3', 'stats-4', 'stats-2', 'stats']);
  assert.equal(new Set(ids(list)).size, list.length);
});
