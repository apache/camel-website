// An empty <a class="anchor"> link that Asciidoctor adds to each section
// title (sectanchors), and that the component docs add to each option row.
const EMPTY_ANCHOR_LINK = /<a\b([^>]*\bclass="anchor"[^>]*)><\/a>/g

// These links have no text, so a screen reader announces only "link", and
// html-validate reports wcag/h30 for each. The heading or option name next to
// the link already says what it points to, so the link is hidden from
// assistive technology and taken out of the tab order. The Hugo pages already
// write their anchors this way (layouts/release-note/single.html). A mouse
// click still works. A link that already has aria-hidden or an aria-label is
// left as it is.
function hideAnchorLinks (html) {
  if (!html.includes('class="anchor"')) return html
  return html.replace(EMPTY_ANCHOR_LINK, (tag, attributes) => {
    if (/\saria-(hidden|label)=/.test(attributes)) return tag
    return `<a${attributes} aria-hidden="true" tabindex="-1"></a>`
  })
}

function anchorLinks () {
  this.process((doc, output) => hideAnchorLinks(output))
}

module.exports.register = (registry, context) => {
  registry.postprocessor(anchorLinks)
}

module.exports.hideAnchorLinks = hideAnchorLinks
