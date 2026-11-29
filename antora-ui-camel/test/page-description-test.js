'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const pageDescription = require('../src/helpers/page_description')

const paragraph = (html) => `<div class="paragraph">\n<p>${html}</p>\n</div>`

test('the description attribute wins over the page content', () => {
  const page = { description: 'Send and receive messages to/from an Apache Kafka broker.', contents: paragraph('x'.repeat(80)) }
  assert.equal(pageDescription(page), 'Send and receive messages to/from an Apache Kafka broker.')
})

test('falls back to the first paragraph, without markup and with entities decoded', () => {
  const contents = Buffer.from(
    '<div id="preamble">' +
      paragraph('Apache Camel&#8482; is a versatile open-source integration framework based on known <a href="eips.html">Enterprise Integration Patterns</a>.') +
      paragraph('Second paragraph that should not be used for the description at all.') +
      '</div>'
  )
  assert.equal(
    pageDescription({ contents }),
    'Apache Camel™ is a versatile open-source integration framework based on known Enterprise Integration Patterns.'
  )
})

test('skips short paragraphs and paragraphs introducing a list', () => {
  const contents =
    paragraph('<strong>Since Camel 4.0</strong>') +
    paragraph('This version of Camel Quarkus depends on the following projects:') +
    paragraph('This project brings the integration capabilities of Apache Camel to Quarkus applications.')
  assert.equal(pageDescription({ contents }), 'This project brings the integration capabilities of Apache Camel to Quarkus applications.')
})

test('truncates long paragraphs on a word boundary', () => {
  const text = 'The Camel CLI is the command-line interface for Apache Camel. '.repeat(5).trim()
  const description = pageDescription({ contents: paragraph(text) })
  assert.ok(description.length <= 160, `expected at most 160 characters, got ${description.length}`)
  assert.ok(description.endsWith('…'))
  assert.ok(text.startsWith(description.slice(0, -1)))
})

test('returns nothing for pages without a usable paragraph', () => {
  assert.equal(pageDescription({ contents: '<div class="ulist"><ul><li><p>item</p></li></ul></div>' }), undefined)
  assert.equal(pageDescription({}), undefined)
  assert.equal(pageDescription(undefined), undefined)
})
