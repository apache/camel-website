const fs = require('fs');
const path = require('path');

// Where apache/camel generates the YAML DSL JSON Schemas
const SCHEMA_REPO_PATH = 'dsl/camel-yaml-dsl/camel-yaml-dsl/src/generated/resources/schema';
const RAW_BASE = 'https://raw.githubusercontent.com/apache/camel';
const SITE = 'https://camel.apache.org';

// Published at /schema/yaml-dsl/<line>/<file>
const SITE_DIR = 'schema/yaml-dsl';

// The two schema variants, by the key llms.txt and versions.json use for them (the names of the
// Schema Variants section of the YAML DSL docs). The canonical schema accepts only the explicit
// form of each step; the classic one also accepts the shorthands, and is the one SchemaStore maps
// *.camel.yaml files to. Camel 4.18 has no canonical schema.
const SCHEMA_FILES = {
  canonical: 'camelYamlDsl-canonical.json',
  classic: 'camelYamlDsl.json'
};

const FETCH_TIMEOUT_MS = 60000;

function minorOf(version) {
  return version.split('.').slice(0, 2).join('.');
}

/**
 * Lists the Camel versions whose YAML DSL schema the site publishes: the latest release, the newest
 * release of each supported LTS line, and `next` (the main branch). Each is fetched from the
 * release tag, so the schema matches the release an agent writes routes for.
 *
 * @param {object} versions - As returned by currentVersions
 * @returns {Array<object>} {line, version, ref, label}, line being the directory under
 *   /schema/yaml-dsl/ (e.g. '4.24.x' or 'next')
 */
function schemaTargets({ latest, lts, next }) {
  const targets = [];
  const add = (release, label) => {
    const line = `${minorOf(release.version)}.x`;
    const known = targets.find(target => target.line === line);
    if (known) {
      known.label = `${known.label}, ${label}`;
      return;
    }
    targets.push({ line, version: release.version, ref: `camel-${release.version}`, label });
  };
  add(latest, 'latest');
  for (const release of lts) {
    add(release, 'LTS');
  }
  targets.push({ line: 'next', version: next, ref: 'main', label: 'next' });
  return targets;
}

function rawUrl(ref, file) {
  return `${RAW_BASE}/${ref}/${SCHEMA_REPO_PATH}/${file}`;
}

function siteUrl(line, file) {
  return `${SITE}/${SITE_DIR}/${line}/${file}`;
}

/**
 * Fetches the YAML DSL schemas of every target from GitHub and writes them under
 * public/schema/yaml-dsl/. A schema the release does not have (GitHub answers 404) is left out. A
 * fetch that fails otherwise only warns, and the schema is then linked on GitHub at the release
 * tag, so a network problem never breaks the site build or leaves a dead link.
 *
 * @param {Array<object>} targets - As returned by schemaTargets
 * @param {object} options - publicDir: the built site; fetch: the fetch function, for tests
 * @returns {Promise<Array<object>>} the targets, each with a URL per schema variant it has, e.g.
 *   {line: '4.24.x', ..., canonical: 'https://camel.apache.org/schema/...', classic: '...'}
 */
async function publishYamlSchemas(targets, { publicDir = 'public', fetch: fetchImpl = fetch } = {}) {
  return Promise.all(targets.map(async target => {
    const published = { ...target };
    for (const [key, file] of Object.entries(SCHEMA_FILES)) {
      const url = rawUrl(target.ref, file);
      try {
        const response = await fetchImpl(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
        if (response.status === 404) {
          continue;
        }
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const text = await response.text();
        JSON.parse(text);
        const dir = path.join(publicDir, SITE_DIR, target.line);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, file), text, 'utf8');
        published[key] = siteUrl(target.line, file);
      } catch (error) {
        console.warn(`Could not publish ${file} of Camel ${target.version} from ${url}, linking GitHub instead: ${error.message}`);
        published[key] = url;
      }
    }
    return published;
  }));
}

module.exports = {
  SCHEMA_FILES,
  SITE_DIR,
  schemaTargets,
  publishYamlSchemas
};
