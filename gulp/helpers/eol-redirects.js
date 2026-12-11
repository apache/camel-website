'use strict'

const fs = require('fs')
const path = require('path')

/**
 * The docs components whose end-of-life versions redirect to `latest` (#1994): the most used
 * ones, whose old versioned URLs are linked from answers, posts and search results.
 */
const EOL_REDIRECT_COMPONENTS = ['components', 'camel-spring-boot', 'camel-quarkus']

/**
 * The numbered versions (`4.22.x`) of a docs component in the build.
 *
 * @param {string} dir the component's directory in the Antora output, e.g. documentation/components
 * @returns {string[]} its versions, empty when there is no such directory
 */
function publishedVersions (dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter(entry => entry.isDirectory() && /^\d+\.\d+\.x$/.test(entry.name))
      .map(entry => entry.name)
      .sort()
  } catch {
    return []
  }
}

/**
 * The rule that redirects every version of a docs component that the build does not publish
 * (a release line that reached end of life and was removed) to the same page under `latest`,
 * permanently: `/components/3.20.x/kafka-component.html` → `/components/latest/kafka-component.html`,
 * which the `latest` redirect takes on to the current version. The target is `latest`, not the
 * current version, because a 301 is cached for good, and `latest` stays right when the next LTS
 * takes over. The versions in the build are left alone, also without a trailing slash.
 *
 * @param {string} component the URL segment of the component, e.g. components
 * @param {string[]} versions the numbered versions the build publishes, e.g. ['4.18.x', '4.22.x']
 * @returns {string|null} the RedirectMatch line, or null without versions (nothing is known to
 *   be current, so nothing is redirected)
 */
function eolRedirect (component, versions) {
  if (!versions.length) return null
  const current = versions.map(v => v.replace(/\./g, '\\.')).join('|')
  return `RedirectMatch 301 "^/${component}/(?!(?:${current})(?:/|$))\\d+\\.\\d+\\.x(?:/(.*))?$" "/${component}/latest/$1"`
}

/**
 * The end-of-life redirect of a component, for the htaccess task: only for the components in
 * EOL_REDIRECT_COMPONENTS, with the versions read from the Antora output.
 *
 * @param {string} component the URL segment of the component
 * @param {string} latestVersion the version `latest` redirects to, always treated as published
 * @param {string} outputDir the Antora output directory, e.g. documentation
 * @returns {string|null} the RedirectMatch line, or null
 */
function eolRedirectFor (component, latestVersion, outputDir) {
  if (!EOL_REDIRECT_COMPONENTS.includes(component)) return null
  const versions = publishedVersions(path.join(outputDir, component))
  if (/^\d+\.\d+\.x$/.test(latestVersion) && !versions.includes(latestVersion)) versions.push(latestVersion)
  return eolRedirect(component, versions.sort())
}

module.exports = { EOL_REDIRECT_COMPONENTS, publishedVersions, eolRedirect, eolRedirectFor }
