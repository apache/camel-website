'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const asciidoctor = require('@asciidoctor/core')()
const extension = require('../extensions/literal-code')

function convert (source) {
  const registry = asciidoctor.Extensions.create()
  extension.register(registry, {})
  return asciidoctor.convert(source, { extension_registry: registry, safe: 'safe' })
}

// The first element checks that Asciidoctor still replaces the sign, so that
// this extension is removed when it is no longer needed.
const SIGNS = [
  ['FIX.4.4:SHOP->MARKET', 'FIX.4.4:SHOP-&gt;MARKET'],
  ['orders->shipping:lost<=0', 'orders-&gt;shipping:lost&lt;=0'],
  ['{ x, y => x }', '{ x, y =&gt; x }'],
  ['INT <- String', 'INT &lt;- String'],
  ['withStarter(builder -> ...)', 'withStarter(builder -&gt; ...)'],
  ['claude mcp add camel -- camel mcp', 'claude mcp add camel -- camel mcp'],
  ['rw-r--r--', 'rw-r--r--'],
  ["yyyy-MM-dd'T'HH:mm", "yyyy-MM-dd'T'HH:mm"],
  ['f(C) (R) (TM)', 'f(C) (R) (TM)'],
]

for (const [written, expected] of SIGNS) {
  test(`code in running text stays as written: ${written}`, () => {
    const source = `Use \`${written}\` here.`
    assert.ok(!asciidoctor.convert(source, { safe: 'safe' }).includes(`<code>${expected}</code>`))
    assert.ok(convert(source).includes(`<code>${expected}</code>`))
  })
}

test('the text around the code keeps its typography', () => {
  const html = convert("It isn't `a->b` -> it is ... (C).")
  assert.match(html, /isn&#8217;t <code>a-&gt;b<\/code> &#8594; it is &#8230;&#8203; &#169;\./)
})

test('a sign that the author has typed is not changed', () => {
  assert.match(convert('The log has `ArrayList → text`.'), /<code>ArrayList → text<\/code>/)
})

test('code in a table and with other markup is covered, and a block is left alone', () => {
  const html = convert(['|===', '|`a->b` |`*c*->d`', '|===', '', '----', 'e->f ...', '----'].join('\n'))
  assert.match(html, /<code>a-&gt;b<\/code>/)
  assert.match(html, /<code><strong>c<\/strong>-&gt;d<\/code>/)
  assert.match(html, /<pre>e-&gt;f \.\.\.<\/pre>/)
  const pre = '<pre><code>x &#8594; y</code></pre>'
  assert.equal(extension.literalCode(pre), pre)
})
