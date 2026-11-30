import { AGO, LANGS, LANG_LABELS, STATS, chrome, cityName, creditLine, displayEventName, displayVenue, eventSummary, formatDate, formatShortRange, issueLabel, storySummary, storyTitle, ui } from "./i18n.mjs"
import { trimSentences } from "../scripts/lib/text.mjs"
import { categoryIcon, coverSketch, COVER_KINDS, heroDrawing, marginRule, vignette } from "./drawings.mjs"

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
}

function httpsImage(url) {
  const raw = String(url || "").trim().replace(/&amp;/g, "&").replace(/&#0?38;/g, "&")
  if (raw.startsWith("http://")) return `https://${raw.slice(7)}`
  return raw
}

function imageIsMark(url) {
  return /logo|wordmark|\.svg(?:$|\?)/i.test(url || "")
}

const HAN_RE = /\p{Script=Han}/u
const PROXY_WIDTHS = [480, 768, 1200, 1600]

// Resized WebP through the public wsrv.nl image proxy. The photo stays on the
// publisher's server; nothing is copied into this repo.
export function proxied(src, w) {
  return `https://wsrv.nl/?url=${encodeURIComponent(src)}&w=${w}&output=webp&q=72&we`
}

// Never ask for (or list) a width the original does not have.
export function capWidths(widths, natural) {
  const n = Number(natural) || 0
  if (!n) return widths
  const out = widths.filter((w) => w < n)
  if (n <= Math.max(...widths)) out.push(n)
  return out.length ? out : [n]
}

export function responsiveImage(src, { sizes = "(max-width: 700px) 92vw, 34vw", widths = PROXY_WIDTHS, eager = false, width = 1200, height = 800, fallback = "", natural = 0, cls = "" } = {}) {
  const raw = httpsImage(src)
  if (!raw) return null
  const mark = imageIsMark(raw)
  widths = capWidths(widths, natural)
  const base = widths[Math.min(1, widths.length - 1)]
  const set = mark ? "" : widths.map((w) => `${proxied(raw, w)} ${w}w`).join(", ")
  const load = eager ? ` fetchpriority="high" decoding="async"` : ` loading="lazy" decoding="async"`
  const retry = `if(this.dataset.orig){var o=this.dataset.orig;this.dataset.orig='';this.dataset.retrying='2';this.removeAttribute('srcset');this.src=o;return}`
  const attrs = mark
    ? `src="${esc(raw)}"`
    : `src="${esc(proxied(raw, base))}" srcset="${esc(set)}" sizes="${esc(sizes)}" data-orig="${esc(raw)}"`
  return { raw, mark, set, sizes, href: mark ? raw : proxied(raw, base), html: `<img${cls ? ` class="${cls}"` : ""} ${attrs} alt=""${load} width="${width}" height="${height}" onerror="${retry}${fallback}">` }
}

// Source excerpts stay in the source's language. Non-Chinese pages never show Han text.
export function excerptFor(lang, item, max = 5, chars = 760) {
  const text = String(item?.excerpt || "").trim()
  if (!text) return ""
  if (lang !== "zh-CN" && lang !== "zh-TW" && HAN_RE.test(text)) return ""
  return trimSentences(text, max, chars)
}

// A cover is a photo, a logo on a light tile, or (no image) a typographic cover
// that carries the name. Callers drop the body title when the cover has the name.
function frameHtml({ url, kind, ratio = "thumb", name = "", meta = "", label = "", eager = false, sizes, natural = 0, natH = 0 }) {
  const src = httpsImage(url)
  const mark = src && imageIsMark(src)
  const type = `${label ? `<i class="cover-kind">${esc(label)}</i>` : ""}<b>${esc(name || "")}</b>${meta ? `<span>${esc(meta)}</span>` : ""}`
  if (!src) return `<figure class="frame type-cover ${ratio} kind-${kind || "report"}">${type}</figure>`
  const wideMark = !mark && natural && natH && natural / natH > 2 && /poster/.test(ratio)
  const low = !mark && !wideMark && natural && natural < 640
  const classes = ["frame", ratio, `kind-${kind || "report"}`, mark || wideMark ? "is-mark" : "", low ? "lowres" : ""].filter(Boolean)
  const img = responsiveImage(src, { eager, sizes, natural, fallback: "this.parentElement.classList.add('type-cover');this.parentElement.classList.remove('is-mark');this.remove()" })
  const style = low ? ` style="--nat:${Math.round(natural * 1.25)}px"` : ""
  return `<figure class="${classes.join(" ")}"${style}>${img.html}${type}</figure>`
}

function hasCover(url) {
  return Boolean(httpsImage(url))
}

// Latin display + text faces: one Bodoni weight, two Inter weights.
function fontHref() {
  return "https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,700&family=Inter:wght@400;600&display=swap"
}

// Chinese headlines: only the glyphs that appear in this page's headings.
// Body text uses the system CJK sans, so no full CJK font is downloaded.
function cjkFontHref(lang, html) {
  if (lang !== "zh-CN" && lang !== "zh-TW") return ""
  const family = lang === "zh-CN" ? "Noto+Serif+SC" : "Noto+Serif+TC"
  const parts = []
  for (const m of html.matchAll(/<(h1|h2|h3)\b[^>]*>([\s\S]*?)<\/\1>/g)) parts.push(m[2])
  for (const m of html.matchAll(/<strong>([\s\S]*?)<\/strong>/g)) parts.push(m[1])
  const idx = html.match(/<script type="application\/json" id="preview-index">([\s\S]*?)<\/script>/)
  if (idx) {
    try { for (const item of Object.values(JSON.parse(idx[1]))) parts.push(item.title || "") } catch {}
  }
  const chars = new Set()
  for (const ch of parts.join("").replace(/<[^>]+>/g, "")) if (/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u.test(ch)) chars.add(ch)
  if (!chars.size) return ""
  return `https://fonts.googleapis.com/css2?family=${family}:wght@700&display=swap&text=${encodeURIComponent([...chars].sort().join(""))}`
}

function asyncStyle(href) {
  return `<link rel="preload" as="style" href="${esc(href)}" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="${esc(href)}"></noscript>`
}

export const ASSETS = { css: "", js: "" }

function abs(origin, base, route) {
  return `${origin}${base}${route}`
}

export function page({ lang, route, title, description, origin, base, main, subscribe, previews = [], preload = null }) {
  const t = ui(lang)
  const path = `/${lang}${route ? `/${route}` : ""}/`
  const canonical = abs(origin, base, path)
  const alts = LANGS.map((code) => {
    const href = abs(origin, base, `/${code}${route ? `/${route}` : ""}/`)
    return `<link rel="alternate" hreflang="${code}" href="${esc(href)}">`
  }).join("")
  const xdefault = abs(origin, base, `/en${route ? `/${route}` : ""}/`)
  const nav = [
    ["", t.navIssue],
    ["calendar", t.navCalendar],
    ["archive", t.navArchive],
    ["colophon", t.navColophon],
  ].map(([r, label]) => {
    const current = r === route ? ` aria-current="page"` : ""
    return `<a href="${esc(base)}/${lang}${r ? `/${r}` : ""}/"${current}>${esc(label)}</a>`
  }).join("")
  const langs = LANGS.map((code) => {
    const href = `${base}/${code}${route ? `/${route}` : ""}/`
    const current = code === lang ? ` aria-current="true"` : ""
    return `<li><a href="${esc(href)}" hreflang="${code}" lang="${code}"${current}>${esc(LANG_LABELS[code])}</a></li>`
  }).join("")
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: canonical,
    inLanguage: lang,
    isPartOf: { "@type": "WebSite", name: "Buyer Weekly", url: abs(origin, base, "/en/") },
    publisher: { "@type": "Organization", name: "Incidental AI" },
  }
  const html = `<!doctype html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
${alts}
<link rel="alternate" hreflang="x-default" href="${esc(xdefault)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(abs(origin, base, "/assets/og.svg"))}">
<meta property="og:locale" content="${esc(lang.replace("-", "_"))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0a0a0a" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${esc(base)}/favicon.svg" type="image/svg+xml">
${preload ? `<link rel="preload" as="image" href="${esc(preload.href)}"${preload.set ? ` imagesrcset="${esc(preload.set)}" imagesizes="${esc(preload.sizes)}"` : ""} fetchpriority="high">` : ""}
<link rel="preconnect" href="https://wsrv.nl" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<!--fonts-->
${ASSETS.css ? `<style>${ASSETS.css}</style>` : `<link rel="stylesheet" href="${esc(base)}/assets/site.css">`}
<link rel="alternate" type="application/rss+xml" title="Buyer Weekly" href="${esc(base)}/feed.xml">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script>addEventListener("load",function(){setTimeout(function(){var s=document.createElement("script");s.src="https://stats.incidental.site/events.js";s.setAttribute("data-site","buyer");s.setAttribute("data-auto","off");s.onload=function(){var q=window.__bwq||[];window.__bwq=[];q.forEach(function(a){window.ievt&&window.ievt(a[0],a[1])})};document.head.appendChild(s)},400)})</script>
</head>
<body>
<a class="skip sheet" href="#main">${esc(t.menu)}</a>
<header class="top wrap sheet">
  <a class="brand" href="${esc(base)}/${lang}/">
    <small class="kicker">${esc(t.kicker)}</small>
    <strong>${esc(t.mast)}</strong>
  </a>
  <nav class="nav" aria-label="${esc(t.menu)}">
    ${nav}
    <details class="lang">
      <summary>${esc(LANG_LABELS[lang])}</summary>
      <ul>${langs}</ul>
    </details>
  </nav>
</header>
<main class="sheet" id="main">${main}</main>
${subscribeBlock({ lang, base, subscribe, route })}
${scoutBlock(lang, t)}
<footer class="foot wrap sheet">
  <div>${esc(t.kicker)}</div>
  <div><a href="${esc(base)}/${lang}/colophon/">${esc(t.navColophon)}</a> · <a href="${esc(base)}/llms.txt">llms.txt</a></div>
</footer>
<div id="sketch-bank" hidden>${COVER_KINDS.map((kind) => `<div data-kind="${kind}">${coverSketch(kind)}</div>`).join("")}</div>
${dialogHtml(lang, previews)}
<script src="${esc(base)}/assets/${esc(ASSETS.js || "site.js")}" defer></script>
</body>
</html>`.replace(/\n\s+/g, "\n")
  const fonts = [fontHref(), cjkFontHref(lang, html)].filter(Boolean).map(asyncStyle).join("")
  return html.replace("<!--fonts-->", fonts)
}

function subscribeBlock({ lang, base, subscribe, route }) {
  const t = ui(lang)
  const source = `${base}/${lang}${route ? `/${route}` : ""}/`
  return `<section class="letter wrap sheet" id="subscribe">
    <div>
      <p class="kicker">${esc(t.latest)}</p>
      <h2>${esc(t.subscribeTitle)}</h2>
      <p class="summary">${esc(t.subscribeDek)}</p>
    </div>
    <form data-subscribe novalidate data-endpoint="${esc(subscribe.endpoint)}" data-site="${esc(subscribe.site)}" data-sending="${esc(t.sending)}" data-ok="${esc(t.subscribed)}" data-already="${esc(t.already)}" data-err-email="${esc(t.emailErr)}" data-rate="${esc(t.rate)}" data-net="${esc(t.net)}" data-fail="${esc(t.emailErr)}">
      <div class="fields">
        <label class="sr" for="email-${esc(lang)}" style="position:absolute;left:-9999px">${esc(t.email)}</label>
        <div style="display:flex;gap:10px;align-items:end;flex-wrap:wrap">
          <input id="email-${esc(lang)}" name="email" type="email" required autocomplete="email" placeholder="${esc(t.email)}" aria-label="${esc(t.email)}">
          <button type="submit">${esc(t.subscribe)}</button>
        </div>
      </div>
      <input class="hp" name="hp" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
      <input type="hidden" name="source" value="${esc(source)}">
      <p class="msg" data-msg hidden role="status"></p>
    </form>
  </section>`
}

function scoutBlock(lang, t) {
  return `<aside class="scout sheet">
    <div class="scout-inner">
      <div>
        <p class="kicker">Scout</p>
        <h2>${esc(t.scoutTitle)}</h2>
        <p class="summary">${esc(t.scoutDek)}</p>
      </div>
      <a class="cta" href="https://scout.incidental.site">Scout</a>
    </div>
  </aside>`
}

function notice(calendarOrIssue, t) {
  if (!calendarOrIssue?.partial && !calendarOrIssue?.notice) return ""
  const when = calendarOrIssue.updatedAt ? formatDate(calendarOrIssue.updatedAt.slice(0, 10), arguments[2] || "en") : ""
  return ""
}

export function homePage(ctx) {
  const { lang, issue, calendar, latest } = ctx
  const t = ui(lang)
  const feedAll = latest?.stories?.length ? latest.stories : (issue?.stories || [])
  const feed = feedAll.slice(0, 50)
  const label = issue ? issueLabel(lang, issue) : t.latest
  // The cover goes to the newest story whose original is big enough for a full-bleed photo.
  const sharp = feed.slice(0, 6).find((s) => s.imageUrl && !imageIsMark(s.imageUrl) && (s.imageW || 0) >= 1400)
  const lead = sharp || feed[0]
  const rest = feed.filter((s) => s !== lead)
  const diary = calendar.events.slice(0, 4)
  const later = calendar.events.slice(4, 16)
  const fetchedAt = latest?.fetched_at || latest?.updatedAt || issue?.fetched_at || issue?.updatedAt || calendar.fetched_at || calendar.updatedAt
  const shows = calendar.events.filter((e) => e.kind === "fair" || e.kind === "fashion_week" || e.kind === "showroom").length
  const deadlines = calendar.events.filter((e) => e.kind === "deadline").length
  const collections = feedAll.filter((s) => s.kind === "collection" || s.kind === "collaboration").length
  const stat = (key) => STATS[key][lang] || STATS[key].en
  const heroImg = lead?.imageUrl ? heroImage(lead) : null
  const main = `<section class="hero-bleed">
      ${lead ? heroStory(lang, lead, heroImg) : ""}
      <div class="hero-copy">
        <p class="kicker">${esc(t.latest)} · ${esc(formatDate(issue?.titleDate || calendar.updatedAt.slice(0, 10), lang))}</p>
        <h1><em>${esc(label)}</em></h1>
        <p class="dek">${esc(t.dek)}</p>
        <p class="ago-line">${agoTime(lang, fetchedAt)}</p>
        ${coverLines(lang, rest.slice(0, 3))}
      </div>
    </section>
    ${banner(issue, calendar, lang)}
    <section class="stats wrap" aria-label="${esc(t.latest)}">
      <article class="stat"><b>${shows}</b><span>${esc(stat("shows"))}</span></article>
      <article class="stat ochre"><b>${deadlines}</b><span>${esc(stat("deadlines"))}</span></article>
      <article class="stat ink"><b>${collections}</b><span>${esc(stat("collections"))}</span></article>
    </section>
    <section class="wrap">
      <div class="section-h">${vignette("news")}<h2>${esc(t.stories)}</h2><a href="${esc(ctx.base)}/${lang}/issues/${issue?.id || ""}/">${esc(t.back)}</a></div>
      ${newsGrid(lang, rest.slice(0, 11))}
      ${moreControl(ctx.base, lang, "feed", feedAll.length)}
    </section>
    <section class="wrap">
      <div class="section-h"><div>${vignette("calendar")}<h2>${esc(t.diary)}</h2><p>${esc(t.diaryDek)}</p></div><a href="${esc(ctx.base)}/${lang}/calendar/">${esc(t.allDates)}</a></div>
      <div class="timeline">${diary.map((e) => ticket(lang, e)).join("")}</div>
    </section>
    <section class="night">
      <div class="wrap">
        <div class="section-h night-h"><div>${vignette("calendar")}<h2>${esc(t.allDates)}</h2></div><a href="${esc(ctx.base)}/${lang}/calendar/">${esc(t.navCalendar)}</a></div>
        <div class="folio">${later.map((e) => tile(lang, e)).join("")}</div>
      </div>
    </section>`
  const seen = new Set()
  const shownEvents = []
  for (const event of [...diary, ...later]) {
    if (!event || seen.has(event.id)) continue
    seen.add(event.id)
    shownEvents.push(event)
  }
  const issueHref = issue ? `${ctx.base}/${lang}/issues/${issue.id}/` : ""
  const calendarHref = `${ctx.base}/${lang}/calendar/`
  return page({
    ...ctx,
    preload: heroImg,
    route: "",
    title: `${t.mast} · ${label}`,
    description: t.dek,
    main,
    previews: [
      ...feed.map((story) => storyPreview(lang, story, issueHref)),
      ...shownEvents.map((event) => eventPreview(lang, event, calendarHref)),
    ],
  })
}

const HERO_SIZES = "(max-width: 860px) 100vw, 60vw"

function heroImage(story) {
  return responsiveImage(story.imageUrl, {
    eager: true,
    sizes: HERO_SIZES,
    widths: [640, 960, 1280, 1600, 2000],
    natural: story.imageW,
    width: story.imageW || 1600,
    height: story.imageH || 1000,
    fallback: "this.closest('figure').classList.add('type-cover');this.remove()",
  })
}

// Full-bleed cover photo with the headline set on it. A small original is shown at
// up to 1.25x its own width on a blurred copy of itself, never stretched.
function heroStory(lang, story, img) {
  const t = ui(lang)
  const title = storyTitle(lang, story)
  const natural = story.imageW || 0
  const low = img && !img.mark && natural && natural < 1100
  const backdrop = low ? `<img class="hero-backdrop" src="${esc(proxied(img.raw, 64))}" alt="" aria-hidden="true" decoding="async">` : ""
  const credit = story.imageUrl && story.imageCredit
    ? `<a class="img-credit" href="${esc(story.imageCreditUrl || story.url)}" rel="noopener noreferrer">${esc(chrome(lang, "image"))}: ${esc(story.imageCredit)}</a>`
    : ""
  const fig = img
    ? `<figure class="hero-frame${low ? " lowres" : ""}${img.mark ? " is-mark" : ""}"${low ? ` style="--nat:${Math.round(natural * 1.25)}px"` : ""}>${backdrop}${img.html}</figure>`
    : `<figure class="hero-frame type-cover"></figure>`
  return `<article class="hero-story">
      <a class="stretch" data-preview="${esc(story.id)}" href="${previewHref(story.id)}" aria-label="${esc(title)}"></a>
      ${fig}
      <div class="hero-cap">
        <p class="tag">${esc(t.kinds[story.kind] || t.kinds.report)} · ${esc(creditLine(lang, story.author, story.sourceName))}</p>
        <h2>${esc(title)}</h2>
        <p class="summary clamp">${esc(readText(lang, story, storySummary(lang, story)))}</p>
      </div>
      ${credit}
    </article>`
}

function coverLines(lang, stories) {
  if (!stories.length) return ""
  const t = ui(lang)
  return `<div class="cover-lines"><p class="kicker">${esc(chrome(lang, "inside"))}</p><ol>${stories.map((s, i) => `<li><a data-preview="${esc(s.id)}" href="${previewHref(s.id)}"><b>${String(i + 1).padStart(2, "0")}</b><span><strong>${esc(storyTitle(lang, s))}</strong><small>${esc(t.kinds[s.kind] || t.kinds.report)} · ${esc(s.sourceName)}</small></span></a></li>`).join("")}</ol></div>`
}

function banner(issue, calendar, lang) {
  const t = ui(lang)
  const partial = issue?.partial || calendar?.partial
  if (!partial) return ""
  const stamp = formatDate((issue?.updatedAt || calendar.updatedAt || "").slice(0, 10), lang)
  return `<p class="notice wrap">${esc(t.stale)} · ${esc(t.updated)} ${esc(stamp)}</p>`
}

function moreControl(base, lang, kind, total) {
  const pages = Math.ceil(total / 50)
  if (pages < 2) return ""
  return `<div data-extra></div><p><button type="button" data-load-more data-src="${esc(base)}/data/${kind}/${lang}/{page}.json" data-next="2" data-last="${pages}">${esc(chrome(lang, "more"))}</button></p>`
}

function agoTime(lang, iso) {
  const pack = AGO
  const just = pack.just[lang] || pack.just.en
  const one = pack.one[lang] || pack.one.en
  const many = pack.many[lang] || pack.many.en
  return `<time class="ago" datetime="${esc(iso)}" data-fetched-at="${esc(iso)}" data-just="${esc(just)}" data-one="${esc(one)}" data-many="${esc(many)}">${esc(just)}</time>`
}

function previewHref(id) {
  return `?preview=${encodeURIComponent(id)}`
}

// English pages show the source's own words on the card. Other languages keep the
// card in the page language; the preview adds the labelled source excerpt.
function cardSummary(lang, item, fallback) {
  return (lang === "en" && excerptFor(lang, item, 2, 240)) || fallback
}

// Text a card shows: the source's own words when we have them, else the template line.
function readText(lang, item, fallback) {
  return excerptFor(lang, item, 3, 620) || fallback
}

// News card for the home grid and issue pages. The source excerpt is readable in
// place (Read more expands it); the whole card still opens the preview, and
// Read original goes to the publisher. No photo -> a compact ink strip, no title on it.
function newsCard(lang, story, size = "small", eager = false) {
  if (!story) return ""
  const t = ui(lang)
  const title = storyTitle(lang, story)
  const kind = t.kinds[story.kind] || t.kinds.report
  const who = creditLine(lang, story.author, story.sourceName)
  const excerpt = excerptFor(lang, story, 3, 620)
  const text = excerpt || storySummary(lang, story)
  const photo = hasCover(story.imageUrl)
  const sizes = size === "big" ? "(max-width: 860px) 92vw, 580px" : size === "wide" ? "(max-width: 860px) 92vw, 700px" : "(max-width: 860px) 92vw, 380px"
  const cover = photo
    ? frameHtml({ url: story.imageUrl, kind: story.kind, ratio: "thumb", name: "", eager, sizes, natural: story.imageW, natH: story.imageH })
    : `<div class="type-strip">${categoryIcon(story.kind)}<span>${esc(kind)}</span><b>${esc(story.sourceName)}</b></div>`
  const credit = photo && story.imageCredit
    ? `<a class="img-credit" href="${esc(story.imageCreditUrl || story.url)}" rel="noopener noreferrer">${esc(chrome(lang, "image"))}: ${esc(story.imageCredit)}</a>`
    : ""
  const long = excerpt.length > 150
  const source = excerpt
    ? `<p class="excerpt-src"><cite>— ${esc(story.sourceName)}</cite><span>${esc(chrome(lang, "excerptNote"))}</span></p>`
    : ""
  const more = long
    ? `<details class="more"><summary><span class="o">${esc(chrome(lang, "readMore"))}</span><span class="c">${esc(chrome(lang, "readLess"))}</span></summary></details>`
    : ""
  return `<article class="story ncard size-${size}${photo ? "" : " no-photo"}">
      <a class="stretch" data-preview="${esc(story.id)}" href="${previewHref(story.id)}" aria-label="${esc(title)}"></a>
      ${cover}
      <div class="ncard-body">
        <p class="tag">${esc(kind)} · ${esc(who)}</p>
        <h3>${esc(title)}</h3>
        <p class="summary excerpt-lead${long ? " clamp" : ""}">${esc(text)}</p>
        ${source}
        <div class="card-links">${more}<a class="read-original" href="${esc(story.url)}" target="_blank" rel="noopener noreferrer">${esc(chrome(lang, "readOriginal"))} ↗</a>${credit}</div>
      </div>
    </article>`
}

// Rows alternate two big cards and three small ones on a 6-column grid; a last
// single card spans the row, so neither side is left with a gap.
function newsGrid(lang, stories, { lead = null } = {}) {
  const cards = []
  if (lead) cards.push(newsCard(lang, lead, "wide", true))
  let i = 0
  let row = 0
  while (i < stories.length) {
    const left = stories.length - i
    const want = row % 2 === 0 ? 2 : 3
    const take = left <= 3 ? left : left === 4 ? 2 : want
    const size = take === 1 ? "wide" : take === 2 ? "big" : "small"
    for (const s of stories.slice(i, i + take)) cards.push(newsCard(lang, s, size))
    i += take
    row++
  }
  return `<div class="newsgrid">${cards.join("")}</div>`
}

// Thumb, tag, title and summary live in one card; the whole card opens the preview.
function briefCard(lang, story) {
  const t = ui(lang)
  const src = httpsImage(story.imageUrl)
  const mark = src && imageIsMark(src)
  const photo = src
    ? responsiveImage(src, { widths: [240, 480], sizes: "120px", natural: story.imageW, width: 240, height: 300, fallback: "this.parentElement.classList.add('type-cover');this.parentElement.classList.remove('is-mark');this.remove()" }).html
    : ""
  return `<article class="brief">
    <a class="stretch" data-preview="${esc(story.id)}" href="${previewHref(story.id)}" aria-label="${esc(storyTitle(lang, story))}"></a>
    <span class="chip kind-${esc(story.kind || "report")}${src ? "" : " type-cover"}${mark ? " is-mark" : ""}">${photo}${src ? "" : categoryIcon(story.kind)}</span>
    <div class="brief-copy">
      <p class="tag">${esc(t.kinds[story.kind] || t.kinds.report)} · ${esc(story.sourceName)}</p>
      <h3>${esc(storyTitle(lang, story))}</h3>
      <p class="summary clamp">${esc(cardSummary(lang, story, storySummary(lang, story)))}</p>
    </div>
  </article>`
}

// Event card for the home diary (ticket) and the dark "all dates" grid (tile).
// When there is no image the cover is typographic and already shows the name,
// so the body shows only the date, kind, place and summary.
function eventCard(lang, event, cls) {
  const t = ui(lang)
  const label = displayEventName(event.name, lang)
  const range = formatShortRange(event.start, event.end, lang)
  const city = cityName(event.cityKey, lang)
  const place = [displayVenue(event.venue, lang), city].filter(Boolean).join(" · ")
  const kind = t.kinds[event.kind] || ""
  const covered = hasCover(event.imageUrl)
  const credit = covered && event.imageCredit
    ? `<a class="img-credit" href="${esc(event.imageCreditUrl || event.url)}" rel="noopener noreferrer">${esc(chrome(lang, "image"))}: ${esc(event.imageCredit)}</a>`
    : ""
  return `<article class="${cls} ecard kind-${esc(event.kind || "fair")}">
    <a class="stretch" data-preview="${esc(event.id)}" href="${previewHref(event.id)}" aria-label="${esc(label)}"></a>
    ${frameHtml({ url: event.imageUrl, kind: event.kind, ratio: "poster", name: label, label: kind, meta: [city, range].filter(Boolean).join(" · "), sizes: "(max-width: 860px) 92vw, 300px", natural: event.imageW, natH: event.imageH })}
    <div class="ecard-body">
      <p class="when">${esc(range)}</p>
      ${covered ? `<h3 class="card-title">${esc(label)}</h3>` : ""}
      <p class="where">${esc(kind)}${place ? ` · ${esc(place)}` : ""}</p>
      <p class="summary clamp">${esc(eventSummary(lang, event))}</p>
      ${credit}
    </div>
  </article>`
}

function ticket(lang, event) {
  return eventCard(lang, event, "ticket")
}

function tile(lang, event) {
  return eventCard(lang, event, "tile")
}

function storyPreview(lang, story, fullUrl) {
  const t = ui(lang)
  return {
    id: story.id,
    kicker: t.kinds[story.kind] || t.kinds.report,
    title: storyTitle(lang, story),
    summary: storySummary(lang, story),
    excerpt: excerptFor(lang, story, 3, 620),
    excerptLabel: chrome(lang, "excerpt"),
    excerptNote: chrome(lang, "excerptNote"),
    imageW: story.imageW || 0,
    readLabel: chrome(lang, "readOriginal"),
    credit: creditLine(lang, story.author, story.sourceName),
    sourceName: story.sourceName,
    fetched: `${t.fetched} ${formatDate((story.fetchedAt || story.publishedAt || "").slice(0, 10), lang)}`,
    sourceUrl: story.url,
    sourceLabel: chrome(lang, "original"),
    imageUrl: httpsImage(story.imageUrl),
    kind: story.kind || "report",
    imageCredit: story.imageCredit || "",
    imageCreditUrl: story.imageCreditUrl || story.url,
    imageWord: chrome(lang, "image"),
    fullUrl,
    fullLabel: chrome(lang, "fullIssue"),
  }
}

function eventPreview(lang, event, fullUrl) {
  const t = ui(lang)
  const place = [displayVenue(event.venue, lang), cityName(event.cityKey, lang)].filter(Boolean).join(", ")
  return {
    id: event.id,
    kicker: t.kinds[event.kind] || t.kinds.fair,
    title: displayEventName(event.name, lang),
    summary: eventSummary(lang, event),
    excerpt: excerptFor(lang, event, 3, 620),
    excerptLabel: chrome(lang, "excerpt"),
    excerptNote: chrome(lang, "excerptNote"),
    imageW: event.imageW || 0,
    imageH: event.imageH || 0,
    readLabel: chrome(lang, "readOriginal"),
    start: event.start,
    end: event.end,
    range: formatShortRange(event.start, event.end, lang),
    place,
    credit: place ? `${event.sourceName} · ${place}` : event.sourceName,
    sourceName: event.sourceName,
    fetched: `${t.fetched} ${formatDate((event.fetchedAt || "").slice(0, 10), lang)}`,
    sourceUrl: event.url,
    sourceLabel: chrome(lang, "original"),
    imageUrl: httpsImage(event.imageUrl),
    kind: event.kind || "fair",
    imageCredit: event.imageCredit || "",
    imageCreditUrl: event.imageCreditUrl || event.url,
    imageWord: chrome(lang, "image"),
    fullUrl,
    fullLabel: chrome(lang, "fullCalendar"),
  }
}

function dialogHtml(lang, previews) {
  if (!previews.length) return ""
  const t = ui(lang)
  const index = {}
  for (const item of previews) index[item.id] = item
  return `<div class="overlay" data-overlay hidden>
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="preview-title" tabindex="-1">
      <button type="button" class="close" data-close>${esc(chrome(lang, "close"))}</button>
      <figure class="frame dialog-frame type-cover kind-report" data-figure>
        <b></b>
      </figure>
      <p class="kicker" data-kicker></p>
      <h2 id="preview-title" data-title></h2>
      <p class="summary" data-body></p>
      <blockquote class="excerpt" data-excerpt-box hidden><p class="excerpt-label" data-excerpt-label></p><p class="excerpt-text" data-excerpt></p><footer class="excerpt-src"><cite data-excerpt-cite></cite><span data-excerpt-note></span></footer></blockquote>
      <p class="credit" data-credit></p>
      <p class="meta" data-fetched></p>
      <p class="dialog-links">
        <a class="read-original" data-source rel="noopener noreferrer" target="_blank"></a>
        <a data-full></a>
      </p>
    </div>
  </div>
  <script type="application/json" id="preview-index">${JSON.stringify(index).replace(/</g, "\\u003c")}</script>`
}

export function issuePage(ctx) {
  const { lang, issue, base } = ctx
  const t = ui(lang)
  const label = issueLabel(lang, issue)
  const main = `<article class="wrap">
    <p class="kicker">${esc(label)} · ${esc(formatDate(issue.titleDate, lang))}</p>
    <h1 style="font-size:clamp(3.2rem,8vw,6.4rem);line-height:.86;letter-spacing:-.04em;font-weight:560;margin:8px 0 12px">${esc(t.mast)}</h1>
    <p class="dek">${esc(t.dek)}</p>
    ${banner(issue, { partial: false }, lang)}
    <div style="margin-top:28px">${newsGrid(lang, issue.stories.slice(1), { lead: issue.stories[0] })}</div>
    <div class="section-h"><h2>${esc(t.diary)}</h2></div>
    <div class="tickets">${(issue.diary || []).map((e) => ticket(lang, e)).join("")}</div>
    <div class="section-h"><h2>${esc(t.sourcesUsed)}</h2></div>
    <ul class="source-list">${issue.sources.map((s) => `<li><span><a href="${esc(s.url)}">${esc(s.name)}</a> · ${s.storyCount}</span><span class="${s.ok ? "" : "bad"}">${s.ok ? esc(formatDate((s.fetchedAt || "").slice(0, 10), lang)) : esc(s.error || t.stale)}</span></li>`).join("")}</ul>
  </article>`
  return page({
    ...ctx,
    route: `issues/${issue.id}`,
    title: `${t.mast} · ${label}`,
    description: t.dek,
    main,
    previews: [
      ...issue.stories.map((story) => storyPreview(lang, story, `${base}/${lang}/issues/${issue.id}/`)),
      ...(issue.diary || []).map((event) => eventPreview(lang, event, `${base}/${lang}/calendar/`)),
    ],
  })
}

export function calendarPage(ctx) {
  const { lang, calendar, base } = ctx
  const t = ui(lang)
  const groups = new Map()
  const visibleEvents = calendar.events.slice(0, 50)
  for (const event of visibleEvents) {
    const key = event.start.slice(0, 7)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(event)
  }
  const kinds = ["all", "fair", "fashion_week", "showroom", "deadline"]
  const filters = `<div class="filters" data-filter>${kinds.map((k) => `<button type="button" data-kind="${k}" aria-pressed="${k === "all" ? "true" : "false"}">${esc(k === "all" ? t.filterAll : t.kinds[k])}</button>`).join("")}</div>`
  const months = [...groups.entries()].map(([key, events]) => {
    const [y, m] = key.split("-")
    const title = lang.startsWith("zh")
      ? `${y}年${Number(m)}月`
      : (lang === "ja" || lang === "ko"
        ? `${y}.${m}`
        : formatDate(`${key}-01`, lang).replace(/^\d+\.?\s/, ""))
    return `<section class="month" data-month>
      <h3>${esc(title)}</h3>
      ${events.map((e) => {
        const label = displayEventName(e.name, lang)
        const where = [displayVenue(e.venue, lang), cityName(e.cityKey, lang)].filter(Boolean).join(" · ")
        return `<article class="row agenda kind-${esc(e.kind || "fair")}" data-event="${esc(e.kind)}"><a class="stretch" data-preview="${esc(e.id)}" href="${previewHref(e.id)}" aria-label="${esc(label)}"></a><span class="dateblock"><b>${esc(e.start.slice(8))}</b><i>${esc(formatShortRange(e.start, e.end, lang))}</i></span>${frameHtml({ url: e.imageUrl, kind: e.kind, ratio: "mini poster", name: cityName(e.cityKey, lang) || (t.kinds[e.kind] || ""), label: t.kinds[e.kind] || "", meta: formatShortRange(e.start, e.end, lang), sizes: "200px", natural: e.imageW, natH: e.imageH })}<div class="agenda-copy"><strong>${esc(label)}</strong><span>${esc(t.kinds[e.kind] || "")}${where ? " · " + esc(where) : ""}</span><p class="summary clamp">${esc(eventSummary(lang, e))}</p>${e.imageCredit ? `<a class="img-credit" href="${esc(e.imageCreditUrl || e.url)}" rel="noopener noreferrer">${esc(chrome(lang, "image"))}: ${esc(e.imageCredit)}</a>` : ""}</div></article>`
      }).join("")}
    </section>`
  }).join("")
  const main = `<section class="wrap">
    <p class="kicker">${esc(t.navCalendar)}</p>
    <h1 style="font-size:clamp(3.4rem,8vw,6rem);line-height:.88;letter-spacing:-.04em;font-weight:560;margin:8px 0">${esc(t.diary)}</h1>
    <p class="dek">${esc(t.diaryDek)}</p>
    <p class="ui">${agoTime(lang, calendar.fetched_at || calendar.updatedAt)}</p>
    ${banner({ partial: calendar.partial, updatedAt: calendar.updatedAt, notice: calendar.notice }, calendar, lang)}
    <div class="cal-bar">
      <div class="view-toggle" role="group" aria-label="${esc(chrome(lang, "viewGroup"))}" data-view-toggle>
        <button type="button" data-view="month" aria-pressed="true">${esc(chrome(lang, "viewMonth"))}</button>
        <button type="button" data-view="list" aria-pressed="false">${esc(chrome(lang, "viewList"))}</button>
      </div>
      ${filters}
    </div>
    <section class="month-view" data-month-view data-lang="${esc(lang)}" data-prev="${esc(chrome(lang, "prevMonth"))}" data-next="${esc(chrome(lang, "nextMonth"))}" data-today="${esc(chrome(lang, "today"))}" data-none="${esc(chrome(lang, "noDay"))}" data-count="${esc(chrome(lang, "dayCount"))}" aria-label="${esc(chrome(lang, "viewMonth"))}">
      <div class="mv-head">
        <button type="button" class="mv-nav" data-mv-prev aria-label="${esc(chrome(lang, "prevMonth"))}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button>
        <h2 class="mv-title" data-mv-title aria-live="polite"></h2>
        <button type="button" class="mv-nav" data-mv-next aria-label="${esc(chrome(lang, "nextMonth"))}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></button>
        <button type="button" class="mv-today" data-mv-today>${esc(chrome(lang, "today"))}</button>
      </div>
      <ul class="mv-legend" aria-label="${esc(chrome(lang, "legend"))}">${["fair", "fashion_week", "showroom", "deadline"].map((k) => `<li><i class="sw k-${k}" aria-hidden="true"></i>${esc(t.kinds[k])}</li>`).join("")}</ul>
      <div class="mv-layout">
        <div class="mv-main">
          <div class="mv-weekdays" data-mv-weekdays aria-hidden="true"></div>
          <div class="mv-grid" data-mv-grid></div>
          <div class="mv-agenda" data-mv-agenda aria-live="polite"></div>
        </div>
        <aside class="mv-upnext" aria-labelledby="mv-upnext-h">
          <h3 id="mv-upnext-h">${esc(chrome(lang, "upNext"))}</h3>
          <div class="mv-upnext-list" data-mv-upnext></div>
        </aside>
      </div>
    </section>
    <noscript><style>.month-view,.view-toggle{display:none!important}.list-view{display:block!important}</style></noscript>
    <div class="list-view" data-list-view hidden>
    <div class="months">${months || `<p>${esc(t.empty)}</p>`}</div>
    ${moreControl(base, lang, "calendar", calendar.events.length)}
    </div>
    <div class="section-h"><h2>${esc(t.sourcesUsed)}</h2></div>
    <ul class="source-list">${calendar.sources.map((s) => `<li><a href="${esc(s.url)}">${esc(s.name)}</a><span class="${s.ok ? "" : "bad"}">${s.ok ? esc(String(s.eventCount)) : esc(s.error || t.stale)}</span></li>`).join("")}</ul>
  </section>`
  return page({
    ...ctx,
    route: "calendar",
    title: `${t.navCalendar} · ${t.mast}`,
    description: t.diaryDek,
    main,
    previews: calendar.events.map((event) => eventPreview(lang, event, `${base}/${lang}/calendar/`)),
  })
}

export function archivePage(ctx) {
  const { lang, index, base } = ctx
  const t = ui(lang)
  const rows = (index.issues || []).map((issue) => `<a class="issue-link" href="${esc(base)}/${lang}/issues/${esc(issue.id)}/"><strong>${esc(issueLabel(lang, issue))}</strong><span>${esc(formatDate(issue.titleDate, lang))}</span><span class="ui">${issue.storyCount} ${esc(t.stories)}</span></a>`).join("")
  const main = `<section class="wrap archive">
    <p class="kicker">${vignette("archive")} ${esc(t.navArchive)}</p>
    <h1 style="font-size:clamp(3.4rem,8vw,6rem);line-height:.88;letter-spacing:-.04em;font-weight:560;margin:8px 0">${esc(t.navArchive)}</h1>
    <p class="dek">${esc(t.archiveDek)}</p>
    ${rows || `<p>${esc(t.noIssue)}</p>`}
  </section>`
  return page({ ...ctx, route: "archive", title: `${t.navArchive} · ${t.mast}`, description: t.archiveDek, main })
}

export function colophonPage(ctx) {
  const { lang } = ctx
  const t = ui(lang)
  const main = `<section class="wrap prose">
    <p class="kicker">${vignette("about")} ${esc(t.navColophon)}</p>
    <h1 style="font-size:clamp(3rem,7vw,5rem);line-height:.9;letter-spacing:-.04em;font-weight:560">${esc(t.colophonTitle)}</h1>
    ${t.colophon.map((p) => `<p>${esc(p)}</p>`).join("")}
    <p><a href="https://scout.incidental.site">${esc(t.scoutCta)}</a></p>
  </section>`
  return page({ ...ctx, route: "colophon", title: `${t.navColophon} · ${t.mast}`, description: t.colophon[0], main })
}

export function llmsTxt({ origin, base }) {
  const lines = [
    "# Buyer Weekly",
    "",
    "> A weekly folio of independent designer labels, trade fairs, and showroom dates. Published by Incidental AI.",
    "",
    "Buyer Weekly is a static magazine. It does not sell anything. Stories and dates link to the public page they were taken from, with the day they were last updated. Summaries are trimmed from each source's own description.",
    "",
    "## Read",
    "",
    ...LANGS.map((lang) => `- ${lang}: ${origin}${base}/${lang}/`),
    "",
    "## Routes",
    "",
    "- /{lang}/ calendar of fairs, fashion weeks, showrooms, and deadlines",
    "- /{lang}/archive/ past issues",
    "- /{lang}/issues/{id}/ one weekly issue",
    "- /{lang}/colophon/ how the folio is made",
    "- /feed.xml RSS",
    "- /data/feed/{lang}/index.json and /data/feed/{lang}/{page}.json paged notes, 50 items a page",
    "- /data/calendar/{lang}/index.json and /data/calendar/{lang}/{page}.json paged dates",
    "",
    "## Scout",
    "",
    "The buying tool is Scout: https://scout.incidental.site",
    "",
  ]
  return lines.join("\n")
}

export function sitemapXml({ origin, base, issues }) {
  const routes = ["", "calendar", "archive", "colophon", ...issues.map((i) => `issues/${i.id}`)]
  const urls = routes.map((route) => {
    const loc = abs(origin, base, `/en${route ? `/${route}` : ""}/`)
    const links = LANGS.map((lang) => {
      const href = abs(origin, base, `/${lang}${route ? `/${route}` : ""}/`)
      return `    <xhtml:link rel="alternate" hreflang="${lang}" href="${esc(href)}"/>`
    }).join("\n")
    return `  <url>\n    <loc>${esc(loc)}</loc>\n${links}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(loc)}"/>\n  </url>`
  }).join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`
}

export function feedXml({ origin, base, issue }) {
  const t = ui("en")
  const items = (issue?.stories || []).map((s) => `  <item>\n    <title>${esc(storyTitle("en", s))}</title>\n    <link>${esc(s.url)}</link>\n    <guid>${esc(s.url)}</guid>\n    <pubDate>${esc(new Date(s.publishedAt || issue.updatedAt).toUTCString())}</pubDate>\n    <description>${esc(storySummary("en", s))}</description>\n    <source url="${esc(s.sourceUrl)}">${esc(s.sourceName)}</source>\n  </item>`).join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n<channel>\n  <title>Buyer Weekly</title>\n  <link>${esc(abs(origin, base, "/en/"))}</link>\n  <description>${esc(t.dek)}</description>\n${items}\n</channel>\n</rss>\n`
}

export const OG_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#ffffff"/>
  <rect x="0" y="0" width="420" height="630" fill="#111111"/>
  <circle cx="420" cy="120" r="150" fill="#e6ff00"/>
  <text x="64" y="560" fill="#e6ff00" font-family="Inter, Arial, sans-serif" font-size="26" font-weight="600" letter-spacing="6">INCIDENTAL AI</text>
  <text x="500" y="340" fill="#111111" font-family="Bodoni Moda, Didot, Georgia, serif" font-size="104" font-weight="700">Buyer Weekly</text>
  <text x="504" y="410" fill="#111111" font-family="Inter, Arial, sans-serif" font-size="32">Independent labels, fairs, showrooms.</text>
</svg>
`

export const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#111111"/><circle cx="25" cy="7" r="6" fill="#e6ff00"/><text x="6" y="26" font-family="Georgia, serif" font-size="20" font-weight="700" fill="#ffffff">B</text></svg>`
