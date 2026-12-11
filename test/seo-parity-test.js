'use strict'

// The Hugo pages (layouts/partials/header.html, layouts/partials/seo/) and the Antora docs
// (antora-ui-camel/src/partials/head-meta.hbs, organization-microdata.hbs) each render their
// own <head> metadata and Organization JSON-LD. They had drifted apart: the docs still described
// Camel with the old "Scala DSL" text and pointed og:image at an SVG. This keeps the shared
// values in one place, config.toml, and fails when the Antora copies no longer match it.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')

const root = path.join(__dirname, '..')
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8')

function param (name) {
  const match = read('config.toml').match(new RegExp(`^\\s*${name}\\s*=\\s*"([^"]*)"`, 'm'))
  assert.ok(match, `expected ${name} in config.toml`)
  return match[1]
}

const headMeta = read('antora-ui-camel/src/partials/head-meta.hbs')
const organization = read('antora-ui-camel/src/partials/organization-microdata.hbs')

test('the docs use the same Organization description as the Hugo pages', () => {
  const description = param('organizationDescription')
  assert.ok(organization.includes(`"description": "${description}"`), 'organization-microdata.hbs description differs from config.toml')
  assert.ok(headMeta.includes(`{{else}}${description}{{/with}}`), 'head-meta.hbs og:description fallback differs from config.toml')
})

test('the Organization logo is the same raster image on both, and it exists', () => {
  const logo = param('organizationLogo')
  const { pathname } = new URL(logo)
  assert.match(pathname, /\.png$/, 'Google requires a raster Organization logo')
  assert.ok(organization.includes(`"logo": "{{{site.url}}}${pathname}"`), 'organization-microdata.hbs logo differs from config.toml')
  assert.ok(fs.existsSync(path.join(root, 'static', pathname)), `static${pathname} is missing`)
})

test('the docs og:image is the social card the Hugo pages fall back to', () => {
  const card = read('layouts/partials/seo/image.html').match(/absURL "([^"]+)"/)
  assert.ok(card, 'expected the default card in layouts/partials/seo/image.html')
  assert.ok(headMeta.includes(`content="{{{site.url}}}/${card[1]}"`), 'head-meta.hbs og:image differs from the Hugo default card')
  assert.ok(fs.existsSync(path.join(root, 'static', card[1])), `static/${card[1]} is missing`)
})

test('the docs use the same Organization sameAs profiles as the Hugo pages', () => {
  const list = read('config.toml').match(/^\s*socialProfiles\s*=\s*\[([^\]]*)\]/m)
  assert.ok(list, 'expected socialProfiles in config.toml')
  const profiles = [...list[1].matchAll(/"([^"]+)"/g)].map(m => m[1])
  const sameAs = organization.match(/"sameAs": \[([^\]]*)\]/)
  assert.ok(sameAs, 'expected sameAs in organization-microdata.hbs')
  assert.deepEqual([...sameAs[1].matchAll(/"([^"]+)"/g)].map(m => m[1]), profiles,
    'organization-microdata.hbs sameAs differs from socialProfiles in config.toml')
})
