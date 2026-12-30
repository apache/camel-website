const { JSDOM } = require('jsdom');
const { parse, valid } = require('node-html-parser');

/**
 * Converts the main content of one rendered HTML page to Markdown.
 *
 * @param {string} htmlContent the full HTML page
 * @param {TurndownService} turndownService configured Turndown instance
 * @param {{articleOnly?: boolean}} [options] articleOnly: only accept an article.doc as the main
 *   content, so list and section pages that merely have a <main> are not converted
 * @returns {{markdown: string|null, repaired: boolean}} the Markdown (null when the page has no
 *   main content), and whether the HTML was malformed and had to be repaired before parsing
 */
function convertPage(htmlContent, turndownService, { articleOnly = false } = {}) {
  // node-html-parser cannot repair mis-nested inline tags (Asciidoctor emits them for a `*` inside
  // backticks): it unwraps every unclosed ancestor, article.doc included. Let jsdom's HTML5 parser
  // repair such pages the way browsers do; it is much slower, so only malformed pages go through it.
  const repaired = !valid(htmlContent);
  const root = parse(repaired ? new JSDOM(htmlContent).serialize() : htmlContent);

  // Extract only the main article content
  // Try different selectors based on Antora and Hugo structure
  let mainContent = root.querySelector('article.doc');
  if (!mainContent && !articleOnly) {
    mainContent = root.querySelector('main') ||
                  root.querySelector('.article') ||
                  root.querySelector('article');
  }

  if (!mainContent) {
    return { markdown: null, repaired };
  }

  if (mainContent.classList.contains('post')) {
    trimBlogPost(mainContent);
  }

  // Remove navigation elements, headers, footers, the embedded table of contents and the eyebrow
  // label above the title (the Antora UI puts the component title there, e.g. "User manual")
  const elementsToRemove = mainContent.querySelectorAll('nav, header, footer, .nav, .navbar, .toolbar, aside.toc, .doc-eyebrow');
  elementsToRemove.forEach(el => el.remove());

  // Remove anchor links (they are just UI navigation aids)
  const anchors = mainContent.querySelectorAll('a.anchor');
  anchors.forEach(el => el.remove());

  // Clean up table cells by unwrapping div.content and div.paragraph wrappers
  const tableCells = mainContent.querySelectorAll('td.tableblock, th.tableblock');
  tableCells.forEach(cell => {
    let html = cell.innerHTML;
    // Unwrap <div class="content"><div class="paragraph"><p>...</p></div></div>
    html = html.replace(/<div class="content"><div class="paragraph">\s*<p>(.*?)<\/p>\s*<\/div><\/div>/gs, '$1');
    // Unwrap <div class="content"><div id="..." class="paragraph"><p>...</p></div></div>
    html = html.replace(/<div class="content"><div[^>]*class="paragraph"[^>]*>\s*<p>(.*?)<\/p>\s*<\/div><\/div>/gs, '$1');
    // Also handle simple <p class="tableblock">...</p> wrappers
    html = html.replace(/<p class="tableblock">(.*?)<\/p>/gs, '$1');
    cell.set_content(html);
  });

  labelTabPanels(mainContent);
  convertCategories(mainContent);
  convertFactTables(mainContent);

  // A row of a Markdown table is one line, so a line break in a cell would end the table
  mainContent.querySelectorAll('td br').forEach(br => br.replaceWith(' '));

  // Convert to Markdown
  let markdown = turndownService.turndown(mainContent.innerHTML);

  // Update links to point to .md files instead of .html
  // Replace https://camel.apache.org/**/*.html with https://camel.apache.org/**/*.md
  markdown = markdown.replace(/(https:\/\/camel\.apache\.org\/[^)\s]*?)\.html/g, '$1.md');
  // Replace relative links *.html and *.html#section with *.md; a page of another site has no Markdown
  markdown = markdown.replace(/\]\((?![a-z][a-z0-9+.-]*:|\/\/)([^)\s]+?)\.html(#[^)\s]*)?\)/gi, ']($1.md$2)');

  return { markdown, repaired };
}

/**
 * Puts the name of each tab above its content. The names are a list of their own in the HTML, so in
 * Markdown it would not show which code block is for which tab.
 *
 * @param {HTMLElement} content the main content of the page
 */
function labelTabPanels(content) {
  content.querySelectorAll('.tabs').forEach(tabs => {
    const names = new Map(tabs.querySelectorAll('.tablist li.tab')
      .map(tab => [tab.getAttribute('id'), tab.querySelector('p')?.innerHTML ?? tab.innerHTML]));
    const panels = tabs.querySelectorAll('.tabpanel')
      .filter(panel => names.has(panel.getAttribute('aria-labelledby')));
    if (panels.length === 0) {
      return;
    }
    tabs.querySelector('.tablist').remove();
    panels.forEach(panel => panel.insertAdjacentHTML('afterbegin',
      `<p><strong>${names.get(panel.getAttribute('aria-labelledby'))}</strong></p>`));
  });
}

/**
 * Turns the category badges of a component into plain words. They link to the list of components,
 * filtered by a script, which is of no use in Markdown. In that list they follow the description.
 *
 * @param {HTMLElement} content the main content of the page
 */
function convertCategories(content) {
  new Set(content.querySelectorAll('a.component-category').map(badge => badge.parentNode)).forEach(cell => {
    const names = cell.querySelectorAll('a.component-category').map(badge => badge.text.trim()).join(', ');
    const text = cell.innerHTML.replace(/<a\b[^>]*\bclass="component-category"[^>]*>.*?<\/a>\s*/gs, '').trim();
    const description = text.replace(/<br\s*\/?>$/, '').trim();
    cell.set_content(description ? `${description} (${names})` : names);
  });
}

/**
 * Turns a table that has a heading in each row, and none on top, into a list. A Markdown table needs
 * the headings on top, so such a table (the quick facts of a component) would stay HTML.
 *
 * @param {HTMLElement} content the main content of the page
 */
function convertFactTables(content) {
  content.querySelectorAll('table.tableblock').forEach(table => {
    const rows = table.querySelectorAll('tr').map(row => [...row.childNodes].filter(cell => cell.tagName));
    const facts = rows.length > 0 && !table.querySelector('thead')
      && rows.every(cells => cells.length === 2 && cells[0].tagName === 'TH' && cells[1].tagName === 'TD');
    if (facts) {
      table.replaceWith(`<ul>${rows.map(([name, value]) =>
        `<li><strong>${name.innerHTML}</strong>: ${value.innerHTML}</li>`).join('')}</ul>`);
    }
  });
}

/**
 * Reduces a rendered blog post (layouts/blog/post.html) to its title, lead and body, with the
 * date, authors and categories from the rail folded into one line under the title. The rail
 * itself (avatars, share links, table of contents, previous/next), the "All posts" link, the
 * featured image and the related posts are page chrome and are dropped.
 *
 * @param {HTMLElement} article the article.post element
 */
function trimBlogPost(article) {
  const date = article.querySelector('time.post-date')?.getAttribute('datetime');
  const authors = article.querySelectorAll('.post-author-name').map(el => el.text.trim());
  const categories = article.querySelectorAll('.post-tags a').map(el => el.text.trim());

  article.querySelectorAll('a.post-back, .post-tags, aside.post-rail, img.featured, section.post-related')
    .forEach(el => el.remove());

  const byline = [
    date && `Published ${date}`,
    authors.length && `by ${authors.join(', ')}`,
    categories.length && `in ${categories.join(', ')}`
  ].filter(Boolean).join(' ');
  const title = article.querySelector('h1.post-title');
  if (byline && title) {
    title.insertAdjacentHTML('afterend', `<p>${byline}</p>`);
  }
}

/**
 * Points links at other website pages and blog posts to their Markdown mirror. Hugo pages link
 * to each other by directory (`../camel-dna/`, `/blog/2026/07/some-post/#section`); where that
 * page has a mirror, the link gets `index.md` appended so a reader stays in Markdown, like the
 * `.html` links that convertPage already rewrites to `.md`.
 *
 * @param {string} markdown the converted page
 * @param {string} pagePath site-relative path of this page's Markdown, e.g. /trust/index.md
 * @param {(path: string) => boolean} hasMirror whether a site-relative Markdown path exists
 * @returns {string} the Markdown with the links rewritten
 */
function rewriteDirectoryLinks(markdown, pagePath, hasMirror) {
  const site = 'https://camel.apache.org';
  return markdown.replace(/\]\(([^)\s]*\/)(#[^)\s]*)?\)/g, (match, target, fragment = '') => {
    let resolved;
    try {
      resolved = new URL(target, site + pagePath);
    } catch {
      return match;
    }
    if (resolved.origin !== site || !hasMirror(`${resolved.pathname}index.md`)) {
      return match;
    }
    return `](${target}index.md${fragment})`;
  });
}

module.exports = { convertPage, rewriteDirectoryLinks };
