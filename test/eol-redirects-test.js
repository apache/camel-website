'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const { publishedVersions, eolRedirect, eolRedirectFor } = require('../gulp/helpers/eol-redirects')

// Apache's RedirectMatch, as far as these rules use it: the first match of the pattern, with
// $1 replaced by the first group (empty when it did not take part)
function redirect (rule, url) {
  const [, pattern, target] = rule.match(/^RedirectMatch 301 "(.+)" "(.+)"$/)
  const m = url.match(new RegExp(pattern))
  return m ? target.replace('$1', m[1] || '') : null
}

test('a version the build does not publish goes to the same page under latest', () => {
  const rule = eolRedirect('components', ['4.18.x', '4.22.x'])
  assert.equal(rule, 'RedirectMatch 301 "^/components/(?!(?:4\\.18\\.x|4\\.22\\.x)(?:/|$))\\d+\\.\\d+\\.x(?:/(.*))?$" "/components/latest/$1"')

  assert.equal(redirect(rule, '/components/3.20.x/kafka-component.html'), '/components/latest/kafka-component.html')
  assert.equal(redirect(rule, '/components/4.4.x/eips/split-eip.html'), '/components/latest/eips/split-eip.html')
  assert.equal(redirect(rule, '/components/4.14.x/'), '/components/latest/')
  assert.equal(redirect(rule, '/components/4.14.x'), '/components/latest/')
  // a version whose number starts like a published one is not published
  assert.equal(redirect(rule, '/components/4.1.x/index.html'), '/components/latest/index.html')
  assert.equal(redirect(rule, '/components/14.22.x/index.html'), '/components/latest/index.html')
})

test('the published versions, next, latest and other paths are left alone', () => {
  const rule = eolRedirect('components', ['4.18.x', '4.22.x'])
  for (const url of ['/components/4.22.x/kafka-component.html', '/components/4.18.x/', '/components/4.22.x',
    '/components/next/kafka-component.html', '/components/latest/kafka-component.html', '/components/',
    '/components/kafka-component.html', '/camel-quarkus/3.27.x/index.html']) {
    assert.equal(redirect(rule, url), null, url)
  }
})

test('no versions in the build, no rule', () => {
  assert.equal(eolRedirect('components', []), null)
})

test('eolRedirectFor reads the versions from the Antora output, for the chosen components only', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eol-redirects-test-'))
  try {
    for (const d of ['components/4.22.x', 'components/4.18.x', 'components/next', 'camel-k/2.12.x']) {
      fs.mkdirSync(path.join(dir, d), { recursive: true })
    }
    fs.writeFileSync(path.join(dir, 'components/9.9.x'), 'a file, not a version')

    assert.deepEqual(publishedVersions(path.join(dir, 'components')), ['4.18.x', '4.22.x'])
    assert.deepEqual(publishedVersions(path.join(dir, 'missing')), [])

    const rule = eolRedirectFor('components', '4.22.x', dir)
    assert.equal(redirect(rule, '/components/4.14.x/a.html'), '/components/latest/a.html')
    assert.equal(redirect(rule, '/components/4.18.x/a.html'), null)

    // the version latest points to counts as published even when its directory is not there
    const quarkus = eolRedirectFor('camel-quarkus', '3.40.x', dir)
    assert.equal(redirect(quarkus, '/camel-quarkus/3.40.x/a.html'), null)
    assert.equal(redirect(quarkus, '/camel-quarkus/3.27.x/a.html'), '/camel-quarkus/latest/a.html')

    assert.equal(eolRedirectFor('camel-k', '2.12.x', dir), null)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
