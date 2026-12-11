'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const breadcrumbList = require('../src/helpers/breadcrumb_list')

const site = { title: 'Apache Camel', url: 'https://camel.apache.org' }

const trail = (json) => JSON.parse(json).itemListElement.map(({ position, name, item }) => [position, name, item])

test('a versioned component page: site, component, version, then the page breadcrumbs', () => {
  const page = {
    component: { title: 'Camel Components', url: '/components/4.22.x/index.html' },
    componentVersion: { version: 'next', displayVersion: 'Next (Pre-release)', url: '/components/next/index.html' },
    breadcrumbs: [
      { content: 'Components' },
      { content: '<code>Kafka</code>', url: '/components/next/kafka-component.html', urlType: 'internal' },
    ],
  }
  assert.deepEqual(trail(breadcrumbList(site, page)), [
    [1, 'Apache Camel', 'https://camel.apache.org/'],
    [2, 'Camel Components', 'https://camel.apache.org/components/4.22.x/index.html'],
    [3, 'Next (Pre-release)', 'https://camel.apache.org/components/next/index.html'],
    [4, 'Components', 'https://camel.apache.org/components/next/index.html'],
    [5, 'Kafka', 'https://camel.apache.org/components/next/kafka-component.html'],
  ])
})

test('an unversioned component has no version item, so no "default" breadcrumb', () => {
  const page = {
    component: { title: 'User manual', url: '/manual/index.html' },
    componentVersion: { version: '', displayVersion: 'default', url: '/manual/index.html' },
    breadcrumbs: [{ content: 'Error Handler', url: '/manual/error-handler.html', urlType: 'internal' }],
  }
  assert.deepEqual(trail(breadcrumbList(site, page)), [
    [1, 'Apache Camel', 'https://camel.apache.org/'],
    [2, 'User manual', 'https://camel.apache.org/manual/index.html'],
    [3, 'Error Handler', 'https://camel.apache.org/manual/error-handler.html'],
  ])
})

test('a page without a component, such as the 404 page, has no breadcrumb list', () => {
  assert.equal(breadcrumbList(site, { title: 'Page Not Found' }), undefined)
})

test('names are escaped: quotes stay valid JSON and nothing can close the script element', () => {
  const page = {
    component: { title: 'Camel "K"', url: '/camel-k/next/index.html' },
    componentVersion: { version: 'next', displayVersion: 'Next', url: '/camel-k/next/index.html' },
    breadcrumbs: [{ content: 'a &lt;/script&gt; </script>', url: '/camel-k/next/x.html', urlType: 'internal' }],
  }
  const json = breadcrumbList(site, page)
  assert.doesNotMatch(json, /<\/script>/i)
  assert.equal(trail(json)[1][1], 'Camel "K"')
})
