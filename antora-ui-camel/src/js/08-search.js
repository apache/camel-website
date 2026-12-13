/*
 * Site search over the static index under /search/, built with the site (gulp/helpers/search-index.js).
 *
 * The same file is the tokenizer of the index build: it runs in Node there, and in the browser it
 * is part of site.js. Everything is fetched from the site itself.
 *
 * The index:
 * - search/meta.json: the shard names and the names of the pages: [[name, pageId, weight?]]
 * - search/t/<xy>.json: the terms that start with "xy", each with its best pages: [[pageId, score, heading?]]
 * - search/p/<pageId>.json: what a result shows: url, title, description, breadcrumb, headings
 *
 * The main index holds the docs of the newest version. Each other docs version offered has an
 * index of its own docs pages under search/v/<line>/, searched together with search/shared/, the
 * pages without a version; search/versions.json lists the versions and their indexes.
 */
;(function () {
  'use strict'

  // Maps keyed by words are created without a prototype, so a word like "constructor" is not found
  // in them unless it was put there
  var STOPWORDS = Object.create(null)
  'a an and are as at be by for from how i in into is it of on or the to with what when where which'
    .split(' ').forEach(function (w) { STOPWORDS[w] = true })

  function normalize (value) {
    return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim()
  }

  /**
   * A name as it is matched (catalog name, alias, title): lowercased, with anything but letters and
   * digits as a single space. Unlike tokenize, it keeps stop words ("to"), one-letter words
   * ("camel k") and plurals ("setheaders").
   */
  function nameOf (value) {
    return String(value || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  }

  // Plural to singular, the only stemming: technical terms do not stem well
  function singular (term) {
    return term.length > 4 && /[^su]s$/.test(term) && !/(ss|us|is)$/.test(term) ? term.slice(0, -1) : term
  }

  /**
   * The terms of a text, lowercased. A compound name is kept whole and also split into its parts:
   * "aws2-s3" gives aws2-s3, aws2 and s3; "CamelContext" gives camelcontext, camel and context.
   *
   * @param {string} value the text
   * @param {{parts?: boolean, stopwords?: boolean}} [options] parts: add the parts of compound
   *   names (default true); stopwords: keep stop words (default false)
   * @returns {string[]} the terms in order
   */
  function tokenize (value, options) {
    var parts = !options || options.parts !== false
    var keepStop = options && options.stopwords
    var out = []
    var words = String(value || '').match(/[\p{L}\p{N}][\p{L}\p{N}._#+-]*/gu) || []
    words.forEach(function (word) {
      word = word.replace(/[._#+-]+$/, '')
      var whole = singular(word.toLowerCase())
      if (!whole || (!keepStop && STOPWORDS[whole])) return
      if (whole.length > 1) out.push(whole)
      if (!parts) return
      var pieces = word
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .split(/[\s._#+-]+/)
      if (pieces.length < 2) return
      pieces.forEach(function (piece) {
        piece = singular(piece.toLowerCase())
        if (piece.length > 1 && piece !== whole && !STOPWORDS[piece]) out.push(piece)
      })
    })
    return out
  }

  /** The shard of a term: its first two characters, or three for a large shard. */
  function shardOf (term, length) {
    length = length || 2
    var key = term.slice(0, length).replace(/[^a-z0-9]/g, '_')
    while (key.length < length) key += '_'
    return key
  }

  // The longest shard key: a shard is split by one more character up to this length
  var MAX_SHARD_KEY = 16

  // The shard that holds a term: the one with the longest key the term starts with. While the term
  // is being typed (three characters or more), also the shards of the longer terms it starts.
  function shardsFor (term, shards, typing) {
    var out = []
    for (var n = MAX_SHARD_KEY; n >= 2; n--) {
      if (shards.indexOf(shardOf(term, n)) !== -1) {
        out.push(shardOf(term, n))
        break
      }
    }
    if (typing && term.length >= 3) {
      var key = shardOf(term, term.length)
      var longer = shards.filter(function (s) {
        return s.length > key.length && s.indexOf(key) === 0 && out.indexOf(s) === -1
      })
      // A word that starts that many terms ("camel") is most likely typed to its end already
      if (longer.length <= MAX_PREFIX_SHARDS) out = out.concat(longer)
    }
    return out
  }

  // Edit distance, with two swapped letters as one edit ("kafak"), giving up once it exceeds max
  function distance (a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1
    var rows = [[]]
    for (var j = 0; j <= b.length; j++) rows[0][j] = j
    for (var i = 1; i <= a.length; i++) {
      var row = (rows[i] = [i])
      var rowMin = i
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1
        row[j] = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + cost)
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1)
        }
        if (row[j] < rowMin) rowMin = row[j]
      }
      if (rowMin > max) return max + 1
    }
    return rows[a.length][b.length]
  }

  // A word typed to its end counts in full; one still being typed counts as a prefix of the
  // terms it starts, at a lower weight
  var PREFIX_WEIGHT = 0.6
  var MAX_EXPANSIONS = 30
  var MAX_PREFIX_SHARDS = 4
  var TYPO_WEIGHT = 0.7
  var MAX_TYPO_TERMS = 3
  var BIGRAM_WEIGHT = 1
  // An exact name of a page (an alias, a catalog name or its title) puts it first; a name being
  // typed, or one a typo away, ranks it high. Each boost is multiplied by the weight of the name,
  // the third item of its keyword entry: 1.5 for an alias, 0.5 for a title, 1 when missing.
  var KEYWORD_BOOST = 2000
  var KEYWORD_PREFIX_BOOST = 300
  var KEYWORD_TYPO_BOOST = 600

  /**
   * A search over the index.
   *
   * @param {(path: string) => Promise<object>} load fetches a file of the index as JSON, by its path
   *   under /search/
   */
  function createSearch (load) {
    var cache = Object.create(null)
    function get (path) {
      if (!cache[path]) {
        cache[path] = load(path).catch(function () {
          delete cache[path]
          return null
        })
      }
      return cache[path]
    }

    /**
     * @param {string} query what the reader typed
     * @param {{limit?: number, complete?: boolean, indexes?: string[]}} [options] limit: the most
     *   results (10); complete: the last word is typed to its end; indexes: the indexes to search
     *   together, as paths under /search/ (the main index, [''])
     */
    function search (query, options) {
      var limit = (options && options.limit) || 10
      var typing = !(options && options.complete) && !/\s$/.test(query)
      var indexes = (options && options.indexes) || ['']
      var words = tokenize(query, { parts: false })
      if (!words.length) words = tokenize(query, { parts: false, stopwords: true })
      if (!words.length) return Promise.resolve([])
      var name = nameOf(query)

      return Promise.all(indexes.map(function (base) { return get(base + 'meta.json') })).then(function (metas) {
        // Without the index there is no search, which is not the same as no results
        if (metas.some(function (m) { return !m })) throw new Error('search index not available')
        var paths = []
        metas.forEach(function (meta, m) {
          var needed = Object.create(null)
          words.forEach(function (w, i) {
            shardsFor(w, meta.shards, typing && i === words.length - 1).forEach(function (s) { needed[s] = true })
            // A pair of words is a term of its own ("rest dsl"), in the shard of its first word or
            // in a shard split off from that one
            if (i > 0) shardsFor(words[i - 1] + ' ' + w, meta.shards, false).forEach(function (s) { needed[s] = true })
          })
          Object.keys(needed).forEach(function (s) { paths.push([indexes[m], 't/' + s + '.json']) })
        })
        // The index each page is in, for its result file
        var baseOf = Object.create(null)
        var keywords = []
        metas.forEach(function (meta, m) {
          meta.keywords.forEach(function (k) {
            baseOf[k[1]] = indexes[m]
            keywords.push(k)
          })
        })
        return Promise.all(paths.map(function (p) { return get(p[0] + p[1]) })).then(function (loaded) {
          // Every term of the loaded shards, by term, with the postings of the indexes merged
          var terms = Object.create(null)
          var merged = Object.create(null)
          loaded.forEach(function (shard, i) {
            Object.keys(shard || {}).forEach(function (t) {
              shard[t].forEach(function (posting) { baseOf[posting[0]] = paths[i][0] })
              if (terms[t]) {
                terms[t] = terms[t].concat(shard[t])
                merged[t] = true
              } else {
                terms[t] = shard[t]
              }
            })
          })
          // Best first, as in a shard
          Object.keys(merged).forEach(function (t) {
            terms[t].sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1) })
          })
          var pages = Object.create(null)
          function page (id) {
            if (!pages[id]) pages[id] = { id: id, score: 0, words: Object.create(null), headings: Object.create(null) }
            return pages[id]
          }
          function add (id, score, heading, word) {
            var p = page(id)
            if ((p.words[word] || 0) >= score) return
            p.score += score - (p.words[word] || 0)
            p.words[word] = score
            if (heading !== undefined) p.headings[word] = heading
            else delete p.headings[word]
          }

          words.forEach(function (w, i) {
            ;(terms[w] || []).forEach(function (posting) { add(posting[0], posting[1], posting[2], w) })
            // A word the index does not know may be a typo of a term in the shards already loaded
            if (!terms[w] && w.length >= 4) {
              var max = w.length >= 8 ? 2 : 1
              Object.keys(terms)
                .filter(function (t) { return t.indexOf(' ') === -1 && t.charAt(0) === w.charAt(0) })
                .map(function (t) { return { t: t, d: distance(w, t, max) } })
                .filter(function (c) { return c.d <= max })
                .sort(function (a, b) {
                  return a.d - b.d || terms[b.t][0][1] - terms[a.t][0][1] || (a.t < b.t ? -1 : 1)
                })
                .slice(0, MAX_TYPO_TERMS)
                .forEach(function (c) {
                  terms[c.t].forEach(function (posting) {
                    add(posting[0], Math.round(posting[1] * TYPO_WEIGHT / c.d), posting[2], w)
                  })
                })
            }
            if (typing && i === words.length - 1) {
              Object.keys(terms)
                .filter(function (t) { return t !== w && t.indexOf(' ') === -1 && t.indexOf(w) === 0 })
                .sort(function (a, b) { return terms[b][0][1] - terms[a][0][1] || (a < b ? -1 : 1) })
                .slice(0, MAX_EXPANSIONS)
                .forEach(function (t) {
                  terms[t].forEach(function (posting) {
                    add(posting[0], Math.round(posting[1] * PREFIX_WEIGHT), posting[2], w)
                  })
                })
            }
            if (i > 0) {
              var bigram = words[i - 1] + ' ' + w
              ;(terms[bigram] || []).forEach(function (posting) {
                add(posting[0], Math.round(posting[1] * BIGRAM_WEIGHT), posting[2], bigram)
              })
            }
          })

          // A page that matches only some of the words ranks below one that matches all of them
          Object.keys(pages).forEach(function (id) {
            var p = pages[id]
            var matched = words.filter(function (w) { return p.words[w] }).length
            p.score = p.score * Math.pow(matched / words.length, 2)
          })

          var exact = false
          keywords.forEach(function (k) {
            var boost = 0
            if (k[0] === name) {
              boost = KEYWORD_BOOST
              exact = true
            } else if (typing && name.length >= 2 && k[0].indexOf(name) === 0 && k[0].indexOf(' ') === -1) {
              boost = KEYWORD_PREFIX_BOOST / (1 + k[0].length - name.length)
            }
            if (boost) {
              var p = page(k[1])
              p.score += boost * (k[2] || 1)
              p.headings = Object.create(null)
            }
          })
          if (!exact && name.length >= 4) {
            var max = name.length >= 8 ? 2 : 1
            keywords.forEach(function (k) {
              if (k[0].charAt(0) !== name.charAt(0) && max === 1) return
              var d = distance(name, k[0], max)
              if (d > 0 && d <= max) page(k[1]).score += KEYWORD_TYPO_BOOST * (k[2] || 1) / d
            })
          }

          var ranked = Object.keys(pages)
            .map(function (id) { return pages[id] })
            .filter(function (p) { return p.score > 0 })
            .sort(function (a, b) { return b.score - a.score || (a.id < b.id ? -1 : 1) })
            .slice(0, limit)
          var files = ranked.map(function (p) { return get(baseOf[p.id] + 'p/' + p.id + '.json') })
          return Promise.all(files).then(function (docs) {
            return ranked.map(function (p, i) {
              var doc = docs[i]
              if (!doc) return null
              // Link to a section when every word found the page through the same heading
              var hs = words.map(function (w) { return p.headings[w] })
              var heading = hs[0] !== undefined && hs.every(function (h) { return h === hs[0] }) && doc.h
                ? doc.h[hs[0]]
                : null
              return {
                url: doc.u + (heading && heading[1] ? '#' + heading[1] : ''),
                title: doc.t,
                heading: heading ? heading[0] : null,
                description: doc.d,
                crumb: doc.c,
                score: Math.round(p.score),
              }
            }).filter(Boolean)
          })
        })
      })
    }

    return {
      search: search,
      prefetch: function (indexes) {
        return Promise.all((indexes || ['']).map(function (base) { return get(base + 'meta.json') }))
      },
      // The docs versions offered, or null when there is no versions.json
      versions: function () { return get('versions.json') },
    }
  }

  /**
   * The docs version a page defaults the search to: the version of the docs it is in
   * (/components/4.18.x/..., /camel-quarkus/3.33.x/... for the Camel version it goes with), or
   * the default version on any other page, or a page of a version that is not offered.
   *
   * @param {string} pathname the path of the page, e.g. /components/4.18.x/kafka-component.html
   * @param {{default: string, pages: object}} versions as in versions.json
   * @returns {string} the line, e.g. 4.18.x
   */
  function versionOf (pathname, versions) {
    var m = String(pathname || '').match(/^\/([^/]+)\/([^/]+)\//)
    var line = m && versions.pages ? versions.pages[m[1] + '/' + m[2]] : null
    var offered = (versions.versions || []).some(function (v) { return v.line === line })
    return offered ? line : versions.default
  }

  var api = {
    tokenize: tokenize,
    normalize: normalize,
    shardOf: shardOf,
    MAX_SHARD_KEY: MAX_SHARD_KEY,
    nameOf: nameOf,
    createSearch: createSearch,
    distance: distance,
    versionOf: versionOf,
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api
    return
  }
  window.CamelSearch = api

  // The search box: a button in the header that opens a dialog, with Ctrl+K (Cmd+K) or / as well

  var INDEX = '/search/'
  var DEBOUNCE_MS = 60
  var SVG = 'http://www.w3.org/2000/svg'

  function element (tag, className, text) {
    var el = document.createElement(tag)
    if (className) el.className = className
    if (text) el.textContent = text
    return el
  }

  function magnifier () {
    var svg = document.createElementNS(SVG, 'svg')
    svg.setAttribute('viewBox', '0 0 20 20')
    svg.setAttribute('aria-hidden', 'true')
    svg.setAttribute('class', 'search-icon')
    var path = document.createElementNS(SVG, 'path')
    path.setAttribute('d', 'M14.4 13l4.3 4.3-1.4 1.4-4.3-4.3a7.5 7.5 0 1 1 1.4-1.4z' +
      'M8.5 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z')
    svg.appendChild(path)
    return svg
  }

  // The text, with the words of the query marked; text nodes only, never HTML
  function highlight (el, value, words) {
    if (!value) return el
    var stems = words.filter(function (w) { return w.length > 1 && w.indexOf(' ') === -1 })
    if (!stems.length) {
      el.textContent = value
      return el
    }
    var re = new RegExp('(' + stems.map(function (w) {
      return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }).join('|') + ')', 'gi')
    value.split(re).forEach(function (part, i) {
      el.appendChild(i % 2 ? element('mark', null, part) : document.createTextNode(part))
    })
    return el
  }

  function init () {
    var mount = document.getElementById('site-search')
    if (!mount || !window.fetch || !window.HTMLDialogElement) return
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
    var engine = createSearch(function (path) {
      return window.fetch(INDEX + path, { credentials: 'same-origin' }).then(function (res) {
        if (!res.ok) throw new Error(res.status)
        return res.json()
      })
    })

    var button = element('button', 'search-button')
    button.type = 'button'
    button.setAttribute('aria-haspopup', 'dialog')
    // The label is hidden on narrow screens, where only the icon shows
    button.setAttribute('aria-label', 'Search')
    button.setAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K')
    button.appendChild(magnifier())
    button.appendChild(element('span', 'search-button-label', 'Search'))
    var keys = element('span', 'search-button-keys')
    keys.appendChild(element('kbd', null, mac ? '⌘' : 'Ctrl'))
    keys.appendChild(element('kbd', null, 'K'))
    button.appendChild(keys)
    mount.textContent = ''
    mount.appendChild(button)

    var dialog = element('dialog', 'search-dialog')
    dialog.setAttribute('aria-label', 'Search the documentation and blog')
    var form = element('form', 'search-form')
    form.setAttribute('role', 'search')
    form.appendChild(magnifier())
    var input = element('input', 'search-input')
    // A text input rather than type=search: the first Escape in a search input only clears it,
    // and the dialog should close at once
    input.type = 'text'
    input.setAttribute('enterkeyhint', 'search')
    input.id = 'search-input'
    input.placeholder = 'Search the docs and blog'
    input.autocomplete = 'off'
    input.spellcheck = false
    input.setAttribute('role', 'combobox')
    input.setAttribute('aria-expanded', 'false')
    input.setAttribute('aria-controls', 'search-results')
    input.setAttribute('aria-autocomplete', 'list')
    input.setAttribute('aria-label', 'Search')
    form.appendChild(input)
    // The docs version the search covers, shown once versions.json says there is more than one
    var picker = element('label', 'search-version')
    picker.hidden = true
    picker.appendChild(element('span', 'search-version-label', 'Version'))
    var select = element('select')
    select.id = 'search-version'
    select.setAttribute('aria-label', 'Docs version to search')
    picker.appendChild(select)
    form.appendChild(picker)
    var close = element('button', 'search-close', 'Esc')
    close.type = 'button'
    close.setAttribute('aria-label', 'Close search')
    form.appendChild(close)
    var list = element('ul', 'search-results')
    list.id = 'search-results'
    list.setAttribute('role', 'listbox')
    list.setAttribute('aria-label', 'Results')
    var status = element('p', 'search-status')
    status.setAttribute('role', 'status')
    var footer = element('footer', 'search-footer')
    ;[['↑', '↓', 'to choose'], ['↵', 'to open'], ['Esc', 'to close']].forEach(function (hint) {
      var span = element('span')
      hint.slice(0, -1).forEach(function (k) { span.appendChild(element('kbd', null, k)) })
      span.appendChild(document.createTextNode(' ' + hint[hint.length - 1]))
      footer.appendChild(span)
    })
    dialog.appendChild(form)
    dialog.appendChild(status)
    dialog.appendChild(list)
    dialog.appendChild(footer)
    document.body.appendChild(dialog)

    var active = -1
    var seq = 0
    var timer
    // The versions offered (versions.json), and the indexes of the version chosen. The choice
    // lasts while the page is open: a version kept across visits would silently hide newer docs.
    var versions = null
    var info = null
    var indexes = ['']
    // The query the listed results are for, and whether Enter was pressed before they came
    var shown = ''
    var openFirst = false

    function options () { return list.querySelectorAll('[role="option"]') }

    function setActive (i) {
      var items = options()
      if (!items.length) return
      active = (i + items.length) % items.length
      items.forEach(function (item, j) { item.setAttribute('aria-selected', String(j === active)) })
      input.setAttribute('aria-activedescendant', items[active].id)
      items[active].scrollIntoView({ block: 'nearest' })
    }

    function render (query, results) {
      var words = tokenize(query, { parts: false })
      shown = query
      list.textContent = ''
      active = -1
      input.removeAttribute('aria-activedescendant')
      results.forEach(function (r, i) {
        var li = element('li', 'search-result')
        li.id = 'search-result-' + i
        li.setAttribute('role', 'option')
        li.setAttribute('aria-selected', 'false')
        var a = element('a')
        a.href = r.url
        a.tabIndex = -1
        a.appendChild(element('span', 'search-result-crumb', r.crumb))
        var title = highlight(element('span', 'search-result-title'), r.title, words)
        if (r.heading) {
          title.appendChild(element('span', 'search-result-separator', ' › '))
          highlight(title, r.heading, words)
        }
        a.appendChild(title)
        if (r.description) a.appendChild(highlight(element('span', 'search-result-description'), r.description, words))
        li.appendChild(a)
        li.addEventListener('mousemove', function () { if (active !== i) setActive(i) })
        list.appendChild(li)
      })
      input.setAttribute('aria-expanded', String(results.length > 0))
      status.textContent = query.trim() && !results.length ? 'No results for “' + query.trim() + '”' : ''
      if (results.length) setActive(0)
    }

    // Loads versions.json on the first open and fills the picker, with the version of the
    // current page chosen; without it the main index is searched
    function loadVersions () {
      if (versions) return versions
      versions = engine.versions().then(function (data) {
        var line = null
        if (data && data.versions && data.versions.length > 1) {
          info = data
          line = versionOf(window.location.pathname, info)
          info.versions.forEach(function (v) {
            var option = element('option', null, v.label)
            option.value = v.line
            option.selected = v.line === line
            select.appendChild(option)
          })
          picker.hidden = false
        }
        choose(line)
      })
      return versions
    }

    function choose (line) {
      var v = info && info.versions.filter(function (x) { return x.line === line })[0]
      indexes = v ? v.indexes : ['']
      engine.prefetch(indexes)
    }

    function run () {
      var query = input.value
      var mine = ++seq
      if (!query.trim()) return render('', [])
      // The page's version is known before the first query runs
      loadVersions().then(function () {
        if (mine !== seq) return
        return engine.search(query, { limit: 10, indexes: indexes })
      }).then(function (results) {
        // Another query, or another version, came in the meantime
        if (!results || mine !== seq) return
        render(query, results)
        if (openFirst && results.length) go(options()[0].querySelector('a'))
        openFirst = false
      }, function () {
        openFirst = false
        if (mine === seq) status.textContent = 'Search is not available right now'
      })
    }

    // A result on the current page only scrolls to its section: close the dialog in any case
    function go (a) {
      dialog.close()
      window.location.href = a.href
    }

    function open () {
      if (dialog.open) return
      loadVersions()
      dialog.showModal()
      input.select()
    }

    button.addEventListener('click', open)
    button.addEventListener('mouseenter', function () { loadVersions() })
    select.addEventListener('change', function () {
      choose(select.value)
      seq++
      openFirst = false
      clearTimeout(timer)
      run()
    })
    close.addEventListener('click', function () { dialog.close() })
    // A click on the backdrop is a click on the dialog itself
    dialog.addEventListener('click', function (e) { if (e.target === dialog) dialog.close() })
    form.addEventListener('submit', function (e) { e.preventDefault() })
    list.addEventListener('click', function (e) {
      var a = e.target.closest('a')
      if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
        e.preventDefault()
        go(a)
      }
    })
    input.addEventListener('input', function () {
      // The listed results are for the previous query until the new ones come
      seq++
      openFirst = false
      clearTimeout(timer)
      timer = setTimeout(run, DEBOUNCE_MS)
    })
    input.addEventListener('keydown', function (e) {
      // Keys that confirm a word being composed (IME) are not for the search
      if (e.isComposing || e.keyCode === 229) return
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        setActive(active + (e.key === 'ArrowDown' ? 1 : -1))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (shown !== input.value) {
          // Open the first result of this query when it comes, not one of the previous query
          openFirst = true
          clearTimeout(timer)
          run()
          return
        }
        var item = options()[active]
        if (item) go(item.querySelector('a'))
      }
    })
    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable
      if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault()
        dialog.open ? dialog.close() : open()
      } else if (e.key === '/' && !typing && !dialog.open) {
        e.preventDefault()
        open()
      }
    })
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
  else init()
})()
