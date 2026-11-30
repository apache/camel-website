;(function () {
  // NOTE require the core build and register only the languages the docs and the blog use.
  // require('highlight.js') pulls in all ~190 languages (~300 KB gzipped) on every page.
  // The list comes from the [source,LANG] blocks in the Antora content sources and the
  // fenced code blocks in the Hugo content; a block in any other language is left as plain
  // text (hljs safe mode), and aliases such as sh, console, html, yml and js are covered by
  // the language that declares them.
  var hljs = require('highlight.js/lib/core')
  hljs.registerLanguage('bash', require('highlight.js/lib/languages/bash'))
  hljs.registerLanguage('css', require('highlight.js/lib/languages/css'))
  hljs.registerLanguage('dockerfile', require('highlight.js/lib/languages/dockerfile'))
  hljs.registerLanguage('dos', require('highlight.js/lib/languages/dos'))
  hljs.registerLanguage('go', require('highlight.js/lib/languages/go'))
  hljs.registerLanguage('gradle', require('highlight.js/lib/languages/gradle'))
  hljs.registerLanguage('graphql', require('highlight.js/lib/languages/graphql'))
  hljs.registerLanguage('groovy', require('highlight.js/lib/languages/groovy'))
  hljs.registerLanguage('java', require('highlight.js/lib/languages/java'))
  hljs.registerLanguage('javascript', require('highlight.js/lib/languages/javascript'))
  hljs.registerLanguage('json', require('highlight.js/lib/languages/json'))
  hljs.registerLanguage('kotlin', require('highlight.js/lib/languages/kotlin'))
  hljs.registerLanguage('makefile', require('highlight.js/lib/languages/makefile'))
  hljs.registerLanguage('markdown', require('highlight.js/lib/languages/markdown'))
  hljs.registerLanguage('plaintext', require('highlight.js/lib/languages/plaintext'))
  hljs.registerLanguage('powershell', require('highlight.js/lib/languages/powershell'))
  hljs.registerLanguage('properties', require('highlight.js/lib/languages/properties'))
  hljs.registerLanguage('protobuf', require('highlight.js/lib/languages/protobuf'))
  hljs.registerLanguage('python', require('highlight.js/lib/languages/python'))
  hljs.registerLanguage('rust', require('highlight.js/lib/languages/rust'))
  hljs.registerLanguage('shell', require('highlight.js/lib/languages/shell'))
  hljs.registerLanguage('sql', require('highlight.js/lib/languages/sql'))
  hljs.registerLanguage('xml', require('highlight.js/lib/languages/xml'))
  hljs.registerLanguage('yaml', require('highlight.js/lib/languages/yaml'))
  hljs.highlightAll()
})()
