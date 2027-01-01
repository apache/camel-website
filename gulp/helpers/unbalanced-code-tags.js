'use strict';

/*
 * AsciiDoc reads a `*` in code as the start of bold text, and a `#` as the start
 * of marked text. So a line with both `camel.ssl.*` and `camel.http.*` becomes
 *
 *   <code>camel.ssl.<strong></code> and <code>camel.http.</strong></code>
 *
 * The tags cross, which is not valid HTML, and a browser shows the text between
 * them in bold. This removes the tags that are not opened and closed inside the
 * same <code>. It cannot bring back the star: it may have been a `*` or a `**`,
 * so that is for the page in the documentation to fix.
 */
const CODE = /(<code\b[^>]*>)((?:(?!<\/?code\b)[\s\S])*)(<\/code>)/g;
const PARAGRAPH = /(<p\b[^>]*>)((?:(?!<\/?p\b)[\s\S])*)(<\/p>)/g;
const FORMATTING = /<(\/?)(strong|em|mark)(?=[\s>])[^>]*>/g;

// The formatting tags in the HTML that have no partner
function withoutPartner(html) {
  const open = [];
  const stray = [];
  for (const { 1: slash, 2: name, index } of html.matchAll(FORMATTING)) {
    if (!slash) {
      open.push({ name, index });
    } else if (open.length && open[open.length - 1].name === name) {
      open.pop();
    } else {
      stray.push({ name, index });
    }
  }
  return { open, stray };
}

function removeTags(html, tags) {
  const remove = new Set(tags.map(({ index }) => index));
  return html.replace(FORMATTING, (tag, _slash, _name, index) => remove.has(index) ? '' : tag);
}

function removeUnbalancedTags(html) {
  let changed = false;
  const fixed = html.replace(CODE, (all, start, content, end) => {
    const { open, stray } = withoutPartner(content);
    if (open.length + stray.length === 0) {
      return all;
    }
    changed = true;
    return start + removeTags(content, [...open, ...stray]) + end;
  });
  if (!changed) {
    return html;
  }
  // Bold text may also begin before the code and end inside it, or the other way
  // around. Then the paragraph now has a tag with no partner.
  return fixed.replace(PARAGRAPH, (_, start, content, end) => {
    const { open, stray } = withoutPartner(content);
    return start + removeTags(content, stray) + open.reverse().map(({ name }) => `</${name}>`).join('') + end;
  });
}

module.exports = { removeUnbalancedTags };
