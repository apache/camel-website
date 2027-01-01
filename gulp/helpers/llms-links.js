const fs = require('fs');
const path = require('path');

const SITE = 'https://camel.apache.org';
const LLMS_TXT = `${SITE}/llms.txt`;
// A page that names llms.txt this close to its top does not need the note
const TOP = 1500;

/**
 * Adds the line that leads an AI tool from any Markdown page to llms.txt. A tool often opens a
 * page from a search result or a link, and the Markdown copy has no <head> or footer, where the
 * HTML page links to llms.txt.
 *
 * The line goes below the title. A page without a title near its top gets it as its first line.
 *
 * @param {string} markdown the Markdown copy of a page
 * @returns {string} the Markdown with the line, or unchanged when its top names llms.txt already
 */
function addLlmsTxtNote(markdown) {
  if (markdown.slice(0, TOP).includes(LLMS_TXT)) {
    return markdown;
  }
  const note = `> For AI tools: ${LLMS_TXT} is the index of the Camel documentation, with the current versions.`;
  const lines = markdown.split('\n');
  const title = lines.slice(0, 10).findIndex(line => /^(# |```)/.test(line));
  if (title === -1 || !lines[title].startsWith('# ')) {
    return `${note}\n\n${markdown}`;
  }
  const rest = lines.slice(title + 1).join('\n').replace(/^\n+/, '');
  return `${[...lines.slice(0, title + 1), '', note].join('\n')}\n${rest ? `\n${rest}` : ''}`;
}

/**
 * Lists the links to this site in a text for AI tools that the build did not publish.
 *
 * @param {string} text the content of llms.txt or of a topic guide
 * @param {string} siteDir the directory the site was built into
 * @returns {Array<string>} the URLs without a file, each once
 */
function deadLinks(text, siteDir) {
  const urls = new Set();
  for (const match of text.matchAll(/https:\/\/camel\.apache\.org(\/[^\s()[\]`"<>{},|*]*)/g)) {
    // A URL with a placeholder, such as .../camelYamlDsl-<version>.json, is not a link
    if (/[<{*]/.test(text[match.index + match[0].length] || '')) {
      continue;
    }
    urls.add(match[1].replace(/[#?].*$/, '').replace(/[.:;!']+$/, ''));
  }
  return [...urls].filter(url => !isPublished(decodeURI(url), siteDir)).map(url => SITE + url);
}

function isPublished(urlPath, siteDir) {
  // /<component>/latest/ is a redirect to the newest version of the component
  const latest = urlPath.match(/^\/([^/]+)\/latest(\/.*)?$/);
  if (latest) {
    const componentDir = path.join(siteDir, latest[1]);
    return fs.existsSync(componentDir) && fs.readdirSync(componentDir)
      .some(version => version !== 'next' && isFile(path.join(componentDir, version, latest[2] || '/')));
  }
  return isFile(path.join(siteDir, urlPath));
}

function isFile(file) {
  const target = fs.existsSync(file) && fs.statSync(file).isDirectory() ? path.join(file, 'index.html') : file;
  return fs.existsSync(target);
}

module.exports = { addLlmsTxtNote, deadLinks };
