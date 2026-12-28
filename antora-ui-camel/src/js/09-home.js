;(function () {
  'use strict'

  var COPIED_MS = 1600

  // Tabs on the home page: the get-started paths in the hero and the DSL tabs
  // on the code example; and the DSL tabs of the features page. Each tablist
  // drives only its own tabs and panels, unless it has a data-tab-sync: then a
  // choice (data-tab) is made in all the tablists with the same one.
  var synced = {}
  var tablists = [].slice.call(document.querySelectorAll('.home [role="tablist"], .features [role="tablist"]'))
  tablists.forEach(function (tablist) {
    var tabs = [].slice.call(tablist.querySelectorAll('[role="tab"]'))
    var group = tablist.getAttribute('data-tab-sync')

    var show = function (tab) {
      tabs.forEach(function (candidate) {
        var selected = candidate === tab
        candidate.setAttribute('aria-selected', selected ? 'true' : 'false')
        candidate.setAttribute('tabindex', selected ? '0' : '-1')
        var panel = document.getElementById(candidate.getAttribute('aria-controls'))
        if (panel) panel.hidden = !selected
      })
    }

    if (group) {
      synced[group] = synced[group] || []
      synced[group].push(function (value) {
        tabs.forEach(function (tab) {
          if (tab.getAttribute('data-tab') === value) show(tab)
        })
      })
    }

    var select = function (tab, focus) {
      var top = tab.getBoundingClientRect().top
      show(tab)
      if (group) {
        synced[group].forEach(function (choose) {
          choose(tab.getAttribute('data-tab'))
        })
        // the panels above this one got taller or shorter: keep the tab where it was
        var moved = tab.getBoundingClientRect().top - top
        if (moved) window.scrollBy({ top: moved, behavior: 'instant' })
      }
      if (focus) tab.focus({ preventScroll: Boolean(group) })
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () {
        select(tab, false)
      })
      tab.addEventListener('keydown', function (event) {
        var next
        if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length]
        else if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length]
        else if (event.key === 'Home') next = tabs[0]
        else if (event.key === 'End') next = tabs[tabs.length - 1]
        if (!next) return
        event.preventDefault()
        select(next, true)
      })
    })
  })

  // Copy-to-clipboard buttons on any page, wired up via [data-copy-value]
  // (e.g. the home page's get-started and example panels, download's CLI
  // install line, post's "Copy link").
  var copyButtons = [].slice.call(document.querySelectorAll('[data-copy-value]'))
  copyButtons.forEach(function (copy) {
    if (!(window.navigator && window.navigator.clipboard)) {
      copy.remove()
      return
    }
    var idle = copy.textContent
    var timer
    var show = function (text) {
      copy.textContent = text
      clearTimeout(timer)
      timer = setTimeout(function () {
        copy.textContent = idle
      }, COPIED_MS)
    }
    copy.addEventListener('click', function () {
      var value = copy.dataset.copyValue
      // writeText rejects when the page is not focused or the embedder denies
      // clipboard access; say so instead of leaving the button silent.
      window.navigator.clipboard.writeText(value).then(function () {
        show('Copied!')
      }, function () {
        show('Copy failed')
      })
    })
  })
})()
