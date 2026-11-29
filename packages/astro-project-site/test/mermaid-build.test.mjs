// Builds test/fixtures/mermaid-build (a docs page with a flowchart) with `astro build` and checks that the bundle
// keeps d3-transition's patch of d3-selection. Mermaid imports everything from "d3", whose package says
// `"sideEffects": false`, so without the integration's resolve hook the bundler drops the `export * from
// "d3-transition"` re-export and the patch with it; Mermaid's flowchart tooltip then throws
// "t.transition is not a function" on every hover (issue #8).
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { promisify } from 'node:util';

const fixture = path.resolve(import.meta.dirname, 'fixtures/mermaid-build');
const astro = path.join(path.dirname(createRequire(import.meta.url).resolve('astro/package.json')), 'bin/astro.mjs');
const outDir = mkdtempSync(path.join(tmpdir(), 'project-site-mermaid-'));
after(() => rmSync(outDir, { recursive: true, force: true }));

test('the production bundle keeps d3-transition’s selection.transition and selection.interrupt', async () => {
  await promisify(execFile)(process.execPath, [astro, 'build', '--outDir', outDir], { cwd: fixture, maxBuffer: 64 * 1024 * 1024 });
  const dir = path.join(outDir, '_astro');
  const js = readdirSync(dir).filter((f) => f.endsWith('.js'));
  assert.ok(js.some((f) => /flowDiagram|mermaid/i.test(f)), 'the build has Mermaid chunks');
  const patched = js.filter((f) => /\.prototype\.interrupt=/.test(readFileSync(path.join(dir, f), 'utf8')));
  assert.ok(patched.length > 0, 'no chunk sets selection.prototype.interrupt: d3-transition was tree-shaken out');
});
