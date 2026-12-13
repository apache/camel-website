'use strict'

const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const { JSDOM } = require('jsdom')
const { parse, valid } = require('node-html-parser')
// The tokenizer of the browser search, so the index and the queries split words the same way
const { tokenize, shardOf, nameOf, MAX_SHARD_KEY } = require('../../antora-ui-camel/src/js/08-search')
const { bundleVersions, compareVersions, readCurrentVersions } = require('./llms-txt')

const SITE = 'https://camel.apache.org'

// Field weights: a word in the title counts most, then the names a page is known by (catalog
// names and synonyms), then the keywords of a blog post, then headings, then the meta description.
// Page bodies are not indexed: the description is the summary of a page, and the body would make
// the index many times larger.
const WEIGHTS = { title: 8, keyword: 6, tag: 3, heading: 2, description: 1.5 }
const FIELDS = Object.keys(WEIGHTS)
// BM25 saturation and length normalisation, per field
const K1 = 1.2
const B = { title: 0.3, keyword: 0.3, tag: 0.5, heading: 0.75, description: 0.5 }
// Keep the best postings of a term only: a result list shows ten pages, and a term found on most
// pages (camel, component) would otherwise make its shard as large as the page list.
const MAX_POSTINGS = 200
// Scores are stored as integers with two significant digits (1234 is 1200): a small change
// elsewhere in the site (one page more shifts every idf a little) then rarely changes a stored
// score, so a deploy rewrites few shards. Two digits are enough to rank by.
const SCORE_SCALE = 10
const round2 = (x) => {
  if (x < 10) return Math.round(x)
  const unit = Math.pow(10, Math.floor(Math.log10(x)) - 1)
  return Math.round(x / unit) * unit
}
// A shard larger than this is split by one more character of its terms, so that a query on a
// common prefix ("ca": camel, camel-*, cache, ...) does not download a large file
const MAX_SHARD = 24 * 1024

/**
 * The sub-projects whose docs are left out of the index: Camel K, Camel Kafka Connector, Camel
 * Karaf and Camel Kit are less active, and their pages repeat the component names of the core
 * docs. The /projects/ page still finds them by name.
 */
const MINOR_PROJECTS = /^\/(camel-k|camel-kafka-connector|camel-karaf|camel-kit)\//

/**
 * A Camel Quarkus extension page or a Camel Spring Boot starter page per component: most only list
 * the artifact and the configuration options, and the docs are on the component page of the core
 * docs. Such a page is indexed only when it has a section of its own (usage, native mode,
 * limitations, Quarkus configuration), and then by that section only.
 */
const RUNTIME_COMPONENT_PAGES = /^\/(camel-quarkus\/[^/]+\/reference\/extensions|camel-spring-boot\/[^/]+\/starters)\//
const BOILERPLATE_SECTION = /(whats[-_]inside|maven[-_]coordinates|spring[-_]boot[-_]auto[-_]configuration)$/

/**
 * How much a kind of page counts, whatever it matches. The reference docs of Camel come first:
 * the docs of a component, EIP or feature live there. Camel Quarkus and Camel Spring Boot have a
 * page per component that only says how to add it, so they rank well below the component they
 * configure; the Kamelets are a catalog of their own and rank a little higher. Upgrade guides have a heading per
 * component and change, so without this every component name would find an upgrade guide first.
 */
const PRIORS = [
  [/^\/manual\/camel-(\d+x-upgrade|\d+-migration)-guide/, 0.35],
  [/^\/manual\/jbang-commands\//, 0.6],
  // A language or data format of the same name as a component ranks below it ("file")
  [/^\/components\/[^/]+\/(languages|dataformats)\//, 0.85],
  [/^\/(components|manual|camel-core)\//, 1],
  [/^\/blog\//, 0.75],
  [/^\/security\//, 0.5],
  [/^\/camel-kamelets\//, 0.6],
  [/^\/(camel-quarkus|camel-spring-boot)\//, 0.4],
  [/^\//, 0.9]
]

/**
 * The catalog pages, by URL: their name is a keyword that finds them first ("kafka", "split",
 * "aws2-s3"). The kind is shown in the result.
 */
const CATALOG = [
  [/^\/components\/[^/]+\/eips\/(.+?)(-eip)?\.html$/, 'EIP'],
  [/^\/components\/[^/]+\/languages\/(.+)-language\.html$/, 'Language'],
  [/^\/components\/[^/]+\/dataformats\/(.+)-dataformat\.html$/, 'Data format'],
  [/^\/components\/[^/]+\/(.+)-component\.html$/, 'Component'],
  [/^\/camel-kamelets\/[^/]+\/([^/]+-(source|sink|action))\.html$/, 'Kamelet']
]

/**
 * How strongly a name a page is known by puts it first, as a factor of the browser's name boost.
 * An alias is a name chosen for a page: the go-to page for a topic ("variables" finds the
 * Variables page of the user manual, not the Variable language). A catalog name comes next, then
 * the exact title of a page, so that "routes" finds the page titled Routes, not RoutePolicy.
 */
const NAME_WEIGHTS = { alias: 1.5, catalog: 1, title: 0.5 }
// An exact title counts as a name when it is short; a reader types the name of a page, not a sentence
const MAX_TITLE_TERMS = 4

/**
 * Aliases of a page, as phrases a reader may search for. A docs page is named without its version
 * (`*`), so the entry outlives the next release. A docs page can also carry its aliases itself,
 * in the `:keywords:` attribute of its AsciiDoc header, which Antora writes to
 * `<meta name="keywords">`.
 */
const SYNONYMS = {
  '/components/*/eips/choice-eip.html': ['content based router'],
  '/components/*/eips/split-eip.html': ['splitter'],
  '/components/*/eips/aggregate-eip.html': ['aggregator'],
  '/components/*/eips/enterprise-integration-patterns.html': ['eip', 'eips', 'enterprise integration patterns'],
  '/components/*/eips/dead-letter-channel.html': ['dead letter', 'dlq', 'dead letter queue'],
  '/manual/error-handler.html': ['dead letter', 'error handling'],
  '/manual/rest-dsl.html': ['rest', 'rest api'],
  '/manual/camel-jbang.html': ['camel cli', 'jbang'],
  '/manual/camel-jbang-mcp.html': ['mcp', 'mcp server'],
  '/manual/health-check.html': ['health', 'health check', 'health checks'],
  '/manual/variables.html': ['variables', 'variable'],
  '/manual/jmx.html': ['jmx', 'jmx management'],
  '/components/*/languages/index.html': ['languages', 'language', 'expression languages', 'expression language'],
  '/components/*/dataformats/index.html': ['data formats', 'data format', 'dataformats', 'dataformat'],
  '/manual/getting-started.html': ['getting started', 'tutorial'],
  '/components/*/eips/recipientList-eip.html': ['recipient list'],
  '/components/*/eips/idempotentConsumer-eip.html': ['idempotent'],
  '/components/*/eips/circuitBreaker-eip.html': ['circuit breaker'],
  '/camel-quarkus/*/index.html': ['quarkus', 'camel quarkus'],
  '/camel-spring-boot/*/index.html': ['spring boot', 'camel spring boot'],
  '/camel-kamelets/*/index.html': ['kamelets', 'kamelet', 'kamelet catalog'],
  // The sub-projects whose docs are not indexed (MINOR_PROJECTS) are found on the projects page
  '/projects/': ['camel k', 'camel kafka connector', 'kafka connector', 'camel karaf', 'karaf', 'camel kit']
}

/** A docs URL without its version: /components/4.22.x/x.html is /components/x/x.html */
const versionless = (url) => url.replace(/^\/([^/]+)\/(\d+\.\d+\.x|next|latest)\//, '/$1/*/')
const synonymsOf = (url) => SYNONYMS[versionless(url)] || []

/**
 * The first 60 bits of the SHA-1 of the URL, in base 36: a page keeps its id from build to build,
 * and two pages of the site sharing one, which fails the build, is very unlikely.
 */
function pageId (url) {
  return BigInt('0x' + crypto.createHash('sha1').update(url).digest('hex').slice(0, 15)).toString(36)
}

/** The URLs a search engine should index: the entries of the filtered sitemaps (sitemap.js). */
function sitemapUrls (dir) {
  const urls = []
  for (const name of fs.readdirSync(dir).filter(n => /^sitemap-.+\.xml$/.test(n)).sort()) {
    const xml = fs.readFileSync(path.join(dir, name), 'utf8')
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      if (m[1].startsWith(SITE + '/')) urls.push(m[1].slice(SITE.length))
    }
  }
  return [...new Set(urls)].sort()
}

function fileOf (dir, url) {
  const file = path.join(dir, decodeURI(url))
  return url.endsWith('/') ? path.join(file, 'index.html') : file
}

const text = (el) => el.textContent.replace(/\s+/g, ' ').trim()
const attr = (root, selector, name) => {
  const el = root.querySelector(selector)
  return el ? (el.getAttribute(name) || '').trim() : ''
}

/**
 * Whether a blog post only announces a release ("Apache Camel 4.22 released", "Camel K 2.12.0"),
 * which is left out of the index. The "What's New" posts are kept: they explain new features.
 */
function isReleaseAnnouncement (title, categories) {
  if (!categories.includes('Releases')) return false
  if (/what.?s new/i.test(title)) return false
  // "Apache Camel 4.22.0 (LTS) released", "Camel K 2.12.0"; not "Kaoto v2.3 release", whose
  // posts explain what is new
  return /\breleased\b/i.test(title) || /^[\w\s]+ v?\d+(\.\d+)+$/.test(title)
}

/**
 * What the index takes from one built page, or the reason it is left out.
 *
 * @param {string} url the site path, e.g. /components/4.22.x/kafka-component.html
 * @param {string} html the built page
 * @returns {{page?: object, skip?: string}}
 */
function extractPage (url, html) {
  if (/^\/(releases|categories|tags|sitemap)\//.test(url) || /^\/blog\/($|page\/|\d{4}\/(\d{2}\/)?$)/.test(url)) {
    return { skip: 'list or release notes' }
  }
  if (MINOR_PROJECTS.test(url)) return { skip: 'minor sub-project' }
  // node-html-parser cannot repair mis-nested inline tags, see convert-page.js
  const root = parse(valid(html) ? html : new JSDOM(html).serialize())
  if (/noindex/i.test(attr(root, 'meta[name="robots"]', 'content'))) return { skip: 'noindex' }
  // Antora and Hugo content pages have an article.doc; the other website pages (download,
  // community, security advisories, the home page) have their own article, or only a <main>
  const article = root.querySelector('article.doc') || root.querySelector('main article') || root.querySelector('main')
  if (!article) return { skip: 'no article' }

  article.querySelectorAll('aside.toc, nav, .post-related, .post-related-heading, a.anchor').forEach(el => el.remove())
  const h1 = article.querySelector('h1.page, h1.post-title, h1') || root.querySelector('h1')
  let title = h1 ? text(h1) : attr(root, 'meta[property="og:title"]', 'content')
  title = title.replace(/\s*(::|\|)\s*Apache Camel$/, '')
  const description = attr(root, 'meta[name="description"]', 'content')
  const headings = []
  // Whether only the headings count, not the title and description (RUNTIME_COMPONENT_PAGES)
  let sectionsOnly = false
  // The headings of an advisory are the same on every one (Description, Mitigation, ...)
  for (const h of url.startsWith('/security/') ? [] : article.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    if (h === h1) continue
    const t = text(h)
    if (t) headings.push([t, h.getAttribute('id') || ''])
  }
  if (RUNTIME_COMPONENT_PAGES.test(url)) {
    const own = headings.filter(([, id]) => !BOILERPLATE_SECTION.test(id))
    if (!own.length) return { skip: 'runtime page without docs of its own' }
    headings.splice(0, headings.length, ...own)
    sectionsOnly = true
  }

  let crumb
  const keywords = []
  const aliases = []
  const tags = []
  if (url.startsWith('/blog/')) {
    const categories = root.querySelectorAll('a[href*="categories/"]').map(text)
    if (isReleaseAnnouncement(title, categories)) return { skip: 'release announcement' }
    const date = attr(root, 'time[datetime]', 'datetime').slice(0, 10)
    crumb = date ? `Blog · ${date}` : 'Blog'
    const metaKeywords = attr(root, 'meta[name="keywords"]', 'content')
    for (const k of metaKeywords.split(',')) {
      if (k.trim() && k.trim().toLowerCase() !== 'apache camel') tags.push(k.trim())
    }
  } else if (url.startsWith('/security/')) {
    crumb = 'Security'
  } else {
    // The keywords of a docs page are its aliases. The website pages built by Hugo have keywords
    // for search engines (the home page lists kafka, spring boot, ...), which are not aliases.
    if (/^Antora\b/.test(attr(root, 'meta[name="generator"]', 'content'))) {
      for (const k of attr(root, 'meta[name="keywords"]', 'content').split(',')) {
        if (k.trim()) aliases.push(k.trim())
      }
    }
    const eyebrow = root.querySelector('.doc-eyebrow')
    const version = root.querySelector('.page-versions .version-menu-toggle')
    crumb = [eyebrow && text(eyebrow), version && text(version)].filter(Boolean).join(' · ') || 'Apache Camel'
  }

  let catalog = null
  for (const [re, kind] of CATALOG) {
    const m = url.match(re)
    if (m) {
      catalog = { name: m[1].toLowerCase(), kind }
      keywords.push(m[1], title)
      break
    }
  }
  for (const s of synonymsOf(url)) if (!aliases.includes(s)) aliases.push(s)
  keywords.push(...aliases)

  const prior = PRIORS.find(([re]) => re.test(url))[1]
  return { page: { url, title, description, crumb, headings, keywords, aliases, tags, catalog, prior, sectionsOnly } }
}

/** Adds the terms of one field to `counts`, and returns the field's length in terms. */
function countTerms (value, counts, bigrams) {
  const terms = tokenize(value)
  for (const t of terms) counts.set(t, (counts.get(t) || 0) + 1)
  if (bigrams) {
    const words = tokenize(value, { parts: false })
    for (let i = 0; i + 1 < words.length; i++) {
      const b = words[i] + ' ' + words[i + 1]
      counts.set(b, (counts.get(b) || 0) + 1)
    }
  }
  return terms.length
}

/**
 * Builds the index from the extracted pages.
 *
 * The term statistics (idf, average field lengths) and the title names are worked out over all
 * the pages, and the index holds the pages `emit` keeps: the index of a docs version holds that
 * version's pages, scored together with the pages without a version, so that the browser can
 * merge it with the shared index and compare the scores.
 *
 * @param {object[]} pages the pages, as extractPage gives them
 * @param {{emit?: (page: object) => boolean}} [options] emit: the pages to put in the index (all)
 * @returns {{files: Map<string, string>, stats: object}} the files to write under /search/,
 *   by name, and some numbers about them
 */
function buildIndex (pages, { emit = () => true } = {}) {
  const ids = new Map()
  for (const p of pages) {
    p.id = pageId(p.url)
    if (ids.has(p.id)) throw new Error(`search index: ${p.url} and ${ids.get(p.id)} have the same id ${p.id}`)
    ids.set(p.id, p.url)
  }

  // Term counts per field, per page; a heading term also remembers its most specific heading
  const fields = FIELDS
  const df = new Map()
  const totalLength = Object.fromEntries(fields.map(f => [f, 0]))
  for (const p of pages) {
    p.counts = {}
    p.length = {}
    p.headingOf = new Map()
    p.counts.title = new Map()
    p.length.title = p.sectionsOnly ? 0 : countTerms(p.title, p.counts.title, true)
    p.counts.keyword = new Map()
    p.length.keyword = 0
    for (const k of p.keywords) p.length.keyword += countTerms(k, p.counts.keyword, true)
    p.counts.tag = new Map()
    p.length.tag = 0
    for (const k of p.tags) p.length.tag += countTerms(k, p.counts.tag, true)
    p.counts.heading = new Map()
    p.length.heading = 0
    p.headings.forEach(([h], i) => {
      const before = new Map(p.counts.heading)
      const n = countTerms(h, p.counts.heading, true)
      p.length.heading += n
      for (const t of p.counts.heading.keys()) {
        if (before.get(t) === p.counts.heading.get(t)) continue
        const best = p.headingOf.get(t)
        if (best === undefined || n < best[1]) p.headingOf.set(t, [i, n])
      }
    })
    p.counts.description = new Map()
    p.length.description = p.sectionsOnly ? 0 : countTerms(p.description, p.counts.description, false)
    const terms = new Set()
    for (const f of fields) {
      totalLength[f] += p.length[f]
      for (const t of p.counts[f].keys()) terms.add(t)
    }
    for (const t of terms) df.set(t, (df.get(t) || 0) + 1)
  }
  const N = pages.length
  const avg = Object.fromEntries(fields.map(f => [f, Math.max(1, totalLength[f] / N)]))
  const emitted = pages.filter(emit)

  const postings = new Map()
  for (const p of emitted) {
    p.usedHeadings = new Map()
    const terms = new Set(fields.flatMap(f => [...p.counts[f].keys()]))
    for (const t of terms) {
      const idf = Math.log(1 + (N - df.get(t) + 0.5) / (df.get(t) + 0.5))
      let s = 0
      let best = null
      for (const f of fields) {
        const tf = p.counts[f].get(t)
        if (!tf) continue
        const norm = tf / (tf + K1 * (1 - B[f] + B[f] * p.length[f] / avg[f]))
        const part = WEIGHTS[f] * norm
        s += part
        if (!best || part > best.part) best = { f, part }
      }
      const score = round2(idf * s * p.prior * SCORE_SCALE)
      if (score <= 0) continue
      const posting = [p.id, score]
      // Link to the heading when the term is not in the title: the reader lands on the section
      if (best.f === 'heading' && !p.counts.title.has(t) && p.headingOf.has(t)) {
        const i = p.headingOf.get(t)[0]
        if (!p.usedHeadings.has(i)) p.usedHeadings.set(i, p.usedHeadings.size)
        posting.push(p.usedHeadings.get(i))
      }
      if (!postings.has(t)) postings.set(t, [])
      postings.get(t).push(posting)
    }
  }

  const files = new Map()
  const lists = new Map()
  for (const t of [...postings.keys()].sort()) {
    lists.set(t, postings.get(t).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, MAX_POSTINGS))
  }
  // Shard by the first two characters of a term; a shard that is too large is split by one
  // character more, and again, so that a query on a common prefix ("camel") stays small
  // The size of the shard file, in bytes
  const sizeOf = (terms) => Buffer.byteLength(JSON.stringify(Object.fromEntries(terms.map(t => [t, lists.get(t)]))))
  const shards = new Map()
  const place = (terms, n) => {
    const out = new Map()
    for (const t of terms) {
      const k = shardOf(t, n)
      if (!out.has(k)) out.set(k, [])
      out.get(k).push(t)
    }
    for (const [k, group] of out) {
      if (sizeOf(group) <= MAX_SHARD || n >= MAX_SHARD_KEY || group.length === 1) shards.set(k, group)
      else place(group, n + 1)
    }
  }
  place([...lists.keys()], 2)
  for (const [s, terms] of [...shards].sort()) {
    files.set(`t/${s}.json`, JSON.stringify(Object.fromEntries(terms.map(t => [t, lists.get(t)]))))
  }

  // The keyword list is loaded up front: the names pages are known by, for name boosts,
  // completion and typo tolerance. An entry is [name, page id], with the weight of the name third
  // when it is not a catalog name (NAME_WEIGHTS).
  // A Quarkus extension or Spring Boot starter page counts by its own sections only, not its title
  const titleOf = (p) => /^\/(blog|security)\//.test(p.url) || RUNTIME_COMPONENT_PAGES.test(p.url) || p.catalog
    ? ''
    : nameOf(p.title)
  // A title is a name of the page that has it; of pages with the same title, of the one that counts
  // most (PRIORS), when only one does: "Camel TUI" names the guide, not the command reference
  const titles = new Map()
  for (const p of pages) {
    const t = titleOf(p)
    if (!t) continue
    const best = titles.get(t)
    if (!best || p.prior > best.prior) titles.set(t, { prior: p.prior, url: p.url })
    else if (p.prior === best.prior) best.url = null
  }
  const keywords = []
  for (const p of [...emitted].sort((a, b) => a.url < b.url ? -1 : 1)) {
    const names = new Map()
    const name = (n, kind) => {
      if (n && (!names.has(n) || NAME_WEIGHTS[kind] > NAME_WEIGHTS[names.get(n)])) names.set(n, kind)
    }
    const title = titleOf(p)
    if (title && titles.get(title).url === p.url && title.split(' ').length <= MAX_TITLE_TERMS) name(title, 'title')
    if (p.catalog) {
      name(nameOf(p.catalog.name), 'catalog')
      name(nameOf(p.title), 'catalog')
    }
    for (const a of p.aliases || []) name(nameOf(a), 'alias')
    for (const [n, kind] of names) keywords.push(kind === 'catalog' ? [n, p.id] : [n, p.id, NAME_WEIGHTS[kind]])
  }
  keywords.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1)
  files.set('meta.json', JSON.stringify({ version: 1, shards: [...shards.keys()].sort(), keywords }))

  for (const p of emitted) {
    const headings = []
    for (const [i, j] of p.usedHeadings) headings[j] = p.headings[i]
    const out = { u: p.url, t: p.title, d: p.description, c: p.catalog ? `${p.catalog.kind} · ${p.crumb}` : p.crumb }
    if (headings.length) out.h = headings
    files.set(`p/${p.id}.json`, JSON.stringify(out))
  }

  return { files, stats: { pages: emitted.length, terms: postings.size, shards: shards.size, keywords: keywords.length } }
}

/**
 * The docs components whose pages exist per Camel version, and so have an index per version. The
 * Camel Spring Boot and Kamelets versions are named after the Camel version they go with; a Camel
 * Quarkus version goes with the Camel version its pages link to (versionLinkedTo).
 */
const VERSIONED = /^\/(components|camel-spring-boot|camel-kamelets|camel-quarkus)\/(\d+\.\d+\.x|next)\//
const SAME_VERSION = ['components', 'camel-spring-boot', 'camel-kamelets']
const LINKED_VERSION = ['camel-quarkus']
const isVersioned = (p) => VERSIONED.test(p.url)
const isDocsLine = (name) => /^(\d+\.\d+\.x|next)$/.test(name)

/** The built HTML pages under `dir/rel`, as site paths, without Antora's `_images` and the like. */
function htmlPages (dir, rel) {
  const out = []
  const walk = (sub) => {
    for (const e of fs.readdirSync(path.join(dir, sub), { withFileTypes: true })) {
      if (e.name.startsWith('_') || e.name.startsWith('.')) continue
      const name = `${sub}/${e.name}`
      if (e.isDirectory()) walk(name)
      else if (e.name.endsWith('.html')) out.push('/' + name)
    }
  }
  if (fs.existsSync(path.join(dir, rel))) walk(rel)
  return out.sort()
}

/**
 * The Camel docs version that the pages under `dir/rel` link to most, when they link to Camel
 * component pages: the Camel Quarkus 3.33.x extension pages link to the components in 4.18.x.
 */
function versionLinkedTo (dir, rel) {
  const counts = new Map()
  for (const url of htmlPages(dir, rel)) {
    const html = fs.readFileSync(path.join(dir, url), 'utf8')
    for (const m of html.matchAll(/\/components\/(\d+\.\d+\.x|next)\/[^"'/#]+-component\.html/g)) {
      counts.set(m[1], (counts.get(m[1]) || 0) + 1)
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0]?.[0]
}

/**
 * The docs versions the search offers: the newest Camel docs version, whose pages are in the main
 * index; `next`; and the other LTS lines with docs that are still supported. A line leaves when its
 * end of life is past, or when it is no longer one of the supported LTS lines.
 *
 * @param {string[]} docLines the Camel docs versions built, e.g. ['4.22', '4.18'] (bundleVersions)
 * @param {boolean} hasNext whether `next` docs are built
 * @param {{lts: object[]}} current the supported LTS lines (currentVersions)
 * @param {string} today the date of the build, YYYY-MM-DD
 * @returns {{default: string, lines: {line: string, label: string}[]}} the lines, newest first
 */
function searchVersions (docLines, hasNext, current, today) {
  if (!docLines.length) return { default: null, lines: [] }
  const supported = current.lts.filter(l => !l.eol || l.eol >= today).map(l => l.minor)
  const lts = new Set(current.lts.map(l => l.minor))
  const lines = []
  if (hasNext) lines.push({ line: 'next', label: 'next' })
  docLines.forEach((minor, i) => {
    if (i > 0 && !supported.includes(minor)) return
    lines.push({ line: `${minor}.x`, label: lts.has(minor) ? `${minor}.x (LTS)` : `${minor}.x` })
  })
  return { default: `${docLines[0]}.x`, lines }
}

/**
 * Which docs directories belong to which of the offered lines, e.g. {'camel-quarkus/3.33.x':
 * '4.18.x'}. Of the Camel Quarkus versions that go with the same Camel version, the newest is
 * indexed, and the pages of each lead to that line.
 *
 * @returns {{pages: object, dirs: Map<string, string[]>}} pages: the line of each directory, for
 *   the browser; dirs: the directories to index for each line
 */
function versionDirs (dir, lines) {
  const offered = new Set(lines.map(l => l.line))
  const pages = {}
  const dirs = new Map([...offered].map(l => [l, []]))
  for (const component of [...SAME_VERSION, ...LINKED_VERSION]) {
    const root = path.join(dir, component)
    if (!fs.existsSync(root)) continue
    const versions = fs.readdirSync(root).filter(isDocsLine)
      .sort((a, b) => a === 'next' ? -1 : b === 'next' ? 1 : compareVersions(b.slice(0, -2), a.slice(0, -2)))
    const indexed = new Set()
    for (const v of versions) {
      const line = SAME_VERSION.includes(component) ? v : versionLinkedTo(dir, `${component}/${v}`)
      if (!offered.has(line)) continue
      pages[`${component}/${v}`] = line
      if (indexed.has(line)) continue
      indexed.add(line)
      dirs.get(line).push(`${component}/${v}`)
    }
  }
  return { pages, dirs }
}

function readPage (dir, url, skipped) {
  let html
  try {
    html = fs.readFileSync(fileOf(dir, url), 'utf8')
  } catch {
    skipped['not built'] = (skipped['not built'] || 0) + 1
    return null
  }
  const { page, skip } = extractPage(url, html)
  if (!page) skipped[skip] = (skipped[skip] || 0) + 1
  return page || null
}

function writeIndex (out, files) {
  let bytes = 0
  for (const [name, content] of files) {
    fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true })
    fs.writeFileSync(path.join(out, name), content)
    bytes += content.length
  }
  return bytes
}

/**
 * Reads the built site in `dir` and writes the index under `dir/search/`:
 * - the main index, of the pages the filtered sitemaps list: the website, the manual, the blog,
 *   and the docs pages of the newest version (or of `next` for a page that exists only there);
 * - when other docs versions are offered, `shared/`: the pages of the main index without a
 *   version, and `v/<line>/` per version: its docs pages, scored over them and the shared pages;
 * - `versions.json`: the versions offered, the indexes to search for each, and the version of
 *   each docs directory, for the default version of a page.
 *
 * @param {string} [dir] the built site
 * @param {Function} [log]
 * @param {{out?: string, today?: string, current?: object}} [options] out: where to write
 *   (`dir/search`); today: the date the end of life of a line is compared with (today);
 *   current: the supported versions (from the release notes, readCurrentVersions)
 */
function generateSearchIndex (dir = 'public', log = console.log, options = {}) {
  const start = Date.now()
  const out = options.out || path.join(dir, 'search')
  const today = options.today || new Date().toISOString().slice(0, 10)
  const skipped = {}
  const pages = sitemapUrls(dir).map(url => readPage(dir, url, skipped)).filter(Boolean)
  const read = Date.now()
  const { files, stats } = buildIndex(pages)
  fs.rmSync(out, { recursive: true, force: true })
  fs.mkdirSync(path.join(out, 't'), { recursive: true })
  fs.mkdirSync(path.join(out, 'p'), { recursive: true })
  let bytes = writeIndex(out, files)
  log(`search: ${stats.pages} pages, ${stats.terms} terms in ${stats.shards} shards, ${stats.keywords} keywords, ` +
    `${files.size} files, ${(bytes / 1024 / 1024).toFixed(1)} MiB; left out: ${JSON.stringify(skipped)}; ` +
    `${read - start} ms reading, ${Date.now() - read} ms indexing`)

  const current = options.current || readCurrentVersions()
  const versions = searchVersions(bundleVersions(path.join(dir, 'components')),
    fs.existsSync(path.join(dir, 'components', 'next')), current, today)
  // The name Antora gives a version, as on its version menu and in the breadcrumbs of the results
  for (const v of versions.lines) {
    try {
      const html = fs.readFileSync(path.join(dir, 'components', v.line, 'index.html'), 'utf8')
      const m = html.match(/class="version-menu-toggle"[^>]*>([^<]+)</)
      if (m && m[1].trim()) v.label = m[1].trim()
    } catch {}
  }
  const { pages: dirs, dirs: indexed } = versionDirs(dir, versions.lines)
  const others = versions.lines.filter(l => l.line !== versions.default)
  if (others.length) {
    const shared = pages.filter(p => !isVersioned(p))
    const sharedIndex = buildIndex(pages, { emit: p => !isVersioned(p) })
    const sharedBytes = writeIndex(path.join(out, 'shared'), sharedIndex.files)
    bytes += sharedBytes
    log(`search shared/: ${sharedIndex.stats.pages} pages, ${(sharedBytes / 1024 / 1024).toFixed(1)} MiB`)
    for (const { line } of others) {
      const lineSkipped = {}
      const own = indexed.get(line).flatMap(rel => htmlPages(dir, rel)).map(url => readPage(dir, url, lineSkipped)).filter(Boolean)
      const ids = new Set(own)
      const index = buildIndex([...shared, ...own], { emit: p => ids.has(p) })
      const lineBytes = writeIndex(path.join(out, 'v', line), index.files)
      bytes += lineBytes
      log(`search v/${line}/ (${indexed.get(line).join(', ')}): ${index.stats.pages} pages, ` +
        `${(lineBytes / 1024 / 1024).toFixed(1)} MiB; left out: ${JSON.stringify(lineSkipped)}`)
    }
  }
  const info = {
    default: versions.default,
    versions: versions.lines.map(({ line, label }) => ({
      line,
      label,
      indexes: line === versions.default ? [''] : ['shared/', `v/${line}/`]
    })),
    pages: dirs
  }
  fs.writeFileSync(path.join(out, 'versions.json'), JSON.stringify(info))
  log(`search: ${info.versions.map(v => v.line).join(', ')} offered, ${(bytes / 1024 / 1024).toFixed(1)} MiB in all, ${Date.now() - start} ms`)
  return { stats, skipped, bytes, versions: info, ms: Date.now() - start }
}

module.exports = {
  generateSearchIndex,
  extractPage,
  buildIndex,
  isReleaseAnnouncement,
  pageId,
  sitemapUrls,
  searchVersions,
  versionDirs
}
