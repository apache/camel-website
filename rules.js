const Rule = require("html-validate").Rule;

class HtmlTitle extends Rule {
  documentation(context) {
    return {
      description: "Title of the page must be defined"
    };
  }

  setup() {
    this.on("dom:ready", event => {
      const title = event.document.querySelector('html head title');
      if (title === null) {
        this.report(event.document.querySelector('html'), "Missing <title> tag in the <head>");
      }
      else if (!title.textContent || title.textContent.trim().length === 0) {
        this.report(title, "No title specified");
      }
      else if (title.textContent[0] === '-') {
        this.report(title, "Title starts with the dash `-`, add the `title` front matter to the Hugo content");
      }
      else if (title.textContent.startsWith('Untitled')) {
        this.report(title, "Title starts with the `Untitled` make sure that the Asciidoc file starts with level 1 heading");
      }
    });
  }
}

class RelativeLinks extends Rule {
  documentation(context) {
    return {
      description: "Within the Camel site we should use only relative links"
    };
  }

  setup() {
    this.on("dom:ready", event => {
      const anchors = event.document.getElementsByTagName('a');
      if (anchors === null) {
        return;
      }
      anchors.forEach(a => {
        const href = a.getAttribute("href");
        if (href && href.value.startsWith("https://camel.apache.org")) {
          this.report(a, `For links within camel.apache.org use relative links, found: ${href.value}`);
        }
      });
    });
  }
}

class StructuredData extends Rule {
  documentation(context) {
    return {
      description: "Validates JSON-LD according to schema.org"
    };
  }

  setup() {
    let start = -1;

    this.on('tag:open', event => {
      if (event.target.nodeName === 'script') {
        start = event.target.location.offset;
      }
    });

    this.on('tag:close', async event => {
      const tag = event.previous;
      if (event.target.nodeName === 'script' && tag.hasAttribute('type') && tag.getAttribute('type').value === 'application/ld+json') {
        const startIdx = data.indexOf('>', start) + 1;
        const endIdx = event.target.location.offset - 1; // omit the opening tag angled bracket
        const content = data.substring(startIdx, endIdx);
        try {
          JSON.parse(content);
        } catch (err) {
          this.report(tag, `Unable to parse JSON-LD as JSON: ${err}`);
        }
      }
    });
  }
}

// Pages that are not indexed on their own: alias redirects (meta refresh) and
// pages marked noindex. The static link-checker workaround pages and other
// files without a canonical link are not pages search engines should list.
function isIndexablePage (document) {
  if (document.querySelector('meta[http-equiv="refresh"]') !== null) return false;
  const robots = document.querySelector('meta[name="robots"]');
  if (robots !== null && robots.hasAttribute('content') && /noindex/i.test(robots.getAttribute('content').value)) return false;
  return document.querySelector('link[rel="canonical"]') !== null;
}

function isAntoraPage (document) {
  const generator = document.querySelector('meta[name="generator"]');
  return generator !== null && generator.hasAttribute('content') && generator.getAttribute('content').value.startsWith('Antora');
}

class MetaDescription extends Rule {
  documentation(context) {
    return {
      description: "Pages must have a non-empty <meta name=\"description\">, it is the snippet search engines show and the fallback for link previews"
    };
  }

  setup() {
    this.on("dom:ready", event => {
      const document = event.document;
      // NOTE Antora pages fall back to the first paragraph of the page, which a
      // page without any paragraph does not have; they are checked once a full
      // build shows none of them is left without a description.
      if (!isIndexablePage(document) || isAntoraPage(document)) {
        return;
      }
      const meta = document.querySelector('meta[name="description"]');
      if (meta === null) {
        this.report(document.querySelector('html'), 'Missing <meta name="description">, add `description` (or `preview` for blog posts) to the front matter');
      } else if (!meta.hasAttribute('content') || meta.getAttribute('content').value.trim().length === 0) {
        this.report(meta, "Empty <meta name=\"description\">");
      }
    });
  }
}

class OpenGraphImage extends Rule {
  documentation(context) {
    return {
      description: "og:image must be an absolute URL to a raster image, social platforms do not render SVG"
    };
  }

  setup() {
    this.on("dom:ready", event => {
      const document = event.document;
      if (!isIndexablePage(document)) {
        return;
      }
      const meta = document.querySelector('meta[property="og:image"]');
      if (meta === null) {
        this.report(document.querySelector('html'), 'Missing <meta property="og:image">');
        return;
      }
      const url = meta.hasAttribute('content') ? meta.getAttribute('content').value : '';
      if (!/^https?:\/\//.test(url)) {
        this.report(meta, `og:image must be an absolute URL, found: ${url}`);
      } else if (/\.svg(\?|#|$)/i.test(url)) {
        this.report(meta, `og:image must not be an SVG, found: ${url}`);
      }
    });
  }
}

let data;

module.exports = {
  setup(source) {
    data = source.data;
  },
  rules: {
    "camel/title": HtmlTitle,
    "camel/relative-links": RelativeLinks,
    "camel/structured-data": StructuredData,
    "camel/meta-description": MetaDescription,
    "camel/og-image": OpenGraphImage
  }
};
