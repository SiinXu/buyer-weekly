import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { fetchText } from "./lib/http.mjs"
import { isAllowed } from "./lib/robots.mjs"
import {
  limitHorizon,
  parseAtom,
  parseCamera,
  parseCfda,
  parseFashionUnitedSitemap,
  parseFhcm,
  parseLineapelle,
  parsePitti,
  parsePremiereVision,
  parseRss,
  parseTranoi,
  parseWsn,
} from "./lib/parse.mjs"
import { isoWeek } from "./lib/text.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const dataDir = path.join(root, "data")
const issuesDir = path.join(dataDir, "issues")

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"))
  } catch {
    return null
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
}

const fairSources = [
  {
    id: "pitti",
    name: "Pitti Immagine",
    url: "https://www.pittimmagine.com/en",
    parse: parsePitti,
  },
  {
    id: "premiere-vision",
    name: "Première Vision Paris",
    url: "https://paris.premierevision.com/en/",
    parse: parsePremiereVision,
  },
  {
    id: "fhcm",
    name: "FHCM",
    url: "https://www.fhcm.paris/en/upcoming-seasons-and-previous-editions",
    parse: parseFhcm,
  },
  {
    id: "camera-moda",
    name: "Camera Nazionale della Moda Italiana",
    url: "https://www.cameramoda.it/en/",
    parse: parseCamera,
  },
  {
    id: "tranoi",
    name: "Tranoï",
    url: "https://www.tranoi.com/en/",
    parse: parseTranoi,
  },
  {
    id: "lineapelle",
    name: "Lineapelle",
    url: "https://www.lineapelle-fair.it/en/",
    parse: parseLineapelle,
  },
  {
    id: "wsn",
    name: "WSN",
    url: "https://wsn-events.com/en/",
    parse: parseWsn,
  },
  {
    id: "cfda",
    name: "CFDA",
    url: "https://cfda.com/home/nyfw/",
    parse: parseCfda,
  },
]

const storySources = [
  {
    id: "wwd",
    name: "WWD",
    url: "https://wwd.com/fashion-news/feed/",
    parse: (xml, ctx) => parseRss(xml, ctx),
  },
  {
    id: "wallpaper",
    name: "Wallpaper",
    url: "https://www.wallpaper.com/feeds/rss",
    parse: (xml, ctx) => parseRss(xml, ctx).filter((s) => /\/fashion/i.test(s.url)),
  },
  {
    id: "fashionunited",
    name: "FashionUnited",
    url: "https://fashionunited.com/sitemap.xml",
    parse: (xml, ctx) => parseFashionUnitedSitemap(xml, ctx),
  },
  {
    id: "ssstein",
    name: "ssstein",
    url: "https://ssstein.com/blogs/news.atom",
    parse: (xml, ctx) => parseAtom(xml, ctx),
  },
  {
    id: "industry",
    name: "The Industry",
    url: "https://www.theindustry.fashion/feed/",
    parse: (xml, ctx) => parseRss(xml, ctx),
  },
  {
    id: "fhcm-news",
    name: "FHCM",
    url: "https://www.fhcm.paris/en/rss.xml",
    parse: (xml, ctx) => parseRss(xml, ctx),
  },
]

async function loadSource(source) {
  const gate = await isAllowed(source.url)
  if (!gate.allowed) {
    return { ok: false, error: gate.reason, text: "", finalUrl: source.url }
  }
  try {
    const res = await fetchText(source.url)
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}`, text: "", finalUrl: res.url }
    const head = res.text.slice(0, 700)
    if (res.text.length < 2500 && /sgcaptcha|cf-challenge|just a moment/i.test(head)) {
      return { ok: false, error: "blocked by a captcha", text: "", finalUrl: res.url }
    }
    return { ok: true, error: null, text: res.text, finalUrl: res.url }
  } catch (err) {
    return { ok: false, error: err.name === "AbortError" ? "timeout" : "fetch failed", text: "", finalUrl: source.url }
  }
}

function previousEvents(calendar, sourceId) {
  return (calendar?.events || []).filter((e) => e.sourceId === sourceId)
}

export async function refreshCalendar(nowIso) {
  const today = nowIso.slice(0, 10)
  const fetchedAt = nowIso
  const prev = readJson(path.join(dataDir, "calendar.json"))
  const sources = []
  const events = []
  let partial = false
  for (const source of fairSources) {
    const loaded = await loadSource(source)
    const meta = { sourceId: source.id, sourceName: source.name, sourceUrl: source.url }
    let parsed = []
    let ok = loaded.ok
    let error = loaded.error
    if (ok) {
      try {
        parsed = limitHorizon(source.parse(loaded.text, today, meta), today).map((e) => ({ ...e, fetchedAt }))
      } catch {
        ok = false
        error = "parser failed"
        parsed = []
      }
      if (!parsed.length) {
        ok = false
        error = error || "no dates parsed"
      }
    }
    if (!ok) {
      partial = true
      const kept = previousEvents(prev, source.id)
      events.push(...kept)
      sources.push({
        id: source.id,
        name: source.name,
        url: source.url,
        ok: false,
        fetchedAt: kept[0]?.fetchedAt || prev?.sources?.find((s) => s.id === source.id)?.fetchedAt || null,
        error,
        eventCount: kept.length,
        keptPrevious: kept.length > 0,
      })
    } else {
      events.push(...parsed)
      sources.push({
        id: source.id,
        name: source.name,
        url: source.url,
        ok: true,
        fetchedAt,
        error: null,
        eventCount: parsed.length,
        keptPrevious: false,
      })
    }
  }
  events.sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name))
  const calendar = {
    updatedAt: fetchedAt,
    partial,
    notice: partial ? "One or more sources did not refresh. Those dates are the last good snapshot." : null,
    sources,
    events,
  }
  writeJson(path.join(dataDir, "calendar.json"), calendar)
  return calendar
}

function dedupeStories(list) {
  const seenUrl = new Set()
  const seenTopic = new Set()
  const out = []
  for (const story of list) {
    const urlKey = story.url.replace(/\/$/, "")
    const topicKey = `${story.who}|${story.topicKey}|${story.publishedAt}`
    if (seenUrl.has(urlKey) || seenTopic.has(topicKey)) continue
    seenUrl.add(urlKey)
    seenTopic.add(topicKey)
    out.push(story)
  }
  return out
}

export async function refreshIssue(nowIso, calendar) {
  const today = nowIso.slice(0, 10)
  const { year, week } = isoWeek(today)
  const id = `${year}-w${String(week).padStart(2, "0")}`
  const prevIndex = readJson(path.join(issuesDir, "index.json")) || { issues: [] }
  const prevIssue = readJson(path.join(issuesDir, `${id}.json`))
  const sources = []
  const stories = []
  let partial = false
  for (const source of storySources) {
    const loaded = await loadSource(source)
    const ctx = {
      sourceId: source.id,
      sourceName: source.name,
      sourceUrl: source.url,
      fetchedAt: nowIso,
      today,
    }
    let parsed = []
    let ok = loaded.ok
    let error = loaded.error
    if (ok) {
      try {
        parsed = source.parse(loaded.text, ctx)
      } catch {
        ok = false
        error = "parser failed"
      }
    }
    if (!ok) {
      partial = true
      const kept = (prevIssue?.stories || []).filter((s) => s.sourceId === source.id)
      stories.push(...kept)
      sources.push({
        id: source.id,
        name: source.name,
        url: source.url,
        ok: false,
        fetchedAt: kept[0]?.fetchedAt || null,
        error,
        storyCount: kept.length,
        keptPrevious: kept.length > 0,
      })
    } else {
      stories.push(...parsed)
      sources.push({
        id: source.id,
        name: source.name,
        url: source.url,
        ok: true,
        fetchedAt: nowIso,
        error: null,
        storyCount: parsed.length,
        keptPrevious: false,
      })
    }
  }
  for (const event of calendar?.events || []) {
    if (event.kind !== "deadline") continue
    if (event.start < today) continue
    const soon = new Date(`${today}T00:00:00Z`)
    soon.setUTCDate(soon.getUTCDate() + 21)
    if (event.start > soon.toISOString().slice(0, 10)) continue
    stories.push({
      id: `deadline-${event.id}`,
      url: event.url,
      sourceId: event.sourceId,
      sourceName: event.sourceName,
      sourceUrl: event.sourceUrl,
      publishedAt: event.start,
      fetchedAt: event.fetchedAt,
      who: event.sourceName,
      partner: "",
      topicKey: "nyfw-applications",
      kind: "deadline",
    })
  }
  const unique = dedupeStories(stories).sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || "")).slice(0, 12)
  const diary = (calendar?.events || []).filter((e) => e.end >= today).slice(0, 8).map((e) => ({
    id: e.id,
    name: e.name,
    kind: e.kind,
    start: e.start,
    end: e.end,
    cityKey: e.cityKey,
    venue: e.venue,
    url: e.url,
    sourceName: e.sourceName,
    sourceUrl: e.sourceUrl,
    fetchedAt: e.fetchedAt,
  }))
  const issue = {
    id,
    year,
    week,
    titleDate: today,
    updatedAt: nowIso,
    partial: partial || Boolean(calendar?.partial),
    notice: partial ? "One or more news sources did not refresh. Those items are the last good snapshot." : null,
    sources,
    stories: unique,
    diary,
  }
  writeJson(path.join(issuesDir, `${id}.json`), issue)
  const others = (prevIndex.issues || []).filter((item) => item.id !== id)
  const summary = {
    id,
    year,
    week,
    titleDate: today,
    updatedAt: nowIso,
    storyCount: unique.length,
    partial: issue.partial,
  }
  const issues = [summary, ...others].sort((a, b) => b.id.localeCompare(a.id))
  writeJson(path.join(issuesDir, "index.json"), { updatedAt: nowIso, issues })
  return issue
}

const args = new Set(process.argv.slice(2))
const nowIso = new Date().toISOString()
const doCalendar = args.has("--calendar") || args.size === 0 || (!args.has("--issue") && !args.has("--calendar"))
const doIssue = args.has("--issue") || args.size === 0 || (!args.has("--issue") && !args.has("--calendar"))

if (doCalendar || doIssue) {
  const calendar = doCalendar ? await refreshCalendar(nowIso) : readJson(path.join(dataDir, "calendar.json"))
  if (doIssue) await refreshIssue(nowIso, calendar || { events: [], partial: true })
  const cal = readJson(path.join(dataDir, "calendar.json"))
  const index = readJson(path.join(issuesDir, "index.json"))
  console.log(JSON.stringify({
    updatedAt: nowIso,
    events: cal?.events?.length || 0,
    partialCalendar: Boolean(cal?.partial),
    issue: index?.issues?.[0]?.id || null,
    stories: index?.issues?.[0]?.storyCount || 0,
    sourceErrors: (cal?.sources || []).filter((s) => !s.ok).map((s) => ({ id: s.id, error: s.error })),
  }, null, 2))
}
