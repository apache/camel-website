'use strict'

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const {
  compareVersions, inRange, parseAffected, parseFixed, detectProject, detectComponents, readAdvisories, readOverrides, generate,
} = require('../scripts/security-advisory-data')

const advisories = readAdvisories()
const overrides = readOverrides()
// The data the build generates, computed in memory so the tests do not depend
// on a previous build. Warnings (text the parser cannot read) are not test
// failures: the build reports them, and the advisory is still listed.
const { data } = generate(advisories, overrides)
const categories = Object.keys(yaml.load(fs.readFileSync(path.join(__dirname, '..', 'data', 'release-categories.yaml'), 'utf8')))
const PROJECTS = new Set([...categories, 'karavan'])
const VERSION = /^\d+\.\d+\.\d+(-[A-Za-z0-9.]+)?$/

test('every override belongs to an advisory page and uses known fields', () => {
  const cves = new Set(advisories.map(({ fm }) => fm.cve))
  assert.deepEqual(Object.keys(overrides).filter((cve) => !cves.has(cve)), [])
  const fields = new Set(['project', 'components', 'affected_ranges', 'fixed_versions'])
  for (const [cve, o] of Object.entries(overrides)) {
    for (const field of Object.keys(o)) assert.ok(fields.has(field), `${cve}: unknown field ${field}`)
  }
})

test('overrides win field by field over the parsed text', () => {
  const advisory = { file: 'CVE-0000-1.md', fm: { cve: 'CVE-0000-1', affected: 'From 4.0.0 before 4.18.5.', fixed: '4.18.5', summary: 'Camel-FTP: x', description: '' } }
  const { data: d, warnings } = generate([advisory], { 'CVE-0000-1': { components: ['camel-file'] } })
  assert.deepEqual(d['CVE-0000-1'], {
    project: 'camel', components: ['camel-file'], affected_ranges: [{ from: '4.0.0', before: '4.18.5' }], fixed_versions: ['4.18.5'],
  })
  assert.deepEqual(warnings, [])
})

test('an advisory the parser cannot read is a warning, not an error', () => {
  const advisory = { file: 'CVE-0000-2.md', fm: { cve: 'CVE-0000-2', affected: 'all versions', fixed: 'none yet', summary: '', description: '' } }
  const { data: d, warnings } = generate([advisory], {})
  assert.deepEqual(d['CVE-0000-2'].affected_ranges, [])
  assert.equal(warnings.length, 3)
})

test('the data entries are well formed and consistent', () => {
  for (const [cve, e] of Object.entries(data)) {
    assert.ok(PROJECTS.has(e.project), `${cve}: unknown project ${e.project}`)
    assert.ok(Array.isArray(e.components), `${cve}: components must be a list`)
    for (const range of e.affected_ranges) {
      for (const v of Object.values(range)) assert.match(String(v), VERSION, `${cve}: bad version in range`)
      assert.ok(range.before || range.to, `${cve}: range without an upper bound`)
    }
    for (const v of e.fixed_versions) {
      assert.match(String(v), VERSION, `${cve}: bad fixed version ${v}`)
      assert.ok(!e.affected_ranges.some((r) => inRange(v, r)), `${cve}: fixed version ${v} is inside an affected range`)
    }
  }
})

test('versions compare numerically, with qualifiers before the release', () => {
  assert.equal(compareVersions('4.10.0', '4.9.9'), 1)
  assert.equal(compareVersions('4.18.4', '4.18.4'), 0)
  assert.equal(compareVersions('4.0.0-M3', '4.0.0'), -1)
  assert.equal(compareVersions('4.0.0-M3', '4.0.0-RC1'), -1)
})

test('ranges: before is exclusive, to is inclusive, a missing from is open', () => {
  assert.ok(inRange('4.18.4', { from: '4.0.0', before: '4.18.5' }))
  assert.ok(!inRange('4.18.5', { from: '4.0.0', before: '4.18.5' }))
  assert.ok(inRange('2.21.1', { from: '2.21.0', to: '2.21.1' }))
  assert.ok(inRange('1.6.0', { before: '2.24.0' }))
})

test('the affected-version phrasings used by the advisories parse', () => {
  const cases = {
    'From 4.0.0 before 4.18.5, from 4.19.0 before 4.22.1.': [{ from: '4.0.0', before: '4.18.5' }, { from: '4.19.0', before: '4.22.1' }],
    'This issue affects Apache Camel K: from 2.0.0 before 2.9.3, from 2.10.0 before 2.10.2': [{ from: '2.0.0', before: '2.9.3' }, { from: '2.10.0', before: '2.10.2' }],
    '2.9.0 up to 2.9.7, 2.12.0': [{ from: '2.9.0', to: '2.9.7' }, { from: '2.12.0', to: '2.12.0' }],
    '2.24.x, 2.25.0 and 2.25.1': [{ from: '2.24.0', before: '2.25.0' }, { from: '2.25.0', to: '2.25.0' }, { from: '2.25.1', to: '2.25.1' }],
    'Apache Camel versions prior to 2.24.0': [{ before: '2.24.0' }],
    'Apache Camel 4.10.x before 4.10.8, Apache Camel 4.15.0 and 4.16.0.': [{ from: '4.10.0', before: '4.10.8' }, { from: '4.15.0', to: '4.15.0' }, { from: '4.16.0', to: '4.16.0' }],
    'Apache Camel 4.14.0 through 4.14.7 (4.14.x line). Apache Camel 4.20.0.': [{ from: '4.14.0', to: '4.14.7' }, { from: '4.20.0', to: '4.20.0' }],
    '4.0.0-M1 up to 4.0.0-M3': [{ from: '4.0.0-M1', to: '4.0.0-M3' }],
  }
  for (const [text, ranges] of Object.entries(cases)) {
    assert.deepEqual(parseAffected(text), { ranges, unparsed: [] }, text)
  }
  assert.deepEqual(parseAffected('from 4.19.0 before 4.19.0').unparsed, ['4.19.0 before 4.19.0 (empty range)'])
})

test('fixed versions, project and components are read from the text', () => {
  assert.deepEqual(parseFixed('4.14.8, 4.18.3 and 4.21.0'), ['4.14.8', '4.18.3', '4.21.0'])
  assert.deepEqual(parseFixed('2.9.8, 2.12.1 and newer'), ['2.9.8', '2.12.1'])
  assert.equal(detectProject({ affected: 'This issue affects Apache Camel K: from 2.0.0 before 2.9.3', summary: '', description: '' }), 'camel-k')
  assert.equal(detectProject({ affected: 'From 4.0.0 before 4.22.1.', summary: 'Karavan applies ...', description: '' }), 'karavan')
  assert.equal(detectProject({ affected: 'From 4.0.0 before 4.22.1.', summary: 'Camel-FTP: ...', description: '' }), 'camel')
  assert.deepEqual(detectComponents('Apache Camel: Camel-SQL: Unsafe Deserialization'), ['camel-sql'])
  assert.deepEqual(detectComponents('Camel-Vertx-Http and Camel-Netty-Http: Unsafe'), ['camel-vertx-http', 'camel-netty-http'])
  assert.deepEqual(detectComponents('LDAP Injection in camel-ldap'), [])
})
