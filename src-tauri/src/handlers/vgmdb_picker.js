// Runs inside Omnio's VGMdb window, on every page of vgmdb.net. On an
// album page it adds a "Use this album in Omnio" button; pressing it
// reads the page (title, release info, credits, tracklist, cover) and
// hands it to Omnio by navigating to a special address the window
// intercepts. The page itself gets no access to Omnio.
//
// `__OMNIO_LABEL__` is replaced by the button text in the app's language.
(function () {
  'use strict'

  var clean = function (s) { return (s || '').replace(/\s+/g, ' ').trim() }

  // Titles come in up to three languages; the hidden ones start with " / ".
  var titleIn = function (root, lang) {
    var el = root && root.querySelector('span.albumtitle[lang="' + lang + '"]')
    return el ? clean(el.textContent).replace(/^\/\s*/, '') : ''
  }

  // Names come in several languages with all but one hidden ("Keiichi
  // Okabe" shown, "岡部啓一" hidden); keep only what the page shows.
  var shownText = function (el) {
    if (!el) return ''
    var copy = el.cloneNode(true)
    var hidden = copy.querySelectorAll('[style*="display:none"], [style*="display: none"]')
    for (var h = 0; h < hidden.length; h++) hidden[h].parentNode.removeChild(hidden[h])
    return clean(copy.textContent)
  }

  var labelOf = function (row) {
    var en = row.querySelector('span.artistname[lang="en"]')
    var label = row.querySelector('span.label')
    return clean((en || label || row.cells[0] || {}).textContent)
  }

  function readAlbum(doc, href) {
    var h1 = doc.querySelector('h1')
    var info = {}
    var credits = []
    var tables = doc.querySelectorAll('table#album_infobit_large')
    var creditsBox = doc.getElementById('collapse_credits')
    for (var i = 0; i < tables.length; i++) {
      var isCredits = creditsBox && creditsBox.contains(tables[i])
      var rows = tables[i].querySelectorAll('tr')
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r]
        if (row.cells.length < 2) continue
        var key = labelOf(row)
        var value = shownText(row.cells[1])
        if (!key || !value) continue
        if (isCredits) credits.push({ role: key, names: value })
        else if (!(key in info)) info[key] = value
      }
    }

    // Tracklists can come in several languages, one tab each: English
    // first, then romaji, then whichever tab comes first.
    var discs = []
    var list = null
    var tabs = doc.querySelectorAll('#tlnav a[rel]')
    var prefs = [/english/i, /roman/i]
    for (var p = 0; p < prefs.length && !list; p++) {
      for (var a = 0; a < tabs.length && !list; a++) {
        if (prefs[p].test(tabs[a].textContent)) list = doc.getElementById(tabs[a].getAttribute('rel'))
      }
    }
    if (!list) list = doc.querySelector('#tracklist span.tl')
    if (list) {
      var disc = null
      var nodes = list.querySelectorAll('b, table.role')
      for (var n = 0; n < nodes.length; n++) {
        var node = nodes[n]
        if (node.tagName === 'B') {
          var name = clean(node.textContent)
          if (/^disc\s*\d+/i.test(name)) { disc = { name: name, tracks: [] }; discs.push(disc) }
          continue
        }
        if (!disc) { disc = { name: 'Disc 1', tracks: [] }; discs.push(disc) }
        var trs = node.querySelectorAll('tr.rolebit')
        for (var t = 0; t < trs.length; t++) {
          var cells = trs[t].cells
          var time = trs[t].querySelector('span.time')
          disc.tracks.push({
            number: clean(cells[0] && cells[0].textContent),
            title: clean(cells[1] && cells[1].textContent),
            time: clean(time && time.textContent),
          })
        }
      }
    }

    var cover = ''
    var art = doc.getElementById('coverart')
    if (art) {
      var m = (art.getAttribute('style') || '').match(/url\(['"]?([^'")]+)['"]?\)/)
      // The page shows a medium copy; the full one lives on media.vgm.io.
      if (m) cover = m[1].replace('//medium-media.vgm.io/', '//media.vgm.io/')
    }

    // Notes keep their line breaks: per-track credits live there.
    var notes = ''
    var notesEl = doc.getElementById('notes')
    if (notesEl) {
      var copy = notesEl.cloneNode(true)
      var brs = copy.querySelectorAll('br')
      for (var k = 0; k < brs.length; k++) brs[k].parentNode.replaceChild(doc.createTextNode('\n'), brs[k])
      notes = copy.textContent.split('\n').map(function (l) { return l.replace(/[ \t\u00a0]+/g, ' ').trim() }).join('\n').trim()
    }

    var id = (href.match(/\/album\/(\d+)/) || [])[1] || ''
    return {
      id: id,
      url: href,
      titles: { en: titleIn(h1, 'en'), ja: titleIn(h1, 'ja'), 'ja-Latn': titleIn(h1, 'ja-Latn') },
      info: info,
      credits: credits,
      discs: discs,
      notes: notes,
      cover: cover,
    }
  }

  // For the tests, which load this file into a page of their own.
  if (typeof window !== 'undefined') window.__omnioReadVgmdbAlbum = readAlbum

  function addButton() {
    if (!/^\/album\/\d+/.test(location.pathname) || document.getElementById('omnio-use-album')) return
    var b = document.createElement('button')
    b.id = 'omnio-use-album'
    b.type = 'button'
    b.textContent = '__OMNIO_LABEL__'
    b.setAttribute('style', [
      'position:fixed', 'right:20px', 'bottom:20px', 'z-index:2147483647',
      'padding:12px 18px', 'border:0', 'border-radius:8px', 'cursor:pointer',
      'background:#c9a227', 'color:#15161b', 'font:600 14px/1 system-ui,sans-serif',
      'box-shadow:0 6px 20px rgba(0,0,0,.45)',
    ].join(';'))
    b.addEventListener('click', function () {
      var data = readAlbum(document, location.href)
      location.href = 'https://omnio-pick.invalid/vgmdb?d=' + encodeURIComponent(JSON.stringify(data))
    })
    document.body.appendChild(b)
  }

  if (typeof location !== 'undefined' && /(^|\.)vgmdb\.net$/.test(location.hostname)) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addButton)
    else addButton()
  }
})()
