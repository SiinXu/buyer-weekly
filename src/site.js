(function () {
  var form = document.querySelector("[data-subscribe]")
  if (form) {
    var started = Date.now()
    var msg = form.querySelector("[data-msg]")
    form.addEventListener("submit", function (ev) {
      ev.preventDefault()
      if (form._busy) return
      var email = form.email.value.trim()
      var t = form.dataset
      msg.hidden = false
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        msg.textContent = t.errEmail
        return
      }
      form._busy = 1
      var btn = form.querySelector("button")
      btn.disabled = true
      msg.textContent = t.sending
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
            if (x.ok && x.j && x.j.ok && x.j.status !== "ignored") {
              msg.textContent = x.j.status === "already" ? t.already : t.ok
              form.querySelector(".fields").hidden = true
              return
            }
            if (x.j && (x.j.err === "site" || x.j.status === "ignored")) {
              msg.textContent = t.fallback
              return
            }
            if (x.j && (x.j.err === "rate_limited" || x.j.err === "too_fast")) {
              msg.textContent = t.rate
              return
            }
            msg.textContent = x.status >= 500 ? t.net : t.errEmail
          })
          .catch(function () { msg.textContent = t.net })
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
})()
