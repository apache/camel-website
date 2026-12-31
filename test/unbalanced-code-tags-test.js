const assert = require('node:assert/strict');
const { test } = require('node:test');
const { removeUnbalancedTags } = require('../gulp/helpers/unbalanced-code-tags');

test('removes the tags that cross two pieces of code', () => {
  assert.equal(
    removeUnbalancedTags('<p>Set <code>camel.ssl.<strong></code> and <code>camel.http.</strong></code>.</p>'),
    '<p>Set <code>camel.ssl.</code> and <code>camel.http.</code>.</p>');
  assert.equal(
    removeUnbalancedTags('<p><code><mark>id</code> starts with <code></mark></code></p>'),
    '<p><code>id</code> starts with <code></code></p>');
});

test('closes bold text that began before the code', () => {
  assert.equal(
    removeUnbalancedTags('<p><strong>Strip <code>Camel</strong></code> headers first</p>'),
    '<p><strong>Strip <code>Camel</code> headers first</strong></p>');
});

test('removes the end of bold text that began inside the code', () => {
  assert.equal(
    removeUnbalancedTags('<p>Use <code>camel.main.<strong></code> options</strong> here</p>'),
    '<p>Use <code>camel.main.</code> options here</p>');
});

test('leaves valid formatting as it is', () => {
  for (const html of [
    '<p><strong>Use <code>direct</code></strong> and <code>a <em>name</em></code></p>',
    '<pre><code class="language-xml">&lt;strong&gt; * <strong>x</strong></code></pre>',
    '<p><strong>not closed, and no code</p>',
    '<p><strong id="_option_note">note</strong></p>'
  ]) {
    assert.equal(removeUnbalancedTags(html), html);
    const broken = '<p><code>a.<strong></code></p>';
    assert.equal(removeUnbalancedTags(broken + html.replace('<p><strong>not', '<p>not')), '<p><code>a.</code></p>' + html.replace('<p><strong>not', '<p>not'));
  }
});
