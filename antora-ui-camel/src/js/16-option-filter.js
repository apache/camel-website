;(function () {
  'use strict'

  // A long table, such as the endpoint options of Kafka or the functions of Simple, gets a filter: by
  // words, such as "timeout", and for options by the group that is in brackets after the name, such as
  // "security". The words are looked up in the names first. Rows that only have them in another column
  // are one click away, and are shown at once when no name matches. An option has one group, so with
  // several groups chosen the options of any of them are shown. Without this script the table is
  // complete. A list with category badges and an upgrade guide have a filter of their own, see
  // 15-category-filter.js and 14-upgrade-impacts.js.
  // The filter is in the address, as in kafka-component.html?table=_query_parameters&q=timeout&group=consumer,
  // so it can be shared. A page can have several filters, and the address has the one that was used last.
  var MIN_ROWS = 20
  // What the rows are, by the heading of the first column
  var NOUNS = {
    name: 'options',
    option: 'options',
    property: 'options',
    'configuration property': 'options',
    function: 'functions',
  }
  var HIDDEN = 'is-filtered-out'
  var params = new URLSearchParams(window.location.search)
  var article = document.querySelector('article.doc')
  if (!article || document.querySelector('.upgrade-impacts')) return
  find('table.tableblock', article).forEach(showAsList)
  var filters = find('table.tableblock', article).map(createFilter).filter(Boolean)
  if (!filters.length) return

  if (params.get('table') && !window.location.hash) {
    filters.forEach(function (filter) {
      if (filter.id !== params.get('table')) return
      filter.show()
      // The page above it can still change its height while it loads
      window.addEventListener('load', filter.show)
    })
  }

  // A link to an option that is filtered out shows all the options of its table again, also when the
  // page is opened with such a link. 03-fragment-jumper.js scrolls to it when the page has loaded.
  window.addEventListener('hashchange', showTarget)
  revealTarget()

  function revealTarget () {
    var target = document.getElementById(decode(window.location.hash.slice(1)))
    var row = target && target.closest('tr.' + HIDDEN)
    if (!row) return
    filters.forEach(function (filter) {
      if (filter.table.contains(row)) filter.clear()
    })
    return target
  }

  function decode (fragment) {
    try {
      return decodeURIComponent(fragment)
    } catch (e) {
      return fragment
    }
  }

  function showTarget () {
    var target = revealTarget()
    if (!target) return
    target.scrollIntoView()
    var toolbar = document.querySelector('.toolbar')
    if (toolbar) window.scrollBy(0, -toolbar.getBoundingClientRect().bottom)
  }

  // The options that Camel generates have a name, a description, a default and a type. The roles keep
  // it a table for a screen reader, which a table that is not displayed as one is not.
  function showAsList (table) {
    if (!table.querySelector('tbody td:first-child a[id*="_option_"]')) return
    if (find('thead th', table).length !== 4) return
    table.classList.add('option-list')
    table.setAttribute('role', 'table')
    find('thead, tbody', table).forEach(function (el) { el.setAttribute('role', 'rowgroup') })
    find('tr', table).forEach(function (el) { el.setAttribute('role', 'row') })
    find('th', table).forEach(function (el) { el.setAttribute('role', 'columnheader') })
    find('td', table).forEach(function (el) { el.setAttribute('role', 'cell') })
  }

  function createFilter (table) {
    var head = table.querySelector('thead th')
    if (!head || table.querySelector('a.component-category')) return
    // A cell that spans several rows belongs to all of them, and is gone when its first row is hidden
    if (table.querySelector('tbody [rowspan]')) return
    var noun = NOUNS[normalize(head.textContent)] || 'rows'
    var options = find('tbody > tr', table).filter(function (row) {
      return row.cells.length > 1
    }).map(function (row) {
      var cell = row.cells[0]
      var name = cell.querySelector('strong')
      // Only the tables of options that Camel generates have groups
      var group = cell.querySelector('a[id*="_option_"]')
        ? (cell.textContent.match(/\(([a-z][^()]*(?:\([^()]*\))?)\)\s*$/) || [])[1] || '' : ''
      return {
        row: row,
        name: normalize(name ? name.textContent : cell.textContent),
        text: normalize(row.textContent),
        // "consumer (advanced)" is found with both "consumer" and "advanced"
        groups: group.split(/[()]/).map(normalize).filter(Boolean),
      }
    })
    if (options.length < MIN_ROWS) return

    var inText = false
    var heading = table.closest('.sect2, .sect1')
    var id = heading ? heading.querySelector('h2, h3').id : ''
    var title = heading ? heading.querySelector('h2, h3').textContent.trim() : noun
    var box = create('div', 'category-filter option-filter')
    var input = create('input', 'category-filter-text')
    input.type = 'search'
    input.placeholder = 'Filter the ' + noun
    input.setAttribute('aria-label', 'Filter: ' + title)
    input.autocomplete = 'off'
    input.spellcheck = false
    input.addEventListener('input', function () {
      inText = false
      change()
    })
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !input.value) return
      e.preventDefault()
      input.value = ''
      inText = false
      change()
    })
    var list = create('ul', 'category-filter-categories')
    var buttons = groupsOf(options).map(function (group) {
      var button = createButton('component-category', function () {
        button.setAttribute('aria-pressed', !isPressed(button))
        change()
      })
      button.dataset.group = group
      button.setAttribute('aria-pressed', 'false')
      var item = create('li')
      item.appendChild(button)
      list.appendChild(item)
      return button
    })
    var status = create('p', 'category-filter-status')
    status.setAttribute('role', 'status')
    var more = createButton('option-filter-more', function () {
      inText = !inText
      update()
    })
    var clear = createButton('category-filter-clear', function () {
      reset()
      input.focus()
    })
    clear.textContent = 'Clear the filter'
    ;[input, list, status, more, clear].forEach(function (el) { box.appendChild(el) })
    if (buttons.length < 2) list.hidden = true
    var frame = table.closest('.table-wrapper') || table
    frame.parentNode.insertBefore(box, frame)
    if (id && params.get('table') === id) {
      input.value = params.get('q') || ''
      var chosenAtFirst = params.getAll('group')
      buttons.forEach(function (button) {
        button.setAttribute('aria-pressed', chosenAtFirst.indexOf(button.dataset.group) !== -1)
      })
    }
    update()
    return { id: id, table: table, clear: reset, show: show }

    // The options of a component can be in a section that is closed at first
    function show () {
      for (var el = box.closest('details'); el; el = el.parentElement.closest('details')) el.open = true
      box.scrollIntoView({ block: 'center' })
    }

    function change () {
      update()
      updateAddress(id, input.value.trim(), buttons.filter(isPressed).map(function (button) {
        return button.dataset.group
      }))
    }

    function reset () {
      input.value = ''
      inText = false
      buttons.forEach(function (button) { button.setAttribute('aria-pressed', 'false') })
      change()
    }

    function update () {
      var words = normalize(input.value).split(' ').filter(Boolean)
      var chosen = buttons.filter(isPressed).map(function (button) { return button.dataset.group })
      var isChosen = function (option) {
        return !chosen.length || option.groups.some(function (group) { return chosen.indexOf(group) !== -1 })
      }
      var byName = options.filter(function (option) { return hasWords(option.name, words) })
      var byText = options.filter(function (option) { return hasWords(option.text, words) })
      // The names decide, unless none of them has the words
      var extra = byText.filter(isChosen).length - byName.filter(isChosen).length
      var onlyInText = !byName.some(isChosen)
      var matches = inText || onlyInText ? byText : byName
      var shown = matches.filter(isChosen)
      options.forEach(function (option) { option.row.classList.toggle(HIDDEN, shown.indexOf(option) === -1) })
      buttons.forEach(function (button) {
        var count = matches.filter(function (option) {
          return option.groups.indexOf(button.dataset.group) !== -1
        }).length
        button.textContent = button.dataset.group + ' ' + count
        button.parentNode.hidden = !count && !isPressed(button)
      })
      frame.hidden = !shown.length
      status.textContent = shown.length === options.length ? options.length + ' ' + noun
        : 'Showing ' + shown.length + ' of ' + options.length + ' ' + noun
      more.hidden = !extra || onlyInText
      more.textContent = inText ? 'Only ' + noun + ' with it in the name'
        : extra + ' more ' + (extra === 1 ? 'mentions' : 'mention') + ' it in the description'
      clear.hidden = !words.length && !chosen.length
    }
  }

  function updateAddress (id, words, groups) {
    if (!id) return
    var url = new URL(window.location.href)
    ;['table', 'q', 'group'].forEach(function (name) { url.searchParams.delete(name) })
    if (words || groups.length) url.searchParams.set('table', id)
    if (words) url.searchParams.set('q', words)
    groups.forEach(function (group) { url.searchParams.append('group', group) })
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
  }

  // In the order of the table, which has the common options first
  function groupsOf (options) {
    var groups = []
    options.forEach(function (option) {
      option.groups.forEach(function (group) {
        if (groups.indexOf(group) === -1) groups.push(group)
      })
    })
    return groups
  }

  function createButton (className, onClick) {
    var button = create('button', className)
    button.type = 'button'
    button.addEventListener('click', onClick)
    return button
  }

  function create (tag, className) {
    var el = document.createElement(tag)
    if (className) el.className = className
    return el
  }

  function isPressed (button) {
    return button.getAttribute('aria-pressed') === 'true'
  }

  function hasWords (text, words) {
    return words.every(function (word) { return text.indexOf(word) !== -1 })
  }

  function normalize (text) {
    return text.toLowerCase().replace(/\s+/g, ' ').trim()
  }

  function find (selector, from) {
    return [].slice.call(from.querySelectorAll(selector))
  }
})()
