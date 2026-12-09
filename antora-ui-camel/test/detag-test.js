'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')

const detag = require('../src/helpers/detag')

test('removes the markup of a Kamelet title and the space its icon leaves', () => {
  assert.equal(
    detag('<span class="image"><img src="_images/kamelets/aws-s3-source.svg" alt="aws s3 source"></span> AWS S3 Source'),
    'AWS S3 Source'
  )
})

test('leaves plain titles alone', () => {
  assert.equal(detag('Camel Quarkus'), 'Camel Quarkus')
  assert.equal(detag(undefined), undefined)
})
