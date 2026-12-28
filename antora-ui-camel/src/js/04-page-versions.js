;(function () {
  'use strict'

  var toggle = document.querySelector('.page-versions .version-menu-toggle')
  if (!toggle) return

  var selector = document.querySelector('.page-versions')

  toggle.addEventListener('click', function (e) {
    setOpen(!selector.classList.contains('is-active'))
    // don't let this event get smothered
    e.stopPropagation()
  })

  document.documentElement.addEventListener('click', function () {
    setOpen(false)
  })

  selector.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !selector.classList.contains('is-active')) return
    setOpen(false)
    toggle.focus()
  })

  function setOpen (open) {
    selector.classList.toggle('is-active', open)
    toggle.setAttribute('aria-expanded', open)
  }
})()
