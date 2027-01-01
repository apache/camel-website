;(function () {
  'use strict'

  // A list page whose entries have category badges, such as the list of components, gets a filter: by
  // words, such as "kafka", and by category. The entries match all of the words and all of the
  // categories. The categories have the count of the entries that are shown, and one without any is
  // hidden. The filter is in the address, as in index.html?category=cloud&q=queue, which is where the
  // badge on the page of a component links to. Without this script the list is complete, and the badges
  // are links to it.
  var MIN_ENTRIES = 10
  var SHOWN = 12
  var HIDDEN = 'is-filtered-out'
  var article = document.querySelector('article.doc')
  if (!article) return
  // All the rows of a table with badges, as an entry can be without a category
  var entries = find('table.tableblock > tbody > tr', article).filter(function (row) {
    return row.closest('table').querySelector('tbody a.component-category')
  }).map(function (row) {
    return { row: row, categories: find('a.component-category', row).map(categoryOf), text: normalize(row.textContent) }
  })
  if (entries.length < MIN_ENTRIES) return

  var params = new URLSearchParams(window.location.search)
  var labels = {}
  var totals = {}
  entries.forEach(function (entry) {
    find('a.component-category', entry.row).forEach(function (badge) {
      labels[categoryOf(badge)] = badge.textContent
    })
    entry.categories.forEach(function (category) { totals[category] = (totals[category] || 0) + 1 })
  })
  var all = false

  var box = create('div', 'category-filter')
  var input = create('input', 'category-filter-text')
  input.type = 'search'
  input.placeholder = 'Filter by name or description'
  input.setAttribute('aria-label', 'Filter the list by name or description')
  input.autocomplete = 'off'
  input.spellcheck = false
  input.value = params.get('q') || ''
  input.addEventListener('input', update)
  input.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !input.value) return
    e.preventDefault()
    input.value = ''
    update()
  })
  var status = create('p', 'category-filter-status')
  status.setAttribute('role', 'status')
  var list = create('ul', 'category-filter-categories')
  var chosen = params.getAll('category')
  var buttons = Object.keys(totals).sort(function (a, b) {
    return totals[b] - totals[a] || labels[a].localeCompare(labels[b])
  }).map(function (category) {
    var button = create('button', 'component-category')
    button.type = 'button'
    button.dataset.category = category
    button.setAttribute('aria-pressed', chosen.indexOf(category) !== -1)
    button.addEventListener('click', function () { toggle(category) })
    var item = create('li')
    item.appendChild(button)
    list.appendChild(item)
    return button
  })
  var more = create('button', 'category-filter-more')
  more.type = 'button'
  more.addEventListener('click', function () {
    all = !all
    update()
  })
  var clear = create('button', 'category-filter-clear')
  clear.type = 'button'
  clear.textContent = 'Clear the filter'
  clear.addEventListener('click', function () {
    input.value = ''
    buttons.forEach(function (button) { button.setAttribute('aria-pressed', 'false') })
    update()
    input.focus()
  })
  ;[input, list, more, status, clear].forEach(function (el) { box.appendChild(el) })
  // Above the first section, or above the table with its frame
  var row = entries[0].row
  var first = row.closest('.sect1') || row.closest('.table-wrapper') || row.closest('table')
  first.parentNode.insertBefore(box, first)

  // A badge in the list filters it, without loading the page again
  article.addEventListener('click', function (e) {
    var badge = e.target.closest('a.component-category')
    if (!badge || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    toggle(categoryOf(badge), true)
    box.scrollIntoView({ block: 'nearest' })
  })

  update()

  function toggle (category, on) {
    buttons.forEach(function (button) {
      if (button.dataset.category === category) button.setAttribute('aria-pressed', on || !isPressed(button))
    })
    update()
  }

  function update () {
    var words = normalize(input.value).split(' ').filter(Boolean)
    var categories = buttons.filter(isPressed).map(function (button) { return button.dataset.category })
    var isFiltered = words.length > 0 || categories.length > 0
    var shown = entries.filter(function (entry) {
      var isMatch = words.every(function (word) { return entry.text.indexOf(word) !== -1 }) &&
        categories.every(function (category) { return isIn(entry, category) })
      entry.row.classList.toggle(HIDDEN, !isMatch)
      return isMatch
    })
    var used = 0
    buttons.forEach(function (button) {
      var count = shown.filter(function (entry) { return isIn(entry, button.dataset.category) }).length
      button.textContent = labels[button.dataset.category] + ' ' + count
      if (count) used++
      button.parentNode.hidden = !isPressed(button) && (!count || (!all && used > SHOWN))
    })
    more.hidden = used <= SHOWN
    more.textContent = all ? 'Fewer categories' : 'All ' + used + ' categories'
    more.setAttribute('aria-expanded', all)
    status.textContent = isFiltered ? 'Showing ' + shown.length + ' of ' + entries.length
      : entries.length + ' in this list'
    clear.hidden = !isFiltered
    // A section without any entry left, such as the core components
    find('.sect1', article).forEach(function (section) {
      var isInside = function (entry) { return section.contains(entry.row) }
      section.classList.toggle(HIDDEN, entries.some(isInside) && !shown.some(isInside))
    })
    // The contents list of the page, which is there twice
    find('.toc-menu a[href^="#"]', document).forEach(function (link) {
      var target = document.getElementById(decodeURIComponent(link.hash.slice(1)))
      link.parentNode.classList.toggle(HIDDEN, Boolean(target && target.closest('.' + HIDDEN)))
    })
    updateAddress(categories)
  }

  function updateAddress (categories) {
    var url = new URL(window.location.href)
    url.searchParams.delete('category')
    url.searchParams.delete('q')
    categories.forEach(function (category) { url.searchParams.append('category', category) })
    if (input.value.trim()) url.searchParams.set('q', input.value.trim())
    if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
  }

  function categoryOf (badge) {
    return new URL(badge.href).searchParams.get('category')
  }

  function isIn (entry, category) {
    return entry.categories.indexOf(category) !== -1
  }

  function isPressed (button) {
    return button.getAttribute('aria-pressed') === 'true'
  }

  function create (name, className) {
    var el = document.createElement(name)
    if (className) el.className = className
    return el
  }

  function normalize (text) {
    return text.toLowerCase().replace(/\s+/g, ' ').trim()
  }

  function find (selector, from) {
    return [].slice.call(from.querySelectorAll(selector))
  }
})()
