// Every motion token a component uses is defined in theme.css, and nothing animates `all` or from `scale(0)`.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const src = path.resolve(import.meta.dirname, '../src');
/** @type {string[]} */
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) walk(file);
    else if (/\.(astro|css)$/.test(name)) files.push(file);
  }
})(src);
const theme = readFileSync(path.join(src, 'styles/theme.css'), 'utf8');

test('motion tokens used by components are defined in theme.css', () => {
  const defined = new Set([...theme.matchAll(/(--site-(?:ease|duration)-[a-z-]+)\s*:/g)].map((m) => m[1]));
  assert.ok(defined.has('--site-ease-out') && defined.has('--site-duration-press'), 'the tokens exist');
  for (const file of files) {
    for (const [, name] of readFileSync(file, 'utf8').matchAll(/var\((--site-(?:ease|duration)-[a-z-]+)\)/g)) {
      assert.ok(defined.has(name), `${path.relative(src, file)} uses ${name}, which theme.css does not define`);
    }
  }
});

test('no transition on `all`, no animation from scale(0)', () => {
  for (const file of files) {
    const css = readFileSync(file, 'utf8');
    assert.doesNotMatch(css, /transition\s*:\s*all\b/, `${path.relative(src, file)} transitions all`);
    assert.doesNotMatch(css, /scale\(\s*0\s*\)/, `${path.relative(src, file)} scales from 0`);
  }
});
