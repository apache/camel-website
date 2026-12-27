'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const adjacentPage = require('../src/helpers/adjacent_page')

const item = (url, items, urlType = 'internal') => ({ content: url, url, urlType, items })
const navigation = [
  { items: [
    { content: 'Learn', items: [item('/manual/a.html', [item('/manual/b.html')])] },
    { content: 'Run', items: [
      item('/components/next/others/main.html'),
      item('/camel-quarkus/latest/', undefined, 'external'),
      item('/manual/c.html#section'),
      item('/manual/c.html'),
      item('/components/next/eips/index.html'),
    ] },
  ] },
]
const page = (url, more) => ({ url, navigation, componentVersion: { url: '/manual/index.html' }, ...more })
const url = (...args) => (adjacentPage(...args) || {}).url

test('goes down into the pages below, and over the title of a part', () => {
  assert.equal(url(page('/manual/a.html'), 'next'), '/manual/b.html')
  assert.equal(url(page('/manual/b.html'), 'previous'), '/manual/a.html')
})

test('skips the pages of other docs, external links and sections', () => {
  assert.equal(url(page('/manual/b.html'), 'next'), '/manual/c.html')
  assert.equal(url(page('/manual/c.html'), 'previous'), '/manual/b.html')
})

test('the last page has no next page, also when Antora has one in other docs', () => {
  const next = item('/components/next/eips/index.html')
  assert.equal(url(page('/manual/c.html', { next }), 'next'), undefined)
})

test('the start page is not in the menu, and is before the first page', () => {
  assert.equal(url(page('/manual/index.html', { next: item('/manual/a.html') }), 'next'), '/manual/a.html')
  assert.equal(url(page('/manual/a.html', { previous: item('/manual/index.html') }), 'previous'), '/manual/index.html')
})

test('a page without a menu', () => {
  assert.equal(adjacentPage({ url: '/x.html', componentVersion: { url: '/index.html' } }, 'next'), undefined)
})
