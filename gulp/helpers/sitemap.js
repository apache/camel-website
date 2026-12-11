'use strict'

const fs = require('fs')
const path = require('path')

const SITE = 'https://camel.apache.org'

/**
 * The canonical URL a built HTML page declares, from its `<link rel="canonical">`.
 *
 * @param {string} html the page, or the start of it: the link is in the <head>
 * @returns {string|null} the canonical URL, or null when the page has none
 */
function canonicalOf (html) {
  for (const link of html.match(/<link\b[^>]*>/gi) || []) {
    if (/\brel=["']?canonical["'\s>]/i.test(link)) {
      const href = link.match(/\bhref=["']([^"']+)["']/i)
      return href ? href[1] : null
    }
  }
  return null
}

/**
 * Keeps the entries of an Antora sitemap that a search engine should index, and drops their
 * `lastmod`.
 *
 * Antora lists every page of every docs version, so most entries were the same page in another
 * version (`components/next/...` and `components/4.18.x/...` next to `components/4.22.x/...`),
 * whose canonical points at the page in the latest version. An entry is kept when its page's
 * canonical is the entry itself, or when the page has no canonical (Antora gives none to a page
 * that exists only in a prerelease version, such as a new component in `next`). An entry whose
 * page cannot be read is kept.
 *
 * Antora sets every `lastmod` to the time of the build, which says nothing about when a page
 * changed, so it is left out.
 *
 * @param {string} xml the sitemap
 * @param {(url: string) => string|null|undefined} canonicalFor the canonical URL of the page at
 *   `url`: null when it has none, undefined when the page cannot be read
 * @returns {{xml: string, kept: number, dropped: number}} the sitemap and its counts
 */
function filterSitemap (xml, canonicalFor) {
  let kept = 0
  let dropped = 0
  const filtered = xml.replace(/<url>\s*([\s\S]*?)\s*<\/url>\s*/g, (entry, body) => {
    const loc = (body.match(/<loc>([^<]+)<\/loc>/) || [])[1]
    const canonical = loc ? canonicalFor(loc) : undefined
    if (canonical && canonical !== loc) {
      dropped++
      return ''
    }
    kept++
    return entry.replace(/\s*<lastmod>[^<]*<\/lastmod>/g, '')
  })
  return { xml: filtered, kept, dropped }
}

/**
 * Reads the canonical of the built page for a site URL from the directory the site is built
 * in. Only the start of the file is read, since the link is in the <head>.
 *
 * @param {string} dir the built site, e.g. public
 * @returns {(url: string) => string|null|undefined} see filterSitemap
 */
function canonicalReader (dir) {
  const buffer = Buffer.alloc(32 * 1024)
  return (url) => {
    if (!url.startsWith(SITE + '/')) return undefined
    let file = path.join(dir, decodeURI(url.slice(SITE.length + 1)))
    if (url.endsWith('/')) file = path.join(file, 'index.html')
    let fd
    try {
      fd = fs.openSync(file, 'r')
      const length = fs.readSync(fd, buffer, 0, buffer.length, 0)
      const head = buffer.toString('utf8', 0, length)
      const end = head.search(/<\/head>/i)
      return canonicalOf(end === -1 ? head : head.slice(0, end))
    } catch {
      return undefined
    } finally {
      if (fd !== undefined) fs.closeSync(fd)
    }
  }
}

module.exports = { canonicalOf, filterSitemap, canonicalReader }
