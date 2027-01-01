const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { addLlmsTxtNote, deadLinks } = require('../gulp/helpers/llms-links')

const NOTE = '> For AI tools: https://camel.apache.org/llms.txt is the index of the Camel documentation, with the current versions.'

test('the llms.txt note goes below the title of a Markdown page', () => {
  assert.equal(addLlmsTxtNote('# Kafka\n\nSend records.\n'), `# Kafka\n\n${NOTE}\n\nSend records.\n`)
  assert.equal(addLlmsTxtNote('# Kafka'), `# Kafka\n\n${NOTE}\n`)
  assert.equal(addLlmsTxtNote('Projects\n\n# Releases archive\n\nAll.'), `Projects\n\n# Releases archive\n\n${NOTE}\n\nAll.`)
})

test('a page without a title gets the llms.txt note as its first line', () => {
  assert.equal(addLlmsTxtNote('Just text.'), `${NOTE}\n\nJust text.`)
  // a comment in a code block is not a title
  assert.equal(addLlmsTxtNote('```sh\n# Install\n```'), `${NOTE}\n\n\`\`\`sh\n# Install\n\`\`\``)
})

test('a page that names llms.txt at its top is left as it is, and the note is added once', () => {
  const home = '# Apache Camel\n\nSee [llms.txt](https://camel.apache.org/llms.txt).'
  assert.equal(addLlmsTxtNote(home), home)
  const once = addLlmsTxtNote('# Kafka\n\nSend records.')
  assert.equal(addLlmsTxtNote(once), once)
  // far down the page an agent may not see it
  assert.ok(addLlmsTxtNote(`# Post\n\n${'Text. '.repeat(400)}\n\n${home}`).startsWith(`# Post\n\n${NOTE}`))
})

test('links of llms.txt to pages the build did not publish are found', t => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'llms-links-'))
  t.after(() => fs.rmSync(site, { recursive: true }))
  for (const file of ['ai/index.html', 'trust/index.md', 'install.sh', 'components/4.22.x/index.html', 'components/next/a.md']) {
    fs.mkdirSync(path.join(site, path.dirname(file)), { recursive: true })
    fs.writeFileSync(path.join(site, file), '')
  }
  const text = `
- [AI](https://camel.apache.org/ai/index.md), [AI page](https://camel.apache.org/ai/) and again https://camel.apache.org/ai/index.md.
- [Trust](https://camel.apache.org/trust/index.md#security): \`https://camel.apache.org/install.sh\`
- https://camel.apache.org/components/latest/, https://camel.apache.org/components/latest/gone.html
- https://camel.apache.org/components/next/a.md. https://camel.apache.org/schema/camelYamlDsl-<version>.json
- https://example.org/other.md
`
  assert.deepEqual(deadLinks(text, site), [
    'https://camel.apache.org/ai/index.md',
    'https://camel.apache.org/components/latest/gone.html'
  ])
})
