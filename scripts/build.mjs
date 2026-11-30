import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { LANGS, chrome, cityName, creditLine, displayEventName, displayVenue, eventSummary, storySummary, storyTitle, ui } from "../src/i18n.mjs"
import crypto from "node:crypto"
import {
  ASSETS,
  excerptFor,
  FAVICON,
  OG_SVG,
  archivePage,
  calendarPage,
  colophonPage,
  feedXml,
  homePage,
  issuePage,
  llmsTxt,
  sitemapXml,
} from "../src/render.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const dist = path.join(root, "dist")
const base = (process.env.BASE_PATH ?? "").replace(/\/$/, "")
const origin = (process.env.SITE_ORIGIN || "https://buyer.incidental.site").replace(/\/$/, "")
const subscribe = {
  endpoint: process.env.SUBSCRIBE_ENDPOINT || "https://stats.incidental.site/api/subscribe",
  site: process.env.SUBSCRIBE_SITE || "buyer",
}

function read(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"))
}

const calendar = read(path.join(root, "data/calendar.json"))
const latest = read(path.join(root, "data/latest.json"))
const index = read(path.join(root, "data/issues/index.json"))
const issues = index.issues.map((item) => read(path.join(root, "data/issues", `${item.id}.json`)))
const latestByUrl = new Map((latest.stories || []).map((s) => [s.url, s]))
const eventById = new Map((calendar.events || []).map((e) => [e.id, e]))
// Issues are written once a week; their cards borrow the hourly image and excerpt.
const MEDIA = ["imageUrl", "imageSrcUrl", "imageCredit", "imageCreditUrl", "imageW", "imageH"]
function borrow(item, from) {
  if (!from) return
  if (from.imageUrl && (!item.imageUrl || (from.imageW || 0) > (item.imageW || 0))) for (const k of MEDIA) if (from[k] !== undefined) item[k] = from[k]
  if ((from.excerpt || "").length > (item.excerpt || "").length) item.excerpt = from.excerpt
}
for (const issue of issues) {
  for (const story of issue.stories || []) borrow(story, latestByUrl.get(story.url))
  for (const e of issue.diary || []) borrow(e, eventById.get(e.id))
}
const current = issues[0]
if (!current) throw new Error("No issue JSON. Run npm run pipeline first.")
if (!latest?.stories?.length || !calendar?.events?.length) throw new Error("Refusing to build an empty latest feed or calendar.")

fs.rmSync(dist, { recursive: true, force: true })
fs.mkdirSync(path.join(dist, "assets"), { recursive: true })
function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};:,>])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim()
}
function minifyJs(js) {
  // Conservative: drop full-line comments and indentation only.
  return js.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("//")).join("\n")
}
const cssText = minifyCss(fs.readFileSync(path.join(root, "src/site.css"), "utf8"))
const jsText = minifyJs(fs.readFileSync(path.join(root, "src/site.js"), "utf8"))
const jsName = `site.${crypto.createHash("sha256").update(jsText).digest("hex").slice(0, 10)}.js`
fs.writeFileSync(path.join(dist, "assets/site.css"), cssText)
fs.writeFileSync(path.join(dist, "assets/site.js"), jsText)
fs.writeFileSync(path.join(dist, "assets", jsName), jsText)
ASSETS.css = cssText
ASSETS.js = jsName
// Cloudflare static assets read _headers; GitHub Pages ignores it.
fs.writeFileSync(path.join(dist, "_headers"), `/assets/*
  Cache-Control: public, max-age=31536000, immutable
/favicon.svg
  Cache-Control: public, max-age=604800
/*.html
  Cache-Control: public, max-age=300, must-revalidate
/data/*
  Cache-Control: public, max-age=300
/
  Cache-Control: public, max-age=300, must-revalidate
/*/
  Cache-Control: public, max-age=300, must-revalidate
`)
fs.writeFileSync(path.join(dist, "assets/og.svg"), OG_SVG)
fs.writeFileSync(path.join(dist, "favicon.svg"), FAVICON)
const PAGE_SIZE = 50
function writeJson(rel, value) {
  const file = path.join(dist, rel)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${JSON.stringify(value)}\n`)
}
function chunk(items) {
  const pages = []
  for (let i = 0; i < items.length; i += PAGE_SIZE) pages.push(items.slice(i, i + PAGE_SIZE))
  if (!pages.length) pages.push([])
  return pages
}
for (const lang of LANGS) {
  const t = ui(lang)
  const notes = (latest.stories || []).map((story) => ({
    id: story.id,
    kicker: t.kinds[story.kind] || t.kinds.report,
    title: storyTitle(lang, story),
    summary: storySummary(lang, story),
    excerpt: excerptFor(lang, story),
    excerptLabel: chrome(lang, "excerpt"),
    readLabel: chrome(lang, "readOriginal"),
    credit: creditLine(lang, story.author, story.sourceName),
    fetched: story.fetched_at || story.fetchedAt || latest.fetched_at,
    sourceUrl: story.url,
    sourceLabel: chrome(lang, "original"),
    fullUrl: `${base}/${lang}/issues/${current.id}/`,
    fullLabel: chrome(lang, "fullIssue"),
    kind: story.kind,
    imageUrl: String(story.imageUrl || "").replace(/^http:\/\//, "https://"),
    imageCredit: story.imageCredit || "",
    imageCreditUrl: story.imageCreditUrl || story.url,
    imageWord: chrome(lang, "image"),
  }))
  const dates = (calendar.events || []).map((event) => ({
    id: event.id,
    kicker: t.kinds[event.kind] || t.kinds.fair,
    title: displayEventName(event.name, lang),
    summary: eventSummary(lang, event),
    excerpt: excerptFor(lang, event),
    excerptLabel: chrome(lang, "excerpt"),
    readLabel: chrome(lang, "readOriginal"),
    credit: [event.sourceName, displayVenue(event.venue, lang), cityName(event.cityKey, lang)].filter(Boolean).join(" · "),
    fetched: event.fetched_at || event.fetchedAt || calendar.fetched_at,
    sourceUrl: event.url,
    sourceLabel: chrome(lang, "original"),
    fullUrl: `${base}/${lang}/calendar/`,
    fullLabel: chrome(lang, "fullCalendar"),
    kind: event.kind,
    start: event.start,
    end: event.end,
    imageUrl: String(event.imageUrl || "").replace(/^http:\/\//, "https://"),
    imageCredit: event.imageCredit || "",
    imageCreditUrl: event.imageCreditUrl || event.url,
    imageWord: chrome(lang, "image"),
  }))
  const notePages = chunk(notes)
  const datePages = chunk(dates)
  writeJson(`data/feed/${lang}/index.json`, { fetched_at: latest.fetched_at, pageSize: PAGE_SIZE, total: notes.length, pages: notePages.length })
  notePages.forEach((items, i) => writeJson(`data/feed/${lang}/${i + 1}.json`, { page: i + 1, items }))
  writeJson(`data/calendar/${lang}/index.json`, { fetched_at: calendar.fetched_at, pageSize: PAGE_SIZE, total: dates.length, pages: datePages.length })
  datePages.forEach((items, i) => writeJson(`data/calendar/${lang}/${i + 1}.json`, { page: i + 1, items }))
}

function write(rel, html) {
  const file = path.join(dist, rel)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
}

const ctxBase = { origin, base, subscribe, calendar, latest, index }
for (const lang of LANGS) {
  const home = homePage({ ...ctxBase, lang, issue: current })
  write(`${lang}/index.html`, home)
  if (lang === "en") write("index.html", home)
  write(`${lang}/calendar/index.html`, calendarPage({ ...ctxBase, lang }))
  write(`${lang}/archive/index.html`, archivePage({ ...ctxBase, lang }))
  write(`${lang}/colophon/index.html`, colophonPage({ ...ctxBase, lang }))
  for (const issue of issues) {
    write(`${lang}/issues/${issue.id}/index.html`, issuePage({ ...ctxBase, lang, issue }))
  }
}

write("llms.txt", llmsTxt({ origin, base }))
write("sitemap.xml", sitemapXml({ origin, base, issues: index.issues }))
write("feed.xml", feedXml({ origin, base, issue: current }))
write("robots.txt", `User-agent: GPTBot
Disallow: /

User-agent: CCBot
Disallow: /

User-agent: ClaudeBot
Disallow: /

User-agent: anthropic-ai
Disallow: /

User-agent: Google-Extended
Disallow: /

User-agent: Bytespider
Disallow: /

User-agent: PerplexityBot
Disallow: /

User-agent: Amazonbot
Disallow: /

User-agent: Googlebot
Allow: /
Disallow: /data/

User-agent: Bingbot
Allow: /
Disallow: /data/

User-agent: *
Allow: /
Disallow: /data/

Sitemap: https://buyer.incidental.site/sitemap.xml
`)
write("CNAME", "buyer.incidental.site\n")
console.log(`built ${dist} base=${base || "/"} issues=${issues.length} events=${calendar.events.length}`)
