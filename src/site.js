(function () {
  function ievt(name, props) {
    if (window.ievt) window.ievt(name, props || {})
  }
  function watchImage(img) {
    if (!img || img.dataset.fit) return
    img.dataset.fit = "1"
    var box = img.closest("figure, .chip")
    function fail() {
      if (!box) return
      img.remove()
      box.classList.add("is-fallback")
      box.classList.remove("is-mark")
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
      var poster = box.classList.contains("poster") || box.classList.contains("chip")
      var wide = poster && (ratio > 1.65 || ratio < 0.62)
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
      var sketch = document.querySelector("#sketch-bank [data-kind='" + (item.kind || "report") + "']")
      var illus = fig.querySelector(".illus")
      if (sketch && illus) illus.innerHTML = sketch.innerHTML
      fig.className = "frame dialog-frame kind-" + (item.kind || "report")
      if (item.imageUrl) {
        fig.classList.remove("is-fallback")
        var src = String(item.imageUrl).replace(/^http:\/\//, "https://")
        if (/logo|wordmark|\.svg(?:$|\?)/i.test(src)) fig.classList.add("is-mark")
        var img = document.createElement("img")
        img.alt = ""
        img.loading = "lazy"
        img.width = 1200
        img.height = 800
        img.src = src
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
    overlay.querySelector("[data-credit]").textContent = item.credit || ""
    overlay.querySelector("[data-fetched]").textContent = item.fetched || ""
    var source = overlay.querySelector("[data-source]")
    source.textContent = item.sourceLabel || ""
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
