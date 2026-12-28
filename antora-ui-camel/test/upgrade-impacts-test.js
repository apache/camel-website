'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const Handlebars = require('handlebars')
const { JSDOM } = require('jsdom')

const upgradeImpacts = require('../src/helpers/upgrade_impacts')

const SRC = path.join(__dirname, '..', 'src')
const PARTIAL = Handlebars.compile(fs.readFileSync(path.join(SRC, 'partials', 'upgrade-impacts.hbs'), 'utf8'))
const SCRIPT = fs.readFileSync(path.join(SRC, 'js', '14-upgrade-impacts.js'), 'utf8')

const paragraph = (html) => `<div class="paragraph">\n<p>${html}</p>\n</div>\n`
const badge = (impact) => (impact ? paragraph(`<span class="upgrade-impact-${impact}">x</span>`) : '')
const id = (title) => title.toLowerCase().replace(/\W+/g, '-')
const entry = (title, impact, text = 'Text.', below = '', level = 2) =>
  `<div class="sect${level}">\n<h${level + 1} id="${id(title)}">${title}</h${level + 1}>\n${badge(impact)}${paragraph(text)}${below}</div>\n`
const nested = (title, impact, text) => entry(title, impact, text, '', 3)
const part = (title, entries) =>
  `<div class="sect1">\n<h2 id="${id(title)}">${title}</h2>\n<div class="sectionbody">\n${entries}</div>\n</div>\n`

const INTRO = `<div id="preamble">${paragraph('About this guide.')}</div>\n`
const GUIDE = INTRO +
  part('Upgrading 4.1 to 4.2',
    entry('camel-kafka - option removed', 'breaking') +
    entry('camel-kafka - new default', 'behavior') +
    entry('camel-jms - header renamed', 'breaking', 'As in the <code>kafka</code> component.') +
    entry('Jackson 3', '', 'About the theme.',
      nested('camel-avro', 'behavior') + nested('camel-kafka', 'breaking', 'The mapper is replaced.')) +
    entry('camel-ftp - no badge yet', '') +
    Array.from({ length: 6 }, (_, i) => entry(`Library ${i}`, 'info')).join('')) +
  part('Upgrading 4.2.0 to 4.2.1', entry('camel-sql - deprecated', 'deprecation'))

function render (contents = GUIDE) {
  const counts = upgradeImpacts(contents)
  const ids = [...contents.matchAll(/<h[23] id="([^"]+)/g)].map(([, it]) => it)
  const toc = `<div class="toc-menu"><ul>${ids.map((it) => `<li><a href="#${it}">${it}</a></li>`).join('')}</ul></div>`
  const dom = new JSDOM(`<article class="doc">${counts.before}${PARTIAL(counts)}${counts.after}</article><aside class="toc">${toc}</aside>`,
    { runScripts: 'outside-only', url: 'https://camel.apache.org/manual/guide.html' })
  const { window } = dom
  const { document } = window
  window.Element.prototype.scrollIntoView = () => {}
  window.eval(SCRIPT)
  const input = document.querySelector('.upgrade-impacts-filter')
  const kept = (selector) => [...document.querySelectorAll(selector)].filter((el) => !el.closest('.is-filtered-out'))
  return {
    window,
    input,
    type (text) {
      input.value = text
      input.dispatchEvent(new window.Event('input'))
    },
    click: (impact) => document.querySelector(`button[data-impact="${impact}"]`).click(),
    more: document.querySelector('.upgrade-impacts-more'),
    counts: () => [...document.querySelectorAll('.upgrade-impacts-counts li')].map((el) => el.textContent),
    status: () => document.querySelector('.upgrade-impacts-status').textContent,
    headings: () => kept('.sect2 > h3, .sect3 > h4').map((el) => el.textContent),
    toc: () => kept('.toc-menu li').map((el) => el.textContent),
    parents: () => kept('.is-filtered-parent.sect2 > h3').map((el) => el.textContent),
  }
}

test('counts the entries per impact, also the ones below a theme', () => {
  const { total, impacts, before, after } = upgradeImpacts(Buffer.from(GUIDE))
  assert.equal(total, 12)
  assert.deepEqual(impacts.map(({ count, label }) => `${count} ${label}`),
    ['3 Breaking', '2 Behavior change', '1 Deprecation', '6 Good to know'])
  assert.equal(before, INTRO, 'the counts go after the introduction')
  assert.equal(before + after, GUIDE, 'nothing of the page is lost')
})

test('leaves out an impact without entries, and pages without impacts', () => {
  assert.deepEqual(upgradeImpacts(part('A', entry('B', 'info'))).impacts.map(({ impact }) => impact), ['info'])
  assert.equal(upgradeImpacts(INTRO + part('A', entry('B', ''))), undefined)
  // The overview explains the badges in a list, those are not entries
  assert.equal(upgradeImpacts('<ul><li><p><span class="upgrade-impact-info">Good to know</span>: nothing.</p></li></ul>'), undefined)
  assert.equal(upgradeImpacts(undefined), undefined)
})

test('the page has the counts as text without the script', () => {
  const text = PARTIAL(upgradeImpacts(GUIDE)).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
  assert.equal(text, '12 entries in this guide: 3 Breaking 2 Behavior change 1 Deprecation 6 Good to know')
})

test('words show the entries that have them in the heading, and the counts follow', () => {
  const guide = render()
  guide.type('Kafka')
  assert.deepEqual(guide.headings(),
    ['camel-kafka - option removed', 'camel-kafka - new default', 'Jackson 3', 'camel-kafka'])
  assert.deepEqual(guide.counts(), ['2 Breaking', '1 Behavior change', '0 Deprecation', '0 Good to know'])
  assert.equal(guide.status(), 'Showing 3 of 13 entries:')
  assert.deepEqual(guide.parents(), ['Jackson 3'], 'the theme is only there for the entry below it')
  assert.deepEqual(guide.toc(),
    ['upgrading-4-1-to-4-2', 'camel-kafka-option-removed', 'camel-kafka-new-default', 'jackson-3'])
})

test('the entries that only have the words in the text are one click away', () => {
  const guide = render()
  guide.type('kafka')
  assert.equal(guide.more.hidden, false)
  assert.equal(guide.more.textContent, '1 more mentions it in the text')
  guide.more.click()
  assert.ok(guide.headings().includes('camel-jms - header renamed'))
  assert.deepEqual(guide.counts().slice(0, 2), ['3 Breaking', '1 Behavior change'])
  guide.more.click()
  assert.equal(guide.headings().includes('camel-jms - header renamed'), false)
})

test('words of a theme find the entries below it', () => {
  const guide = render()
  guide.type('jackson kafka')
  assert.deepEqual(guide.headings(), ['Jackson 3', 'camel-kafka'])
  assert.equal(guide.status(), 'Showing 1 of 13 entries:')
})

test('the badges filter by impact, together with the words', () => {
  const guide = render()
  guide.click('breaking')
  assert.deepEqual(guide.headings(),
    ['camel-kafka - option removed', 'camel-jms - header renamed', 'Jackson 3', 'camel-kafka'])
  guide.click('deprecation')
  assert.equal(guide.status(), 'Showing 4 of 13 entries:')
  guide.type('kafka')
  assert.deepEqual(guide.headings(), ['camel-kafka - option removed', 'Jackson 3', 'camel-kafka'])
  assert.deepEqual(guide.counts().slice(0, 2), ['2 Breaking', '1 Behavior change'], 'what the other badges would show')
})

test('an entry without a badge is found by words, and is in no impact', () => {
  const guide = render()
  guide.type('ftp')
  assert.deepEqual(guide.headings(), ['camel-ftp - no badge yet'])
  guide.click('breaking')
  assert.deepEqual(guide.headings(), [])
  assert.equal(guide.status(), 'Showing 0 of 13 entries:')
})

test('Escape and an empty box show everything again', () => {
  const guide = render()
  const all = guide.headings()
  guide.type('kafka')
  guide.input.dispatchEvent(new guide.window.KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
  assert.deepEqual(guide.headings(), all)
  assert.equal(guide.status(), '13 entries in this guide:')
  assert.equal(guide.toc().length, 14)
  assert.deepEqual(guide.parents(), [])
})

test('a link to an entry that is filtered out shows all the entries', () => {
  const guide = render()
  const all = guide.headings()
  guide.type('kafka')
  guide.click('breaking')
  guide.window.location.hash = '#camel-sql-deprecated'
  guide.window.dispatchEvent(new guide.window.Event('hashchange'))
  assert.deepEqual(guide.headings(), all)
})

test('a short guide has the badges but no box to type in', () => {
  const guide = render(INTRO + part('A', entry('B', 'info') + entry('C', 'breaking')))
  assert.equal(guide.input, null)
  guide.click('breaking')
  assert.deepEqual(guide.headings(), ['C'])
})
