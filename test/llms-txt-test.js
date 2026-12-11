'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  bundleVersions,
  readCamelReleases,
  currentVersions,
  renderVersions,
  readStats,
  renderLlmsTxt
} = require('../gulp/helpers/llms-txt')

function componentsDir (...names) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-txt-'))
  for (const name of names) fs.mkdirSync(path.join(dir, name))
  return dir
}

const TEMPLATE = 'Bundles:\n<!-- offline-bundles -->\n\nUnzip it.\n<!-- current-versions -->\n'

const RELEASES = [
  { version: '4.24.0', date: '2026-12-02', jdk: [21, 25], slug: 'release-4.24.0' },
  { version: '4.23.0', date: '2026-10-15', jdk: [17, 21, 25], slug: 'release-4.23.0' },
  { version: '4.22.3', date: '2026-11-20', kind: 'lts', jdk: [17, 21, 25], slug: 'release-4.22.3' },
  { version: '4.22.2', date: '2026-10-22', kind: 'lts', eol: '2027-08-10', jdk: [17, 21, 25], slug: 'release-4.22.2' },
  { version: '4.18.5', date: '2026-10-11', kind: 'lts', eol: '2027-02-16', jdk: [17, 21], slug: 'release-4.18.5' },
  { version: '4.14.9', date: '2026-06-01', kind: 'lts', eol: '2026-09-01', jdk: [17, 21], slug: 'release-4.14.9' }
]

const CONTEXT = {
  versions: currentVersions(RELEASES, { ltsLines: 2, nextLts: '4.26' }),
  stats: { components: '350+' }
}

test('the built versioned component docs give the bundle versions, newest first', () => {
  const dir = componentsDir('4.18.x', 'latest', 'next', '4.22.x', '4.8.x', 'README.md')

  assert.deepEqual(bundleVersions(dir), ['4.22', '4.18', '4.8'])
})

test('a missing components directory yields no versions', () => {
  assert.deepEqual(bundleVersions(path.join(os.tmpdir(), 'llms-txt-missing')), [])
})

test('the placeholder becomes one download link per version', () => {
  const rendered = renderLlmsTxt(TEMPLATE, ['4.22', '4.18'], CONTEXT)

  assert.ok(rendered.startsWith(`Bundles:
- [Camel 4.22](https://github.com/apache/camel-website/releases/download/docs-4.22/camel-docs-4.22.zip)
- [Camel 4.18](https://github.com/apache/camel-website/releases/download/docs-4.18/camel-docs-4.18.zip)

Unzip it.
`))
})

test('rendering fails rather than publishing an empty or unfilled bundle list', () => {
  assert.throws(() => renderLlmsTxt(TEMPLATE, [], CONTEXT), /No versioned component docs/)
  assert.throws(() => renderLlmsTxt('<!-- current-versions -->', ['4.22'], CONTEXT), /offline-bundles/)
  assert.throws(() => renderLlmsTxt('<!-- offline-bundles -->', ['4.22'], CONTEXT), /current-versions/)
})

test('the latest release, the supported LTS lines and next come from the release notes', () => {
  const { latest, lts, next, nextLts } = CONTEXT.versions

  assert.equal(latest.version, '4.24.0')
  assert.deepEqual(lts.map(line => [line.version, line.minor, line.eol]), [
    ['4.22.3', '4.22', '2027-08-10'],
    ['4.18.5', '4.18', '2027-02-16']
  ])
  assert.equal(next, '4.25')
  assert.equal(nextLts, '4.26')
})

test('versions are compared as numbers, not as strings', () => {
  const { latest, next } = currentVersions([
    { version: '4.9.0', date: '2025-01-01', jdk: [] },
    { version: '4.10.0', date: '2025-02-01', jdk: [] }
  ])

  assert.equal(latest.version, '4.10.0')
  assert.equal(next, '4.11')
})

test('a next LTS that has been released is left out', () => {
  const { nextLts } = currentVersions(RELEASES, { nextLts: '4.22' })

  assert.equal(nextLts, undefined)
})

test('a latest release that is not LTS points at next and its upgrade guide', () => {
  assert.equal(renderVersions(CONTEXT.versions, ['4.22', '4.18']), `\
- Latest release: **Camel 4.24.0** (December 2026, Java 21 and 25), [release notes](https://camel.apache.org/releases/release-4.24.0/index.md). \
It is not an LTS release, so it has no documentation of its own: read \`next\`, and the [4.24 upgrade guide](https://camel.apache.org/manual/camel-4x-upgrade-guide-4_24.md) for what changed in it.
- LTS releases, with bug and security fixes for up to one year:
  - **Camel 4.22.3** (4.22.x LTS, end of life August 2027, Java 17, 21 and 25). Documentation: \`https://camel.apache.org/components/4.22.x/\`, which \`latest\` redirects to.
  - **Camel 4.18.5** (4.18.x LTS, end of life February 2027, Java 17 and 21). Documentation: \`https://camel.apache.org/components/4.18.x/\`.
- \`next\` (\`https://camel.apache.org/components/next/\`) is built from the main branch, which becomes Camel 4.25. The next LTS release is Camel 4.26.

To read a page for an LTS release, replace \`next\` with its version: \`https://camel.apache.org/components/next/languages/simple-language.md\` becomes \`https://camel.apache.org/components/4.22.x/languages/simple-language.md\`.`)
})

test('a latest release that is LTS is not sent to next', () => {
  const versions = currentVersions([
    ...RELEASES,
    { version: '4.26.0', date: '2027-03-01', kind: 'lts', eol: '2028-03-01', jdk: [21, 25], slug: 'release-4.26.0' }
  ], { nextLts: '4.26' })

  const rendered = renderVersions(versions, ['4.26', '4.22'])

  assert.match(rendered, /Camel 4\.26\.0\*\* \(March 2027, Java 21 and 25\), .* It is an LTS release, listed below\./)
  assert.match(rendered, /Camel 4\.26\.0\*\* \(4\.26\.x LTS, end of life March 2028/)
  assert.doesNotMatch(rendered, /next LTS release/)
})

test('project figures come from data/home.yaml', () => {
  const stats = readStats()

  assert.match(stats.commits, /^[\d,]+\+$/)
  assert.match(stats.users, /^[\d,]+\+$/)
  assert.equal(renderLlmsTxt(`${TEMPLATE}<!-- stat:components --> connectors`, ['4.22'], CONTEXT).endsWith('350+ connectors'), true)
  assert.throws(() => renderLlmsTxt(`${TEMPLATE}<!-- stat:nope -->`, ['4.22'], CONTEXT), /no figure with key nope/)
})

test('the real release notes give a latest release and the LTS lines', () => {
  const releases = readCamelReleases()
  const { latest, lts } = currentVersions(releases)

  assert.match(latest.version, /^\d+\.\d+\.\d+$/)
  assert.equal(lts.length, 2)
  assert.ok(lts.every(line => line.eol), 'every supported LTS line has an end of life')
})

test('the real template fills every placeholder', () => {
  const template = fs.readFileSync(path.join(__dirname, '../llms-txt-template.md'), 'utf8')
  const versions = currentVersions(readCamelReleases(), { nextLts: '4.26' })

  const rendered = renderLlmsTxt(template, ['4.22'], { versions, stats: readStats() })

  assert.match(rendered, /^- \[Camel 4\.22\]\(.*camel-docs-4\.22\.zip\)$/m)
  assert.match(rendered, /^- Latest release: \*\*Camel /m)
  assert.doesNotMatch(rendered, /<!-- /)
})
