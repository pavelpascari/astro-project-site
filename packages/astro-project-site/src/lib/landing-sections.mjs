// The landing page's sections under the hero as one ordered list, so Landing.astro renders a single loop whichever
// form the config uses. The keys form (features, docs, gallery, steps, cta) becomes the list it always rendered, in
// the same order and under the same rules; the `sections` form is taken as written.

/** @typedef {import('../index').ResolvedLanding} ResolvedLanding */
/** @typedef {import('../index').ResolvedLandingSection} ResolvedLandingSection */
/**
 * A section with its anchor id. `auto`: the docs cards standing in for missing features, shown only when there are
 * at least two docs sections.
 * @typedef {ResolvedLandingSection & { id: string, auto?: true }} LandingEntry
 */
/**
 * @typedef {object} LandingSite
 * @property {false | object} gallery
 * @property {false | { landing: false | { title: string, limit: number } }} blog
 */

/** Today's anchor ids where they differ from the type. */
const DEFAULT_IDS = /** @type {Record<string, string>} */ ({ steps: 'how-it-works', posts: 'latest-posts' });

/**
 * @param {ResolvedLanding} landing
 * @param {LandingSite} site
 * @returns {LandingEntry[]}
 */
export function landingSections(landing, site) {
  // Explicit ids are taken first, so a default id never lands on one given later in the list (parseOptions has
  // already rejected explicit ids that repeat).
  /** @type {Set<string>} */
  const used = new Set((landing.sections ?? []).flatMap((s) => (s.id ? [s.id] : [])));
  /** @param {ResolvedLandingSection & { auto?: true }} section */
  const withId = (section) => {
    let id = section.id;
    if (!id) {
      const base = DEFAULT_IDS[section.type] ?? section.type;
      id = base;
      for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    }
    used.add(id);
    return /** @type {LandingEntry} */ ({ ...section, id });
  };

  if (landing.sections) return landing.sections.map(withId);

  /** @type {Array<ResolvedLandingSection & { auto?: true }>} */
  const list = [];
  const hasFeatures = !!landing.features && landing.features.items.length > 0;
  if (landing.features && hasFeatures) list.push(/** @type {ResolvedLandingSection} */ ({ type: 'features', ...landing.features }));
  // No features: the top-level docs sections fill that place, so an unconfigured landing page still points somewhere.
  if (landing.docs && !hasFeatures) list.push({ type: 'docs', ...landing.docs, auto: true });
  if (site.gallery !== false && landing.gallery?.limit !== 0) list.push({ type: 'gallery', ...landing.gallery });
  if (landing.steps && landing.steps.items.length > 0) list.push(/** @type {ResolvedLandingSection} */ ({ type: 'steps', ...landing.steps }));
  const latest = site.blog && site.blog.landing && site.blog.landing.limit > 0 ? site.blog.landing : undefined;
  if (latest) list.push({ type: 'posts', title: latest.title, limit: latest.limit });
  if (landing.cta) list.push({ type: 'cta', ...landing.cta });
  return list.map(withId);
}
