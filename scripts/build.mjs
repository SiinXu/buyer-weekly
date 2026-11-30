import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { LANGS } from "../src/i18n.mjs"
import {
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
const base = (process.env.BASE_PATH ?? "/buyer-weekly").replace(/\/$/, "")
const origin = (process.env.SITE_ORIGIN || "https://siinxu.github.io").replace(/\/$/, "")
const subscribe = {
  endpoint: process.env.SUBSCRIBE_ENDPOINT || "https://stats.incidental.site/api/subscribe",
  site: process.env.SUBSCRIBE_SITE || "buyer-weekly",
}

function read(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"))
}

const calendar = read(path.join(root, "data/calendar.json"))
const index = read(path.join(root, "data/issues/index.json"))
const issues = index.issues.map((item) => read(path.join(root, "data/issues", `${item.id}.json`)))
const latest = issues[0]
if (!latest) throw new Error("No issue JSON. Run npm run pipeline first.")

fs.rmSync(dist, { recursive: true, force: true })
fs.mkdirSync(path.join(dist, "assets"), { recursive: true })
fs.copyFileSync(path.join(root, "src/site.css"), path.join(dist, "assets/site.css"))
fs.copyFileSync(path.join(root, "src/site.js"), path.join(dist, "assets/site.js"))
fs.writeFileSync(path.join(dist, "assets/og.svg"), OG_SVG)
fs.writeFileSync(path.join(dist, "favicon.svg"), FAVICON)
fs.mkdirSync(path.join(dist, "data/issues"), { recursive: true })
fs.copyFileSync(path.join(root, "data/calendar.json"), path.join(dist, "data/calendar.json"))
fs.copyFileSync(path.join(root, "data/issues/index.json"), path.join(dist, "data/issues/index.json"))
for (const issue of issues) {
  fs.copyFileSync(path.join(root, "data/issues", `${issue.id}.json`), path.join(dist, "data/issues", `${issue.id}.json`))
}

function write(rel, html) {
  const file = path.join(dist, rel)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, html)
}

const ctxBase = { origin, base, subscribe, calendar, index }
for (const lang of LANGS) {
  const home = homePage({ ...ctxBase, lang, issue: latest })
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
write("feed.xml", feedXml({ origin, base, issue: latest }))
write("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${origin}${base}/sitemap.xml\n`)
console.log(`built ${dist} base=${base || "/"} issues=${issues.length} events=${calendar.events.length}`)
