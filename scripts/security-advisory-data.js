#!/usr/bin/env node
'use strict'

// Keeps data/security-advisories.yaml in step with the advisories in
// content/security.
//
// The advisory pages describe the affected and fixed versions in free text
// ("From 4.0.0 before 4.18.5, from 4.19.0 before 4.22.1."). The /security/
// filters and the "Security fixes in this release" section of the release
// notes need them as data, so this script parses the text into version ranges
// and writes them to the data file, keyed by CVE id.
//
// The data lives in its own file rather than in the advisory front matter
// because each CVE-*.md is signed byte for byte as CVE-*.txt.asc: adding a
// field to an already published advisory would make the page differ from the
// signed text. A new advisory may carry project, components, affected_ranges
// and fixed_versions in its front matter before it is signed instead; those
// take precedence over the data file, and the advisory then needs no entry.
//
// Usage:
//   node scripts/security-advisory-data.js           add entries for advisories that have none
//   node scripts/security-advisory-data.js --check   exit 1 if an advisory has no structured data
//
// Existing entries are never rewritten, so corrections made by hand stay.
// Review what the script adds: it reports every part of the text it could not
// parse, and it only finds components named as a "Camel-Xxx:" summary prefix.

const fs = require('node:fs')
const path = require('node:path')
const yaml = require('js-yaml')

const ROOT = path.join(__dirname, '..')
const CONTENT_DIR = path.join(ROOT, 'content', 'security')
const DATA_FILE = path.join(ROOT, 'data', 'security-advisories.yaml')

const VERSION = '\\d+\\.\\d+\\.\\d+(?:-[A-Za-z0-9.]+)?'
const STRUCTURED_FIELDS = ['project', 'components', 'affected_ranges', 'fixed_versions']

const HEADER = `# Structured data for the security advisories in content/security, keyed by
# CVE id. It drives the filters on /security/ and the "Security fixes in this
# release" section of the release notes. The advisory pages themselves are
# signed (CVE-*.txt.asc), so this data is kept here instead of in their front
# matter. Run \`node scripts/security-advisory-data.js\` after adding an
# advisory, then review the new entry.
#
#   project          release category id from data/release-categories.yaml
#                    (camel, camel-k, camel-quarkus, ...), or karavan
#   components       artifact ids, e.g. camel-aws2-s3; empty when the issue is
#                    not tied to particular components
#   affected_ranges  {from: V, before: V} covers from <= v < before,
#                    {from: V, to: V} covers from <= v <= to; a missing from
#                    means every earlier version
#   fixed_versions   the releases that first contain the fix, one per line
`

function versionPattern (source) {
  return new RegExp(source.replaceAll('V', `(${VERSION})`), 'i')
}

const RANGE_PATTERNS = [
  [versionPattern('^V before V$'), (m) => ({ from: m[1], before: m[2] })],
  [versionPattern('^V (?:up to|through) V$'), (m) => ({ from: m[1], to: m[2] })],
  [versionPattern('^(?:versions )?prior to V$'), (m) => ({ before: m[1] })],
  [/^(\d+)\.(\d+)\.x before (\d+\.\d+\.\d+)$/i, (m) => ({ from: `${m[1]}.${m[2]}.0`, before: m[3] })],
  [/^(\d+)\.(\d+)\.x$/i, (m) => ({ from: `${m[1]}.${m[2]}.0`, before: `${m[1]}.${Number(m[2]) + 1}.0` })],
  [versionPattern('^V$'), (m) => ({ from: m[1], to: m[1] })],
]

function parseVersion (version) {
  const [core, qualifier] = String(version).split('-', 2)
  return { parts: core.split('.').map(Number), qualifier }
}

// Orders versions numerically; a qualified version (4.0.0-M1) sorts before
// the release it precedes, and qualifiers compare as text (M1 < M3 < RC1).
function compareVersions (a, b) {
  const va = parseVersion(a)
  const vb = parseVersion(b)
  for (let i = 0; i < Math.max(va.parts.length, vb.parts.length); i++) {
    const d = (va.parts[i] || 0) - (vb.parts[i] || 0)
    if (d !== 0) return Math.sign(d)
  }
  if (va.qualifier === vb.qualifier) return 0
  if (!va.qualifier) return 1
  if (!vb.qualifier) return -1
  return va.qualifier < vb.qualifier ? -1 : 1
}

function inRange (version, range) {
  if (range.from && compareVersions(version, range.from) < 0) return false
  if (range.before) return compareVersions(version, range.before) < 0
  if (range.to) return compareVersions(version, range.to) <= 0
  return true
}

function isEmptyRange (range) {
  if (!range.from) return false
  if (range.before) return compareVersions(range.from, range.before) >= 0
  return compareVersions(range.from, range.to) > 0
}

// Parses the free-text affected versions into ranges. Returns the ranges and
// the parts of the text that matched no pattern or described an empty range.
function parseAffected (text) {
  const ranges = []
  const unparsed = []
  const cleaned = String(text)
    .replace(/^.*?This issue affects Apache Camel [A-Za-z ]+:/i, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\.\s*$/, '')
  for (let segment of cleaned.split(/\.\s+|,\s*|\s+and\s+/)) {
    segment = segment.trim()
      .replace(/^and\s+/i, '')
      .replace(/^apache camel\s+/i, '')
      .replace(/^from\s+/i, '')
      .replace(/\s+/g, ' ')
    if (!segment) continue
    const match = RANGE_PATTERNS.map(([re, build]) => [segment.match(re), build]).find(([m]) => m)
    if (!match) {
      unparsed.push(segment)
      continue
    }
    const range = match[1](match[0])
    if (isEmptyRange(range)) unparsed.push(`${segment} (empty range)`)
    else ranges.push(range)
  }
  return { ranges, unparsed }
}

function parseFixed (text) {
  return [...String(text).matchAll(new RegExp(VERSION, 'g'))].map((m) => m[0])
}

function detectProject (fm) {
  const text = `${fm.affected} ${fm.summary} ${fm.description}`
  if (/Apache Camel K\b|^Camel K\b/.test(text) || /^Camel K\b/.test(fm.summary)) return 'camel-k'
  if (/Apache Camel Quarkus|^Camel Quarkus\b/.test(text) || /^Camel Quarkus\b/.test(fm.summary)) return 'camel-quarkus'
  if (/Apache Camel Karavan/.test(text) || /^Karavan\b/.test(fm.summary)) return 'karavan'
  return 'camel'
}

// Finds components named as a summary prefix: "Camel-AWS2-S3: ...",
// "Apache Camel: Camel-SQL: ...", "Camel-CXF and Camel-Knative ...".
function detectComponents (summary) {
  const m = String(summary).match(/^(?:Apache Camel:\s*)?(Camel-[A-Za-z0-9-]+(?:\s+and\s+Camel-[A-Za-z0-9-]+)*)/)
  if (!m) return []
  return m[1].split(/\s+and\s+/).map((name) => name.toLowerCase())
}

function readAdvisories () {
  return fs.readdirSync(CONTENT_DIR)
    .filter((f) => /^CVE-.*\.md$/.test(f))
    .map((f) => {
      const text = fs.readFileSync(path.join(CONTENT_DIR, f), 'utf8')
      const fm = yaml.load(text.split(/^---$/m)[1])
      return { file: f, fm }
    })
}

function readData () {
  if (!fs.existsSync(DATA_FILE)) return {}
  return yaml.load(fs.readFileSync(DATA_FILE, 'utf8')) || {}
}

function hasStructuredFrontMatter (fm) {
  return STRUCTURED_FIELDS.every((field) => field in fm)
}

function buildEntry (fm) {
  const { ranges, unparsed } = parseAffected(fm.affected)
  return {
    entry: {
      project: detectProject(fm),
      components: detectComponents(fm.summary),
      affected_ranges: ranges,
      fixed_versions: parseFixed(fm.fixed),
    },
    unparsed,
  }
}

function cveOrder (a, b) {
  const [, ya, na] = a.split('-').map(Number)
  const [, yb, nb] = b.split('-').map(Number)
  return yb - ya || nb - na
}

const q = (v) => JSON.stringify(String(v))

function renderRange (range) {
  return '{' + ['from', 'before', 'to'].filter((k) => range[k]).map((k) => `${k}: ${q(range[k])}`).join(', ') + '}'
}

function renderData (data) {
  const lines = [HEADER]
  for (const cve of Object.keys(data).sort(cveOrder)) {
    const e = data[cve]
    lines.push(`${cve}:`)
    lines.push(`  project: ${e.project}`)
    lines.push(`  components: [${(e.components || []).join(', ')}]`)
    if (e.affected_ranges.length === 0) lines.push('  affected_ranges: []')
    else {
      lines.push('  affected_ranges:')
      for (const range of e.affected_ranges) lines.push(`    - ${renderRange(range)}`)
    }
    lines.push(`  fixed_versions: [${e.fixed_versions.map(q).join(', ')}]`)
  }
  return lines.join('\n') + '\n'
}

function main (args) {
  const data = readData()
  const missing = readAdvisories().filter(({ fm }) => !data[fm.cve] && !hasStructuredFrontMatter(fm))
  if (args.includes('--check')) {
    for (const { file } of missing) console.error(`${file}: no entry in data/security-advisories.yaml`)
    process.exit(missing.length ? 1 : 0)
  }
  for (const { file, fm } of missing) {
    const { entry, unparsed } = buildEntry(fm)
    data[fm.cve] = entry
    console.log(`added ${fm.cve} (${entry.project}; ${entry.components.join(', ') || 'no components found'})`)
    for (const part of unparsed) console.warn(`  ${file}: could not parse affected "${part}"`)
    if (entry.fixed_versions.length === 0) console.warn(`  ${file}: no fixed versions found in "${fm.fixed}"`)
  }
  if (missing.length) fs.writeFileSync(DATA_FILE, renderData(data))
  else console.log('every advisory has structured data')
}

module.exports = { compareVersions, inRange, parseAffected, parseFixed, detectProject, detectComponents, renderData, readAdvisories, readData, DATA_FILE }

if (require.main === module) main(process.argv.slice(2))
