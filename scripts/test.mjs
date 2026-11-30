import fs from "node:fs"
import path from "node:path"
import { LANGS } from "../src/i18n.mjs"
import { eventSummary, storySummary } from "../src/i18n.mjs"

const root = path.resolve(path.dirname(fileURLToPathSafe()), "..")
function fileURLToPathSafe() {
  return new URL(import.meta.url).pathname
}
const dist = path.join(root, "dist")
const han = /\p{Script=Han}/u
const failures = []
function fail(msg) { failures.push(msg) }

for (const rel of ["index.html", "llms.txt", "sitemap.xml", "robots.txt", "feed.xml", "favicon.svg", "assets/site.css", "assets/site.js", "assets/og.svg", "data/calendar.json"]) {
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
if (/events\.js/.test(fs.readFileSync(path.join(dist, "assets/site.js"), "utf8"))) fail("site.js should not load events.js")
const enHtml = fs.readFileSync(path.join(dist, "en/index.html"), "utf8")
const zhHtml = fs.readFileSync(path.join(dist, "zh-CN/index.html"), "utf8")
if (!enHtml.includes('role="dialog"')) fail("english home has no preview dialog")
if (!enHtml.includes("data-preview=")) fail("english home cards are not preview links")
if (/Noto\+(Sans|Serif)/.test(enHtml)) fail("english page loads a CJK font")
if (!/Noto\+Serif\+SC/.test(zhHtml)) fail("chinese page should load a CJK font")
if (enHtml.includes('class="go"')) fail("card still has a separate open control")

const calendar = JSON.parse(fs.readFileSync(path.join(root, "data/calendar.json"), "utf8"))
if (!calendar.events?.length) fail("calendar has no events")
for (const event of calendar.events) {
  if (!/^https?:\/\//.test(event.url)) fail(`event missing url ${event.id}`)
  if (!event.fetchedAt) fail(`event missing fetchedAt ${event.id}`)
  if (!event.start || !event.end) fail(`event missing dates ${event.id}`)
  for (const lang of LANGS) {
    const text = eventSummary(lang, event)
    if (!text) fail(`empty event summary ${event.id} ${lang}`)
    if (lang !== "zh-CN" && lang !== "zh-TW" && han.test(text)) fail(`Han in event summary ${lang} ${event.id}: ${text}`)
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
    if (lang !== "zh-CN" && lang !== "zh-TW" && han.test(text)) fail(`Han in story ${lang}: ${text}`)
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
  if (!html.includes("stats.incidental.site/events.js")) fail(`${rel} missing commented analytics hook`)
  html = html.replace(/<!--[\s\S]*?-->/g, "")
  if (/<script[^>]+events\.js/i.test(html)) fail(`${rel} loads events.js`)
  html = html.replace(/<details class="lang">[\s\S]*?<\/details>/, "")
  if (pageLang !== "zh-CN" && pageLang !== "zh-TW" && han.test(html)) {
    const hit = html.match(/\p{Script=Han}+/u)
    fail(`${rel} contains Han outside the language switcher: ${hit?.[0]}`)
  }
  if (pageLang === "zh-CN" && !html.includes("买手周报")) fail("zh-CN missing masthead")
}

const llms = fs.readFileSync(path.join(dist, "llms.txt"), "utf8")
if (han.test(llms)) fail("llms.txt contains Han")
if (!llms.includes("/ja/")) fail("llms.txt missing languages")
const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8")
for (const lang of LANGS) if (!sitemap.includes(`hreflang="${lang}"`)) fail(`sitemap missing ${lang}`)

if (failures.length) {
  console.error(failures.join("\n"))
  process.exit(1)
}
console.log(`ok events=${calendar.events.length} stories=${issue.stories.length} pages=${walk(dist).length}`)
