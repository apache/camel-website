'use strict'

/**
 * Tells the page of a Camel component, data format or language about its Spring Boot starter and its
 * Camel Quarkus extension.
 *
 * These pages come from apache/camel, which does not know what the other two projects
 * have. Only this build has all of them, so it looks for the pages here and adds what it finds
 * to the header of the page:
 *
 *   component-starter-page        resource id of the page of the starter
 *   component-quarkus-page        resource id of the page of the extension
 *   component-quarkus-artifactid  artifactId of the extension
 *   component-quarkus-mode        'JVM and native' or 'JVM only'
 *
 * The partials component-facts.adoc, dataformat-facts.adoc and language-facts.adoc of apache/camel
 * show a runtime only when its attribute is set, so a build without the other projects works too,
 * and there is no list to maintain.
 *
 * The versions are matched with the attribute of the other project that names the version of the
 * Camel components it is for, such as cq-camel-components: 4.22.x@components.
 */
const STARTER = { component: 'camel-spring-boot', attribute: 'csb-camel-components', dir: 'starters' }
const QUARKUS = { component: 'camel-quarkus', attribute: 'cq-camel-components', dir: 'reference/extensions' }

const ARTIFACT_ID_RX = /^:artifactid: +camel-(\S+) *$/m
const MODULES = { ROOT: 'component', dataformats: 'dataformat', languages: 'language' }

module.exports.register = function () {
  this.once('contentClassified', ({ contentCatalog }) => addRuntimePages(contentCatalog))
}

function addRuntimePages (contentCatalog) {
  Object.entries(MODULES).forEach(([module, kind]) => contentCatalog
    .findBy({ component: 'components', module, family: 'page' })
    .forEach((page) => {
      const text = page.contents.toString()
      if (!text.includes(`include::partial$${kind}-facts.adoc[]`)) return
      const artifact = text.match(ARTIFACT_ID_RX)
      if (!artifact) return

      const attributes = []
      const starter = findPage(contentCatalog, STARTER, page.src.version, artifact[1])
      if (starter) attributes.push(`:component-starter-page: ${resourceId(starter)}`)

      const extension = findPage(contentCatalog, QUARKUS, page.src.version, artifact[1])
      if (extension) {
        const extensionText = extension.contents.toString()
        attributes.push(`:component-quarkus-page: ${resourceId(extension)}`)
        attributes.push(`:component-quarkus-artifactid: camel-quarkus-${artifact[1]}`)
        attributes.push(':component-quarkus-mode: ' +
          (/^:cq-native-supported: true *$/m.test(extensionText) ? 'JVM and native' : 'JVM only'))
      }
      if (!attributes.length) return

      // behind the title, which is the first line of a page
      const title = text.indexOf('\n') + 1
      page.contents = Buffer.from(text.slice(0, title) + attributes.join('\n') + '\n' + text.slice(title))
    }))
}

function findPage (contentCatalog, { component, attribute, dir }, camelVersion, name) {
  const versions = ((contentCatalog.getComponent(component) || {}).versions || [])
    .filter(({ asciidoc }) => ((asciidoc || {}).attributes || {})[attribute] === `${camelVersion}@components`)
  for (const { version } of versions) {
    const page = contentCatalog.getById({ component, version, module: 'ROOT', family: 'page', relative: `${dir}/${name}.adoc` })
    if (page) return page
  }
}

function resourceId ({ src }) {
  return `${src.version}@${src.component}::${src.relative}`
}

module.exports.addRuntimePages = addRuntimePages
