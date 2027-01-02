'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { JSDOM } = require('jsdom')

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '16-option-filter.js'), 'utf8')

const option = ([name, group, description]) =>
  `<tr><td><p><a id="_endpoint_query_option_${name}"></a> <a href="#_endpoint_query_option_${name}" class="anchor"></a><strong>${name}</strong> (${group})</p></td><td>${description}</td><td></td><td>String</td></tr>`
const table = (heads, rows) =>
  `<div class="table-wrapper"><table class="tableblock"><thead><tr>${heads.map((head) => `<th>${head}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
const section = (id, title, content) => `<div class="sect2"><h3 id="${id}">${title}</h3>${content}</div>`

const OPTIONS = [
  ['brokers', 'common', 'The servers. This option is known as bootstrap.servers in Kafka.'],
  ['groupId', 'consumer', 'The group of the consumer.'],
  ['pollTimeoutMs', 'consumer', 'How long a poll waits.'],
  ['isolationLevel', 'consumer (advanced)', 'Which messages the consumer reads.'],
  ['requestTimeoutMs', 'producer', 'How long the producer waits.'],
  ['retries', 'producer', 'How often it sends again, until the timeout.'],
  ['saslPassword', 'security', 'The password.'],
  ...Array.from({ length: 15 }, (_, i) => [`other${i}`, 'producer', 'Something else.']),
]
const HEADS = ['Name', 'Description', 'Default', 'Type']
const QUERY = section('_query_parameters', 'Query Parameters', table(HEADS, OPTIONS.map(option)))

function render ({ content = QUERY, address = '' } = {}) {
  const { window } = new JSDOM(`<article class="doc">${content}</article>`,
    { runScripts: 'outside-only', url: `https://camel.apache.org/components/next/kafka-component.html${address}` })
  const { document } = window
  const scrolled = []
  window.Element.prototype.scrollIntoView = function () { scrolled.push(this) }
  window.scrollBy = () => {}
  window.eval(SCRIPT)
  const filter = (index = 0) => document.querySelectorAll('.option-filter')[index]
  return {
    window,
    document,
    scrolled,
    filter,
    filters: () => document.querySelectorAll('.option-filter').length,
    names: () => [...document.querySelectorAll('tbody tr:not(.is-filtered-out) strong')].map((el) => el.textContent),
    type (text, index) {
      const input = filter(index).querySelector('input')
      input.value = text
      input.dispatchEvent(new window.Event('input'))
    },
    press: (group, index) => filter(index).querySelector(`button[data-group="${group}"]`).click(),
    status: () => filter().querySelector('.category-filter-status').textContent,
    more: () => filter().querySelector('.option-filter-more'),
    groups: () => [...filter().querySelectorAll('li')].filter((el) => !el.hidden).map((el) => el.textContent),
  }
}

test('a long table of options has a filter with the groups, and all the options at first', () => {
  const page = render()
  assert.equal(page.names().length, 22)
  assert.equal(page.status(), '22 options')
  assert.deepEqual(page.groups(), ['common 1', 'consumer 3', 'advanced 1', 'producer 17', 'security 1'])
})

test('a short table has no filter, and its options are a list too', () => {
  const page = render({ content: section('_path', 'Path Parameters', table(HEADS, OPTIONS.slice(0, 3).map(option))) })
  assert.equal(page.filters(), 0)
  assert.ok(page.document.querySelector('table').classList.contains('option-list'))
})

test('the names come first, and the descriptions are one click away', () => {
  const page = render()
  page.type(' TIMEOUT ')
  assert.deepEqual(page.names(), ['pollTimeoutMs', 'requestTimeoutMs'])
  assert.equal(page.status(), 'Showing 2 of 22 options')
  assert.equal(page.more().textContent, '1 more mentions it in the description')
  page.more().click()
  assert.deepEqual(page.names(), ['pollTimeoutMs', 'requestTimeoutMs', 'retries'])
  page.more().click()
  assert.equal(page.names().length, 2)
})

test('words that no name has are looked up in the descriptions at once', () => {
  const page = render()
  page.type('bootstrap.servers')
  assert.deepEqual(page.names(), ['brokers'])
  assert.ok(page.more().hidden)
})

test('filters by group, and by group and words', () => {
  const page = render()
  page.press('consumer')
  assert.deepEqual(page.names(), ['groupId', 'pollTimeoutMs', 'isolationLevel'])
  page.press('security')
  assert.equal(page.names().length, 4)
  page.type('group')
  assert.deepEqual(page.names(), ['groupId'])
  page.filter().querySelector('.category-filter-clear').click()
  assert.equal(page.names().length, 22)
})

test('the address has the filter, and opens the page with it', () => {
  const page = render()
  page.press('consumer')
  page.type('timeout')
  assert.equal(page.window.location.search, '?table=_query_parameters&q=timeout&group=consumer')
  const shared = render({ address: page.window.location.search })
  assert.deepEqual(shared.names(), ['pollTimeoutMs'])
  assert.deepEqual(shared.scrolled, [shared.filter()])
  shared.filter().querySelector('.category-filter-clear').click()
  assert.equal(shared.window.location.search, '')
})

test('a filter in the address is for its table only', () => {
  const component = section('_component_options', 'Component Options', table(HEADS, OPTIONS.map(option)))
  const page = render({ content: QUERY + component, address: '?table=_component_options&q=sasl' })
  assert.equal(page.filters(), 2)
  assert.equal(page.names().length, 23)
})

test('a link to an option that is filtered out shows it', () => {
  const page = render()
  page.type('timeout')
  page.window.location.hash = '_endpoint_query_option_groupId'
  page.window.dispatchEvent(new page.window.Event('hashchange'))
  assert.equal(page.names().length, 22)
})

test('a page that is opened with a link to an option that its filter hides shows it', () => {
  const page = render({ address: '?table=_query_parameters&q=timeout#_endpoint_query_option_groupId' })
  assert.equal(page.names().length, 22)
  assert.equal(page.window.location.search, '')
  const match = render({ address: '?table=_query_parameters&q=timeout#_endpoint_query_option_pollTimeoutMs' })
  assert.deepEqual(match.names(), ['pollTimeoutMs', 'requestTimeoutMs'])
  assert.equal(render({ address: '#100%' }).filters(), 1)
})

test('a filter in the address opens the closed section that its table is in', () => {
  const closed = (id) => section(id, 'Component Options',
    `<details><summary>All</summary><div>${table(HEADS, OPTIONS.map(option))}</div></details>`)
  const page = render({ content: closed('_component_options'), address: '?table=_component_options&q=sasl' })
  assert.ok(page.document.querySelector('details').open)
  assert.deepEqual(page.scrolled, [page.filter()])
  assert.ok(!render({ content: closed('_component_options') }).document.querySelector('details').open)
})

test('no matches hides the table with its frame', () => {
  const page = render()
  page.type('zzzz')
  assert.equal(page.status(), 'Showing 0 of 22 options')
  assert.ok(page.document.querySelector('.table-wrapper').hidden)
  page.type('')
  assert.ok(!page.document.querySelector('.table-wrapper').hidden)
})

test('a table with cells that span several rows has no filter', () => {
  const rows = Array.from({ length: 24 }, (_, i) =>
    `<tr>${i % 4 ? '' : `<td rowspan="4">g${i}</td>`}<td>tab${i}</td><td>Text.</td></tr>`)
  assert.equal(render({ content: section('_tabs', 'Tabs', table(['Group', 'Tab', 'Listed when'], rows)) }).filters(), 0)
})

test('another long table has the filter too, without groups and as a table', () => {
  const rows = Array.from({ length: 20 }, (_, i) => `<tr><td>fn${i}(a)</td><td>String</td><td>Text ${i}.</td></tr>`)
  const page = render({ content: section('_functions', 'Functions', table(['Function', 'Type', 'Description'], rows)) })
  assert.equal(page.status(), '20 functions')
  assert.ok(page.filter().querySelector('ul').hidden)
  assert.ok(!page.document.querySelector('table').classList.contains('option-list'))
  page.type('fn1')
  assert.equal(page.status(), 'Showing 11 of 20 functions')
})

test('a list with category badges keeps its own filter', () => {
  const rows = Array.from({ length: 25 }, (_, i) =>
    `<tr><td>c${i}</td><td><a class="component-category" href="index.html?category=core">Core</a></td></tr>`)
  assert.equal(render({ content: section('_list', 'Components', table(['Component', 'Description'], rows)) }).filters(), 0)
})
