const assert = require('node:assert/strict');
const { test } = require('node:test');
const util = require('../util/jsonpath-util');

test('stars and hash signs in the code of a description are literal text', () => {
  assert.equal(
    util.description({ description: 'Files such as `classpath:mock/**` or `file:mock/**`, or a bean `#name`' }),
    'Files such as `+classpath:mock/**+` or `+file:mock/**+`, or a bean `+#name+`.');
});

test('other descriptions are not changed', () => {
  assert.equal(util.description({ description: 'Use `direct` with *care*.' }), 'Use `direct` with *care*.');
  assert.equal(util.description({ description: '`Consumer`*: the `Address`.' }), '`Consumer`*: the `Address`.');
  assert.equal(util.description({ description: 'The path `/pets/{id}/*`.' }), 'The path `/pets/\\{id}/*`.');
});
