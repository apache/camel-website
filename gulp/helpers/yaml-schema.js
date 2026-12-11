const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '../..');

// The YAML DSL JSON Schemas of each release are committed here, next to the XML Schemas, by
// etc/scripts/release-website.sh of apache/camel, as part of the release. Like the XSDs they stay,
// so a URL with a version in it keeps working.
const SCHEMA_DIR = path.join(ROOT, 'static/schema/yaml-dsl');
const SITE_URL = 'https://camel.apache.org/schema/yaml-dsl';

// Where apache/camel generates them, for `next` and for a release whose schemas are not committed yet
const RAW_BASE = 'https://raw.githubusercontent.com/apache/camel';
const SCHEMA_REPO_PATH = 'dsl/camel-yaml-dsl/camel-yaml-dsl/src/generated/resources/schema';

// The two schema variants, by the key llms.txt and versions.json use for them (the names of the
// Schema Variants section of the YAML DSL docs), and their file name in apache/camel. The canonical
// schema accepts only the explicit form of each step; the classic one also accepts the shorthands,
// and is the one SchemaStore maps *.camel.yaml files to. Camel 4.18 has no canonical schema.
const SCHEMA_FILES = {
  canonical: 'camelYamlDsl-canonical.json',
  classic: 'camelYamlDsl.json'
};

function minorOf(version) {
  return version.split('.').slice(0, 2).join('.');
}

/**
 * The name of a released schema on the site: the version goes before the extension, as in the
 * XSDs (camel-spring-4.24.0.xsd), e.g. camelYamlDsl-canonical-4.24.0.json.
 */
function releasedFileName(key, version) {
  return SCHEMA_FILES[key].replace(/\.json$/, `-${version}.json`);
}

/**
 * Lists the Camel versions whose YAML DSL schemas llms.txt and versions.json link: the latest
 * release, the newest release of each supported LTS line, and `next` (the main branch).
 *
 * @param {object} versions - As returned by currentVersions
 * @returns {Array<object>} {line, version, label}, line being e.g. '4.24.x' or 'next'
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
    targets.push({ line, version: release.version, label });
  };
  add(latest, 'latest');
  for (const release of lts) {
    add(release, 'LTS');
  }
  targets.push({ line: 'next', version: next, label: 'next' });
  return targets;
}

/**
 * Finds the YAML DSL schema URLs of every target. A release links the schemas committed in
 * static/schema/yaml-dsl/; a release has no canonical schema when only its classic one is committed.
 * `next` changes with every commit to main, so it links main on GitHub, as SchemaStore does.
 *
 * A release whose schemas are not committed yet (the release website step has not run) only warns
 * and links GitHub at its release tag, leaving out the canonical schema when the committed
 * releases of its line have none.
 *
 * @param {object} versions - As returned by currentVersions
 * @param {object} options - schemaDir: where the schemas are committed
 * @returns {Array<object>} the targets of schemaTargets, each with a URL per schema variant it has,
 *   e.g. {line: '4.24.x', ..., canonical: 'https://camel.apache.org/schema/...', classic: '...'}
 */
function yamlSchemas(versions, { schemaDir = SCHEMA_DIR } = {}) {
  const committed = fs.existsSync(schemaDir) ? fs.readdirSync(schemaDir) : [];
  const keys = Object.keys(SCHEMA_FILES);
  const raw = (ref, key) => `${RAW_BASE}/${ref}/${SCHEMA_REPO_PATH}/${SCHEMA_FILES[key]}`;

  return schemaTargets(versions).map(target => {
    const urls = {};
    if (target.line === 'next') {
      keys.forEach(key => { urls[key] = raw('main', key); });
    } else if (committed.includes(releasedFileName('classic', target.version))) {
      keys.filter(key => committed.includes(releasedFileName(key, target.version)))
        .forEach(key => { urls[key] = `${SITE_URL}/${releasedFileName(key, target.version)}`; });
    } else {
      console.warn(`static/schema/yaml-dsl/ has no YAML DSL schema of Camel ${target.version}, linking GitHub until it is `
        + 'committed (etc/scripts/release-website.sh of apache/camel adds it)');
      const minor = minorOf(target.version);
      const lineCommitted = prefix => committed.some(file => file.startsWith(`${prefix}-${minor}.`));
      keys.filter(key => key !== 'canonical' || !lineCommitted('camelYamlDsl') || lineCommitted('camelYamlDsl-canonical'))
        .forEach(key => { urls[key] = raw(`camel-${target.version}`, key); });
    }
    return { ...target, ...urls };
  });
}

module.exports = {
  SCHEMA_FILES,
  releasedFileName,
  schemaTargets,
  yamlSchemas
};
