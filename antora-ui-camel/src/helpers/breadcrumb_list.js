'use strict'

// as the remove_markup helper does: Antora loads each helper on its own, so one cannot require another
const removeMarkup = (text) => text.replace(/<[^>]*>/g, '').trim()

/**
 * The schema.org BreadcrumbList of a page, as JSON for a <script type="application/ld+json">: the site,
 * the component, the version (versioned components only) and the page's own breadcrumbs.
 *
 * Returns nothing for a page without a component, such as the 404 page, which has no trail to describe.
 * JSON.stringify escapes the names, which may contain quotes, and `<` is escaped too so that no name can
 * end the script element.
 */
module.exports = (site, page) => {
  if (!page || !page.component) return undefined
  const base = site.url || ''
  const version = page.componentVersion || {}
  const items = [
    { name: site.title, item: `${base}/` },
    { name: page.component.title, item: base + page.component.url },
  ]
  // an unversioned component (the user manual) has the version '', which Antora displays as 'default'
  if (version.version) items.push({ name: version.displayVersion, item: base + version.url })
  for (const crumb of page.breadcrumbs || []) {
    const url = crumb.url && crumb.urlType === 'internal' ? crumb.url : version.url
    items.push({ name: removeMarkup(crumb.content), item: base + url })
  }
  const list = {
    '@context': 'http://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, ...item })),
  }
  return JSON.stringify(list, null, 2).replace(/</g, '\\u003c')
}
