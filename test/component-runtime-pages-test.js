'use strict'

const { describe, it } = require('node:test')
const assert = require('node:assert/strict')
const { addRuntimePages } = require('../extensions/component-runtime-pages')

const COMPONENT_PAGE = `= Kafka Component
:doctitle: Kafka
:artifactid: camel-kafka

include::partial$component-facts.adoc[]
`

function page (component, version, relative, text, module = 'ROOT') {
  return { src: { component, version, module, family: 'page', relative }, contents: Buffer.from(text) }
}

function version (name, attribute, camel) {
  return { version: name, asciidoc: { attributes: { [attribute]: `${camel}@components` } } }
}

function catalog (pages, components = {
  'camel-spring-boot': [version('next', 'csb-camel-components', 'next'), version('4.22.x', 'csb-camel-components', '4.22.x')],
  'camel-quarkus': [version('next', 'cq-camel-components', 'next'), version('3.40.x', 'cq-camel-components', '4.22.x')],
}) {
  const matches = (criteria) => ({ src }) => Object.keys(criteria).every((key) => src[key] === criteria[key])
  return {
    findBy: (criteria) => pages.filter(matches(criteria)),
    getById: (criteria) => pages.find(matches(criteria)),
    getComponent: (name) => components[name] && { versions: components[name] },
  }
}

describe('component-runtime-pages extension', () => {
  it('adds the pages of the starter and the extension of the matching version', () => {
    const kafka = page('components', '4.22.x', 'kafka-component.adoc', COMPONENT_PAGE)
    addRuntimePages(catalog([
      kafka,
      page('camel-spring-boot', 'next', 'starters/kafka.adoc', '= Kafka'),
      page('camel-spring-boot', '4.22.x', 'starters/kafka.adoc', '= Kafka'),
      page('camel-quarkus', 'next', 'reference/extensions/kafka.adoc', '= Kafka\n:cq-native-supported: false\n'),
      page('camel-quarkus', '3.40.x', 'reference/extensions/kafka.adoc', '= Kafka\n:cq-native-supported: true\n'),
    ]))
    assert.equal(kafka.contents.toString(), COMPONENT_PAGE.replace('Component\n', `Component
:component-starter-page: 4.22.x@camel-spring-boot::starters/kafka.adoc
:component-quarkus-page: 3.40.x@camel-quarkus::reference/extensions/kafka.adoc
:component-quarkus-artifactid: camel-quarkus-kafka
:component-quarkus-mode: JVM and native
`))
  })

  it('adds them to the pages of data formats and languages too', () => {
    const text = (kind) => COMPONENT_PAGE.replace('component-facts', `${kind}-facts`)
    const csv = page('components', 'next', 'csv-dataformat.adoc', text('dataformat'), 'dataformats')
    const jq = page('components', 'next', 'jq-language.adoc', text('language').replace('camel-kafka', 'camel-jq'), 'languages')
    const other = page('components', 'next', 'kafka.adoc', text('component'), 'others')
    addRuntimePages(catalog([
      csv,
      jq,
      other,
      page('camel-spring-boot', 'next', 'starters/kafka.adoc', '= Kafka'),
      page('camel-spring-boot', 'next', 'starters/jq.adoc', '= JQ'),
    ]))
    assert.match(csv.contents.toString(), /^:component-starter-page: next@camel-spring-boot::starters\/kafka.adoc$/m)
    assert.match(jq.contents.toString(), /^:component-starter-page: next@camel-spring-boot::starters\/jq.adoc$/m)
    assert.doesNotMatch(other.contents.toString(), /component-starter-page/)
  })

  it('says when an extension does not support native mode', () => {
    const kafka = page('components', 'next', 'kafka-component.adoc', COMPONENT_PAGE)
    addRuntimePages(catalog([
      kafka,
      page('camel-quarkus', 'next', 'reference/extensions/kafka.adoc', '= Kafka\n:cq-native-supported: false\n'),
    ]))
    assert.match(kafka.contents.toString(), /^:component-quarkus-mode: JVM only$/m)
    assert.doesNotMatch(kafka.contents.toString(), /component-starter-page/)
  })

  it('leaves the page alone when no runtime has the component', () => {
    const kafka = page('components', 'next', 'kafka-component.adoc', COMPONENT_PAGE)
    addRuntimePages(catalog([kafka]))
    assert.equal(kafka.contents.toString(), COMPONENT_PAGE)
  })

  it('leaves the page alone when the other projects are not in the build', () => {
    const kafka = page('components', 'next', 'kafka-component.adoc', COMPONENT_PAGE)
    addRuntimePages(catalog([kafka], {}))
    assert.equal(kafka.contents.toString(), COMPONENT_PAGE)
  })

  it('leaves pages of older versions alone, which do not have the facts', () => {
    const text = COMPONENT_PAGE.replace(/include.*\n/, '')
    const kafka = page('components', '4.18.x', 'kafka-component.adoc', text)
    addRuntimePages(catalog([kafka, page('camel-spring-boot', '4.18.x', 'starters/kafka.adoc', '= Kafka')], {
      'camel-spring-boot': [version('4.18.x', 'csb-camel-components', '4.18.x')],
    }))
    assert.equal(kafka.contents.toString(), text)
  })
})
