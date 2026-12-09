// Gives the links that have no text an accessible name, or takes them out of
// the accessibility tree, so that a screen reader does not announce only
// "link" (html-validate wcag/h30).

// An empty <a class="anchor"> link that Asciidoctor adds to each section
// title (sectanchors), and that the component docs add to each option row.
const EMPTY_ANCHOR_LINK = /<a\b([^>]*\bclass="anchor"[^>]*)><\/a>/g

// A link whose only content is an icon with a title, as Asciidoctor writes
// link:#target[icon:question-circle[title=More information]].
const ICON_ONLY_LINK = /<a\b([^>]*)>(<span class="icon"><i\b[^>]*\btitle="([^"]+)"[^>]*><\/i><\/span>)<\/a>/g

const HAS_ARIA = /\saria-(hidden|label|labelledby)=/

// The heading or option name next to an anchor link already says what it
// points to, so the link is hidden from assistive technology and taken out of
// the tab order. The Hugo pages write their anchors the same way
// (layouts/release-note/single.html). A mouse click still works.
function hideAnchorLinks (html) {
  if (!html.includes('class="anchor"')) return html
  return html.replace(EMPTY_ANCHOR_LINK, (tag, attributes) => {
    if (HAS_ARIA.test(attributes)) return tag
    return `<a${attributes} aria-hidden="true" tabindex="-1"></a>`
  })
}

// An icon-only link takes the icon's title as its accessible name.
function labelIconLinks (html) {
  if (!html.includes('<span class="icon">')) return html
  return html.replace(ICON_ONLY_LINK, (tag, attributes, icon, title) => {
    if (HAS_ARIA.test(attributes)) return tag
    return `<a${attributes} aria-label="${title}">${icon}</a>`
  })
}

function anchorLinks () {
  this.process((doc, output) => labelIconLinks(hideAnchorLinks(output)))
}

module.exports.register = (registry, context) => {
  registry.postprocessor(anchorLinks)
}

module.exports.hideAnchorLinks = hideAnchorLinks
module.exports.labelIconLinks = labelIconLinks
