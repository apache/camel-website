'use strict'

// Checks the front matter of every blog post, drafts included, so that the
// metadata stays consistent: known categories, lowercase GitHub handles, one
// date format and a preview. See data/blog-categories.yaml.

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const yaml = require('js-yaml')

const ROOT = path.join(__dirname, '..')
const BLOG = path.join(ROOT, 'content', 'blog')
const CATEGORIES = yaml.load(fs.readFileSync(path.join(ROOT, 'data', 'blog-categories.yaml'), 'utf8'))

// Posts dated from this day on must keep the preview short enough to be shown
// whole as the meta description in search results. Older posts are exempt.
const SHORT_PREVIEW_FROM = '2026-12-09'
const PREVIEW_MAX = 160

const HANDLE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

function posts (dir = BLOG, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) posts(full, out)
    else if (entry.name === 'index.md') out.push(full)
  }
  return out
}

// Returns the problems in one post's front matter, as strings.
function check (source) {
  const match = source.match(/^\s*---\n([\s\S]*?)\n---/)
  if (!match) return ['no front matter']
  let fm
  try {
    fm = yaml.load(match[1], { schema: yaml.JSON_SCHEMA })
  } catch (e) {
    return [`front matter is not valid YAML: ${e.reason || e.message}`]
  }
  const problems = []
  if (typeof fm.title !== 'string' || !fm.title.trim()) problems.push('title is missing')
  if (!DATE.test(String(fm.date))) problems.push(`date must be YYYY-MM-DD, not ${JSON.stringify(fm.date)}`)
  if (!Array.isArray(fm.authors) || fm.authors.length === 0) {
    problems.push('authors must list at least one GitHub handle')
  } else {
    for (const a of fm.authors) {
      if (!HANDLE.test(String(a))) problems.push(`author ${JSON.stringify(a)} must be a lowercase GitHub handle`)
    }
  }
  if (!Array.isArray(fm.categories) || fm.categories.length === 0) {
    problems.push('categories must list at least one category')
  } else {
    for (const c of fm.categories) {
      if (!CATEGORIES.includes(c)) problems.push(`category ${JSON.stringify(c)} is not in data/blog-categories.yaml`)
    }
  }
  const preview = typeof fm.preview === 'string' ? fm.preview.trim() : ''
  if (!preview) problems.push('preview is missing')
  else if (String(fm.date) >= SHORT_PREVIEW_FROM && preview.length > PREVIEW_MAX) {
    problems.push(`preview is ${preview.length} characters, at most ${PREVIEW_MAX}`)
  }
  if ('summary' in fm) problems.push('summary is not used by blog posts; put the text in preview')
  return problems
}

test('every blog post has valid front matter', () => {
  const failures = []
  for (const file of posts()) {
    for (const problem of check(fs.readFileSync(file, 'utf8'))) {
      failures.push(`${path.relative(ROOT, file)}: ${problem}`)
    }
  }
  assert.deepEqual(failures, [], `\n${failures.join('\n')}\n`)
})

test('the check reports each kind of problem', () => {
  const post = (fm) => `---\n${fm}\n---\n\nText.\n`
  const valid = [
    'title: "A post"',
    'date: 2027-01-05',
    'authors: [davsclaus, croway]',
    'categories: ["Camel", "AI"]',
    'preview: "A short preview."',
  ]
  assert.deepEqual(check(post(valid.join('\n'))), [])
  const problems = check(post([
    'title: ""',
    'date: 2027-01-05T10:00:00+01:00',
    'authors: [Croway]',
    'categories: ["Camel-K"]',
    `preview: "${'x'.repeat(161)}"`,
    'summary: "dup"',
  ].join('\n')))
  assert.deepEqual(problems, [
    'title is missing',
    'date must be YYYY-MM-DD, not "2027-01-05T10:00:00+01:00"',
    'author "Croway" must be a lowercase GitHub handle',
    'category "Camel-K" is not in data/blog-categories.yaml',
    'preview is 161 characters, at most 160',
    'summary is not used by blog posts; put the text in preview',
  ])
  // An older post may keep a long preview.
  assert.deepEqual(check(post(valid.slice(0, 4).concat(`preview: "${'x'.repeat(200)}"`).join('\n').replace('2027-01-05', '2025-01-05'))), [])
  assert.deepEqual(check('no front matter'), ['no front matter'])
})
