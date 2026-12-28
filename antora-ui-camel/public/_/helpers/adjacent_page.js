'use strict'

/**
 * The previous or next page of the menu that is in the same docs as the page. Antora's own page.previous
 * and page.next also go to the pages of other docs that are in the menu, and those have no link back.
 */
module.exports = (page, direction) => {
  const own = ({ url, urlType }) => urlType === 'internal' && isWithin(url, page.componentVersion)
  const entries = flatten(page.navigation || [])
  const current = entries.findIndex(({ url }) => url === page.url)
  // A page that is not in the menu, such as the start page
  const fallback = page[direction] && own(page[direction]) ? page[direction] : undefined
  if (current < 0) return fallback
  const candidates = direction === 'next' ? entries.slice(current + 1) : entries.slice(0, current).reverse()
  return candidates.find((entry) => own(entry) && entry.url !== page.url) || fallback
}

function flatten (items) {
  return items.flatMap((item) => [...(item.url ? [item] : []), ...flatten(item.items || [])])
}

function isWithin (url, componentVersion) {
  // The start page is in the folder of the docs, /manual/index.html
  return url.startsWith(componentVersion.url.slice(0, componentVersion.url.lastIndexOf('/') + 1)) && !url.includes('#')
}
