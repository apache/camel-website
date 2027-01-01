'use strict'

const LABELS = {
  breaking: 'Breaking',
  behavior: 'Behavior change',
  deprecation: 'Deprecation',
  info: 'Good to know',
}
const BADGE = /<div class="paragraph">\s*<p><span class="upgrade-impact-(\w+)">[^<]*<\/span><\/p>/g

/**
 * The number of entries per impact of an upgrade guide, whose entries start with a badge such as
 * [.upgrade-impact-breaking]#Breaking#. The counts go between the introduction and the entries, so the
 * contents are returned in two parts. Undefined for a page that has no such entries.
 */
module.exports = (contents) => {
  const html = contents ? contents.toString() : ''
  const found = [...html.matchAll(BADGE)].map(([, impact]) => impact)
  const impacts = Object.entries(LABELS)
    .map(([impact, label]) => ({ impact, label, count: found.filter((it) => it === impact).length }))
    .filter(({ count }) => count)
  const total = impacts.reduce((sum, { count }) => sum + count, 0)
  if (!total) return undefined
  const start = Math.max(html.indexOf('<div class="sect1">'), 0)
  return { total, one: total === 1, impacts, before: html.slice(0, start), after: html.slice(start) }
}
