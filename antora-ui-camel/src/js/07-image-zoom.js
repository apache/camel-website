;(function () {
  'use strict'

  // The pictures of the blog, and those of the documentation that are shown smaller than they are, such
  // as the screenshots of a terminal. A picture that is a link keeps its link.
  var ENLARGE = 'is-zoomable'
  var docImages = [].slice.call(document.querySelectorAll('article.doc .imageblock img')).filter(function (img) {
    return !img.closest('a')
  })
  var defined = [].slice.call(document.querySelectorAll('.blog .post-content img:not(.featured)')).concat(docImages)
  if (!defined.length) return

  // Create overlay element
  var overlay = document.createElement('div')
  overlay.className = 'image-zoom-overlay'
  if (docImages.length) overlay.classList.add('is-doc')
  document.body.appendChild(overlay)
  docImages.forEach(function (img) {
    img.addEventListener('load', function () { markZoomable(img) })
    img.addEventListener('keydown', function (e) {
      if ((e.key !== 'Enter' && e.key !== ' ') || !img.classList.contains(ENLARGE)) return
      e.preventDefault()
      img.click()
    })
    markZoomable(img)
  })
  window.addEventListener('resize', function () { docImages.forEach(markZoomable) })

  function markZoomable (img) {
    var isLarger = img.naturalWidth > img.clientWidth * 1.1
    img.classList.toggle(ENLARGE, isLarger)
    if (isLarger) {
      img.setAttribute('tabindex', '0')
      img.setAttribute('role', 'button')
      img.setAttribute('aria-label', 'Enlarge the picture: ' + img.alt)
    } else {
      ;['tabindex', 'role', 'aria-label'].forEach(function (name) { img.removeAttribute(name) })
    }
  }

  function closeZoom () {
    overlay.classList.remove('active')
    overlay.innerHTML = ''
  }

  defined.forEach(function (img) {
    img.addEventListener('click', function (e) {
      if (docImages.indexOf(img) !== -1 && !img.classList.contains(ENLARGE)) return
      e.stopPropagation()
      // Clone the image into the overlay
      var clone = this.cloneNode(true)
      clone.classList.remove('zoomed', ENLARGE)
      ;['tabindex', 'role', 'aria-label'].forEach(function (name) { clone.removeAttribute(name) })
      overlay.innerHTML = ''
      overlay.appendChild(clone)
      overlay.classList.add('active')

      // Close when clicking the cloned image
      clone.addEventListener('click', function (e) {
        e.stopPropagation()
        closeZoom()
      })
    })
  })

  // Close zoomed image when clicking overlay background
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) {
      closeZoom()
    }
  })

  // Close zoomed image on Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeZoom()
    }
  })
})()
