'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

// The Antora build uses the UI bundle committed in antora-ui-camel/public/_, not antora-ui-camel/src.
// A change to a partial, helper or layout reaches the docs only once the bundle is rebuilt
// (yarn workspace antora-ui-camel run build) and committed with it.
const UI = path.join(__dirname, '../antora-ui-camel')
const BUNDLE = path.join(UI, 'public/_')

// The build gives assets a hashed name (css/site.css becomes css/site-77e04eb36f.css) and writes
// that name into the partials; map it back to compare with the source.
const manifest = JSON.parse(fs.readFileSync(path.join(BUNDLE, 'data/rev-manifest.json'), 'utf8'))
const unhash = (text) => Object.entries(manifest).reduce((result, [name, hashed]) => result.split(hashed).join(name), text)

for (const dir of ['partials', 'helpers', 'layouts']) {
  test(`the committed UI bundle has the ${dir} of antora-ui-camel/src`, () => {
    // asset.js is generated from asset.js.template, with the hashed names
    const files = fs.readdirSync(path.join(UI, 'src', dir)).filter((name) => !name.endsWith('.template'))
    for (const name of files) {
      const bundled = path.join(BUNDLE, dir, name)
      assert.ok(fs.existsSync(bundled), `${dir}/${name} is missing from the bundle: rebuild it`)
      assert.equal(unhash(fs.readFileSync(bundled, 'utf8')), fs.readFileSync(path.join(UI, 'src', dir, name), 'utf8'),
        `${dir}/${name} in the bundle is stale: run yarn workspace antora-ui-camel run build and commit public/_`)
    }
  })
}
