// Filters the advisories on /security/ by project, version, component,
// severity and free text. Each row carries its structured data (see
// data/security-advisories.yaml) in data-* attributes; the filter values are
// mirrored in the query string so a filtered view can be shared as a link.
;(function () {
  'use strict'

  var form = document.getElementById('security-filters')
  if (!form) return
  var fields = {}
  var status = document.getElementById('security-filter-status')
  var years = Array.prototype.slice.call(document.querySelectorAll('.security-year'))
  var rows = Array.prototype.slice.call(document.querySelectorAll('.security-row'))
  var supported = JSON.parse(form.getAttribute('data-supported') || '[]')
  var initiallyOpen = years.map(function (d) { return d.open })
  var VERSION = /^\d+\.\d+\.\d+(-[A-Za-z0-9.]+)?$/
  var FIELDS = ['project', 'version', 'component', 'severity', 'q']
  FIELDS.forEach(function (name) { fields[name] = form.querySelector('[name="' + name + '"]') })

  rows.forEach(function (row) {
    row._affected = JSON.parse(row.getAttribute('data-affected') || '[]')
    row._components = (row.getAttribute('data-components') || '').split(' ').filter(Boolean)
    row._text = row.textContent.toLowerCase().replace(/\s+/g, ' ')
  })

  function parse (version) {
    var parts = version.split('-')
    return { nums: parts[0].split('.').map(Number), qualifier: parts.slice(1).join('-') }
  }

  // Numeric order; 4.0.0-M1 sorts before 4.0.0 (same rules as
  // scripts/security-advisory-data.js).
  function compare (a, b) {
    var va = parse(a)
    var vb = parse(b)
    for (var i = 0; i < Math.max(va.nums.length, vb.nums.length); i++) {
      var d = (va.nums[i] || 0) - (vb.nums[i] || 0)
      if (d !== 0) return d < 0 ? -1 : 1
    }
    if (va.qualifier === vb.qualifier) return 0
    if (!va.qualifier) return 1
    if (!vb.qualifier) return -1
    return va.qualifier < vb.qualifier ? -1 : 1
  }

  function inRange (version, range) {
    if (range.from && compare(version, range.from) < 0) return false
    if (range.before) return compare(version, range.before) < 0
    if (range.to) return compare(version, range.to) <= 0
    return true
  }

  function values () {
    var v = {}
    FIELDS.forEach(function (name) { v[name] = fields[name].value.trim() })
    v.version = v.version.replace(/^v/i, '')
    return v
  }

  function projectName (id) {
    var option = fields.project.querySelector('option[value="' + id + '"]')
    return option ? option.textContent : id
  }

  function lineOf (version) {
    return version.replace(/^(\d+\.\d+)\..*$/, '$1') + '.x'
  }

  function supportNote (version) {
    if (!supported.length) return ''
    var line = lineOf(version)
    var current = supported.filter(function (r) { return r.line === line })[0]
    if (current) {
      return compare(version, current.version) < 0
        ? ' The newest ' + line + ' release is ' + current.version + '.'
        : ''
    }
    var latest = supported[0]
    if (compare(version, latest.version) > 0) return ''
    return ' The ' + line + ' line no longer receives security fixes, and advisories published after it reached' +
      ' end of life may not list it; upgrade to a supported release (' +
      supported.map(function (r) { return r.version }).join(', ') + ').'
  }

  function apply () {
    var v = values()
    var versionValid = !v.version || VERSION.test(v.version)
    fields.version.setAttribute('aria-invalid', versionValid ? 'false' : 'true')
    var project = v.project || (v.version ? 'camel' : '')
    var component = v.component.toLowerCase()
    var q = v.q.toLowerCase()
    var active = FIELDS.some(function (name) { return v[name] })
    var shown = 0

    rows.forEach(function (row) {
      var ok = (!project || row.getAttribute('data-project') === project) &&
        (!v.severity || row.getAttribute('data-severity') === v.severity) &&
        (!component || row._components.some(function (c) { return c.indexOf(component) !== -1 })) &&
        (!q || row._text.indexOf(q) !== -1) &&
        (!v.version || !versionValid || row._affected.some(function (r) { return inRange(v.version, r) }))
      row.hidden = !ok
      if (ok) shown++
    })

    years.forEach(function (details, i) {
      var visible = details.querySelectorAll('.security-row:not([hidden])').length
      var count = details.querySelector('.security-year-count')
      var total = Number(count.getAttribute('data-total'))
      if (active) {
        details.hidden = visible === 0
        details.open = visible > 0
        count.textContent = visible + ' of ' + total
      } else {
        details.hidden = false
        details.open = initiallyOpen[i]
        count.textContent = total ? total + (total === 1 ? ' advisory' : ' advisories') : 'No issues reported'
      }
    })

    if (!active) status.textContent = ''
    else if (!versionValid) status.textContent = 'Enter a full version such as 4.18.4.'
    else if (v.version) {
      status.textContent = (shown === 0
        ? 'No published advisory lists ' + projectName(project) + ' ' + v.version + ' as affected'
        : shown + (shown === 1 ? ' advisory lists ' : ' advisories list ') + projectName(project) + ' ' + v.version + ' as affected') +
        (shown && (v.component || v.severity || v.q) ? ' (with the other filters applied).' : '.') +
        (project === 'camel' ? supportNote(v.version) : '')
    } else status.textContent = shown + (shown === 1 ? ' advisory matches.' : ' advisories match.')

    var params = new URLSearchParams()
    FIELDS.forEach(function (name) { if (v[name]) params.set(name, v[name]) })
    var query = params.toString()
    history.replaceState(null, '', location.pathname + (query ? '?' + query : '') + location.hash)
  }

  var params = new URLSearchParams(location.search)
  FIELDS.forEach(function (name) {
    if (params.has(name)) fields[name].value = params.get(name)
  })

  form.addEventListener('input', apply)
  form.addEventListener('change', apply)
  form.querySelector('.security-filter-reset').addEventListener('click', function () {
    FIELDS.forEach(function (name) { fields[name].value = '' })
    apply()
  })
  form.hidden = false
  if (FIELDS.some(function (name) { return params.has(name) })) apply()
})()
