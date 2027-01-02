// Keeps code in running text as it was written. Asciidoctor replaces some
// signs also inside `code`: -> becomes an arrow, and ... becomes one sign with
// an invisible space. A reader who copies such code gets something that does
// not work, and a search for it finds nothing.

// What Asciidoctor puts in, and the text it stands for. It always writes these
// as numbers, so a real arrow that an author has typed is not touched.
const REPLACEMENTS = [
  ['&#8201;&#8212;&#8201;', ' -- '],
  ['&#8212;&#8203;', '--'],
  ['&#8230;&#8203;', '...'],
  ['&#8594;', '-&gt;'],
  ['&#8658;', '=&gt;'],
  ['&#8592;', '&lt;-'],
  ['&#8656;', '&lt;='],
  ['&#8217;', "'"],
  ['&#169;', '(C)'],
  ['&#174;', '(R)'],
  ['&#8482;', '(TM)'],
]

// Code in running text. The code of a block has attributes, or is in a <pre>.
const PRE_OR_CODE = /<pre\b[^>]*>[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>/g

function literalCode (html) {
  if (!html.includes('<code>')) return html
  return html.replace(PRE_OR_CODE, (code) => {
    if (code.startsWith('<pre') || !code.includes('&#')) return code
    return REPLACEMENTS.reduce((text, [entity, written]) => text.replaceAll(entity, written), code)
  })
}

function literalCodeProcessor () {
  this.process((doc, output) => literalCode(output))
}

module.exports.register = (registry, context) => {
  registry.postprocessor(literalCodeProcessor)
}

module.exports.literalCode = literalCode
