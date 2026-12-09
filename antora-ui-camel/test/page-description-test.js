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

const preamble = (...paragraphs) => `<div id="preamble">\n<div class="sectionbody">\n${paragraphs.join('\n')}\n</div>\n</div>`
const section = (...paragraphs) => `<div class="sect1">\n<h2 id="_s">Section</h2>\n<div class="sectionbody">\n${paragraphs.join('\n')}\n</div>\n</div>`

test('a short summary in the preamble wins over the boilerplate of a Camel Quarkus extension page', () => {
  const contents =
    preamble(
      paragraph('<span class="badge-key">JVM since</span><span class="badge-supported">1.1.0</span>'),
      paragraph('Poll Atom RSS feeds.')
    ) +
    section(
      paragraph('Please refer to the above link for usage and configuration details.'),
      paragraph('Create a new project with this extension on <a href="https://code.quarkus.io">code.quarkus.io</a>')
    )
  assert.equal(pageDescription({ contents }), 'Poll Atom RSS feeds.')
})

test('the Kamelet summary wins over the bold provider lines and the run command line', () => {
  const contents =
    preamble(
      paragraph('<strong>Provided by: "Apache Software Foundation"</strong>'),
      paragraph('<strong>Support Level for this Kamelet is: "Stable"</strong>'),
      paragraph('Receive data from an Amazon S3 Bucket.')
    ) +
    section(paragraph('The aws-s3-source Kamelet does not specify any configuration options.'))
  assert.equal(pageDescription({ contents }), 'Receive data from an Amazon S3 Bucket.')
})

test('a short paragraph outside the preamble does not count', () => {
  const contents = section(paragraph('getRecentReports'), paragraph('Gets up to 200 of the reports you most recently viewed.'))
  assert.equal(pageDescription({ contents }), 'Gets up to 200 of the reports you most recently viewed.')
})

test('a page without sections counts as preamble, as Asciidoctor emits no preamble element for it', () => {
  const contents = paragraph('There are 25 languages (3 deprecated, 3 JVM only)') + '<table class="tableblock"></table>'
  assert.equal(pageDescription({ contents }), 'There are 25 languages (3 deprecated, 3 JVM only)')
})

test('the boilerplate of generated pages is never the description', () => {
  const contents =
    preamble(paragraph('This page has moved to <a href="x.html">Consul Cluster Service</a>.')) +
    section(
      paragraph('Please refer to the above links for usage and configuration details.'),
      paragraph('You can now run it directly through the following command')
    )
  assert.equal(pageDescription({ contents }), undefined)
})
