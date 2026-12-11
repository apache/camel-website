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

  // Reads the script body from the DOM. html-validate 9 removed the plugin
  // `setup(source)` hook this used to slice the raw source with, after which
  // the rule silently checked nothing.
  setup() {
    this.on("dom:ready", event => {
      event.document.querySelectorAll('script[type="application/ld+json"]').forEach(script => {
        try {
          JSON.parse(script.textContent);
        } catch (err) {
          this.report(script, `Unable to parse JSON-LD as JSON: ${err}`);
        }
      });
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
      // Antora docs pages are checked too: their description is the page's
      // :description: or, failing that, a paragraph of the page
      // (antora-ui-camel/src/helpers/page_description.js). A docs page without
      // either needs a :description: in its docs repo.
      if (!isIndexablePage(document)) {
        return;
      }
      const meta = document.querySelector('meta[name="description"]');
      if (meta === null) {
        const fix = isAntoraPage(document)
          ? 'add a `:description:` to the page in its docs repo'
          : 'add `description` (or `preview` for blog posts) to the front matter';
        this.report(document.querySelector('html'), `Missing <meta name="description">, ${fix}`);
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

module.exports = {
  rules: {
    "camel/title": HtmlTitle,
    "camel/relative-links": RelativeLinks,
    "camel/structured-data": StructuredData,
    "camel/meta-description": MetaDescription,
    "camel/og-image": OpenGraphImage
  }
};
