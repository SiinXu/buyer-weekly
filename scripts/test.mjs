import fs from "node:fs"
import path from "node:path"
import { LANGS, displayEventName, formatShortRange } from "../src/i18n.mjs"
import { eventSummary, storySummary } from "../src/i18n.mjs"

const root = path.resolve(path.dirname(fileURLToPathSafe()), "..")
function fileURLToPathSafe() {
  return new URL(import.meta.url).pathname
}
const dist = path.join(root, "dist")
const han = /\p{Script=Han}/u
const failures = []
function fail(msg) { failures.push(msg) }

for (const rel of ["index.html", "llms.txt", "sitemap.xml", "robots.txt", "feed.xml", "favicon.svg", "assets/site.css", "assets/site.js", "assets/og.svg", "data/feed/en/index.json", "data/feed/en/1.json", "data/calendar/en/index.json", "data/calendar/en/1.json"]) {
  if (!fs.existsSync(path.join(dist, rel))) fail(`missing ${rel}`)
}
const css = fs.readFileSync(path.join(dist, "assets/site.css"), "utf8")
const banned = /#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g
for (const color of css.match(banned) || []) {
  const hex = color.startsWith("#") ? color.slice(1) : ""
  if (hex) {
    const full = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex.slice(0, 6)
    const r = parseInt(full.slice(0, 2), 16)
    const g = parseInt(full.slice(2, 4), 16)
    const b = parseInt(full.slice(4, 6), 16)
    if (b > r + 25 && b > g + 10) fail(`blue-leaning color ${color}`)
    if (b > 80 && r > 60 && b > g && r < 140) fail(`purple-leaning color ${color}`)
  }
}
if (!/pageview/.test(fs.readFileSync(path.join(dist, "assets/site.js"), "utf8"))) fail("site.js does not record a pageview")
const enHtml = fs.readFileSync(path.join(dist, "en/index.html"), "utf8")
const zhHtml = fs.readFileSync(path.join(dist, "zh-CN/index.html"), "utf8")
if (!enHtml.includes('role="dialog"')) fail("english home has no preview dialog")
if (!enHtml.includes("data-preview=")) fail("english home cards are not preview links")
if (/Noto\+(Sans|Serif)/.test(enHtml)) fail("english page loads a CJK font")
if (!/Noto\+Serif\+SC/.test(zhHtml)) fail("chinese page should load a CJK font")
if (enHtml.includes('class="go"')) fail("card still has a separate open control")
if (!enHtml.includes("data-fetched-at=")) fail("home is missing fetched_at")
if (/src="http:\/\//.test(enHtml)) fail("home loads an image over http")
if (!enHtml.includes("cover-sketch")) fail("home is missing cover sketches")
if (!/\.folio\s*\{/.test(css) || !/display:\s*grid/.test(css)) fail("all dates is not a grid")
if (!enHtml.includes("https://buyer.incidental.site/")) fail("canonical origin is not the custom domain")
if (fs.readFileSync(path.join(dist, "CNAME"), "utf8").trim() !== "buyer.incidental.site") fail("CNAME is wrong")
const latestFeed = JSON.parse(fs.readFileSync(path.join(root, "data/latest.json"), "utf8"))
if (!latestFeed.fetched_at || !latestFeed.stories?.length) fail("latest.json needs fetched_at and stories")

const calendar = JSON.parse(fs.readFileSync(path.join(root, "data/calendar.json"), "utf8"))
if (!calendar.fetched_at) fail("calendar.json needs fetched_at")
if (!calendar.events?.length) fail("calendar has no events")
const englishEvent = /\b(Men's|Women's|Menswear|Womenswear|Autumn\/Winter|Fall\/Winter|Spring\/Summer|schedule applications|Fashion Week|Haute Couture|Official NYFW)\b/
for (const event of calendar.events) {
  for (const lang of ["zh-CN", "zh-TW"]) {
    const shown = displayEventName(event.name, lang)
    if (englishEvent.test(shown)) fail(`zh event name still descriptive English ${lang} ${event.name} -> ${shown}`)
    if (!/\p{Script=Han}/u.test(shown) && englishEvent.test(event.name)) fail(`zh event name was not translated ${lang} ${event.name}`)
  }
  for (const lang of LANGS) {
    if (lang === "zh-CN" || lang === "zh-TW" || lang === "ja") continue
    const shown = displayEventName(event.name, lang)
    if (han.test(shown)) fail(`Han in event display name ${lang} ${shown}`)
  }
  const short = formatShortRange(event.start, event.end, "zh-CN")
  if (short.includes("年")) fail(`short date still includes the year ${event.name} ${short}`)
}
for (const event of calendar.events) {
  if (!/^https?:\/\//.test(event.url)) fail(`event missing url ${event.id}`)
  if (!event.fetchedAt) fail(`event missing fetchedAt ${event.id}`)
  if (!event.start || !event.end) fail(`event missing dates ${event.id}`)
  for (const lang of LANGS) {
    const text = eventSummary(lang, event)
    if (!text) fail(`empty event summary ${event.id} ${lang}`)
    if (lang !== "zh-CN" && lang !== "zh-TW" && lang !== "ja" && han.test(text)) fail(`Han in event summary ${lang} ${event.id}: ${text}`)
  }
}

const index = JSON.parse(fs.readFileSync(path.join(root, "data/issues/index.json"), "utf8"))
if (!index.issues?.length) fail("no issues")
const issue = JSON.parse(fs.readFileSync(path.join(root, "data/issues", `${index.issues[0].id}.json`), "utf8"))
if (!issue.stories?.length) fail("issue has no stories")
for (const story of issue.stories) {
  if (!/^https?:\/\//.test(story.url)) fail(`story missing url ${story.id}`)
  if (!story.fetchedAt) fail(`story missing fetchedAt ${story.id}`)
  for (const lang of LANGS) {
    const text = storySummary(lang, story)
    if (lang !== "zh-CN" && lang !== "zh-TW" && lang !== "ja" && han.test(text)) fail(`Han in story ${lang}: ${text}`)
  }
}

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name)
    if (fs.statSync(p).isDirectory()) walk(p, out)
    else if (name.endsWith(".html")) out.push(p)
  }
  return out
}
for (const file of walk(dist)) {
  const rel = path.relative(dist, file)
  const lang = rel.split(path.sep)[0]
  if (lang !== "en" && !LANGS.includes(lang)) continue
  const pageLang = LANGS.includes(lang) ? lang : "en"
  let html = fs.readFileSync(file, "utf8")
  if (!html.includes('s.src="https://stats.incidental.site/events.js"')) fail(`${rel} missing events.js`)
  if (!html.includes('s.setAttribute("data-site","buyer")')) fail(`${rel} events site key is not buyer`)
  if (!html.includes('s.setAttribute("data-auto","off")')) fail(`${rel} events.js is not manual-only`)
  if (!/addEventListener\("load"/.test(html)) fail(`${rel} events.js should load after the page`)
  if (html.includes("/buyer-weekly/") || html.includes("buyer-weekly")) fail(`${rel} still has the old base path`)
  if (html.includes("徐思尹") || html.includes("XU SIYIN") || html.includes("was not stored")) fail(`${rel} still names a person or the old subscribe note`)
  html = html.replace(/<!--[\s\S]*?-->/g, "")
  html = html.replace(/<details class="lang">[\s\S]*?<\/details>/, "")
  if (pageLang === "ja") {
    for (const word of ["偶然", "买手周报", "買手週報", "徐思尹", "买手", "買手"]) {
      if (html.includes(word)) fail(`${rel} has a Chinese name: ${word}`)
    }
  } else if (pageLang !== "zh-CN" && pageLang !== "zh-TW" && han.test(html)) {
    const hit = html.match(/\p{Script=Han}+/u)
    fail(`${rel} contains Han outside the language switcher: ${hit?.[0]}`)
  }
  if (pageLang === "zh-CN" && !html.includes("买手周报")) fail("zh-CN missing masthead")
  // English source excerpts are allowed on Chinese pages; event names are not.
  if (pageLang === "zh-CN" || pageLang === "zh-TW") html = html.replace(/"excerpt":"(?:[^"\\]|\\.)*"/g, '"excerpt":""')
  if ((pageLang === "zh-CN" || pageLang === "zh-TW") && /\b(Men's|Women's|Menswear|Womenswear|Autumn\/Winter|Fall\/Winter|Spring\/Summer|schedule applications|Fashion Week|Haute Couture|Official NYFW)\b/.test(html)) {
    const hit = html.match(/\b(Men's|Women's|Menswear|Womenswear|Autumn\/Winter|Fall\/Winter|Spring\/Summer|schedule applications|Fashion Week|Haute Couture|Official NYFW)\b/)
    fail(`${rel} still has an English descriptive event name: ${hit?.[0]}`)
  }
}

// Every item carries a summary and a source link, in every language's data pages.
for (const lang of LANGS) {
  for (const kind of ["feed", "calendar"]) {
    const meta = JSON.parse(fs.readFileSync(path.join(dist, `data/${kind}/${lang}/index.json`), "utf8"))
    for (let n = 1; n <= meta.pages; n++) {
      const pageData = JSON.parse(fs.readFileSync(path.join(dist, `data/${kind}/${lang}/${n}.json`), "utf8"))
      for (const item of pageData.items || []) {
        if (!String(item.summary || "").trim()) fail(`${kind} ${lang} ${item.id} has no summary`)
        if (!/^https:\/\//.test(item.sourceUrl || "")) fail(`${kind} ${lang} ${item.id} has no source link`)
        if (!item.readLabel) fail(`${kind} ${lang} ${item.id} has no read-original label`)
        if (lang !== "zh-CN" && lang !== "zh-TW" && lang !== "ja" && han.test(`${item.summary} ${item.excerpt || ""}`)) fail(`${kind} ${lang} ${item.id} summary has Han`)
      }
    }
  }
}
const withExcerpt = [...(latestFeed.stories || []), ...(calendar.events || [])].filter((i) => String(i.excerpt || "").trim()).length
if (withExcerpt < 5) fail(`too few source excerpts (${withExcerpt})`)

// User-facing copy says "updated", never scrape / crawl / fetch.
const wording = /抓取|爬取|爬虫|爬蟲|采集|採集|\bscrap(e|ed|ing)\b|\bcrawl(ed|ing)?\b|\bfetch(ed)?\b|abgerufen|\bAbruf|récupér|extraíd|\bdiambil\b|thu thập|수집|가져온|取得/i
for (const file of walk(dist)) {
  const visible = fs.readFileSync(file, "utf8")
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ")
  const hit = visible.match(wording)
  if (hit) fail(`${path.relative(dist, file)} has scrape wording: ${hit[0]}`)
}
for (const lang of LANGS) {
  const idx = fs.readFileSync(path.join(dist, `${lang}/index.html`), "utf8")
  const m = idx.match(/<script type="application\/json" id="preview-index">([\s\S]*?)<\/script>/)
  for (const item of Object.values(JSON.parse(m[1]))) {
    for (const key of ["fetched", "readLabel", "excerptLabel", "summary"]) {
      const hit = String(item[key] || "").match(wording)
      if (hit) fail(`${lang} preview ${key} has scrape wording: ${hit[0]}`)
    }
  }
}
for (const extra of ["llms.txt"]) {
  const hit = fs.readFileSync(path.join(dist, extra), "utf8").match(wording)
  if (hit) fail(`${extra} has scrape wording: ${hit[0]}`)
}

// Calendar month / list toggle.
for (const lang of LANGS) {
  const cal = fs.readFileSync(path.join(dist, `${lang}/calendar/index.html`), "utf8")
  if (!cal.includes("data-view-toggle") || !cal.includes('data-view="month"') || !cal.includes('data-view="list"')) fail(`${lang} calendar has no month/list toggle`)
  if (!cal.includes("data-month-view") || !cal.includes("data-list-view")) fail(`${lang} calendar is missing a view container`)
  if (!cal.includes("data-mv-prev") || !cal.includes("data-mv-next") || !cal.includes("data-mv-today")) fail(`${lang} month view has no navigation`)
  const idx = JSON.parse(cal.match(/<script type="application\/json" id="preview-index">([\s\S]*?)<\/script>/)[1])
  if (Object.values(idx).filter((e) => e.start && e.end).length !== calendar.events.length) fail(`${lang} month view index is missing events`)
}
const js = fs.readFileSync(path.join(dist, "assets/site.js"), "utf8")
if (!/localStorage/.test(js) || !/Intl\.DateTimeFormat/.test(js)) fail("month view must remember the view and use the visitor locale")
if (!fs.existsSync(path.join(dist, "_headers"))) fail("missing _headers for long cache")

const llms = fs.readFileSync(path.join(dist, "llms.txt"), "utf8")
if (han.test(llms)) fail("llms.txt contains Han")
if (!llms.includes("/ja/")) fail("llms.txt missing languages")
const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8")
for (const lang of LANGS) if (!sitemap.includes(`hreflang="${lang}"`)) fail(`sitemap missing ${lang}`)

const robots = fs.readFileSync(path.join(dist, "robots.txt"), "utf8")
for (const bot of ["GPTBot", "CCBot", "ClaudeBot", "anthropic-ai", "Google-Extended", "Bytespider", "PerplexityBot", "Amazonbot"]) {
  if (!robots.includes(`User-agent: ${bot}`)) fail(`robots missing ${bot}`)
}
if (!robots.includes("Sitemap: https://buyer.incidental.site/sitemap.xml")) fail("robots sitemap")
if ((robots.match(/Disallow: \/data\//g) || []).length < 3) fail("robots should hide /data/ from Googlebot, Bingbot and everyone else")
if (fs.existsSync(path.join(dist, "data/calendar.json")) || fs.existsSync(path.join(dist, "data/latest.json"))) fail("shipped a single all-items JSON")
const feedPage = JSON.parse(fs.readFileSync(path.join(dist, "data/feed/en/1.json"), "utf8"))
const calPage = JSON.parse(fs.readFileSync(path.join(dist, "data/calendar/en/1.json"), "utf8"))
if ((feedPage.items || []).length > 50 || (calPage.items || []).length > 50) fail("a data page has more than 50 items")

const nyfw = calendar.events.find((event) => /Official NYFW/.test(event.name))
if (!displayEventName(nyfw.name, "zh-TW").includes("紐約時裝週")) fail("zh-TW NYFW deadline name")
if (displayEventName(nyfw.name, "ja") !== "NYFW 2027年2月 公式スケジュール申請締切") fail(`ja NYFW name: ${displayEventName(nyfw.name, "ja")}`)
const twCal = fs.readFileSync(path.join(dist, "zh-TW/calendar/index.html"), "utf8")
if (twCal.includes("Official NYFW")) fail("zh-TW calendar still shows Official NYFW")
if (!twCal.includes("紐約時裝週")) fail("zh-TW calendar missing the translated NYFW name")

// Event cards never print the name twice: a typographic cover already carries it,
// so the card body drops its title; photo/logo covers keep the body title.
for (const rel of ["zh-CN/index.html", "en/index.html", "zh-CN/calendar/index.html", "en/calendar/index.html"]) {
  const html = fs.readFileSync(path.join(dist, rel), "utf8")
  let cards = 0
  for (const m of html.matchAll(/<article class="(?:ticket|tile) ecard[^"]*">([\s\S]*?)<\/article>/g)) {
    cards++
    const body = m[1]
    const typeCover = /<figure class="frame type-cover/.test(body)
    const titled = /class="card-title"/.test(body)
    if (typeCover && titled) fail(`${rel}: event card shows its name on the cover and again as the title`)
    if (!typeCover && !titled) fail(`${rel}: event card with a picture has no title`)
  }
  for (const m of html.matchAll(/<article class="row agenda[^"]*"[^>]*>([\s\S]*?)<\/article>/g)) {
    const cover = (m[1].match(/<figure class="frame type-cover[^"]*">[\s\S]*?<b>([\s\S]*?)<\/b>/) || [])[1]
    const title = (m[1].match(/<strong>([\s\S]*?)<\/strong>/) || [])[1]
    if (cover && title && cover === title) fail(`${rel}: list row repeats ${title} on its cover`)
  }
  if (rel.endsWith("/index.html") && !rel.includes("calendar") && cards < 4) fail(`${rel}: home has too few event cards (${cards})`)
}
// News cards: one localized summary line, no excerpt block (the excerpt lives in the preview).
for (const lang of LANGS) {
  for (const rel of [`${lang}/index.html`, `${lang}/issues/${issue.id}/index.html`]) {
    const html = fs.readFileSync(path.join(dist, rel), "utf8")
    const cards = [...html.matchAll(/<article class="story ncard[^"]*">([\s\S]*?)<\/article>/g)].map((m) => m[1])
    if (cards.length < 5) fail(`${rel}: too few news cards (${cards.length})`)
    for (const body of cards) {
      if (/class="frame type-cover/.test(body)) fail(`${rel}: news card has a placeholder cover`)
      if (/excerpt|class="more"|<details/.test(body)) fail(`${rel}: news card still has an inline excerpt block`)
      const line = (body.match(/<p class="summary card-line">([\s\S]*?)<\/p>/) || [])[1] || ""
      if (!line.trim()) fail(`${rel}: news card has no summary line`)
      if (/以链接页面为准|以連結頁面為準|linked page is the source/.test(line)) fail(`${rel}: card uses the old template line`)
      if ((lang === "zh-CN" || lang === "zh-TW") && !han.test(line)) fail(`${rel}: card line is not Chinese: ${line}`)
      if (lang !== "zh-CN" && lang !== "zh-TW" && lang !== "ja" && han.test(line)) fail(`${rel}: card line has Han: ${line}`)
    }
  }
}
const zhIndex = fs.readFileSync(path.join(dist, "zh-CN/index.html"), "utf8")
const previewIdx = JSON.parse((zhIndex.match(/<script type="application\/json" id="preview-index">([\s\S]*?)<\/script>/) || [])[1] || "{}")
if (Object.values(previewIdx).filter((p) => p.excerpt && p.excerptNote && p.readLabel).length < 4) fail("preview index lacks source excerpts with a note")

const zhHome = fs.readFileSync(path.join(dist, "zh-CN/index.html"), "utf8")
if (/resize=1000|-150x150\./.test(zhHome.match(/<section class="hero-bleed">[\s\S]*?<\/section>/)?.[0] || "")) fail("hero still uses a small rendition")

if (failures.length) {
  console.error(failures.join("\n"))
  process.exit(1)
}
console.log(`ok events=${calendar.events.length} stories=${issue.stories.length} pages=${walk(dist).length}`)
