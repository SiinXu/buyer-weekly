(function () {
  // events.js loads after the page; calls made before it arrives wait in a queue.
  function ievt(name, props) {
    if (window.ievt) window.ievt(name, props || {})
    else (window.__bwq = window.__bwq || []).push([name, props || {}])
  }
  function watchImage(img) {
    if (!img || img.dataset.fit) return
    img.dataset.fit = "1"
    var box = img.closest("figure, .chip")
    function fail() {
      if (!box) return
      // A proxy miss retries the original URL once before giving up.
      if (img.dataset.retrying === "2") { img.dataset.retrying = ""; return }
      img.remove()
      box.classList.add("type-cover")
      box.classList.remove("is-mark")
      box.classList.remove("is-fallback")
    }
    function measure() {
      if (!box || !img.isConnected) return
      var w = img.naturalWidth || 0
      var h = img.naturalHeight || 0
      var logo = /logo|wordmark|\.svg(?:$|\?)/i.test(img.currentSrc || img.src || "")
      if (!w || !h) {
        if (logo) {
          box.classList.add("is-mark")
          box.classList.remove("is-fallback")
        }
        return
      }
      var ratio = w / h
      // Only real wordmarks / banners go on the light logo tile; photos always fill.
      var poster = box.classList.contains("poster")
      var wide = poster && ratio > 2
      box.classList.toggle("is-mark", logo || wide)
      if (logo || wide) box.classList.remove("is-fallback")
    }
    img.addEventListener("error", fail)
    if (img.complete) {
      if (!img.naturalWidth && !/\.svg(?:$|\?)/i.test(img.src || "")) fail()
      else measure()
    } else img.addEventListener("load", measure)
  }
  document.querySelectorAll(".frame img, .chip img").forEach(watchImage)
  ievt("pageview")
  var depths = { 25: 0, 50: 0, 75: 0, 100: 0 }
  function markDepth() {
    var doc = document.documentElement
    var max = doc.scrollHeight - window.innerHeight
    var pct = max <= 0 ? 100 : Math.round((window.scrollY / max) * 100)
    ;[25, 50, 75, 100].forEach(function (n) {
      if (!depths[n] && pct >= n) {
        depths[n] = 1
        ievt("scroll_depth", { pct: n })
      }
    })
  }
  markDepth()
  window.addEventListener("scroll", markDepth, { passive: true })
  document.querySelectorAll("[data-fetched-at]").forEach(function (node) {
    function paint() {
      var then = Date.parse(node.getAttribute("data-fetched-at"))
      if (!then) return
      var mins = Math.max(0, Math.floor((Date.now() - then) / 60000))
      node.textContent = mins < 1 ? node.getAttribute("data-just") : mins === 1 ? node.getAttribute("data-one") : String(node.getAttribute("data-many") || "").replace("{n}", String(mins))
    }
    paint()
    setInterval(paint, 60000)
  })
  document.addEventListener("click", function (ev) {
    var lang = ev.target.closest && ev.target.closest("a[hreflang]")
    if (lang) ievt("lang_switch", { lang: lang.getAttribute("hreflang") })
    var link = ev.target.closest && ev.target.closest("a[href]")
    if (!link) return
    var url
    try { url = new URL(link.href, location.href) } catch (e) { return }
    if (/^https?:$/.test(url.protocol) && url.hostname !== location.hostname) ievt("outbound_click", { host: url.hostname, path: url.pathname.slice(0, 80) })
  })

  var form = document.querySelector("[data-subscribe]")
  if (form) {
    var started = Date.now()
    var msg = form.querySelector("[data-msg]")
    form.addEventListener("submit", function (ev) {
      ev.preventDefault()
      if (form._busy) return
      var email = form.email.value.trim()
      var t = form.dataset
      function show(state, text) {
        msg.hidden = false
        msg.dataset.state = state
        msg.textContent = text
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        show("err", t.errEmail)
        return
      }
      form._busy = 1
      var btn = form.querySelector("button")
      btn.disabled = true
      show("ok", t.sending)
      var wait = Math.max(0, 1700 - (Date.now() - started))
      setTimeout(function () {
        fetch(t.endpoint, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: email,
            site: t.site,
            lang: document.documentElement.lang || "",
            source: location.pathname,
            t: started,
            hp: form.hp.value,
          }),
        })
          .then(function (r) {
            return r.json().catch(function () { return {} }).then(function (j) { return { ok: r.ok, status: r.status, j: j } })
          })
          .then(function (x) {
            if (x.ok && x.j && x.j.ok) {
              show("ok", x.j.status === "already" ? t.already : t.ok)
              if (x.j.status !== "ignored") form.querySelector(".fields").hidden = true
              return
            }
            if (x.j && (x.j.err === "rate_limited" || x.j.err === "too_fast")) {
              show("err", t.rate)
              return
            }
            show("err", x.status >= 500 ? t.net : t.errEmail)
          })
          .catch(function () { show("err", t.net) })
          .then(function () { form._busy = 0; btn.disabled = false })
      }, wait)
    })
  }

  document.querySelectorAll("[data-filter]").forEach(function (bar) {
    var buttons = bar.querySelectorAll("button")
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var kind = btn.getAttribute("data-kind")
        buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false") })
        ievt("filter", { kind: kind, label: btn.textContent.trim() })
        document.dispatchEvent(new CustomEvent("bw:filter", { detail: kind }))
        document.querySelectorAll("[data-event]").forEach(function (row) {
          var show = kind === "all" || row.getAttribute("data-event") === kind
          row.hidden = !show
        })
        document.querySelectorAll("[data-month]").forEach(function (month) {
          var any = month.querySelector("[data-event]:not([hidden])")
          month.hidden = !any
        })
      })
    })
  })

  var indexNode = document.getElementById("preview-index")
  var overlay = document.querySelector("[data-overlay]")
  if (!indexNode || !overlay) return
  var index = {}
  try { index = JSON.parse(indexNode.textContent || "{}") } catch (e) { index = {} }
  var dialog = overlay.querySelector(".dialog")
  var lastFocus = null
  var ignorePop = false

  function fill(item) {
    var fig = overlay.querySelector("[data-figure]")
    if (fig) {
      var oldImg = fig.querySelector("img")
      var oldCap = fig.querySelector(".img-credit")
      if (oldImg) oldImg.remove()
      if (oldCap) oldCap.remove()
      fig.className = "frame dialog-frame type-cover kind-" + (item.kind || "report")
      var name = fig.querySelector("b")
      if (name) name.textContent = item.title || ""
      if (item.imageUrl) {
        fig.classList.remove("type-cover")
        fig.classList.remove("is-fallback")
        var src = String(item.imageUrl).replace(/^http:\/\//, "https://")
        if (/logo|wordmark|\.svg(?:$|\?)/i.test(src)) fig.classList.add("is-mark")
        var img = document.createElement("img")
        img.alt = ""
        img.loading = "eager"
        var nat = Number(item.imageW) || 0
        img.width = nat || 1200
        img.height = Number(item.imageH) || 800
        if (nat && nat < 640 && !fig.classList.contains("is-mark")) {
          fig.classList.add("lowres")
          fig.style.setProperty("--nat", Math.round(nat * 1.25) + "px")
        } else fig.style.removeProperty("--nat")
        if (!fig.classList.contains("is-mark")) {
          var ws = [480, 768, 1200, 1600].filter(function (w) { return !nat || w < nat })
          if (nat && nat <= 1600) ws.push(nat)
          if (!ws.length) ws = [nat || 1200]
          img.srcset = ws.map(function (w) { return "https://wsrv.nl/?url=" + encodeURIComponent(src) + "&w=" + w + "&output=webp&q=74&we " + w + "w" }).join(", ")
          img.sizes = "(max-width: 700px) 100vw, 716px"
          img.src = "https://wsrv.nl/?url=" + encodeURIComponent(src) + "&w=" + ws[Math.min(2, ws.length - 1)] + "&output=webp&q=74&we"
          img.addEventListener("error", function retry() {
            img.removeEventListener("error", retry)
            img.dataset.retrying = "2"
            img.removeAttribute("srcset")
            img.src = src
          })
        } else img.src = src
        watchImage(img)
        fig.insertBefore(img, fig.firstChild)
        if (item.imageCredit) {
          var cap = document.createElement("a")
          cap.className = "img-credit"
          cap.rel = "noopener noreferrer"
          cap.href = item.imageCreditUrl || item.sourceUrl || "#"
          cap.textContent = (item.imageWord || "Image") + ": " + item.imageCredit
          fig.appendChild(cap)
        }
      } else fig.classList.add("is-fallback")
    }
    overlay.querySelector("[data-kicker]").textContent = item.kicker || ""
    overlay.querySelector("[data-title]").textContent = item.title || ""
    overlay.querySelector("[data-body]").textContent = item.summary || ""
    var exBox = overlay.querySelector("[data-excerpt-box]")
    if (exBox) {
      exBox.hidden = !item.excerpt
      overlay.querySelector("[data-excerpt-label]").textContent = item.excerptLabel || ""
      overlay.querySelector("[data-excerpt]").textContent = item.excerpt || ""
      var cite = overlay.querySelector("[data-excerpt-cite]")
      if (cite) cite.textContent = item.sourceName ? "— " + item.sourceName : ""
      var note = overlay.querySelector("[data-excerpt-note]")
      if (note) note.textContent = item.excerptNote || ""
    }
    overlay.querySelector("[data-credit]").textContent = item.credit || ""
    overlay.querySelector("[data-fetched]").textContent = item.fetched || ""
    var source = overlay.querySelector("[data-source]")
    source.textContent = (item.readLabel || item.sourceLabel || "") + " ↗"
    source.href = item.sourceUrl || "#"
    var full = overlay.querySelector("[data-full]")
    if (item.fullUrl) {
      full.hidden = false
      full.textContent = item.fullLabel || ""
      full.href = item.fullUrl
    } else {
      full.hidden = true
      full.removeAttribute("href")
    }
  }

  function lock(on) {
    document.documentElement.classList.toggle("lock", on)
    document.querySelectorAll(".sheet").forEach(function (el) { el.inert = on })
  }

  function focusables() {
    return Array.prototype.filter.call(dialog.querySelectorAll("a[href], button:not([disabled])"), function (el) {
      return !el.hidden
    })
  }

  function openPreview(id, fromPop) {
    var item = index[id]
    if (!item) return
    fill(item)
    if (!overlay.hidden && overlay.getAttribute("data-open") === id) return
    if (!lastFocus) lastFocus = document.activeElement
    overlay.hidden = false
    overlay.setAttribute("data-open", id)
    lock(true)
    var closeBtn = overlay.querySelector("[data-close]")
    closeBtn.focus()
    if (!fromPop) {
      var url = new URL(location.href)
      if (url.searchParams.get("preview") !== id) {
        url.searchParams.set("preview", id)
        history.pushState({ preview: id }, "", url)
      }
    }
    if (window.ievt) window.ievt("preview_open", { id: id })
  }

  function closePreview(fromPop) {
    if (overlay.hidden) return
    overlay.hidden = true
    overlay.removeAttribute("data-open")
    lock(false)
    var backTo = lastFocus
    lastFocus = null
    if (backTo && backTo.focus) backTo.focus()
    if (!fromPop && new URL(location.href).searchParams.get("preview")) {
      ignorePop = true
      history.back()
    }
  }

  document.addEventListener("click", function (ev) {
    var card = ev.target.closest("[data-preview]")
    if (!card) return
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return
    ev.preventDefault()
    lastFocus = card
    ievt("card_click", { to: card.getAttribute("href") || "" })
    openPreview(card.getAttribute("data-preview"), false)
  })

  document.addEventListener("keydown", function (ev) {
    var card = ev.target.closest && ev.target.closest("[data-preview]")
    if (card && (ev.key === " " || ev.key === "Enter")) {
      ev.preventDefault()
      lastFocus = card
      openPreview(card.getAttribute("data-preview"), false)
      return
    }
    if (overlay.hidden) return
    if (ev.key === "Escape") {
      ev.preventDefault()
      closePreview(false)
      return
    }
    if (ev.key !== "Tab") return
    var nodes = focusables()
    if (!nodes.length) return
    var first = nodes[0]
    var last = nodes[nodes.length - 1]
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault()
      last.focus()
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault()
      first.focus()
    }
  })

  overlay.addEventListener("click", function (ev) {
    if (ev.target === overlay) closePreview(false)
  })
  overlay.querySelector("[data-close]").addEventListener("click", function () { closePreview(false) })

  window.addEventListener("popstate", function () {
    if (ignorePop) { ignorePop = false; return }
    var id = new URL(location.href).searchParams.get("preview")
    if (id && index[id]) openPreview(id, true)
    else closePreview(true)
  })

  var initial = new URL(location.href).searchParams.get("preview")
  if (initial && index[initial]) openPreview(initial, true)


  // Month view: built in the browser from the embedded, hourly-rebuilt event index,
  // in the visitor's own time zone and locale.
  var mv = document.querySelector("[data-month-view]")
  var listView = document.querySelector("[data-list-view]")
  var toggle = document.querySelector("[data-view-toggle]")
  if (mv && listView && toggle) {
    var lang = mv.getAttribute("data-lang") || document.documentElement.lang || "en"
    var kindNow = "all"
    var events = Object.keys(index).map(function (k) { return index[k] }).filter(function (e) { return e && e.start })
    events.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0 })
    function pad(n) { return (n < 10 ? "0" : "") + n }
    function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) }
    function fromKey(s) { var p = s.split("-"); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])) }
    var now = new Date()
    var todayKey = key(now)
    var view = new Date(now.getFullYear(), now.getMonth(), 1)
    var selected = todayKey
    var userNav = false
    function monthHas(d) {
      var a = key(new Date(d.getFullYear(), d.getMonth(), 1))
      var b = key(new Date(d.getFullYear(), d.getMonth() + 1, 0))
      return visible().some(function (e) { return e.start <= b && (e.end || e.start) >= a })
    }
    // An empty current month jumps to the nearest month that has dates, unless the visitor chose a month.
    function autoMonth() {
      if (userNav) return
      var cur = new Date(now.getFullYear(), now.getMonth(), 1)
      if (monthHas(cur)) { view = cur; selected = todayKey; return }
      var next = visible().filter(function (e) { return (e.end || e.start) >= todayKey })[0]
      if (!next) { view = cur; return }
      var d = fromKey(next.start < todayKey ? todayKey : next.start)
      view = new Date(d.getFullYear(), d.getMonth(), 1)
      selected = key(d)
    }
    function renderUpNext() {
      var box = mv.querySelector("[data-mv-upnext]")
      if (!box) return
      box.textContent = ""
      visible().filter(function (e) { return (e.end || e.start) >= todayKey }).slice(0, 5).forEach(function (e) {
        var b = el("button", "up-card k-" + (e.kind || "fair") + "-edge")
        b.type = "button"
        b.setAttribute("data-preview", e.id)
        b.setAttribute("aria-label", (e.title || "") + (e.range ? " · " + e.range : ""))
        var fig = el("span", "up-fig cover-k-" + (e.kind || "fair"))
        var src = String(e.imageUrl || "").replace(/^http:\/\//, "https://")
        if (src) {
          var mark = /logo|wordmark|\.svg(?:$|\?)/i.test(src)
          var img = document.createElement("img")
          img.alt = ""
          img.loading = "lazy"
          img.decoding = "async"
          img.width = 160
          img.height = 120
          if (mark) fig.classList.add("is-mark")
          img.src = mark ? src : "https://wsrv.nl/?url=" + encodeURIComponent(src) + "&w=320&output=webp&q=70&we"
          img.addEventListener("error", function once() {
            img.removeEventListener("error", once)
            if (img.src !== src) { img.src = src; img.addEventListener("error", function () { img.remove(); fig.classList.add("type") }) }
            else { img.remove(); fig.classList.add("type") }
          })
          fig.appendChild(img)
        } else fig.classList.add("type")
        // The fallback tile shows the day, not the name (the name is right beside it).
        var day = String(e.start || "").slice(8, 10)
        fig.appendChild(el("b", "", day ? String(Number(day)) : ""))
        b.appendChild(fig)
        var copy = el("span", "up-copy")
        copy.appendChild(el("small", "", [e.kicker, e.range].filter(Boolean).join(" · ")))
        copy.appendChild(el("strong", "", e.title || ""))
        if (e.place) copy.appendChild(el("em", "", e.place))
        copy.appendChild(el("span", "up-sum", e.summary || ""))
        b.appendChild(copy)
        box.appendChild(b)
      })
      if (!box.firstChild) box.appendChild(el("p", "mv-none", mv.getAttribute("data-none") || ""))
    }
    var firstDay = 1
    try {
      var loc = new Intl.Locale(lang)
      var wi = (loc.getWeekInfo && loc.getWeekInfo()) || loc.weekInfo
      if (wi && wi.firstDay) firstDay = wi.firstDay % 7
      else firstDay = /^(en|ja|ko|zh-TW)/.test(lang) ? 0 : 1
    } catch (e) { firstDay = /^(en|ja|ko|zh-TW)/.test(lang) ? 0 : 1 }
    var titleFmt = new Intl.DateTimeFormat(lang, { year: "numeric", month: "long" })
    var dayFmt = new Intl.DateTimeFormat(lang, { weekday: "long", month: "long", day: "numeric" })
    var wdFmt = new Intl.DateTimeFormat(lang, { weekday: "short" })
    var grid = mv.querySelector("[data-mv-grid]")
    var agenda = mv.querySelector("[data-mv-agenda]")
    var countWord = mv.getAttribute("data-count") || "{n}"
    function visible() { return events.filter(function (e) { return kindNow === "all" || e.kind === kindNow }) }
    function on(dayKey) { return visible().filter(function (e) { return e.start <= dayKey && (e.end || e.start) >= dayKey }) }
    function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n }
    function weekdays() {
      var box = mv.querySelector("[data-mv-weekdays]")
      box.textContent = ""
      var base = new Date(2024, 0, 7)
      for (var i = 0; i < 7; i++) {
        var d = new Date(2024, 0, 7 + ((firstDay + i) % 7))
        box.appendChild(el("span", "", wdFmt.format(d)))
      }
      void base
    }
    function eventButton(e, cls) {
      var b = el("button", cls + " k-" + (e.kind || "fair"))
      b.type = "button"
      b.setAttribute("data-preview", e.id)
      b.setAttribute("aria-label", (e.title || "") + (e.range ? " · " + e.range : ""))
      b.appendChild(el("span", "", e.title || ""))
      return b
    }
    function renderAgenda() {
      agenda.textContent = ""
      var list = on(selected)
      agenda.appendChild(el("h3", "mv-day", dayFmt.format(fromKey(selected))))
      if (!list.length) { agenda.appendChild(el("p", "mv-none", mv.getAttribute("data-none") || "")); return }
      var ul = el("ul", "mv-list")
      list.forEach(function (e) {
        var li = el("li")
        var b = eventButton(e, "mv-item")
        var meta = el("small", "", [e.kicker, e.range, e.place].filter(Boolean).join(" · "))
        b.appendChild(meta)
        li.appendChild(b)
        ul.appendChild(li)
      })
      agenda.appendChild(ul)
    }
    function render() {
      mv.querySelector("[data-mv-title]").textContent = titleFmt.format(view)
      grid.textContent = ""
      var start = new Date(view.getFullYear(), view.getMonth(), 1)
      var shift = (start.getDay() - firstDay + 7) % 7
      start.setDate(start.getDate() - shift)
      var month = view.getMonth()
      for (var w = 0; w < 6; w++) {
        var weekStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7)
        if (w > 3 && weekStart.getMonth() !== month) break
        var row = el("div", "mv-week")
        var keys = []
        for (var i = 0; i < 7; i++) {
          var d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i)
          var k = key(d)
          keys.push(k)
          var hits = on(k)
          var cell = el("button", "mv-day-cell")
          cell.type = "button"
          cell.style.gridColumn = String(i + 1)
          cell.setAttribute("data-day", k)
          if (d.getMonth() !== month) cell.classList.add("out")
          if (k === todayKey) { cell.classList.add("today"); cell.setAttribute("aria-current", "date") }
          if (k === selected) cell.classList.add("sel")
          if (hits.length) cell.classList.add("has")
          cell.setAttribute("aria-label", dayFmt.format(d) + (hits.length ? " · " + countWord.replace("{n}", hits.length) : ""))
          cell.appendChild(el("b", "", String(d.getDate())))
          var dots = el("i", "dots")
          hits.slice(0, 4).forEach(function (e) { dots.appendChild(el("u", "k-" + (e.kind || "fair"))) })
          cell.appendChild(dots)
          row.appendChild(cell)
        }
        // Bars that cross this week, packed into lanes.
        var lanes = []
        var wk0 = keys[0], wk6 = keys[6]
        visible().filter(function (e) { return e.start <= wk6 && (e.end || e.start) >= wk0 }).forEach(function (e) {
          var s = Math.max(0, keys.indexOf(e.start < wk0 ? wk0 : e.start))
          var endKey = (e.end || e.start) > wk6 ? wk6 : (e.end || e.start)
          var t = keys.indexOf(endKey)
          if (t < 0) t = 6
          var lane = 0
          while (lanes[lane] && lanes[lane].some(function (r) { return !(t < r[0] || s > r[1]) })) lane++
          ;(lanes[lane] = lanes[lane] || []).push([s, t])
          if (lane > 2) return
          var bar = eventButton(e, "mv-bar")
          bar.style.gridColumn = (s + 1) + " / " + (t + 2)
          bar.style.gridRow = String(lane + 2)
          if (e.start < wk0) bar.classList.add("cont-l")
          if ((e.end || e.start) > wk6) bar.classList.add("cont-r")
          row.appendChild(bar)
        })
        var used = Math.min(3, lanes.length)
        row.classList.toggle("empty", !used)
        row.style.gridTemplateRows = used ? "30px repeat(" + used + ", 24px)" : ""
        grid.appendChild(row)
      }
      renderAgenda()
      renderUpNext()
    }
    grid.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-preview]")) return
      var cell = ev.target.closest("[data-day]")
      if (!cell) return
      selected = cell.getAttribute("data-day")
      var hits = on(selected)
      grid.querySelectorAll(".sel").forEach(function (n) { n.classList.remove("sel") })
      cell.classList.add("sel")
      renderAgenda()
      if (hits.length === 1) { lastFocus = cell; openPreview(hits[0].id, false) }
      else if (hits.length > 1) { var first = agenda.querySelector("button"); if (first) first.focus() }
    })
    function go(delta) { userNav = true; view = new Date(view.getFullYear(), view.getMonth() + delta, 1); render() }
    mv.querySelector("[data-mv-prev]").addEventListener("click", function () { go(-1) })
    mv.querySelector("[data-mv-next]").addEventListener("click", function () { go(1) })
    mv.querySelector("[data-mv-today]").addEventListener("click", function () {
      userNav = true; view = new Date(now.getFullYear(), now.getMonth(), 1); selected = todayKey; render()
    })
    document.addEventListener("bw:filter", function (ev) { kindNow = ev.detail || "all"; autoMonth(); render() })
    function setView(v) {
      var month = v !== "list"
      mv.hidden = !month
      listView.hidden = month
      toggle.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-view") === v ? "true" : "false") })
      try { localStorage.setItem("bw-cal-view", v) } catch (e) {}
    }
    toggle.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-view]")
      if (b) { setView(b.getAttribute("data-view")); ievt("calendar_view", { view: b.getAttribute("data-view") }) }
    })
    var saved = "month"
    try { saved = localStorage.getItem("bw-cal-view") || "month" } catch (e) {}
    var qv = new URL(location.href).searchParams.get("view")
    if (qv === "list" || qv === "month") saved = qv
    var qm = new URL(location.href).searchParams.get("month")
    if (qm && /^\d{4}-\d{2}$/.test(qm)) { userNav = true; view = new Date(Number(qm.slice(0, 4)), Number(qm.slice(5)) - 1, 1); selected = qm + "-01" }
    else autoMonth()
    weekdays()
    render()
    setView(saved)
  }

  document.querySelectorAll("[data-load-more]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var n = Number(btn.getAttribute("data-next") || "2")
      var last = Number(btn.getAttribute("data-last") || "1")
      var src = btn.getAttribute("data-src").replace("{page}", String(n))
      btn.disabled = true
      fetch(src).then(function (r) { return r.json() }).then(function (page) {
        var extra = btn.parentElement.querySelector("[data-extra]") || btn.parentElement
        ;(page.items || []).forEach(function (item) {
          index[item.id] = item
          var a = document.createElement("a")
          a.className = "card"
          a.setAttribute("data-preview", item.id)
          a.href = "?preview=" + encodeURIComponent(item.id)
          var k = document.createElement("p")
          k.className = "kicker k"
          k.textContent = item.kicker || ""
          var h = document.createElement("h3")
          h.textContent = item.title || ""
          var s = document.createElement("p")
          s.className = "summary"
          s.textContent = item.summary || ""
          a.appendChild(k)
          a.appendChild(h)
          a.appendChild(s)
          extra.appendChild(a)
        })
        var next = n + 1
        btn.setAttribute("data-next", String(next))
        btn.disabled = false
        if (next > last) btn.hidden = true
      }).catch(function () { btn.disabled = false })
    })
  })
})()
