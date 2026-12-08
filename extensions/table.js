// The start and end tags of tables and table sections, and the start tag of a header cell.
const TABLE_TOKENS = /<(\/?)(table|thead|tbody|tfoot)\b[^>]*>|<th(?=[\s>])[^>]*>/g

// Adds a scope to every header cell, so that screen readers tie each cell to
// its header (html-validate wcag/h63). A header cell in <thead> heads a
// column. One in <tbody> or <tfoot> comes from a header-style column (h|) and
// heads a row. A stack tracks nested tables (a| cells). A cell that already
// has a scope, or that is not inside a table section, is left unchanged.
function addHeaderScope (html) {
  if (!html.includes('<th')) return html
  const sections = []
  return html.replace(TABLE_TOKENS, (tag, closing, section) => {
    if (section) {
      if (closing) sections.pop()
      else sections.push(section)
      return tag
    }
    const current = sections[sections.length - 1]
    if (!current || current === 'table' || /\sscope=/.test(tag)) return tag
    return tag.replace(/^<th/, `<th scope="${current === 'thead' ? 'col' : 'row'}"`)
  })
}

function responsiveTables () {
  this.process((doc, output) => {
    return addHeaderScope(output).replace(/<table/g, '<div class="table-wrapper"><table').replace(/<\/table>/g, '</table></div>')
  })
}

module.exports.register = (registry, context) => {
  registry.postprocessor(responsiveTables)
}

module.exports.addHeaderScope = addHeaderScope
