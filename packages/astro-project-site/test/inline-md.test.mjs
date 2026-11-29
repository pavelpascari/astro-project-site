import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inlineMarkdown as md, inlineMarkdownText as mdText } from '../src/lib/inline-md.mjs';

test('escapes HTML', () => {
  assert.equal(md('<script>x</script> & <img onerror=a>'), '&lt;script&gt;x&lt;/script&gt; &amp; &lt;img onerror=a&gt;');
});
test('code, strong, em', () => {
  assert.equal(md('Use `a < b` **now** or *later*'), 'Use <code>a &lt; b</code> <strong>now</strong> or <em>later</em>');
});
test('no formatting inside code', () => {
  assert.equal(md('`**x**`'), '<code>**x**</code>');
});
test('links: relative, https, mailto; others dropped to text', () => {
  assert.equal(md('[Docs](/docs/)'), '<a href="/docs/">Docs</a>');
  assert.equal(md('[x](https://a.dev/?q="1")'), '<a href="https://a.dev/?q=&quot;1&quot;">x</a>');
  assert.equal(md('[bad](javascript:alert(1))'), 'bad');
});
test('emphasis markers inside an href are not formatted', () => {
  assert.equal(md('[x](/a*b*c)'), '<a href="/a*b*c">x</a>');
});
test('formatting inside link text', () => {
  assert.equal(md('[**hi**](#top)'), '<a href="#top"><strong>hi</strong></a>');
});
test('inlineMarkdownText: links become plain text, other formatting stays', () => {
  assert.equal(mdText('See [the **docs**](/docs/) and `x`'), 'See the <strong>docs</strong> and <code>x</code>');
  assert.equal(mdText('[a](https://a.dev) & [b](javascript:x)'), 'a &amp; b');
  assert.equal(mdText('`[a](/b)`'), '<code>[a](/b)</code>');
});
