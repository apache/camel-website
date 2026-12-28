// The filter box above the docs menu: shows the menu items that have all the typed words, below the
// items they belong to. The words can also be in those items: "kafka security" is Security below Kafka.
// The box is hidden in the page, as it does nothing without this script.
;(function () {
  'use strict'

  // A short menu is read faster than it is filtered
  var MIN_ITEMS = 15

  var box = document.querySelector('.nav-filter')
  var menu = document.querySelector('.nav-menu')
  if (!box || !menu) return
  var items = [].slice.call(menu.querySelectorAll('.nav-item'))
  if (items.length < MIN_ITEMS) return

  var input = box.querySelector('input')
  var status = box.querySelector('.nav-filter-status')
  // The items that were open, and the scroll position, before the filter was used
  var before = null

  // In document order, so a parent is always before its children
  var entries = items.map(function (el) {
    var label = [].slice.call(el.children).filter(function (child) {
      return child.matches('.nav-link, .nav-text')
    })[0]
    return { el: el, text: label ? normalize(label.textContent) : '' }
  })
  entries.forEach(function (entry) {
    var parent = entry.el.parentElement.closest('.nav-item')
    entry.parent = parent ? entries[items.indexOf(parent)] : null
    entry.above = entry.parent ? (entry.parent.above + ' ' + entry.parent.text).trim() : ''
  })

  box.hidden = false
  input.addEventListener('input', update)
  input.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !input.value) return
    // Not also the Escape of something else on the page
    e.stopPropagation()
    // type=search clears itself on Escape in some browsers only
    e.preventDefault()
    input.value = ''
    update()
  })
  // The browser puts back what was typed, when going back to the page
  window.addEventListener('pageshow', function () {
    if (input.value) update()
  })

  function update () {
    var words = normalize(input.value).split(' ').filter(Boolean)
    if (words.length) apply(words)
    else clear()
  }

  function apply (words) {
    if (!before) {
      before = {
        open: items.filter(function (el) { return el.classList.contains('is-active') }),
        scrollTop: menu.scrollTop,
      }
    }
    var count = 0
    entries.forEach(function (entry) {
      entry.match = isMatch(entry, words)
      entry.within = false
      if (entry.match) count++
    })
    // From the last to the first, so the children are done before their parent
    for (var i = entries.length - 1; i >= 0; i--) {
      var entry = entries[i]
      if ((entry.match || entry.within) && entry.parent) entry.parent.within = true
    }
    entries.forEach(function (entry) {
      // The pages below a match stay, closed, so they can be opened from there
      var parent = entry.parent
      entry.inMatch = !!parent && !parent.within && (parent.match || parent.inMatch)
      entry.el.classList.toggle('is-filtered-out', !(entry.match || entry.within || entry.inMatch))
      setOpen(entry.el, entry.within)
    })
    menu.scrollTop = 0
    status.textContent = count === 0 ? 'No matches in this menu' : count === 1 ? '1 match' : count + ' matches'
  }

  function isMatch (entry, words) {
    var has = function (word) { return entry.text.indexOf(word) !== -1 }
    var above = function (word) { return entry.above.indexOf(word) !== -1 }
    if (!entry.text) return false
    if (words.every(has)) return true
    // The item has to add a word to those above it, or all the items below a match are matches too
    return words.every(function (word) { return has(word) || above(word) }) &&
      words.some(function (word) { return has(word) && !above(word) })
  }

  function clear () {
    if (!before) return
    entries.forEach(function (entry) {
      entry.el.classList.remove('is-filtered-out')
      setOpen(entry.el, before.open.indexOf(entry.el) !== -1)
    })
    menu.scrollTop = before.scrollTop
    before = null
    status.textContent = ''
  }

  // The toggle button says if the item is open, as 01-nav.js does
  function setOpen (el, open) {
    el.classList.toggle('is-active', open)
    var toggle = Array.from(el.children).find(function (child) { return child.matches('.nav-item-toggle') })
    if (toggle) toggle.setAttribute('aria-expanded', open)
  }

  function normalize (text) {
    return text.toLowerCase().replace(/\s+/g, ' ').trim()
  }
})()
