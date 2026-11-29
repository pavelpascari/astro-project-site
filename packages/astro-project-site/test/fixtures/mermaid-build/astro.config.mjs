// @ts-check
// The mermaid-build fixture: one docs page with a flowchart, built by test/mermaid-build.test.mjs, which checks that
// the production bundle keeps d3-transition's patch of d3-selection (issue #8).
import { defineConfig } from 'astro/config';
import projectSite from 'astro-project-site';

export default defineConfig({
  integrations: [
    projectSite({
      name: 'Fixture',
      tagline: 'A site with a diagram.',
      url: 'https://fixture.example',
      repo: 'https://github.com/someone/fixture',
      linksValidator: false,
    }),
  ],
});
