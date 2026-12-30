'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const { convertPage } = require('../gulp/helpers/convert-page')
const { createTurndownService } = require('../gulp/helpers/turndown-config')

function page (body) {
  return '<!DOCTYPE html><html><head><title>t</title></head><body><nav class="nav">menu</nav>' +
    `<main class="article"><article class="doc">\n${body}\n</article></main></body></html>`
}

const LATER_SECTION = `<div class="sect2">
<h3 id="_later"><a class="anchor" href="#_later"></a>Later section</h3>
<div class="paragraph">
<p>Still prose.</p>
</div>
</div>`

test('a well-formed page converts its article, dropping anchors and rewriting .html links', () => {
  const html = page(`<div class="doc-eyebrow">User manual</div>
<h2 id="_intro"><a class="anchor" href="#_intro"></a>Intro</h2>
<div class="paragraph">
<p>Use <code>camel run</code>, see <a href="other.html">Other</a>.</p>
</div>`)

  assert.deepEqual(convertPage(html, createTurndownService()), {
    markdown: '## Intro\n\nUse `camel run`, see [Other](other.md).',
    repaired: false,
  })
})

test('links to pages of this site become .md, also with a section, and links to other sites stay', () => {
  const html = page(`<div class="paragraph">
<p><a href="../eips/split.html#_options">Split</a>, <a href="https://camel.apache.org/manual/faq.html#_a">FAQ</a>,
<a href="https://docs.oracle.com/javase/api/Map.html">Map</a>, <a href="//example.com/a.html">A</a>,
<a href="http://example.com/b.html#c">B</a></p>
</div>`)

  assert.equal(convertPage(html, createTurndownService()).markdown,
    '[Split](../eips/split.md#_options), [FAQ](https://camel.apache.org/manual/faq.md#_a), ' +
    '[Map](https://docs.oracle.com/javase/api/Map.html), [A](//example.com/a.html), [B](http://example.com/b.html#c)')
})

test('a page without main content yields no Markdown', () => {
  const html = '<!DOCTYPE html><html><head><title>t</title></head><body><p>verification</p></body></html>'

  assert.deepEqual(convertPage(html, createTurndownService()), { markdown: null, repaired: false })
})

// NOTE the fixtures below are what Asciidoctor emits for real Camel docs (security-model.adoc,
// camel-jbang-mcp.adoc). Browsers repair the mis-nesting, but node-html-parser drops the unmatched
// close tag and, at end of input, unwraps every unclosed ancestor including article.doc, so the
// page used to be skipped and its .md mirror 404ed. Asserting that the page merely converts is not
// enough: keeping the unclosed element open instead (parseNoneClosedTags) retains article.doc but
// nests everything after the glitch inside <code>, which Turndown flattens into one inline code
// span. The later heading and paragraph must survive as their own Markdown lines.
test('a wildcard read as bold inside backticks keeps the page and the sections after it', () => {
  const html = page(`<div class="paragraph">
<p>A candidate located in a <code>core/camel-<strong></code> module is judged against these
invariants first. If the engine upheld the invariant *and</strong> nothing else.</p>
</div>
${LATER_SECTION}`)

  const { markdown } = convertPage(html, createTurndownService())

  assert.notEqual(markdown, null)
  assert.match(markdown, /module is judged against these/)
  assert.match(markdown, /^### Later section$/m)
  assert.match(markdown, /^Still prose\.$/m)
})

test('an unterminated code span inside emphasis keeps the list items after it', () => {
  const html = page(`<div class="ulist">
<ul>
<li>
<p><em>"Validate this endpoint: <code>kafka:myTopic?brkers=localhost:9092\`"</em> - detects the typo and suggests \`brokers</code></p>
</li>
<li>
<p><em>"Validate this YAML route"</em> - checks against the YAML DSL JSON schema</p>
</li>
</ul>
</div>
${LATER_SECTION}`)

  const { markdown } = convertPage(html, createTurndownService())

  assert.notEqual(markdown, null)
  assert.match(markdown, /^-\s+_"Validate this YAML route"_ - checks against the YAML DSL JSON schema$/m)
  assert.match(markdown, /^### Later section$/m)
})

// NOTE the repair hides the defect from readers of the .md mirror, but the rendered HTML is still
// invalid and the fix belongs in the upstream .adoc source. Flagging the page is what lets the build
// log name it.
test('a page that needed repair is flagged so its source can be fixed upstream', () => {
  const html = page(`<div class="paragraph">
<p>A <code>core/camel-<strong></code> module</strong> x</p>
</div>`)

  assert.equal(convertPage(html, createTurndownService()).repaired, true)
})

// Hugo renders website pages as <page>/index.html with the content in article.doc (the "static"
// layouts), and list pages (home, download, community) with only a <main>. Only the former have a
// Markdown mirror, so their embedded table of contents must not leak into the Markdown either.
test('a Hugo content page converts its article without the embedded table of contents', () => {
  const html = `<!DOCTYPE html><html><head><title>t</title></head><body><main>
<article class="static doc community"><h1>Team</h1>
<aside class="toc embedded" aria-label="Table of contents"><div class="toc-menu"><h3 id="toc-heading">Contents</h3>
<nav id="TableOfContents"><ul><li><a href="#committers">Committers</a></li></ul></nav></div></aside>
<p>This page lists who we are.</p>
<h2 id="committers">Committers</h2></article>
<aside class="toc sidebar"><div class="toc-menu"></div></aside></main></body></html>`

  assert.deepEqual(convertPage(html, createTurndownService(), { articleOnly: true }), {
    markdown: '# Team\n\nThis page lists who we are.\n\n## Committers',
    repaired: false,
  })
})

test('a page with only a main is converted by default but skipped when an article is required', () => {
  const html = '<!DOCTYPE html><html><head><title>t</title></head><body><main><h1>Downloads</h1><p>Cards.</p></main></body></html>'

  assert.equal(convertPage(html, createTurndownService()).markdown, '# Downloads\n\nCards.')
  assert.deepEqual(convertPage(html, createTurndownService(), { articleOnly: true }), { markdown: null, repaired: false })
})
// Fixture after layouts/blog/post.html: the rail holds date, authors, share links, TOC and
// previous/next, the content starts with the featured image and ends with the related posts.
test('a blog post keeps its title, byline, lead and body and drops the page chrome', () => {
  const html = `<!DOCTYPE html><html><head><title>t</title></head><body><main role="main blog">
<article class="post blog doc" aria-labelledby="post-title">
<a class="post-back" href="/blog/">&larr; All posts</a>
<div class="post-hero"><div class="post-tags"><a class="tag-chip" href="/categories/ai/">AI</a><a class="tag-chip" href="/categories/tooling/">Tooling</a></div>
<h1 id="post-title" class="post-title">A post</h1><p class="detail-lead">The lead.</p></div>
<div class="post-layout"><aside class="post-rail" aria-label="Post details">
<div class="post-authors"><div class="post-author"><img class="post-avatar" src="a.png" alt=""><div class="post-author-name">Ada Lovelace</div></div>
<div class="post-author"><div class="post-author-name">Grace Hopper</div></div>
<time class="post-date" datetime="2026-09-15">September 15, 2026</time></div>
<div class="post-share"><a class="post-share-link" href="https://twitter.com/">X</a></div>
<div class="post-toc toc"><ul><li><a href="#setup">Setup</a></li></ul></div>
<div class="post-adjacent"><a href="/blog/2026/09/other/">&larr; Previous</a></div></aside>
<div class="post-content"><img class="featured" alt="Blog post featured image" src="featured.jpg">
<p>Body text.</p><h2 id="setup">Setup</h2><iframe src="https://www.youtube-nocookie.com/embed/x1" allowfullscreen title="YouTube Video"></iframe>
<section class="post-related"><h3>Related posts</h3><a class="card" href="/blog/2026/09/other/">Other</a></section></div></div>
</article></main></body></html>`

  assert.deepEqual(convertPage(html, createTurndownService()), {
    markdown: '# A post\n\nPublished 2026-09-15 by Ada Lovelace, Grace Hopper in AI, Tooling\n\nThe lead.\n\n' +
      'Body text.\n\n## Setup\n\n[YouTube Video](https://www.youtube-nocookie.com/embed/x1)',
    repaired: false,
  })
})

test('a blog post without the rail details still converts', () => {
  const html = '<!DOCTYPE html><html><head><title>t</title></head><body><main><article class="post blog doc">' +
    '<h1 class="post-title">Bare</h1><div class="post-content"><p>Body.</p></div></article></main></body></html>'

  assert.equal(convertPage(html, createTurndownService()).markdown, '# Bare\n\nBody.')
})

test('a video that replaced an animated GIF becomes a link labelled with its aria-label', () => {
  const html = '<!DOCTYPE html><html><head><title>t</title></head><body><main><article class="post blog doc">' +
    '<h1 class="post-title">Clip</h1><div class="post-content"><p>Watch:</p>' +
    '<video src="append-step.mp4" aria-label="Append step" poster="append-step.poster.jpg" width="800" height="450"' +
    ' preload="none" muted loop playsinline controls data-autoplay></video>' +
    '<video src="no-label.mp4" preload="none" muted loop playsinline controls data-autoplay></video></div></article></main></body></html>'

  assert.equal(convertPage(html, createTurndownService()).markdown,
    '# Clip\n\nWatch:\n\n[Append step](append-step.mp4)[Video](no-label.mp4)')
})

const { rewriteDirectoryLinks } = require('../gulp/helpers/convert-page')

test('directory links to pages that have a Markdown mirror get index.md appended', () => {
  const mirrors = new Set(['/camel-dna/index.md', '/blog/2026/07/some-post/index.md', '/trust/index.md'])
  const markdown = 'See [Camel DNA](../camel-dna/), [a post](/blog/2026/07/some-post/#section), ' +
    '[Why Camel](https://camel.apache.org/trust/), [downloads](../download/), ' +
    '[docs](../manual/getting-started.md), [external](https://kaoto.io/) and ![img](../img/x.png).'

  assert.equal(rewriteDirectoryLinks(markdown, '/what-is-apache-camel/index.md', p => mirrors.has(p)),
    'See [Camel DNA](../camel-dna/index.md), [a post](/blog/2026/07/some-post/index.md#section), ' +
    '[Why Camel](https://camel.apache.org/trust/index.md), [downloads](../download/), ' +
    '[docs](../manual/getting-started.md), [external](https://kaoto.io/) and ![img](../img/x.png).')
})

test('directory links resolve relative to the page that carries them', () => {
  const mirrors = new Set(['/blog/2026/07/other/index.md'])

  assert.equal(rewriteDirectoryLinks('[other](../other/)', '/blog/2026/07/this/index.md', p => mirrors.has(p)),
    '[other](../other/index.md)')
  assert.equal(rewriteDirectoryLinks('[other](../other/)', '/blog/2026/08/this/index.md', p => mirrors.has(p)),
    '[other](../other/)')
})

test('the name of a tab stands above its content', () => {
  const html = page(`<div id="_tabs_1" class="openblock tabs is-sync is-loading">
<div class="content">
<div class="ulist tablist">
<ul>
<li id="_tabs_1_maven" class="tab">
<p>Maven</p>
</li>
<li id="_tabs_1_camel_cli" class="tab">
<p>Camel CLI</p>
</li>
</ul>
</div>
<div id="_tabs_1_maven--panel" class="tabpanel" aria-labelledby="_tabs_1_maven">
<div class="paragraph">
<p>Add it.</p>
</div>
</div>
<div id="_tabs_1_camel_cli--panel" class="tabpanel" aria-labelledby="_tabs_1_camel_cli">
<div class="paragraph">
<p>Nothing to add.</p>
</div>
</div>
</div>
</div>`)

  assert.equal(convertPage(html, createTurndownService()).markdown,
    '**Maven**\n\nAdd it.\n\n**Camel CLI**\n\nNothing to add.')
})

test('a table with a heading in each row becomes a list, another table stays a table', () => {
  const facts = page(`<table class="tableblock component-facts"><colgroup><col><col></colgroup>
<tbody>
<tr>
<th class="tableblock"><p class="tableblock">Status</p></th>
<td class="tableblock"><p class="tableblock">Stable, since Camel 2.13</p></td>
</tr>
<tr>
<th class="tableblock"><p class="tableblock">Health checks</p></th>
<td class="tableblock"><p class="tableblock"><a href="health-check.html">Supported</a></p></td>
</tr>
</tbody>
</table>`)
  assert.match(convertPage(facts, createTurndownService()).markdown,
    /^- +\*\*Status\*\*: Stable, since Camel 2\.13\n- +\*\*Health checks\*\*: \[Supported\]\(health-check\.md\)$/)

  const options = page(`<table class="tableblock">
<thead><tr><th class="tableblock">Name</th><th class="tableblock">Default</th></tr></thead>
<tbody><tr><td class="tableblock"><p class="tableblock">delay</p></td><td class="tableblock"><p class="tableblock">500</p></td></tr></tbody>
</table>`)
  assert.match(convertPage(options, createTurndownService()).markdown, /\| Name \| Default \|/)
})

test('a code block without a language stays code', () => {
  const html = page('<p>Syntax:</p><div class="listingblock"><div class="content"><pre>kafka:topic[?options]\n  my_queue_name</pre></div></div>')
  assert.equal(convertPage(html, createTurndownService()).markdown,
    'Syntax:\n\n```\nkafka:topic[?options]\n  my_queue_name\n```')
})

test('a line break in a cell does not end the table', () => {
  const html = page(`<table class="tableblock">
<thead><tr><th class="tableblock">Component</th><th class="tableblock">Status</th></tr></thead>
<tbody><tr><td class="tableblock"><p class="tableblock">Kafka<br>
<code>camel-kafka</code></p></td><td class="tableblock"><p class="tableblock">Stable</p></td></tr></tbody>
</table>`)
  assert.match(convertPage(html, createTurndownService()).markdown, /^\| Kafka `camel-kafka` \| Stable \|$/m)
})

test('the category badges become words', () => {
  const badge = (id, name) => `<a href="index.html?category=${id}" class="component-category">${name}</a>`
  const markdown = convertPage(page(`<table class="tableblock">
<tbody><tr><th class="tableblock"><p class="tableblock">Category</p></th>
<td class="tableblock"><p class="tableblock">${badge('cloud', 'Cloud')} ${badge('file', 'File')}</p></td></tr></tbody>
</table>
<table class="tableblock">
<thead><tr><th class="tableblock">Component</th><th class="tableblock">Description</th></tr></thead>
<tbody><tr><td class="tableblock"><p class="tableblock">AWS S3</p></td>
<td class="tableblock"><p class="tableblock">Store objects.<br>
${badge('cloud', 'Cloud')} ${badge('file', 'File')}</p></td></tr></tbody>
</table>`), createTurndownService()).markdown
  assert.match(markdown, /\*\*Category\*\*: Cloud, File$/m)
  assert.match(markdown, /\| AWS S3 \| Store objects\. \(Cloud, File\) \|/)
})
