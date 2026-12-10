'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const test = require('node:test')

const {
  GUIDES,
  GUIDES_DIR,
  renderGuide,
  renderLlmsFull,
  bundleVersions,
  readCamelReleases,
  currentVersions,
  renderVersions,
  renderVersionsJson,
  renderYamlSchemas,
  readStats,
  renderLlmsTxt
} = require('../gulp/helpers/llms-txt')
const { schemaTargets, yamlSchemas } = require('../gulp/helpers/yaml-schema')

function componentsDir (...names) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-txt-'))
  for (const name of names) fs.mkdirSync(path.join(dir, name))
  return dir
}

// The placeholders the build fills in; other <!-- --> comments are XML in code examples
const PLACEHOLDER = /<!-- (stat:|version:|schema:|yaml-schemas|current-versions|offline-bundles)/

const TEMPLATE = 'Bundles:\n<!-- offline-bundles -->\n\nUnzip it.\n<!-- current-versions -->\n'

const RELEASES = [
  { version: '4.24.0', date: '2026-12-02', jdk: [21, 25], springBoot: '4.2', slug: 'release-4.24.0' },
  { version: '4.23.0', date: '2026-10-15', jdk: [17, 21, 25], slug: 'release-4.23.0' },
  { version: '4.22.3', date: '2026-11-20', kind: 'lts', jdk: [17, 21, 25], springBoot: '4.1', slug: 'release-4.22.3' },
  { version: '4.22.2', date: '2026-10-22', kind: 'lts', eol: '2027-08-10', jdk: [17, 21, 25], slug: 'release-4.22.2' },
  { version: '4.18.6', date: '2026-11-15', kind: 'lts', jdk: [17, 21], slug: 'release-4.18.6' },
  { version: '4.18.5', date: '2026-10-11', kind: 'lts', eol: '2027-02-16', jdk: [17, 21], springBoot: '3.5', slug: 'release-4.18.5' },
  { version: '4.14.9', date: '2026-06-01', kind: 'lts', eol: '2026-09-01', jdk: [17, 21], slug: 'release-4.14.9' }
]

const SCHEMA_SITE = 'https://camel.apache.org/schema/yaml-dsl'

const SCHEMA_MAIN = 'https://raw.githubusercontent.com/apache/camel/main/dsl/camel-yaml-dsl/camel-yaml-dsl/src/generated/resources/schema'

// A directory of committed schemas, as static/schema/yaml-dsl/
function schemaDir (...names) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yaml-schema-'))
  for (const name of names) fs.writeFileSync(path.join(dir, name), '{}')
  return dir
}

// The schemas as yamlSchemas finds them when every release has its schemas committed: 4.18 has no canonical schema
function publishedSchemas (versions) {
  const files = schemaTargets(versions).filter(t => t.line !== 'next').flatMap(t => t.line === '4.18.x'
    ? [`camelYamlDsl-${t.version}.json`]
    : [`camelYamlDsl-${t.version}.json`, `camelYamlDsl-canonical-${t.version}.json`])
  return yamlSchemas(versions, { schemaDir: schemaDir(...files) })
}

const VERSIONS = currentVersions(RELEASES, { ltsLines: 2, nextLts: '4.26' })
const CONTEXT = {
  versions: VERSIONS,
  stats: { components: '350+' },
  schemas: publishedSchemas(VERSIONS)
}

function realContext () {
  const versions = currentVersions(readCamelReleases(), { nextLts: '4.26' })
  return { versions, stats: readStats(), schemas: publishedSchemas(versions) }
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
  assert.deepEqual(lts.map(line => [line.version, line.minor, line.eol, line.springBoot]), [
    ['4.22.3', '4.22', '2027-08-10', '4.1'],
    ['4.18.6', '4.18', '2027-02-16', '3.5']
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
- Latest release: **Camel 4.24.0** (December 2026, Java 21 and 25, Spring Boot 4.2), [release notes](https://camel.apache.org/releases/release-4.24.0/index.md). \
It is not an LTS release, so it has no documentation of its own: read \`next\`, and the [4.24 upgrade guide](https://camel.apache.org/manual/camel-4x-upgrade-guide-4_24.md) for what changed in it.
- LTS releases, with bug and security fixes for up to one year:
  - **Camel 4.22.3** (4.22.x LTS, end of life August 2027, Java 17, 21 and 25, Spring Boot 4.1). Documentation: \`https://camel.apache.org/components/4.22.x/\`, which \`latest\` redirects to.
  - **Camel 4.18.6** (4.18.x LTS, end of life February 2027, Java 17 and 21, Spring Boot 3.5). Documentation: \`https://camel.apache.org/components/4.18.x/\`.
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

test('versions.json holds the same versions as llms.txt', () => {
  assert.deepEqual(JSON.parse(renderVersionsJson(CONTEXT.versions, ['4.22', '4.18'], CONTEXT.schemas)), {
    project: 'Apache Camel',
    latest: {
      version: '4.24.0',
      date: '2026-12-02',
      java: ['21', '25'],
      springBoot: '4.2',
      releaseNotes: 'https://camel.apache.org/releases/release-4.24.0/',
      docs: 'https://camel.apache.org/components/next/',
      yamlSchema: {
        canonical: `${SCHEMA_SITE}/camelYamlDsl-canonical-4.24.0.json`,
        classic: `${SCHEMA_SITE}/camelYamlDsl-4.24.0.json`
      },
      lts: false
    },
    lts: [
      {
        line: '4.22.x',
        version: '4.22.3',
        date: '2026-11-20',
        eol: '2027-08-10',
        java: ['17', '21', '25'],
        springBoot: '4.1',
        releaseNotes: 'https://camel.apache.org/releases/release-4.22.3/',
        docs: 'https://camel.apache.org/components/4.22.x/',
        yamlSchema: {
          canonical: `${SCHEMA_SITE}/camelYamlDsl-canonical-4.22.3.json`,
          classic: `${SCHEMA_SITE}/camelYamlDsl-4.22.3.json`
        }
      },
      {
        line: '4.18.x',
        version: '4.18.6',
        date: '2026-11-15',
        eol: '2027-02-16',
        java: ['17', '21'],
        springBoot: '3.5',
        releaseNotes: 'https://camel.apache.org/releases/release-4.18.6/',
        docs: 'https://camel.apache.org/components/4.18.x/',
        yamlSchema: { classic: `${SCHEMA_SITE}/camelYamlDsl-4.18.6.json` }
      }
    ],
    next: {
      version: '4.25',
      docs: 'https://camel.apache.org/components/next/',
      yamlSchema: {
        canonical: `${SCHEMA_MAIN}/camelYamlDsl-canonical.json`,
        classic: `${SCHEMA_MAIN}/camelYamlDsl.json`
      }
    },
    nextLts: '4.26',
    download: 'https://camel.apache.org/download/'
  })
})

test('versions.json leaves out what is not known', () => {
  const versions = currentVersions([
    { version: '4.26.0', date: '2027-03-01', kind: 'lts', jdk: [21, 25], slug: 'release-4.26.0' }
  ], { nextLts: '4.26' })
  const json = JSON.parse(renderVersionsJson(versions, []))
  assert.equal(json.latest.lts, true)
  assert.equal(json.latest.docs, 'https://camel.apache.org/components/next/', 'no versioned docs built: next')
  assert.equal('eol' in json.lts[0], false)
  assert.equal('springBoot' in json.lts[0], false)
  assert.equal('nextLts' in json, false)
  assert.equal('yamlSchema' in json.latest, false, 'no schemas published: no yamlSchema')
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

  const rendered = renderLlmsTxt(template, ['4.22'], realContext())

  assert.match(rendered, /^- \[Camel 4\.22\]\(.*camel-docs-4\.22\.zip\)$/m)
  assert.match(rendered, /^- Latest release: \*\*Camel /m)
  assert.doesNotMatch(rendered, PLACEHOLDER)
})

function renderRealIndex () {
  const template = fs.readFileSync(path.join(__dirname, '../llms-txt-template.md'), 'utf8')
  return renderLlmsTxt(template, ['4.22', '4.18'], realContext())
}

function readGuide (name) {
  return fs.readFileSync(path.join(GUIDES_DIR, `${name}.md`), 'utf8')
}

test('every guide file is published, and every published guide has a file', () => {
  const files = fs.readdirSync(GUIDES_DIR).filter(name => name.endsWith('.md')).map(name => name.replace(/\.md$/, ''))

  assert.deepEqual([...files].sort(), [...GUIDES].sort())
})

test('llms.txt links every guide and llms-full.txt', () => {
  const index = renderRealIndex()

  for (const name of GUIDES) {
    assert.ok(index.includes(`(https://camel.apache.org/llms/${name}.md)`), `llms.txt links /llms/${name}.md`)
  }
  assert.ok(index.includes('(https://camel.apache.org/llms-full.txt)'))
})

test('llms.txt stays an index: the detail belongs in the guides', () => {
  // llmstxt.org intends a short index, and agent fetch tools truncate or summarize long files.
  // Move a section that pushes past this into a guide rather than raising the limit.
  const size = Buffer.byteLength(renderRealIndex())

  assert.ok(size < 24 * 1024, `llms.txt is ${size} bytes`)
})

test('each guide has a title, points back to llms.txt and has its figures filled', () => {
  const context = realContext()

  for (const name of GUIDES) {
    const guide = renderGuide(name, readGuide(name), context)
    assert.match(guide, /^# \S/, `${name}.md starts with a title`)
    assert.ok(guide.includes('https://camel.apache.org/llms.txt'), `${name}.md points back to llms.txt`)
    assert.doesNotMatch(guide, PLACEHOLDER, `${name}.md has no unfilled placeholder`)
  }
})

test('no file links to an anchor on the same page, which does not survive the split into files', () => {
  for (const [name, text] of [['llms-txt-template.md', renderRealIndex()], ...GUIDES.map(n => [`${n}.md`, readGuide(n)])]) {
    assert.doesNotMatch(text, /\]\(#/, `${name} links to an anchor`)
  }
})

test('a guide may not use the placeholders of the index', () => {
  const context = { stats: {}, versions: CONTEXT.versions }
  assert.throws(() => renderGuide('x', '# X\n<!-- current-versions -->', context), /only llms-txt-template\.md/)
  assert.throws(() => renderGuide('x', '# X\n<!-- stat:nope -->', context), /llms-txt-guides\/x\.md uses <!-- stat:nope -->/)
  assert.throws(() => renderGuide('x', '# X\n<!-- version:nope -->', context), /only <!-- version:latest --> and <!-- version:lts --> exist/)
})

test('version placeholders give the latest and the newest LTS release', () => {
  const guide = renderGuide('x', '<version><!-- version:latest --></version> or <!-- version:lts -->', CONTEXT)

  assert.equal(guide, '<version>4.24.0</version> or 4.22.3')
})

test('XML comments in a guide are content, not placeholders', () => {
  assert.equal(renderGuide('x', '<!-- one starter per component -->', CONTEXT), '<!-- one starter per component -->')
})

test('llms-full.txt is the index followed by every guide', () => {
  assert.equal(renderLlmsFull('# Index\n', ['# A\n\ntext\n', '# B\n']), '# Index\n\n---\n\n# A\n\ntext\n\n---\n\n# B\n')
})

test('the YAML DSL schemas are linked for the latest release, each LTS line and next', () => {
  assert.deepEqual(schemaTargets(VERSIONS), [
    { line: '4.24.x', version: '4.24.0', label: 'latest' },
    { line: '4.22.x', version: '4.22.3', label: 'LTS' },
    { line: '4.18.x', version: '4.18.6', label: 'LTS' },
    { line: 'next', version: '4.25', label: 'next' }
  ])
})

test('a latest release that is an LTS release has its schemas listed once', () => {
  const versions = currentVersions([
    { version: '4.26.0', date: '2027-03-01', kind: 'lts', jdk: [21, 25], slug: 'release-4.26.0' },
    { version: '4.22.3', date: '2026-11-20', kind: 'lts', jdk: [17, 21, 25], slug: 'release-4.22.3' }
  ])

  assert.deepEqual(schemaTargets(versions).map(t => `${t.line} ${t.label}`), ['4.26.x latest, LTS', '4.22.x LTS', 'next next'])
})

test('a release links its committed schemas, and GitHub at its tag until they are committed', () => {
  const raw = 'https://raw.githubusercontent.com/apache/camel'
  const schemaPath = 'dsl/camel-yaml-dsl/camel-yaml-dsl/src/generated/resources/schema'
  const versions = currentVersions([...RELEASES,
    { version: '4.24.1', date: '2026-12-20', jdk: [21, 25], slug: 'release-4.24.1' },
    { version: '4.18.7', date: '2026-12-20', kind: 'lts', jdk: [17, 21], slug: 'release-4.18.7' }
  ], { ltsLines: 2 })
  const dir = schemaDir('camelYamlDsl-4.24.0.json', 'camelYamlDsl-canonical-4.24.0.json', 'camelYamlDsl-4.22.3.json',
    'camelYamlDsl-canonical-4.22.3.json', 'camelYamlDsl-4.18.6.json')
  const warn = console.warn
  const warnings = []
  console.warn = message => warnings.push(message)
  let schemas
  try {
    schemas = yamlSchemas(versions, { schemaDir: dir })
  } finally {
    console.warn = warn
  }
  const byLine = Object.fromEntries(schemas.map(s => [s.line, s]))

  assert.equal(byLine['4.22.x'].canonical, `${SCHEMA_SITE}/camelYamlDsl-canonical-4.22.3.json`)
  assert.equal(byLine['4.24.x'].canonical, `${raw}/camel-4.24.1/${schemaPath}/camelYamlDsl-canonical.json`, 'not committed: GitHub at the tag')
  assert.equal(byLine['4.24.x'].classic, `${raw}/camel-4.24.1/${schemaPath}/camelYamlDsl.json`)
  assert.equal(byLine['4.18.x'].classic, `${raw}/camel-4.18.7/${schemaPath}/camelYamlDsl.json`)
  assert.equal('canonical' in byLine['4.18.x'], false, 'the committed 4.18 releases have no canonical schema')
  assert.equal(byLine.next.canonical, `${SCHEMA_MAIN}/camelYamlDsl-canonical.json`)
  assert.equal(warnings.length, 2)
  assert.match(warnings[0], /Camel 4\.24\.1/)
})

test('the schemas of the current releases are committed', () => {
  const versions = currentVersions(readCamelReleases(), { nextLts: '4.26' })
  const dir = path.join(__dirname, '../static/schema/yaml-dsl')
  const warn = console.warn
  const warnings = []
  console.warn = message => warnings.push(message)
  try {
    yamlSchemas(versions, { schemaDir: dir })
  } finally {
    console.warn = warn
  }

  assert.deepEqual(warnings, [], 'run etc/scripts/release-website.sh of apache/camel for the new release')
  for (const file of fs.readdirSync(dir)) {
    assert.match(file, /^camelYamlDsl(-canonical)?-\d+\.\d+\.\d+\.json$/, `${file} is named like the others`)
    JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))
  }
})

test('the schema list has a line per version and says which has no canonical schema', () => {
  assert.equal(renderYamlSchemas(CONTEXT.schemas), [
    `- Camel 4.24.0 (latest): [canonical](${SCHEMA_SITE}/camelYamlDsl-canonical-4.24.0.json), [classic](${SCHEMA_SITE}/camelYamlDsl-4.24.0.json)`,
    `- Camel 4.22.3 (LTS): [canonical](${SCHEMA_SITE}/camelYamlDsl-canonical-4.22.3.json), [classic](${SCHEMA_SITE}/camelYamlDsl-4.22.3.json)`,
    `- Camel 4.18.6 (LTS): [classic](${SCHEMA_SITE}/camelYamlDsl-4.18.6.json), no canonical schema in this release`,
    `- \`next\` (4.25, the unreleased main branch, on GitHub): [canonical](${SCHEMA_MAIN}/camelYamlDsl-canonical.json), [classic](${SCHEMA_MAIN}/camelYamlDsl.json)`
  ].join('\n'))
})

test('schema placeholders give the schemas of the latest release', () => {
  assert.equal(renderGuide('x', '<!-- schema:canonical --> <!-- schema:classic -->', CONTEXT),
    `${SCHEMA_SITE}/camelYamlDsl-canonical-4.24.0.json ${SCHEMA_SITE}/camelYamlDsl-4.24.0.json`)
  assert.match(renderGuide('x', 'Schemas:\n<!-- yaml-schemas -->', CONTEXT), /^Schemas:\n- Camel 4\.24\.0 \(latest\)/)
  assert.throws(() => renderGuide('x', '<!-- schema:nope -->', CONTEXT), /only <!-- schema:canonical --> and <!-- schema:classic --> exist/)
  assert.throws(() => renderGuide('x', '<!-- schema:canonical -->', { ...CONTEXT, schemas: [] }), /no schemas were published/)
  const noCanonical = CONTEXT.schemas.map(({ canonical, ...rest }) => rest)
  assert.throws(() => renderGuide('x', '<!-- schema:canonical -->', { ...CONTEXT, schemas: noCanonical }), /Camel 4\.24\.0 has no camelYamlDsl-canonical\.json/)
})

test('no llms source links GitHub main: links name a release, or next on the site', () => {
  const sources = [['llms-txt-template.md', fs.readFileSync(path.join(__dirname, '../llms-txt-template.md'), 'utf8')],
    ...GUIDES.map(n => [`${n}.md`, readGuide(n)])]
  for (const [name, text] of sources) {
    assert.doesNotMatch(text, /github\.com\/apache\/camel\/(blob|tree)\/main\//, `${name} links apache/camel main on GitHub`)
  }
})

test('every release since 4.18.0 has its schemas committed, as the routes guide says', () => {
  const committed = fs.readdirSync(path.join(__dirname, '../static/schema/yaml-dsl'))
  const since = (version, minor) => Number(version.split('.')[0]) > 4 || (version.startsWith('4.') && Number(version.split('.')[1]) >= minor)
  for (const { version } of readCamelReleases().filter(r => since(r.version, 18))) {
    assert.ok(committed.includes(`camelYamlDsl-${version}.json`), `camelYamlDsl-${version}.json is committed`)
    if (since(version, 21)) {
      assert.ok(committed.includes(`camelYamlDsl-canonical-${version}.json`), `camelYamlDsl-canonical-${version}.json is committed`)
    }
  }
})
