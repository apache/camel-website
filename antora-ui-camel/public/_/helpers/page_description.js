'use strict'

// The description for <meta name="description"> and og:description: the page's own
// `:description:` attribute when it has one, otherwise the first paragraph of the page that
// reads as a sentence.
//
// The generated reference pages (Camel Quarkus extensions, Camel Spring Boot starters, Kamelets,
// Camel CLI commands) open with a one-line summary such as "Poll Atom RSS feeds.", shorter than
// the MIN_LENGTH a paragraph further down the page needs. A paragraph in the preamble (the part
// before the first section) therefore counts from MIN_PREAMBLE_LENGTH; anywhere else it needs
// MIN_LENGTH, which keeps out labels such as a lone "getRecentReports" in a section. Asciidoctor
// only wraps the preamble in its own element when the page has sections, so on a page without
// sections the whole page counts as preamble.
//
// Never a description, wherever they are:
// - paragraphs that only introduce a list or a code block (ending in a colon);
// - paragraphs in bold only ("Since Camel 4.0", the Kamelet "Provided by" line) and the
//   Camel Quarkus JVM/Native badges;
// - the boilerplate lines of the generated pages (BOILERPLATE), which otherwise become the
//   description of hundreds of pages.

const MAX_LENGTH = 160
const MIN_LENGTH = 50
const MIN_PREAMBLE_LENGTH = 15

const PARAGRAPH_RX = /<div class="paragraph">\s*<p>([\s\S]*?)<\/p>/g
const PREAMBLE_START = '<div id="preamble">'
const SECTION_START = '<div class="sect1">'
const BOLD_ONLY_RX = /^<strong>[\s\S]*<\/strong>$/
const BADGE_RX = /class="badge/
const TAG_RX = /<[^>]+>/g
const ENTITY_RX = /&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp);/gi
const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

const BOILERPLATE = [
  // Camel Quarkus extensions and Camel Spring Boot starters
  /^Please refer to the above links? for usage and configuration details\.?$/,
  /^Create a new project with this extension on code\.quarkus\.io/,
  // Kamelets
  /^You can now run it directly through the following command/,
  // pages kept only to point at their new location
  /^(This page has moved to|This content was moved to|Back to) /,
]

function decode (text) {
  return text.replace(ENTITY_RX, (match, entity) => {
    const lower = entity.toLowerCase()
    if (lower.startsWith('#x')) return String.fromCodePoint(parseInt(lower.slice(2), 16))
    if (lower.startsWith('#')) return String.fromCodePoint(parseInt(lower.slice(1), 10))
    return NAMED_ENTITIES[lower]
  })
}

function truncate (text) {
  if (text.length <= MAX_LENGTH) return text
  const cut = text.slice(0, MAX_LENGTH - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return (lastSpace > MIN_LENGTH ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.]+$/, '') + '…'
}

function firstSentence (html, minLength) {
  for (const [, paragraph] of html.matchAll(PARAGRAPH_RX)) {
    const raw = paragraph.trim()
    if (BOLD_ONLY_RX.test(raw) || BADGE_RX.test(raw)) continue
    const text = decode(raw.replace(TAG_RX, '')).replace(/\s+/g, ' ').trim()
    if (text.length < minLength || text.endsWith(':')) continue
    if (BOILERPLATE.some((rx) => rx.test(text))) continue
    return text
  }
  return undefined
}

function preamble (html) {
  const start = html.indexOf(PREAMBLE_START)
  if (start < 0) return html.includes(SECTION_START) ? '' : html
  const end = html.indexOf(SECTION_START, start)
  return end < 0 ? html.slice(start) : html.slice(start, end)
}

function excerpt (contents) {
  if (!contents) return undefined
  const html = contents.toString()
  const text = firstSentence(preamble(html), MIN_PREAMBLE_LENGTH) || firstSentence(html, MIN_LENGTH)
  return text && truncate(text)
}

module.exports = (page) => {
  if (!page) return undefined
  return page.description || excerpt(page.contents)
}

module.exports.excerpt = excerpt
