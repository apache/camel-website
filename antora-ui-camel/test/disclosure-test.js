'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { JSDOM } = require('jsdom')

const JS = path.join(__dirname, '..', 'src', 'js')

// The docs menus open by toggling a class, which a screen reader cannot see. aria-expanded has to
// say the same thing at every step, or it announces an open menu as closed.
function load (script, body) {
  const dom = new JSDOM(body, { runScripts: 'outside-only' })
  dom.window.eval(fs.readFileSync(path.join(JS, script), 'utf8'))
  return dom.window
}

const NAV = `<button class="nav-toggle" aria-expanded="false"></button>
<div class="nav-container"><aside class="nav">
<div class="nav-panel-menu is-active"><nav class="nav-menu" data-panel="menu"><ul>
<li class="nav-item" id="current-section"><button class="nav-item-toggle"></button><span class="nav-text">A</span>
<ul><li class="nav-item is-current-page"><a class="nav-link" href="a.html">Current</a></li></ul></li>
<li class="nav-item" id="other-section"><button class="nav-item-toggle"></button><span class="nav-text">B</span></li>
</ul></nav></div>
<div class="nav-panel-explore" data-panel="explore"><button class="context" aria-expanded="false"></button></div>
</aside></div>`

test('the topic tree says which sections are open, on load and after either way of toggling', () => {
  const { document } = load('01-nav.js', NAV)
  const expanded = (id) => document.querySelector(`#${id} > .nav-item-toggle`).getAttribute('aria-expanded')
  assert.equal(expanded('current-section'), 'true', 'the section of the current page opens on load')
  assert.equal(expanded('other-section'), 'false')
  document.querySelector('#other-section > .nav-item-toggle').click()
  assert.equal(expanded('other-section'), 'true')
  document.querySelector('#other-section > .nav-text').click()
  assert.equal(expanded('other-section'), 'false', 'the label toggles the section too')
})

test('the topic tree says which sections the menu filter opens', () => {
  const window = load('01-nav.js', `<div class="nav-filter"><input><p class="nav-filter-status"></p></div>${NAV}`)
  const { document } = window
  const filler = '<li class="nav-item"><a class="nav-link" href="b.html">Page</a></li>'.repeat(20)
  document.querySelector('#other-section').insertAdjacentHTML('beforeend',
    `<ul><li class="nav-item"><a class="nav-link" href="c.html">Wanted</a></li>${filler}</ul>`)
  window.eval(fs.readFileSync(path.join(JS, '13-nav-filter.js'), 'utf8'))
  const expanded = (id) => document.querySelector(`#${id} > .nav-item-toggle`).getAttribute('aria-expanded')
  const input = document.querySelector('input')
  const type = (text) => {
    input.value = text
    input.dispatchEvent(new window.Event('input'))
  }
  type('wanted')
  assert.deepEqual([expanded('current-section'), expanded('other-section')], ['false', 'true'])
  type('')
  assert.deepEqual([expanded('current-section'), expanded('other-section')], ['true', 'false'], 'as before the filter')
})

test('the component switcher and the mobile menu button follow their panels', () => {
  const { document } = load('01-nav.js', NAV)
  for (const [button, panel] of [['.context', '.nav-panel-explore'], ['.nav-toggle', '.nav-container']]) {
    for (const open of [true, false, true]) {
      document.querySelector(button).click()
      assert.equal(document.querySelector(panel).classList.contains('is-active'), open)
      assert.equal(document.querySelector(button).getAttribute('aria-expanded'), String(open), button)
    }
  }
})

test('Escape closes the version menu and gives focus back to its button', () => {
  const window = load('04-page-versions.js', `<div class="page-versions">
<button class="version-menu-toggle" aria-expanded="false">4.x</button><div class="version-menu"><a href="b.html">3.x</a></div></div>`)
  const { document } = window
  const toggle = document.querySelector('.version-menu-toggle')
  toggle.click()
  assert.equal(toggle.getAttribute('aria-expanded'), 'true')
  const link = document.querySelector('.version-menu a')
  link.focus()
  link.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  assert.equal(document.querySelector('.page-versions').classList.contains('is-active'), false)
  assert.equal(toggle.getAttribute('aria-expanded'), 'false')
  assert.equal(document.activeElement, toggle, 'focus must not stay on a link that is now hidden')
})
