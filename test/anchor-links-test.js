'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const asciidoctor = require('@asciidoctor/core')()
const extension = require('../extensions/anchor-links')

function convert (source) {
  const registry = asciidoctor.Extensions.create()
  extension.register(registry, {})
  return asciidoctor.convert(source, { extension_registry: registry, safe: 'safe', attributes: { sectanchors: '' } })
}

test('section anchors are hidden from assistive technology and the tab order', () => {
  const html = convert(['== URI format', '', 'Text.', '', '=== Options', '', 'More.'].join('\n'))
  const anchors = html.match(/<a [^>]*class="anchor"[^>]*><\/a>/g)
  assert.equal(anchors.length, 2)
  for (const anchor of anchors) assert.match(anchor, / aria-hidden="true" tabindex="-1"><\/a>$/)
  assert.match(html, /<h2 id="_uri_format"><a class="anchor" href="#_uri_format" aria-hidden="true" tabindex="-1"><\/a>URI format<\/h2>/)
})

test('option-row anchors in the component docs are hidden too', () => {
  const html = extension.hideAnchorLinks(
    '<p class="tableblock"><a id="_component_option_brokers"></a> <a href="#_component_option_brokers" class="anchor"></a><strong>brokers</strong></p>')
  assert.equal(html,
    '<p class="tableblock"><a id="_component_option_brokers"></a> ' +
    '<a href="#_component_option_brokers" class="anchor" aria-hidden="true" tabindex="-1"></a><strong>brokers</strong></p>')
})

test('anchors with text, a label or aria-hidden, and other links, are left alone', () => {
  const unchanged = [
    '<a class="anchor" href="#x">Section</a>',
    '<a class="anchor" href="#x" aria-label="Link to this section"></a>',
    '<a class="anchor" href="#x" aria-hidden="true" tabindex="-1"></a>',
    '<a href="#x" class="anchors"></a>',
    '<a href="#x"></a>',
  ]
  for (const html of unchanged) assert.equal(extension.hideAnchorLinks(html), html)
})

test('markup shown in a code listing is not changed', () => {
  const html = convert(['[source,html]', '----', '<a class="anchor" href="#x"></a>', '----'].join('\n'))
  assert.match(html, /&lt;a class="anchor" href="#x"&gt;&lt;\/a&gt;/)
  assert.doesNotMatch(html, /aria-hidden/)
})

test('an icon-only link takes the icon title as its name', () => {
  const registry = asciidoctor.Extensions.create()
  extension.register(registry, {})
  const html = asciidoctor.convert('See link:#duration-note[icon:question-circle[title=More information about the Duration format]].',
    { extension_registry: registry, safe: 'safe', attributes: { icons: 'font' } })
  assert.match(html, /<a href="#duration-note" aria-label="More information about the Duration format"><span class="icon"><i class="fa fa-question-circle" title="More information about the Duration format"><\/i><\/span><\/a>/)
})

test('a link with text or a label next to an icon is left alone', () => {
  const unchanged = [
    '<a href="#x"><span class="icon"><i class="fa fa-info" title="Info"></i></span> Read more</a>',
    '<a href="#x" aria-label="Help"><span class="icon"><i class="fa fa-info" title="Info"></i></span></a>',
    '<a href="#x"><span class="icon"><i class="fa fa-info"></i></span></a>',
  ]
  for (const html of unchanged) assert.equal(extension.labelIconLinks(html), html)
})
