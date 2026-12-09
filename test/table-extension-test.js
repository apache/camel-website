'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const asciidoctor = require('@asciidoctor/core')()
const extension = require('../extensions/table')

function convert (source) {
  const registry = asciidoctor.Extensions.create()
  extension.register(registry, {})
  return asciidoctor.convert(source, { extension_registry: registry, safe: 'safe' })
}

const headerCells = (html) => html.match(/<th(?=[\s>])[^>]*>/g) || []

test('header row cells get scope="col" and the table is wrapped', () => {
  const html = convert(['[options="header"]', '|===', '| Name | Default', '| foo | bar', '|==='].join('\n'))
  assert.deepEqual(headerCells(html).map((th) => th.match(/scope="(\w+)"/)[1]), ['col', 'col'])
  assert.match(html, /^<div class="table-wrapper"><table class="tableblock/)
  assert.match(html, /<\/table><\/div>$/)
})

test('cells of a header-style column get scope="row"', () => {
  const html = convert(['[cols="h,1",options="header"]', '|===', '| Key | Value', '| a | 1', '| b | 2', '|==='].join('\n'))
  const scopes = headerCells(html).map((th) => th.match(/scope="(\w+)"/)[1])
  assert.deepEqual(scopes, ['col', 'col', 'row', 'row'])
})

test('a nested table keeps the scope of its own sections', () => {
  const html = convert([
    '[cols="1,1a",options="header"]',
    '|===',
    '| Outer | Nested',
    '| x',
    '|',
    '[options="header"]',
    '!===',
    '! Inner',
    '! y',
    '!===',
    '|==='
  ].join('\n'))
  const scopes = headerCells(html).map((th) => th.match(/scope="(\w+)"/)[1])
  assert.deepEqual(scopes, ['col', 'col', 'col'])
})

test('a table without a header row has no header cells to change', () => {
  const html = convert(['|===', '| a | b', '|==='].join('\n'))
  assert.deepEqual(headerCells(html), [])
})

test('an existing scope and a header cell outside a section are left alone', () => {
  assert.equal(extension.addHeaderScope('<table><thead><tr><th scope="row">a</th></tr></thead></table>'),
    '<table><thead><tr><th scope="row">a</th></tr></thead></table>')
  assert.equal(extension.addHeaderScope('<table><tr><th>a</th></tr></table>'), '<table><tr><th>a</th></tr></table>')
})

test('markup shown in a code listing is not changed', () => {
  const html = convert(['[source,html]', '----', '<table><thead><tr><th>a</th></tr></thead></table>', '----'].join('\n'))
  assert.equal(headerCells(html).length, 0)
  assert.match(html, /&lt;th&gt;a&lt;\/th&gt;/)
})
