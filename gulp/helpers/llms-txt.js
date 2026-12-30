const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { SCHEMA_FILES, yamlSchemas } = require('./yaml-schema');

const ROOT = path.join(__dirname, '../..');

// Placeholders in llms-txt-template.md that the build fills in
const BUNDLE_MARKER = '<!-- offline-bundles -->';
const VERSIONS_MARKER = '<!-- current-versions -->';
const STAT_MARKER = /<!-- stat:([a-z]+) -->/g;
const VERSION_MARKER = /<!-- version:([a-z]+) -->/g;
// The URL of a YAML DSL schema of the latest release: <!-- schema:canonical --> or <!-- schema:classic -->
const SCHEMA_MARKER = /<!-- schema:([a-z]+) -->/g;
// The list of YAML DSL schemas per supported version
const SCHEMAS_MARKER = '<!-- yaml-schemas -->';

// The topic guides llms.txt links to, in the order llms-full.txt joins them. Each is
// llms-txt-guides/<name>.md, published at /llms/<name>.md.
const GUIDES = ['routes', 'dependencies', 'cli', 'production', 'upgrade', 'migration', 'ai', 'whats-new', 'project'];
const GUIDES_DIR = path.join(ROOT, 'llms-txt-guides');

const BUNDLE_DOWNLOAD_BASE = 'https://github.com/apache/camel-website/releases/download';
const SITE = 'https://camel.apache.org';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'];

/**
 * Lists the Camel versions that have versioned documentation built into the site, newest first.
 * Antora writes one directory per documented branch (4.18.x, 4.22.x, ...) next to the unversioned
 * `latest` and `next` aliases, so the site build itself is the source of truth for which offline
 * bundles exist.
 *
 * @param {string} componentsDir - Directory holding the versioned component docs
 * @returns {Array<string>} major.minor versions, e.g. ['4.22', '4.18']
 */
function bundleVersions(componentsDir = 'public/components') {
  if (!fs.existsSync(componentsDir)) {
    return [];
  }
  return fs.readdirSync(componentsDir)
    .filter(name => /^\d+\.\d+\.x$/.test(name))
    .map(name => name.replace(/\.x$/, ''))
    .sort(compareVersions)
    .reverse();
}

/**
 * Compares dotted version numbers numerically, so 4.10 sorts after 4.9.
 */
function compareVersions(a, b) {
  const aParts = a.split('.').map(Number);
  const bParts = b.split('.').map(Number);
  for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
    const diff = (aParts[i] || 0) - (bParts[i] || 0);
    if (diff !== 0) {
      return diff;
    }
  }
  return 0;
}

function minorOf(version) {
  return version.split('.').slice(0, 2).join('.');
}

/**
 * Reads the Apache Camel (core) release notes, the same pages the download page lists releases
 * from.
 *
 * @param {string} releasesDir - Directory holding the release note Markdown files
 * @returns {Array<object>} {version, date, kind, eol, jdk, springBoot, slug}, in no particular order
 */
function readCamelReleases(releasesDir = path.join(ROOT, 'content/releases')) {
  return fs.readdirSync(releasesDir)
    .filter(name => name.endsWith('.md'))
    .map(name => {
      const source = fs.readFileSync(path.join(releasesDir, name), 'utf8');
      const frontMatter = source.match(/^---\n([\s\S]*?)\n---/);
      return frontMatter ? { slug: name.replace(/\.md$/, ''), ...yaml.load(frontMatter[1]) } : null;
    })
    .filter(release => release && release.category === 'camel' && !release.draft && release.version)
    .map(release => ({
      version: String(release.version),
      date: String(release.date),
      kind: release.kind,
      eol: release.eol ? String(release.eol) : undefined,
      jdk: release.jdk || [],
      springBoot: release.springBoot ? String(release.springBoot) : undefined,
      slug: release.slug
    }));
}

/**
 * Works out what an AI agent needs to know about Camel versions: the latest release, the supported
 * LTS lines and what the `next` documentation is.
 *
 * @param {Array<object>} releases - As returned by readCamelReleases
 * @param {object} options - ltsLines: how many LTS lines are supported (the `last` of the LTS kind
 *   in data/release-categories.yaml); nextLts: the major.minor of the upcoming LTS release, if known
 * @returns {object} {latest, lts, next, nextLts}
 */
function currentVersions(releases, { ltsLines = 2, nextLts } = {}) {
  if (releases.length === 0) {
    throw new Error('No Apache Camel release notes found, cannot list the current versions');
  }
  const newestFirst = [...releases].sort((a, b) => compareVersions(b.version, a.version));
  const latest = newestFirst[0];

  // One entry per LTS line, its newest patch release. The end of life and the Spring Boot version
  // are set on some, but not necessarily all, releases of a line, so take each from the newest
  // release that has one.
  const lts = [];
  for (const release of newestFirst.filter(r => r.kind === 'lts')) {
    const minor = minorOf(release.version);
    const line = lts.find(l => l.minor === minor);
    if (line) {
      line.eol = line.eol || release.eol;
      line.springBoot = line.springBoot || release.springBoot;
    } else if (lts.length < ltsLines) {
      lts.push({ ...release, minor });
    }
  }

  // main always becomes the minor release after the newest one
  const [major, minor] = minorOf(latest.version).split('.').map(Number);
  const next = `${major}.${minor + 1}`;

  // A next LTS at or below the newest LTS line has been released: leave it out rather than state
  // something stale
  const upcomingLts = nextLts && (lts.length === 0 || compareVersions(String(nextLts), lts[0].minor) > 0)
    ? String(nextLts)
    : undefined;
  if (nextLts && !upcomingLts) {
    console.warn(`next_lts ${nextLts} in data/release-categories.yaml is already released; update it`);
  }

  return { latest, lts, next, nextLts: upcomingLts };
}

function monthYear(date) {
  const [year, month] = date.split('-').map(Number);
  return `${MONTHS[month - 1]} ${year}`;
}

function javaVersions(jdk) {
  if (jdk.length === 0) {
    return '';
  }
  const list = jdk.length === 1 ? `${jdk[0]}` : `${jdk.slice(0, -1).join(', ')} and ${jdk[jdk.length - 1]}`;
  return `, Java ${list}`;
}

function platform(release) {
  return javaVersions(release.jdk) + (release.springBoot ? `, Spring Boot ${release.springBoot}` : '');
}

function releaseNotes(release) {
  return `[release notes](${SITE}/releases/${release.slug}/index.md)`;
}

/**
 * Renders the current versions as the Markdown list that replaces the versions placeholder.
 *
 * @param {object} versions - As returned by currentVersions
 * @param {Array<string>} docVersions - The versions with their own documentation, as returned by
 *   bundleVersions
 * @returns {string} Markdown
 */
function renderVersions({ latest, lts, next, nextLts }, docVersions) {
  const hasDocs = minor => docVersions.includes(minor);
  const latestMinor = minorOf(latest.version);
  const latestIsLts = lts.some(line => line.version === latest.version);

  const lines = [];
  let latestLine = `- Latest release: **Camel ${latest.version}** (${monthYear(latest.date)}${platform(latest)}), ${releaseNotes(latest)}.`;
  if (latestIsLts) {
    latestLine += ' It is an LTS release, listed below.';
  } else if (!hasDocs(latestMinor)) {
    const upgradeGuide = `camel-${latestMinor.split('.')[0]}x-upgrade-guide-${latestMinor.replace('.', '_')}.md`;
    latestLine += ` It is not an LTS release, so it has no documentation of its own: read \`next\`, and the [${latestMinor} upgrade guide](${SITE}/manual/${upgradeGuide}) for what changed in it.`;
  }
  lines.push(latestLine);

  if (lts.length > 0) {
    lines.push('- LTS releases, with bug and security fixes for up to one year:');
    lts.forEach((line, i) => {
      const eol = line.eol ? `, end of life ${monthYear(line.eol)}` : '';
      let entry = `  - **Camel ${line.version}** (${line.minor}.x LTS${eol}${platform(line)}).`;
      if (hasDocs(line.minor)) {
        entry += ` Documentation: \`${SITE}/components/${line.minor}.x/\``;
        entry += i === 0 ? ', which `latest` redirects to.' : '.';
      } else {
        entry += ' No versioned documentation.';
      }
      lines.push(entry);
    });
  }

  let nextLine = `- \`next\` (\`${SITE}/components/next/\`) is built from the main branch, which becomes Camel ${next}.`;
  if (nextLts) {
    nextLine += ` The next LTS release is Camel ${nextLts}.`;
  }
  lines.push(nextLine);

  const example = lts.find(line => hasDocs(line.minor));
  if (example) {
    lines.push('');
    lines.push(`To read a page for an LTS release, replace \`next\` with its version: \`${SITE}/components/next/languages/simple-language.md\` becomes \`${SITE}/components/${example.minor}.x/languages/simple-language.md\`.`);
  }
  return lines.join('\n');
}

/**
 * The current versions, from the Camel release notes and the number of supported LTS lines and the
 * next LTS in data/release-categories.yaml: what llms.txt, /download/versions.json and the site
 * search offer.
 *
 * @returns {object} as returned by currentVersions
 */
function readCurrentVersions() {
  const categories = yaml.load(fs.readFileSync(path.join(ROOT, 'data/release-categories.yaml'), 'utf8'));
  const ltsKind = categories.camel.kinds.find(kind => kind.filter === 'lts');
  return currentVersions(readCamelReleases(), {
    ltsLines: ltsKind && ltsKind.last,
    nextLts: categories.camel.next_lts
  });
}

/**
 * Renders the current versions as JSON, published at /download/versions.json for tools that want
 * the versions without parsing Markdown. It holds the same facts as the versions list in llms.txt.
 *
 * @param {object} versions - As returned by currentVersions
 * @param {Array<string>} docVersions - The versions with their own documentation, as returned by
 *   bundleVersions
 * @param {Array<object>} schemas - The YAML DSL schemas, as returned by yamlSchemas
 * @returns {string} JSON, ending with a newline
 */
function renderVersionsJson({ latest, lts, next, nextLts }, docVersions, schemas = []) {
  const docs = minor => docVersions.includes(minor) ? `${SITE}/components/${minor}.x/` : `${SITE}/components/next/`;
  const yamlSchema = line => {
    const target = schemas.find(t => t.line === line);
    const urls = {};
    for (const key of Object.keys(SCHEMA_FILES)) {
      if (target && target[key]) {
        urls[key] = target[key];
      }
    }
    return Object.keys(urls).length > 0 ? { yamlSchema: urls } : {};
  };
  const release = r => {
    const entry = { version: r.version, date: r.date };
    if (r.eol) {
      entry.eol = r.eol;
    }
    entry.java = r.jdk.map(String);
    if (r.springBoot) {
      entry.springBoot = r.springBoot;
    }
    entry.releaseNotes = `${SITE}/releases/${r.slug}/`;
    entry.docs = docs(minorOf(r.version));
    return { ...entry, ...yamlSchema(`${minorOf(r.version)}.x`) };
  };
  const json = {
    project: 'Apache Camel',
    latest: { ...release(latest), lts: lts.some(line => line.version === latest.version) },
    lts: lts.map(line => ({ line: `${line.minor}.x`, ...release(line) })),
    next: { version: next, docs: `${SITE}/components/next/`, ...yamlSchema('next') }
  };
  if (nextLts) {
    json.nextLts = nextLts;
  }
  json.download = `${SITE}/download/`;
  return JSON.stringify(json, null, 2) + '\n';
}

/**
 * Reads the project figures from data/home.yaml, the single source the home page and the `stat`
 * shortcode use, so llms.txt cannot state different numbers.
 *
 * @param {string} homeData - Path of data/home.yaml
 * @returns {object} figure by key, e.g. {commits: '88,000+', users: '100+'}
 */
function readStats(homeData = path.join(ROOT, 'data/home.yaml')) {
  const { stats } = yaml.load(fs.readFileSync(homeData, 'utf8'));
  const figures = {};
  for (const item of stats.items) {
    figures[item.key] = item.num;
  }
  if (stats.users) {
    figures.users = stats.users.num;
  }
  return figures;
}

/**
 * Fills the template with the offline bundle list, the current versions and the project figures.
 *
 * @param {string} template - Content of llms-txt-template.md
 * @param {Array<string>} docVersions - Camel versions with versioned docs and an offline bundle, as
 *   returned by bundleVersions
 * @param {object} context - versions: as returned by currentVersions; stats: as returned by
 *   readStats; schemas: the YAML DSL schemas, as returned by yamlSchemas
 * @returns {string} the llms.txt content
 */
function renderLlmsTxt(template, docVersions, { versions, stats, schemas }) {
  for (const marker of [BUNDLE_MARKER, VERSIONS_MARKER]) {
    if (!template.includes(marker)) {
      throw new Error(`llms.txt template has no ${marker} placeholder`);
    }
  }
  if (docVersions.length === 0) {
    throw new Error('No versioned component docs found, cannot list the offline documentation bundles');
  }
  const bundleList = docVersions
    .map(version => `- [Camel ${version}](${BUNDLE_DOWNLOAD_BASE}/docs-${version}/camel-docs-${version}.zip)`)
    .join('\n');
  const filled = template
    .replace(BUNDLE_MARKER, bundleList)
    .replace(VERSIONS_MARKER, renderVersions(versions, docVersions));
  const source = 'llms.txt template';
  return fillSchemas(fillVersions(fillStats(filled, stats, source), versions, source), schemas, source);
}

/**
 * Fills a topic guide. Guides carry figures only: the versions and the bundle list belong to the
 * index.
 *
 * @param {string} name - The guide's name, for error messages
 * @param {string} guide - Content of llms-txt-guides/<name>.md
 * @param {object} context - stats: as returned by readStats; versions: as returned by
 *   currentVersions; schemas: the YAML DSL schemas, as returned by yamlSchemas
 * @returns {string} the guide as published at /llms/<name>.md
 */
function renderGuide(name, guide, { stats, versions, schemas }) {
  for (const marker of [BUNDLE_MARKER, VERSIONS_MARKER]) {
    if (guide.includes(marker)) {
      throw new Error(`llms-txt-guides/${name}.md has the ${marker} placeholder, which only llms-txt-template.md may use`);
    }
  }
  const source = `llms-txt-guides/${name}.md`;
  return fillSchemas(fillVersions(fillStats(guide, stats, source), versions, source), schemas, source);
}

/**
 * Joins the index and every guide into llms-full.txt, for tools that read a single document.
 *
 * @param {string} llmsTxt - The rendered llms.txt
 * @param {Array<string>} guides - The rendered guides, in GUIDES order
 * @returns {string} the llms-full.txt content
 */
function renderLlmsFull(llmsTxt, guides) {
  return [llmsTxt, ...guides].map(text => text.trim()).join('\n\n---\n\n') + '\n';
}

/**
 * Replaces <!-- version:latest --> with the latest release and <!-- version:lts --> with the newest
 * LTS release, so a dependency snippet never names an old version.
 */
function fillVersions(text, { latest, lts }, source) {
  const values = { latest: latest.version, lts: lts.length > 0 ? lts[0].version : undefined };
  return text.replace(VERSION_MARKER, (marker, key) => {
    if (!values[key]) {
      throw new Error(`${source} uses ${marker}, but only <!-- version:latest --> and <!-- version:lts --> exist`);
    }
    return values[key];
  });
}

/**
 * Replaces <!-- yaml-schemas --> with the list of YAML DSL schemas per version, and
 * <!-- schema:canonical --> and <!-- schema:classic --> with the URL of that schema of the latest
 * release, so a link never points at main or at an old release.
 */
function fillSchemas(text, schemas, source) {
  const uses = text.includes(SCHEMAS_MARKER) || new RegExp(SCHEMA_MARKER.source).test(text);
  if (!uses) {
    return text;
  }
  if (!schemas || schemas.length === 0) {
    throw new Error(`${source} uses a YAML DSL schema placeholder, but no schemas were published`);
  }
  // schemaTargets puts the latest release first
  const latest = schemas[0];
  return text
    .split(SCHEMAS_MARKER).join(renderYamlSchemas(schemas))
    .replace(SCHEMA_MARKER, (marker, key) => {
      if (!(key in SCHEMA_FILES)) {
        throw new Error(`${source} uses ${marker}, but only <!-- schema:canonical --> and <!-- schema:classic --> exist`);
      }
      if (!latest[key]) {
        throw new Error(`${source} uses ${marker}, but Camel ${latest.version} has no ${SCHEMA_FILES[key]}`);
      }
      return latest[key];
    });
}

/**
 * Renders the YAML DSL schemas as a Markdown list, one line per version.
 *
 * @param {Array<object>} schemas - As returned by yamlSchemas
 * @returns {string} Markdown
 */
function renderYamlSchemas(schemas) {
  return schemas.map(target => {
    const name = target.line === 'next'
      ? `\`next\` (${target.version}, the unreleased main branch, on GitHub)`
      : `Camel ${target.version} (${target.label})`;
    const links = Object.keys(SCHEMA_FILES)
      .filter(key => target[key])
      .map(key => `[${key}](${target[key]})`);
    const note = target.canonical ? '' : ', no canonical schema in this release';
    return `- ${name}: ${links.join(', ')}${note}`;
  }).join('\n');
}

function fillStats(text, stats, source) {
  return text.replace(STAT_MARKER, (marker, key) => {
    if (!(key in stats)) {
      throw new Error(`${source} uses ${marker}, but data/home.yaml has no figure with key ${key}`);
    }
    return stats[key];
  });
}

/**
 * Generates the /llms.txt file as per https://llmstxt.org/ specification, the topic guides it links
 * to under /llms/, and /llms-full.txt with all of them in one file.
 * Reads from llms-txt-template.md and llms-txt-guides/, and fills in the offline bundle list from
 * the built site, the current versions from the release notes and the project figures from
 * data/home.yaml, and links the YAML DSL schemas of the current versions.
 *
 * @param {Array<string>} pages - Array of page URLs that were converted to markdown
 */
function generateLlmsTxt(pages) {
  const template = fs.readFileSync(path.join(ROOT, 'llms-txt-template.md'), 'utf8');
  const versions = readCurrentVersions();

  const stats = readStats();
  const schemas = yamlSchemas(versions);

  const docVersions = bundleVersions();
  const llmsTxt = renderLlmsTxt(template, docVersions, { versions, stats, schemas });
  fs.writeFileSync('public/llms.txt', llmsTxt, 'utf8');

  fs.mkdirSync('public/llms', { recursive: true });
  const guides = GUIDES.map(name => {
    const guide = renderGuide(name, fs.readFileSync(path.join(GUIDES_DIR, `${name}.md`), 'utf8'), { stats, versions, schemas });
    fs.writeFileSync(`public/llms/${name}.md`, guide, 'utf8');
    return guide;
  });

  fs.writeFileSync('public/llms-full.txt', renderLlmsFull(llmsTxt, guides), 'utf8');

  fs.mkdirSync('public/download', { recursive: true });
  fs.writeFileSync('public/download/versions.json', renderVersionsJson(versions, docVersions, schemas), 'utf8');
  console.log(`Generated /llms.txt, /llms-full.txt, ${guides.length} guides under /llms/ and /download/versions.json`);
}

module.exports = {
  GUIDES,
  GUIDES_DIR,
  generateLlmsTxt,
  renderGuide,
  renderLlmsFull,
  bundleVersions,
  compareVersions,
  readCamelReleases,
  currentVersions,
  readCurrentVersions,
  renderVersions,
  renderVersionsJson,
  renderYamlSchemas,
  readStats,
  renderLlmsTxt
};
