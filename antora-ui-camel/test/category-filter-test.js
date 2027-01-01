'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { JSDOM } = require('jsdom')

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '15-category-filter.js'), 'utf8')

const badge = (category) => `<a href="index.html?category=${category}" class="component-category">${category.toUpperCase()}</a>`
const row = ([name, description, ...categories]) =>
  `<tr><td><a href="${name}-component.html">${name}</a></td><td>${description} ${categories.map(badge).join(' ')}</td></tr>`
const section = (id, rows) =>
  `<div class="sect1" id="${id}"><div class="table-wrapper"><table class="tableblock"><tbody>${rows.map(row).join('')}</tbody></table></div></div>`

const CORE = [['log', 'Writes to the log.', 'core'], ['file', 'Reads and writes files.', 'core', 'file']]
const OTHER = [
  ['kafka', 'Sends to a Kafka broker.', 'messaging'],
  ['jms', 'Sends to a queue.', 'messaging'],
  ['aws2-s3', 'Stores objects.', 'cloud', 'file'],
  ['aws2-sqs', 'Sends to an AWS queue.', 'cloud', 'messaging'],
  ['aws2-ddb', 'Stores items.', 'cloud', 'database'],
  ['mongodb', 'Stores documents.', 'database'],
  ...Array.from({ length: 12 }, (_, i) => [`other${i}`, 'Something else.', `rare${String(i).padStart(2, '0')}`]),
]

function render ({ search = '', core = CORE, other = OTHER } = {}) {
  const { window } = new JSDOM(`<article class="doc">${section('core', core)}${section('other', other)}</article>`,
    { runScripts: 'outside-only', url: `https://camel.apache.org/components/next/index.html${search}` })
  const { document } = window
  window.Element.prototype.scrollIntoView = () => {}
  window.eval(SCRIPT)
  const kept = (selector) => [...document.querySelectorAll(selector)].filter((el) => !el.closest('.is-filtered-out'))
  const button = (category) => document.querySelector(`button[data-category="${category}"]`)
  return {
    window,
    document,
    button,
    names: () => kept('tbody td:first-child').map((el) => el.textContent),
    sections: () => kept('.sect1').map((el) => el.id),
    type (text) {
      const input = document.querySelector('.category-filter-text')
      input.value = text
      input.dispatchEvent(new window.Event('input'))
    },
    click: (category) => button(category).click(),
    status: () => document.querySelector('.category-filter-status').textContent,
    visible: () => [...document.querySelectorAll('.category-filter-categories li')].filter((el) => !el.hidden).length,
  }
}

test('the whole list is shown at first, with the largest categories in front', () => {
  const page = render()
  assert.equal(page.names().length, 20)
  assert.equal(page.status(), '20 in this list')
  assert.equal(page.button('cloud').textContent, 'CLOUD 3')
  assert.equal(page.visible(), 12)
  page.document.querySelector('.category-filter-more').click()
  assert.equal(page.visible(), 17)
})

test('filters by category, by words, and by both', () => {
  const page = render()
  page.click('messaging')
  assert.deepEqual(page.names(), ['kafka', 'jms', 'aws2-sqs'])
  page.type('  QUEUE ')
  assert.deepEqual(page.names(), ['jms', 'aws2-sqs'])
  assert.equal(page.status(), 'Showing 2 of 20')
  page.click('cloud')
  assert.deepEqual(page.names(), ['aws2-sqs'])
  assert.equal(page.window.location.search, '?category=cloud&category=messaging&q=QUEUE')
  page.document.querySelector('.category-filter-clear').click()
  assert.equal(page.names().length, 20)
  assert.equal(page.window.location.search, '')
})

test('the counts follow the filter, and a section without entries is hidden', () => {
  const page = render()
  page.click('cloud')
  assert.equal(page.button('file').textContent, 'FILE 1')
  assert.equal(page.button('core').parentNode.hidden, true)
  assert.equal(page.visible(), 4)
  assert.deepEqual(page.sections(), ['other'])
})

test('starts with the filter of the address, also for a category that is not in front', () => {
  const page = render({ search: '?category=rare11' })
  assert.deepEqual(page.names(), ['other11'])
  assert.equal(page.button('rare11').getAttribute('aria-pressed'), 'true')
  assert.equal(page.button('rare11').parentNode.hidden, false)
  assert.deepEqual(render({ search: '?category=file&q=objects' }).names(), ['aws2-s3'])
})

test('a badge in the list filters it instead of loading the page', () => {
  const page = render()
  const link = page.document.querySelector('td a.component-category[href$="database"]')
  const click = new page.window.MouseEvent('click', { bubbles: true, cancelable: true })
  link.dispatchEvent(click)
  assert.ok(click.defaultPrevented)
  assert.deepEqual(page.names(), ['aws2-ddb', 'mongodb'])
})

test('an entry without a category follows the filter too', () => {
  const page = render({ core: [...CORE, ['properties', 'Property placeholders.']] })
  page.type('placeholders')
  assert.deepEqual(page.names(), ['properties'])
  page.type('')
  page.click('core')
  assert.deepEqual(page.names(), ['log', 'file'])
})

test('a list without sections has the filter above the frame of the table', () => {
  const html = section('all', [...CORE, ...OTHER]).replace('class="sect1"', '')
  const { window } = new JSDOM(`<article class="doc">${html}</article>`,
    { runScripts: 'outside-only', url: 'https://camel.apache.org/components/next/others/index.html' })
  window.eval(SCRIPT)
  assert.ok(window.document.querySelector('.category-filter + .table-wrapper'))
})

test('a page with badges but without a list has no filter', () => {
  assert.equal(render({ core: CORE.slice(0, 1), other: OTHER.slice(0, 3) }).document.querySelector('.category-filter'), null)
})
