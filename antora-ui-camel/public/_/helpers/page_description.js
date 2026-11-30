'use strict'

// The description for <meta name="description"> and og:description: the page's own
// `:description:` attribute when it has one, otherwise the first paragraph of the page that
// reads as a sentence. Paragraphs shorter than MIN_LENGTH ("Since Camel 4.0") and paragraphs
// that only introduce a list or a code block (ending in a colon) are skipped.

const MAX_LENGTH = 160
const MIN_LENGTH = 50

const PARAGRAPH_RX = /<div class="paragraph">\s*<p>([\s\S]*?)<\/p>/g
const TAG_RX = /<[^>]+>/g
const ENTITY_RX = /&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp);/gi
const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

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

function excerpt (contents) {
  if (!contents) return undefined
  const html = contents.toString()
  for (const [, paragraph] of html.matchAll(PARAGRAPH_RX)) {
    const text = decode(paragraph.replace(TAG_RX, '')).replace(/\s+/g, ' ').trim()
    if (text.length >= MIN_LENGTH && !text.endsWith(':')) return truncate(text)
  }
  return undefined
}

module.exports = (page) => {
  if (!page) return undefined
  return page.description || excerpt(page.contents)
}

module.exports.excerpt = excerpt
