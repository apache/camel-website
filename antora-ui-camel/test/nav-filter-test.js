'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { JSDOM } = require('jsdom')

const SOURCE = path.join(__dirname, '..', 'src', 'js', '13-nav-filter.js')

const item = (text, children = '', classes = '') =>
  `<li class="nav-item ${classes}"><a class="nav-link" href="#">${text}</a>${children ? `<ul>${children}</ul>` : ''}</li>`
const part = (title, children) => `<li class="nav-item"><p class="nav-part">${title}</p><ul>${children}</ul></li>`

const MENU = part('Build',
  item('Error Handling', item('Dead Letter Channel') + item('Exception Clause', item('Redelivery')), 'is-active') +
  item('Data   Transformation', item('Type Converter'))
) + part('Tools', item('Camel CLI', item('Installation') + item('Camel CLI commands')))
const FILL = part('More', Array.from({ length: 15 }, (_, i) => item(`Page ${i}`)).join(''))

// NOTE the source is a browser IIFE with no exports, so run the shipped file on a small menu.
function render (menu = MENU + FILL) {
  const dom = new JSDOM(
    `<div class="nav-filter" hidden><input type="search"><p class="nav-filter-status"></p></div>
    <nav class="nav-menu"><ul>${menu}</ul></nav>`,
    { runScripts: 'outside-only' }
  )
  dom.window.eval(fs.readFileSync(SOURCE, 'utf8'))
  const { document, Event, KeyboardEvent } = dom.window
  const input = document.querySelector('input')
  const label = (el) => el.querySelector('.nav-link, .nav-part').textContent
  return {
    box: document.querySelector('.nav-filter'),
    input,
    type (text) {
      input.value = text
      input.dispatchEvent(new Event('input'))
    },
    press (key) {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }))
    },
    status: () => document.querySelector('.nav-filter-status').textContent,
    // What is left in the menu, also below a closed item
    kept: () => [...document.querySelectorAll('.nav-item')]
      .filter((el) => !el.closest('.is-filtered-out')).map(label),
    open: () => [...document.querySelectorAll('.nav-item.is-active')].map(label),
  }
}

test('keeps a match with the items above it, and opens them', () => {
  const menu = render()
  menu.type('redelivery')
  assert.deepEqual(menu.kept(), ['Build', 'Error Handling', 'Exception Clause', 'Redelivery'])
  assert.deepEqual(menu.open(), ['Build', 'Error Handling', 'Exception Clause'])
  assert.equal(menu.status(), '1 match')
})

test('keeps the pages below a match, closed', () => {
  const menu = render()
  menu.type('error')
  assert.deepEqual(menu.kept(), ['Build', 'Error Handling', 'Dead Letter Channel', 'Exception Clause', 'Redelivery'])
  assert.deepEqual(menu.open(), ['Build'])
})

test('leaves out the pages below a match that do not match, when others there do', () => {
  const menu = render()
  menu.type('camel cli')
  assert.deepEqual(menu.kept(), ['Tools', 'Camel CLI', 'Camel CLI commands'])
  assert.equal(menu.status(), '2 matches')
})

test('finds the words in any order, case and spacing', () => {
  const menu = render()
  menu.type('  TRANSFORMATION data ')
  assert.deepEqual(menu.kept(), ['Build', 'Data   Transformation', 'Type Converter'])
})

test('finds words that are partly in the items above', () => {
  const menu = render()
  menu.type('error redelivery')
  assert.deepEqual(menu.kept(), ['Build', 'Error Handling', 'Exception Clause', 'Redelivery'])
  assert.equal(menu.status(), '1 match')
})

test('an item that only repeats a word of the items above is not a match', () => {
  const menu = render(part('Tools', item('Camel CLI', item('Camel Installation') + item('Camel CLI commands'))) + FILL)
  menu.type('camel cli')
  assert.deepEqual(menu.kept(), ['Tools', 'Camel CLI', 'Camel CLI commands'])
})

test('the title of a part is not a match', () => {
  const menu = render()
  menu.type('build')
  assert.deepEqual(menu.kept(), [])
  assert.equal(menu.status(), 'No matches in this menu')
})

for (const [how, clear] of [['emptying the box', (menu) => menu.type('')], ['Escape', (menu) => menu.press('Escape')]]) {
  test(`${how} brings back the menu as it was`, () => {
    const menu = render()
    const all = menu.kept()
    menu.type('type')
    menu.type('type conv')
    assert.deepEqual(menu.open(), ['Build', 'Data   Transformation'])
    clear(menu)
    assert.equal(menu.input.value, '')
    assert.deepEqual(menu.kept(), all)
    assert.deepEqual(menu.open(), ['Error Handling'])
    assert.equal(menu.status(), '')
  })
}

test('the box is only shown for a menu that is long enough', () => {
  assert.equal(render().box.hidden, false)
  assert.equal(render(MENU).box.hidden, true)
})
