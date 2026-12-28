;(function () {
  'use strict'

  // The counts at the start of an upgrade guide become a filter of its entries: by impact, with the
  // badges as buttons, and by words, such as "kafka". The counts follow the words. Without this script
  // the counts are plain text.
  var MIN_ENTRIES = 10
  var HIDDEN = 'is-filtered-out'
  var PARENT = 'is-filtered-parent'
  var box = document.querySelector('.upgrade-impacts')
  if (!box) return
  var article = document.querySelector('article.doc')
  var status = box.querySelector('.upgrade-impacts-status')
  var entries = findEntries()
  var sections = new Set(entries.map(function (entry) { return entry.el }))
  var allInText = false
  var input

  var buttons = find('[data-impact]', box).map(function (badge) {
    var button = document.createElement('button')
    button.type = 'button'
    button.className = badge.className
    button.dataset.impact = badge.dataset.impact
    button.dataset.label = badge.textContent.replace(/^\d+ /, '')
    button.textContent = badge.textContent
    button.setAttribute('aria-pressed', 'false')
    button.addEventListener('click', function () {
      button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true')
      update()
    })
    badge.parentNode.replaceChild(button, badge)
    return button
  })

  // Entries that have the words in their text, but not in the heading
  var more = document.createElement('button')
  more.type = 'button'
  more.className = 'upgrade-impacts-more'
  more.hidden = true
  more.addEventListener('click', function () {
    allInText = !allInText
    update()
  })
  box.appendChild(more)
  status.setAttribute('role', 'status')

  if (entries.length >= MIN_ENTRIES) {
    input = document.createElement('input')
    input.type = 'search'
    input.className = 'upgrade-impacts-filter'
    input.placeholder = 'Filter the entries, such as kafka'
    input.setAttribute('aria-label', 'Filter the entries of this guide')
    input.autocomplete = 'off'
    input.spellcheck = false
    input.addEventListener('input', function () {
      allInText = false
      update()
    })
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !input.value) return
      e.preventDefault()
      input.value = ''
      allInText = false
      update()
    })
    box.insertBefore(input, box.firstChild)
  }

  // A link to an entry that is filtered out shows all the entries again
  window.addEventListener('hashchange', function () {
    var target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)))
    if (!target || !target.closest('.' + HIDDEN)) return
    if (input) input.value = ''
    buttons.forEach(function (button) { button.setAttribute('aria-pressed', 'false') })
    update()
    target.scrollIntoView()
    var toolbar = document.querySelector('.toolbar')
    if (toolbar) window.scrollBy(0, -toolbar.getBoundingClientRect().bottom)
  })

  update()

  function update () {
    var words = input ? normalize(input.value).split(' ').filter(Boolean) : []
    var impacts = buttons.filter(function (button) { return button.getAttribute('aria-pressed') === 'true' })
      .map(function (button) { return button.dataset.impact })
    var isChosen = function (entry) { return !impacts.length || impacts.indexOf(entry.impact) !== -1 }
    var matches = []
    var inText = []
    entries.forEach(function (entry) {
      if (hasWords(entry.heading, words)) matches.push(entry)
      else if (hasWords(entry.heading + ' ' + textOf(entry), words)) inText.push(entry)
    })
    if (allInText) matches = matches.concat(inText)
    buttons.forEach(function (button) {
      var count = matches.filter(function (entry) { return entry.impact === button.dataset.impact }).length
      button.textContent = count + ' ' + button.dataset.label
      button.classList.toggle('is-empty', !count)
    })
    var shown = matches.filter(isChosen)
    show(shown, words.length > 0 || impacts.length > 0)
    status.textContent = shown.length === entries.length ? plural(entries.length) + ' in this guide:'
      : 'Showing ' + shown.length + ' of ' + plural(entries.length) + ':'
    var count = inText.filter(isChosen).length
    more.hidden = !count
    more.textContent = allInText ? 'Only entries with it in the heading'
      : count + ' more ' + (count === 1 ? 'mentions' : 'mention') + ' it in the text'
  }

  function show (shown, filtered) {
    find('.' + HIDDEN + ', .' + PARENT).forEach(function (el) { el.classList.remove(HIDDEN, PARENT) })
    if (!filtered) return
    var keep = new Set(shown.map(function (entry) { return entry.el }))
    var parents = new Set()
    keep.forEach(function (el) {
      for (var up = sectionAbove(el); up; up = sectionAbove(up)) parents.add(up)
    })
    entries.forEach(function (entry) {
      for (var el = entry.el; el; el = sectionAbove(el)) {
        if (keep.has(el)) continue
        el.classList.add(parents.has(el) ? PARENT : HIDDEN)
      }
    })
    // The contents list of the page, which is there twice
    find('.toc-menu a[href^="#"]').forEach(function (link) {
      var target = document.getElementById(decodeURIComponent(link.hash.slice(1)))
      if (target && target.closest('.' + HIDDEN)) link.parentNode.classList.add(HIDDEN)
    })
  }

  // An entry is the section of a badge. A section below a part heading that has no badge at all is one too.
  function findEntries () {
    var badges = new Map()
    find('.paragraph > p > [class^="upgrade-impact-"]:only-child', article).forEach(function (badge) {
      var section = badge.closest('.sect3, .sect2')
      if (section && !badges.has(section)) badges.set(section, badge.className.slice('upgrade-impact-'.length))
    })
    return find('.sect2, .sect3', article).filter(function (el) {
      return badges.has(el) || (el.matches('.sect2') && !el.querySelector('[class^="upgrade-impact-"]'))
    }).map(function (el) {
      var above = sectionAbove(el)
      var heading = titleOf(el) + (above && above.matches('.sect2') ? ' ' + titleOf(above) : '')
      return { el: el, impact: badges.get(el), heading: normalize(heading) }
    })
  }

  // Without the entries below it. Only read when needed, as a guide can have a thousand entries.
  function textOf (entry) {
    if (entry.text === undefined) {
      entry.text = normalize([].map.call(entry.el.children, function (child) {
        return isEntry(child) ? '' : child.textContent
      }).join(' '))
    }
    return entry.text
  }

  function isEntry (el) {
    return sections.has(el)
  }

  function titleOf (section) {
    var heading = section.querySelector('h2, h3, h4')
    return heading ? heading.textContent : ''
  }

  function sectionAbove (el) {
    return el.parentElement.closest('.sect2, .sect1')
  }

  function hasWords (text, words) {
    return words.every(function (word) { return text.indexOf(word) !== -1 })
  }

  function plural (count) {
    return count + (count === 1 ? ' entry' : ' entries')
  }

  function normalize (text) {
    return text.toLowerCase().replace(/\s+/g, ' ').trim()
  }

  function find (selector, from) {
    return [].slice.call((from || document).querySelectorAll(selector))
  }
})()
