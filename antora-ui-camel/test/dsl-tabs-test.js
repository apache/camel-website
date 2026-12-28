'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const { JSDOM } = require('jsdom')

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', '09-home.js'), 'utf8')

const tabs = (id, sync) => `<div role="tablist"${sync ? ' data-tab-sync="dsl"' : ''}>
${['java', 'yaml', 'xml'].map((lang, i) => `<button role="tab" id="${id}-tab-${lang}" data-tab="${lang}"
 aria-controls="${id}-${lang}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${lang}</button>`).join('')}
</div>${['java', 'yaml', 'xml'].map((lang, i) => `<div role="tabpanel" id="${id}-${lang}"${i ? ' hidden' : ''}></div>`).join('')}`

function load (body) {
  const dom = new JSDOM(body, { runScripts: 'outside-only' })
  dom.window.eval(SCRIPT)
  return dom.window.document
}

const shown = (document, id) => ['java', 'yaml', 'xml'].filter((lang) => !document.getElementById(`${id}-${lang}`).hidden)
const selected = (document, id) => document.querySelector(`[id^="${id}-tab-"][aria-selected="true"]`).textContent

test('a language chosen in one example of the features page is the one of all of them', () => {
  const document = load(`<article class="features">${tabs('a', true)}${tabs('b', true)}</article>`)
  document.getElementById('b-tab-yaml').click()
  for (const id of ['a', 'b']) {
    assert.deepEqual(shown(document, id), ['yaml'])
    assert.equal(selected(document, id), 'yaml')
  }
})

test('the arrow keys choose a language too, and keep the focus in the tabs they are used in', () => {
  const document = load(`<article class="features">${tabs('a', true)}${tabs('b', true)}</article>`)
  const { KeyboardEvent } = document.defaultView
  document.getElementById('a-tab-java').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }))
  assert.equal(document.activeElement.id, 'a-tab-xml')
  assert.deepEqual(shown(document, 'b'), ['xml'])
})

test('tabs that are not synced, as on the home page, drive only their own panels', () => {
  const document = load(`<main class="home">${tabs('a', false)}${tabs('b', false)}</main>`)
  document.getElementById('a-tab-yaml').click()
  assert.deepEqual(shown(document, 'a'), ['yaml'])
  assert.deepEqual(shown(document, 'b'), ['java'])
})
