;(function () {
  'use strict'

  // A <video data-autoplay> replaces an animated GIF (see the Hugo render-image.html hook). It has no
  // autoplay attribute and preload="none", so it downloads nothing until it is on screen. Here it starts
  // playing, muted and looping like the GIF did, once it scrolls into view, and pauses when it leaves.
  // Readers who ask for reduced motion get the poster and the controls instead, and a video the reader
  // paused stays paused.
  var videos = document.querySelectorAll('video[data-autoplay]')
  if (!videos.length) return
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  function play (video) {
    video.muted = true
    var result = video.play()
    if (result && result.catch) result.catch(function () {})
  }

  function watchUserPause (video) {
    // The pause event fires after pause() returns, so the flag set below is cleared here.
    video.addEventListener('pause', function () {
      if (video.dataset.autoPausing) delete video.dataset.autoPausing
      else video.dataset.userPaused = 'true'
    })
    video.addEventListener('play', function () {
      delete video.dataset.userPaused
    })
  }

  if (!('IntersectionObserver' in window)) {
    ;[].slice.call(videos).forEach(play)
    return
  }

  var observer = new window.IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var video = entry.target
      if (video.dataset.userPaused) return
      if (entry.isIntersecting) {
        play(video)
      } else if (!video.paused) {
        video.dataset.autoPausing = 'true'
        video.pause()
      }
    })
  }, { threshold: 0.25 })

  ;[].slice.call(videos).forEach(function (video) {
    watchUserPause(video)
    observer.observe(video)
  })
})()
