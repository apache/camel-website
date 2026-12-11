'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const { canonicalOf, filterSitemap, canonicalReader } = require('../gulp/helpers/sitemap')

const SITE = 'https://camel.apache.org'

const sitemap = (...locs) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${locs.map(loc => `<url>
<loc>${loc}</loc>
<lastmod>2026-12-11T14:01:57.658Z</lastmod>
</url>`).join('\n')}
</urlset>
`

test('canonicalOf reads the canonical link, whatever the attribute order and quotes', () => {
  assert.equal(canonicalOf(`<head><link rel="canonical" href="${SITE}/a.html"></head>`), `${SITE}/a.html`)
  assert.equal(canonicalOf(`<link href='${SITE}/b.html' rel='canonical'>`), `${SITE}/b.html`)
  assert.equal(canonicalOf('<link rel="alternate" href="/a.md"><link rel="stylesheet" href="x.css">'), null)
})

test('a page whose canonical is another version is left out, and lastmod goes', () => {
  const canonical = {
    [`${SITE}/components/next/kafka-component.html`]: `${SITE}/components/4.22.x/kafka-component.html`,
    [`${SITE}/components/4.22.x/kafka-component.html`]: `${SITE}/components/4.22.x/kafka-component.html`,
    [`${SITE}/components/4.18.x/kafka-component.html`]: `${SITE}/components/4.22.x/kafka-component.html`,
    // only in next: Antora gives it no canonical
    [`${SITE}/components/next/kafka-share-component.html`]: null,
  }
  const { xml, kept, dropped } = filterSitemap(sitemap(...Object.keys(canonical)), url => canonical[url])

  assert.equal(kept, 2)
  assert.equal(dropped, 2)
  assert.equal(xml, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url>
<loc>${SITE}/components/4.22.x/kafka-component.html</loc>
</url>
<url>
<loc>${SITE}/components/next/kafka-share-component.html</loc>
</url>
</urlset>
`)
})

test('an entry whose page cannot be read is kept', () => {
  const { xml, kept, dropped } = filterSitemap(sitemap(`${SITE}/manual/missing.html`), () => undefined)
  assert.equal(kept, 1)
  assert.equal(dropped, 0)
  assert.match(xml, /<loc>https:\/\/camel\.apache\.org\/manual\/missing\.html<\/loc>/)
  assert.doesNotMatch(xml, /lastmod/)
})

test('canonicalReader reads the canonical from the built page of a URL', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitemap-test-'))
  try {
    fs.mkdirSync(path.join(dir, 'components/next'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'components/next/kafka-component.html'),
      `<!DOCTYPE html><html><head><link rel="canonical" href="${SITE}/components/4.22.x/kafka-component.html"></head><body></body></html>`)
    fs.mkdirSync(path.join(dir, 'components/next/hivemq'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'components/next/hivemq/index.html'), '<html><head></head></html>')
    // a canonical in the body is not the page's canonical
    fs.writeFileSync(path.join(dir, 'components/next/body.html'),
      `<html><head></head><body><link rel="canonical" href="${SITE}/elsewhere.html"></body></html>`)

    const read = canonicalReader(dir)
    assert.equal(read(`${SITE}/components/next/kafka-component.html`), `${SITE}/components/4.22.x/kafka-component.html`)
    assert.equal(read(`${SITE}/components/next/hivemq/`), null)
    assert.equal(read(`${SITE}/components/next/body.html`), null)
    assert.equal(read(`${SITE}/components/next/missing.html`), undefined)
    assert.equal(read('https://example.org/a.html'), undefined)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
