'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const { extractPage, buildIndex, isReleaseAnnouncement, pageId, searchVersions, generateSearchIndex } = require('../gulp/helpers/search-index')
const { tokenize, shardOf, createSearch, distance, versionOf } = require('../antora-ui-camel/src/js/08-search')

const docsPage = ({ title, description = '', headings = [], eyebrow = 'Camel Components', version = '4.22.x (LTS)', keywords = '', generator = 'Antora 3.2.3' }) => `<!doctype html>
<html><head><title>${title} :: Apache Camel</title><meta name="description" content="${description}">
<meta name="generator" content="${generator}">${keywords ? `<meta name="keywords" content="${keywords}">` : ''}</head>
<body><div class="page-versions"><button class="version-menu-toggle">${version}</button></div>
<main><article class="doc"><div class="doc-eyebrow">${eyebrow}</div><h1 class="page">${title}</h1>
${headings.map(([h, id]) => `<h2 id="${id}"><a class="anchor" href="#${id}"></a>${h}</h2><p>text</p>`).join('\n')}
<aside class="toc"><h3>Contents</h3></aside>
</article></main></body></html>`

const blogPost = ({ title, categories, keywords = '', date = '2025-01-17', headings = [] }) => `<!doctype html>
<html><head><title>${title}</title><meta name="description" content="About ${title}"><meta name="keywords" content="${keywords}"></head>
<body><main><article class="post blog doc"><h1 id="post-title" class="post-title">${title}</h1>
<time datetime="${date}">January 17, 2025</time>
${categories.map(c => `<a href="/categories/${c}/">${c}</a>`).join(' ')}
${headings.map(([h, id]) => `<h1 id="${id}">${h}</h1><p>text</p>`).join('\n')}
<section class="post-related"><h3 class="post-related-heading">Related posts</h3></section>
</article></main></body></html>`

test('tokenize keeps compound names whole and splits them, and lowercases', () => {
  assert.deepEqual(tokenize('aws2-s3'), ['aws2-s3', 'aws2', 's3'])
  assert.deepEqual(tokenize('CamelContext'), ['camelcontext', 'camel', 'context'])
  assert.deepEqual(tokenize('the Split EIP', { parts: false }), ['split', 'eip'])
  assert.deepEqual(tokenize('Kamelets and routes'), ['kamelet', 'route'])
  assert.deepEqual(tokenize('class status'), ['class', 'status'])
})

test('shards are named by the first characters of a term', () => {
  assert.equal(shardOf('kafka'), 'ka')
  assert.equal(shardOf('camel jbang', 7), 'camel_j')
  assert.equal(shardOf('ca', 3), 'ca_')
})

test('distance counts two swapped letters as one edit', () => {
  assert.equal(distance('kafak', 'kafka', 2), 1)
  assert.equal(distance('agregate', 'aggregate', 2), 1)
  assert.equal(distance('kafka', 'kotlin', 1), 2)
})

test('release announcements are left out, What\'s New posts and articles are kept', () => {
  assert.equal(isReleaseAnnouncement('Apache Camel 4.22 (LTS) released', ['Releases', 'Camel']), true)
  assert.equal(isReleaseAnnouncement('Camel K 2.12.0', ['Releases', 'Camel K']), true)
  assert.equal(isReleaseAnnouncement('Apache Camel 4.22 What\'s New', ['Releases', 'Camel']), false)
  assert.equal(isReleaseAnnouncement('Camel 4 on Camel K', ['Releases', 'Camel K']), false)
  assert.equal(isReleaseAnnouncement('Kaoto release notes explained', ['Tooling']), false)
  // A release post that explains what is new is kept
  assert.equal(isReleaseAnnouncement('Kaoto v2.3 release', ['Releases', 'Tooling']), false)
  assert.equal(isReleaseAnnouncement('Hawtio v3 release and Camel CLI', ['Releases']), false)

  assert.equal(extractPage('/blog/2026/08/camel-4-22-released/', blogPost({ title: 'Apache Camel 4.22 released', categories: ['Releases'] })).skip, 'release announcement')
  assert.ok(extractPage('/blog/2026/08/camel422-whatsnew/', blogPost({ title: 'Apache Camel 4.22 What\'s New', categories: ['Releases'] })).page)
})

test('list pages, release notes and noindex pages are left out', () => {
  assert.ok(extractPage('/releases/release-4.22.0/', docsPage({ title: 'Release 4.22.0' })).skip)
  assert.ok(extractPage('/blog/page/2/', docsPage({ title: 'Blog' })).skip)
  assert.ok(extractPage('/categories/AI/', docsPage({ title: 'AI' })).skip)
  const noindex = docsPage({ title: 'Draft' }).replace('<head>', '<head><meta name="robots" content="noindex">')
  assert.equal(extractPage('/manual/draft.html', noindex).skip, 'noindex')
})

test('the docs of the minor sub-projects are left out, the projects page finds them by name', async () => {
  for (const url of ['/camel-k/next/index.html', '/camel-kafka-connector/next/reference/index.html', '/camel-karaf/4.9.x/components.html']) {
    assert.equal(extractPage(url, docsPage({ title: 'Some page' })).skip, 'minor sub-project', url)
  }
  const projects = extractPage('/projects/', docsPage({ title: 'Camel Projects' })).page
  const search = searchOver(buildIndex([...site(), projects]).files)
  for (const query of ['camel k', 'karaf', 'kafka connector']) {
    assert.equal((await search.search(query, { complete: true }))[0].url, '/projects/', query)
  }
})

test('a Quarkus extension or Spring Boot starter page is indexed by its own sections only', () => {
  const boilerplate = [['What\'s inside', 'extensions-kafka-whats-inside'], ['Maven coordinates', 'extensions-kafka-maven-coordinates']]
  const quarkus = '/camel-quarkus/next/reference/extensions/kafka.html'
  assert.equal(extractPage(quarkus, docsPage({ title: 'Kafka', headings: boilerplate })).skip, 'runtime page without docs of its own')
  const usage = ['Quarkus Kafka Dev Services', 'extensions-kafka-usage-quarkus-kafka-dev-services']
  assert.deepEqual(extractPage(quarkus, docsPage({ title: 'Kafka', headings: [...boilerplate, usage] })).page.headings, [usage])
  const starter = [['What\'s inside', '_whats_inside'], ['Maven coordinates', '_maven_coordinates'], ['Spring Boot Auto-Configuration', '_spring_boot_auto_configuration']]
  assert.ok(extractPage('/camel-spring-boot/next/starters/kafka-starter.html', docsPage({ title: 'Kafka', headings: starter })).skip)
  // A guide of the sub-project is indexed as a whole
  assert.equal(extractPage('/camel-quarkus/next/user-guide/native-mode.html', docsPage({ title: 'Native mode', headings: boilerplate })).page.headings.length, 2)
})

test('a docs page gives its title, description, headings, breadcrumb and catalog name', () => {
  const { page } = extractPage('/components/4.22.x/kafka-component.html', docsPage({
    title: 'Kafka',
    description: 'Send and receive messages to/from an Apache Kafka broker.',
    headings: [['URI format', '_uri_format'], ['Kafka Transaction', '_kafka_transaction']]
  }))
  assert.equal(page.title, 'Kafka')
  assert.equal(page.description, 'Send and receive messages to/from an Apache Kafka broker.')
  assert.deepEqual(page.headings, [['URI format', '_uri_format'], ['Kafka Transaction', '_kafka_transaction']])
  assert.equal(page.crumb, 'Camel Components · 4.22.x (LTS)')
  assert.deepEqual(page.catalog, { name: 'kafka', kind: 'Component' })
})

test('a blog post gives its date and keywords, without the related posts', () => {
  const { page } = extractPage('/blog/2025/01/langchain4j-bean-name/', blogPost({
    title: 'Resolving LangChain4j AI services by name',
    categories: ['AI'],
    keywords: 'apache camel,langchain4j,ai services',
    headings: [['Introduction', 'introduction']]
  }))
  assert.equal(page.crumb, 'Blog · 2025-01-17')
  assert.deepEqual(page.tags, ['langchain4j', 'ai services'])
  assert.deepEqual(page.headings, [['Introduction', 'introduction']])
  assert.equal(page.prior, 0.75)
})

function site () {
  const pages = [
    ['/components/4.22.x/kafka-component.html', { title: 'Kafka', description: 'Send and receive messages to/from an Apache Kafka broker.', headings: [['Kafka Transaction', '_kafka_transaction']] }],
    ['/components/4.22.x/eips/split-eip.html', { title: 'Split', description: 'Splits a single message into many sub-messages.' }],
    ['/components/4.22.x/eips/aggregate-eip.html', { title: 'Aggregate', description: 'Aggregates many messages into a single message.', headings: [['Aggregating after a split', '_after_split']] }],
    ['/manual/rest-dsl.html', { title: 'REST DSL', description: 'Define REST services with the REST DSL.', eyebrow: 'User manual', version: '' }],
    ['/manual/camel-4x-upgrade-guide-4_22.html', { title: 'Camel 4.x Upgrade Guide', headings: [['camel-kafka', '_camel_kafka'], ['Split EIP', '_split_eip']], eyebrow: 'User manual', version: '' }],
    ['/manual/error-handler.html', { title: 'Error Handler', description: 'Handle errors in routes.', eyebrow: 'User manual', version: '' }]
  ]
  return pages.map(([url, p]) => extractPage(url, docsPage(p)).page)
}

function searchOver (files) {
  return createSearch(async (path) => {
    if (!files.has(path)) throw new Error(`no ${path}`)
    return JSON.parse(files.get(path))
  })
}

test('the index is the same for the same pages, whatever their order', () => {
  const a = buildIndex(site()).files
  const b = buildIndex(site().reverse()).files
  assert.deepEqual([...a.keys()].sort(), [...b.keys()].sort())
  for (const [name, content] of a) assert.equal(b.get(name), content, name)
})

test('page ids are stable and two pages cannot share one', () => {
  assert.equal(pageId('/components/4.22.x/kafka-component.html'), pageId('/components/4.22.x/kafka-component.html'))
  assert.match(pageId('/components/4.22.x/kafka-component.html'), /^[0-9a-z]{6,12}$/)
  const pages = site()
  pages[1].url = pages[0].url
  assert.throws(() => buildIndex(pages), /same id/)
})

test('a catalog name finds its page first, above an upgrade guide heading', async () => {
  const search = searchOver(buildIndex(site()).files)
  for (const [query, url] of [['kafka', '/components/4.22.x/kafka-component.html'], ['split', '/components/4.22.x/eips/split-eip.html']]) {
    const results = await search.search(query, { complete: true })
    assert.equal(results[0].url, url, query)
  }
})

test('a phrase, a typo and a word being typed find their page', async () => {
  const search = searchOver(buildIndex(site()).files)
  assert.equal((await search.search('rest dsl', { complete: true }))[0].url, '/manual/rest-dsl.html')
  assert.equal((await search.search('agregate', { complete: true }))[0].url, '/components/4.22.x/eips/aggregate-eip.html')
  assert.equal((await search.search('kafak', { complete: true }))[0].url, '/components/4.22.x/kafka-component.html')
  assert.equal((await search.search('aggr'))[0].url, '/components/4.22.x/eips/aggregate-eip.html')
  assert.deepEqual(await search.search('zzzz', { complete: true }), [])
})

test('a match in a heading links to its section', async () => {
  const search = searchOver(buildIndex(site()).files)
  const results = await search.search('transaction', { complete: true })
  assert.equal(results[0].url, '/components/4.22.x/kafka-component.html#_kafka_transaction')
  assert.equal(results[0].heading, 'Kafka Transaction')
})

test('an alias beats a catalog name, and an exact title beats a match in other titles', async () => {
  const manual = { eyebrow: 'User manual', version: '' }
  const pages = [
    ['/manual/variables.html', { title: 'Variables', keywords: 'variables, variable', description: 'How to use variables.', ...manual }],
    ['/components/4.22.x/languages/variable-language.html', { title: 'Variable', description: 'Gets the value of a variable.' }],
    ['/components/4.22.x/eips/setVariable-eip.html', { title: 'Set Variable', description: 'Sets a variable.' }],
    ['/manual/routes.html', { title: 'Routes', description: 'What a route is.', ...manual }],
    ['/manual/route-policy.html', { title: 'RoutePolicy', description: 'Routes and their policy: start and stop routes.', ...manual }],
    ['/manual/route-reload.html', { title: 'Route Reload', description: 'Reload routes, live routes.', ...manual }]
  ].map(([url, p]) => extractPage(url, docsPage(p)).page)
  const search = searchOver(buildIndex(pages).files)
  assert.equal((await search.search('variables', { complete: true }))[0].url, '/manual/variables.html')
  const results = await search.search('variable', { complete: true })
  assert.deepEqual(results.slice(0, 2).map(r => r.url), ['/manual/variables.html', '/components/4.22.x/languages/variable-language.html'])
  assert.equal((await search.search('routes', { complete: true }))[0].url, '/manual/routes.html')
})

test('a title shared by two pages names the one that counts most, and only the keywords of a docs page are aliases', () => {
  const pages = [
    extractPage('/manual/camel-jbang-tui.html', docsPage({ title: 'Camel TUI' })).page,
    extractPage('/manual/jbang-commands/camel-jbang-tui.html', docsPage({ title: 'camel tui' })).page,
    extractPage('/manual/spring.html', docsPage({ title: 'Spring' })).page,
    extractPage('/components/4.22.x/spring-summary.html', docsPage({ title: 'Spring' })).page
  ]
  const { keywords } = JSON.parse(buildIndex(pages).files.get('meta.json'))
  assert.deepEqual(keywords.filter(k => k[0] === 'camel tui'), [['camel tui', pageId('/manual/camel-jbang-tui.html'), 0.5]])
  assert.deepEqual(keywords.filter(k => k[0] === 'spring'), [])
  const home = extractPage('/', docsPage({ title: 'Home', keywords: 'kafka, spring boot', generator: 'Hugo 0.169.0' })).page
  assert.deepEqual(home.aliases, [])
  assert.deepEqual(extractPage('/manual/variables.html', docsPage({ title: 'Variables', keywords: 'variables, exchange variables' })).page.aliases,
    ['variables', 'exchange variables', 'variable'])
})

test('names keep stop words, one-letter words and plurals', async () => {
  const pages = [
    ['/components/4.22.x/eips/to-eip.html', { title: 'To', description: 'Sends the message to an endpoint.' }],
    ['/components/4.22.x/eips/from-eip.html', { title: 'From', description: 'Consumes messages from an endpoint.' }],
    ['/components/4.22.x/eips/setHeader-eip.html', { title: 'Set Header', description: 'Sets a header.' }],
    ['/components/4.22.x/eips/setHeaders-eip.html', { title: 'Set Headers', description: 'Sets many headers.' }],
    ['/manual/camel-jbang.html', { title: 'Camel CLI', description: 'The camel command.', eyebrow: 'User manual', version: '' }],
    ['/projects/', { title: 'Camel Projects', description: 'The Camel sub-projects.', generator: 'Hugo 0.169.0' }]
  ].map(([url, p]) => extractPage(url, docsPage(p)).page)
  const search = searchOver(buildIndex(pages).files)
  const first = async (query) => (await search.search(query, { complete: true }))[0]?.url
  assert.equal(await first('to'), '/components/4.22.x/eips/to-eip.html')
  assert.equal(await first('from'), '/components/4.22.x/eips/from-eip.html')
  assert.equal(await first('setHeaders'), '/components/4.22.x/eips/setHeaders-eip.html')
  assert.equal(await first('setHeader'), '/components/4.22.x/eips/setHeader-eip.html')
  assert.equal(await first('camel k'), '/projects/')
  // "camel k" is not the name "camel"
  const camel = await search.search('camel', { complete: true })
  assert.ok(camel.every(r => r.score < 1000), JSON.stringify(camel))
})

test('a word that is a property of plain objects is searched like any other', async () => {
  assert.deepEqual(tokenize('the constructor of a bean'), ['constructor', 'bean'])
  const pages = [extractPage('/manual/bean-binding.html', docsPage({ title: 'Bean Binding', description: 'Calls the constructor of a bean.' })).page]
  const search = searchOver(buildIndex(pages).files)
  assert.equal((await search.search('constructor', { complete: true }))[0].url, '/manual/bean-binding.html')
  assert.deepEqual(await search.search('hasOwnProperty', { complete: true }), [])
})

test('a search without its index fails, rather than finding nothing', async () => {
  const search = createSearch(async () => { throw new Error('404') })
  await assert.rejects(search.search('kafka', { complete: true }), /not available/)
})

test('a Quarkus extension page does not score on its title and description', async () => {
  const usage = [['Quarkus Kafka Dev Services', 'extensions-kafka-usage-quarkus-kafka-dev-services']]
  const quarkus = extractPage('/camel-quarkus/next/reference/extensions/kafka.html', docsPage({ title: 'Kafka', description: 'Kafka for Quarkus.', headings: usage })).page
  const search = searchOver(buildIndex([quarkus, ...site()]).files)
  const kafka = await search.search('kafka', { complete: true })
  assert.equal(kafka[0].url, '/components/4.22.x/kafka-component.html')
  const quarkusResult = kafka.find(r => r.url.startsWith('/camel-quarkus/'))
  assert.equal(quarkusResult.heading, 'Quarkus Kafka Dev Services')
})

test('a result carries the title, breadcrumb and description to show', async () => {
  const search = searchOver(buildIndex(site()).files)
  const [kafka] = await search.search('kafka', { complete: true })
  assert.equal(kafka.title, 'Kafka')
  assert.equal(kafka.crumb, 'Component · Camel Components · 4.22.x (LTS)')
  assert.equal(kafka.description, 'Send and receive messages to/from an Apache Kafka broker.')
})

// The supported LTS lines, as currentVersions gives them
const current = { lts: [{ minor: '4.22', eol: '2027-08-31' }, { minor: '4.18', eol: '2027-02-16' }] }

test('the search offers next, the newest docs version and the supported LTS lines', () => {
  const versions = searchVersions(['4.22', '4.18', '4.14'], true, current, '2026-12-13')
  assert.equal(versions.default, '4.22.x')
  assert.deepEqual(versions.lines, [
    { line: 'next', label: 'next' },
    { line: '4.22.x', label: '4.22.x (LTS)' },
    { line: '4.18.x', label: '4.18.x (LTS)' }
  ])
})

test('a line leaves the picker at its end of life, the newest docs version stays', () => {
  const lines = (today) => searchVersions(['4.22', '4.18'], true, current, today).lines.map(l => l.line)
  assert.deepEqual(lines('2027-02-16'), ['next', '4.22.x', '4.18.x'])
  assert.deepEqual(lines('2027-02-17'), ['next', '4.22.x'])
  assert.deepEqual(lines('2028-01-01'), ['next', '4.22.x'])
  assert.deepEqual(searchVersions([], false, current, '2026-12-13').lines, [])
})

test('the search defaults to the docs version of the page, and to the newest elsewhere', () => {
  const info = {
    default: '4.22.x',
    versions: [{ line: 'next' }, { line: '4.22.x' }, { line: '4.18.x' }],
    pages: { 'components/4.18.x': '4.18.x', 'components/next': 'next', 'camel-quarkus/3.33.x': '4.18.x', 'components/4.22.x': '4.22.x' }
  }
  assert.equal(versionOf('/components/4.18.x/kafka-component.html', info), '4.18.x')
  assert.equal(versionOf('/components/next/eips/split-eip.html', info), 'next')
  assert.equal(versionOf('/camel-quarkus/3.33.x/reference/extensions/kafka.html', info), '4.18.x')
  assert.equal(versionOf('/components/4.22.x/kafka-component.html', info), '4.22.x')
  // A version that is no longer offered, a sub-project, a website page
  assert.equal(versionOf('/components/4.14.x/kafka-component.html', info), '4.22.x')
  assert.equal(versionOf('/camel-k/next/index.html', info), '4.22.x')
  assert.equal(versionOf('/manual/rest-dsl.html', info), '4.22.x')
  assert.equal(versionOf('/', info), '4.22.x')
})

test('the shared index and a version index are searched together', async () => {
  const pages = site()
  const old = [
    ['/components/4.18.x/kafka-component.html', { title: 'Kafka', description: 'Send and receive messages to/from an Apache Kafka broker.', version: '4.18.x (LTS)' }],
    ['/components/4.18.x/eips/split-eip.html', { title: 'Split', description: 'Splits a single message into many sub-messages.', version: '4.18.x (LTS)' }]
  ].map(([url, p]) => extractPage(url, docsPage(p)).page)
  const versioned = (p) => p.url.startsWith('/components/')
  const shared = pages.filter(p => !versioned(p))
  const files = new Map()
  for (const [name, content] of buildIndex(pages, { emit: p => !versioned(p) }).files) files.set('shared/' + name, content)
  for (const [name, content] of buildIndex([...shared, ...old], { emit: versioned }).files) files.set('v/4.18.x/' + name, content)
  assert.ok(![...files.keys()].some(n => n.startsWith('shared/') && n.endsWith('.json') && files.get(n).includes('/components/')))

  const search = searchOver(files)
  const indexes = ['shared/', 'v/4.18.x/']
  const [kafka] = await search.search('kafka', { complete: true, indexes })
  assert.equal(kafka.url, '/components/4.18.x/kafka-component.html')
  assert.equal(kafka.crumb, 'Component · Camel Components · 4.18.x (LTS)')
  // A word found in both indexes merges their pages: the EIP of 4.18.x and the guide of the manual
  const split = await search.search('split', { complete: true, indexes })
  assert.deepEqual(split.map(r => r.url), ['/components/4.18.x/eips/split-eip.html', '/manual/camel-4x-upgrade-guide-4_22.html#_split_eip'])
  const [rest] = await search.search('rest dsl', { complete: true, indexes })
  assert.equal(rest.url, '/manual/rest-dsl.html')
  // Not available when one of the indexes is missing
  await assert.rejects(search.search('kafka', { complete: true, indexes: ['shared/', 'v/4.14.x/'] }), /not available/)
})

test('the build writes an index per supported version and the versions file', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'search-index-'))
  const write = (url, html) => {
    fs.mkdirSync(path.dirname(path.join(dir, url)), { recursive: true })
    fs.writeFileSync(path.join(dir, url), html)
  }
  const kafka = (version, label) => write(`/components/${version}/kafka-component.html`,
    docsPage({ title: 'Kafka', description: `Kafka in ${version}.`, version: label }))
  kafka('4.22.x', '4.22.x (LTS)')
  kafka('4.18.x', '4.18.x (LTS)')
  kafka('4.14.x', '4.14.x (LTS)')
  kafka('next', 'Next (Pre-release)')
  for (const [v, label] of [['4.22.x', '4.22.x (LTS)'], ['4.18.x', '4.18.x (LTS)'], ['4.14.x', '4.14.x (LTS)'], ['next', 'Next (Pre-release)']]) {
    write(`/components/${v}/index.html`, docsPage({ title: 'Components', version: label }))
  }
  // Camel Quarkus 3.33.x goes with Camel 4.18.x: its extension pages link there
  const usage = [['Kafka usage', 'extensions-kafka-usage']]
  write('/camel-quarkus/3.33.x/reference/extensions/kafka.html',
    docsPage({ title: 'Kafka', headings: usage, version: '3.33.x' }).replace('</article>', '<a href="../../../../components/4.18.x/kafka-component.html">Kafka</a></article>'))
  write('/manual/rest-dsl.html', docsPage({ title: 'REST DSL', eyebrow: 'User manual', version: '' }))
  write('/sitemap-components.xml', '<urlset><url><loc>https://camel.apache.org/components/4.22.x/kafka-component.html</loc></url></urlset>')
  write('/sitemap-manual.xml', '<urlset><url><loc>https://camel.apache.org/manual/rest-dsl.html</loc></url></urlset>')

  const { versions } = generateSearchIndex(dir, () => {}, { today: '2026-12-13', current })
  const out = path.join(dir, 'search')
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'versions.json'), 'utf8')), versions)
  assert.equal(versions.default, '4.22.x')
  // 4.14 is not one of the supported LTS lines
  assert.deepEqual(versions.versions, [
    { line: 'next', label: 'Next (Pre-release)', indexes: ['shared/', 'v/next/'] },
    { line: '4.22.x', label: '4.22.x (LTS)', indexes: [''] },
    { line: '4.18.x', label: '4.18.x (LTS)', indexes: ['shared/', 'v/4.18.x/'] }
  ])
  assert.equal(versions.pages['camel-quarkus/3.33.x'], '4.18.x')
  assert.equal(versions.pages['components/4.14.x'], undefined)
  assert.ok(!fs.existsSync(path.join(out, 'v', '4.14.x')))

  const search = createSearch(async (p) => JSON.parse(fs.readFileSync(path.join(out, p), 'utf8')))
  const urls = async (query, line) => (await search.search(query, {
    complete: true,
    indexes: versions.versions.find(v => v.line === line).indexes
  })).map(r => r.url)
  assert.deepEqual(await urls('kafka', '4.22.x'), ['/components/4.22.x/kafka-component.html'])
  assert.deepEqual(await urls('kafka', '4.18.x'), ['/components/4.18.x/kafka-component.html', '/camel-quarkus/3.33.x/reference/extensions/kafka.html#extensions-kafka-usage'])
  assert.deepEqual(await urls('kafka', 'next'), ['/components/next/kafka-component.html'])
  assert.deepEqual(await urls('rest', '4.18.x'), ['/manual/rest-dsl.html'])
  fs.rmSync(dir, { recursive: true, force: true })
})
