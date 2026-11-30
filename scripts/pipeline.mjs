// Plain RSS and HTML parsing. No LLM and no AI API.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { fetchText } from "./lib/http.mjs"
import { sizeImage } from "./lib/image.mjs"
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
import { excerptFromMarkup, imageFromMarkup, isoWeek, normalizeImage } from "./lib/text.mjs"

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

// One polite request per source page gives both the lead image (og:image) and the
// summary (meta description + first paragraphs). Results are reused hour to hour.
async function attachImages(items, previous, nowIso) {
  const prevByUrl = new Map((previous || []).filter((item) => item?.url).map((item) => [item.url, item]))
  const pageCache = new Map()
  async function loadPage(url) {
    if (pageCache.has(url)) return pageCache.get(url)
    let out = null
    const gate = await isAllowed(url)
    if (!gate.allowed) {
      console.error(`[update] page skipped for ${url}: ${gate.reason}`)
    } else {
      try {
        const res = await fetchText(url, { timeout: 15000 })
        if (res.ok) out = { image: imageFromMarkup(res.text, url), excerpt: excerptFromMarkup(res.text) }
      } catch (err) {
        console.error(`[update] page failed for ${url}: ${err.name === "AbortError" ? "timeout" : "request failed"}`)
      }
    }
    pageCache.set(url, out)
    return out
  }
  for (const item of items) {
    const old = prevByUrl.get(item.url)
    if (item.imageUrl) {
      item.imageUrl = normalizeImage(item.imageUrl) || ""
      item.imageCredit = item.imageUrl ? (item.imageCredit || item.sourceName) : ""
      item.imageCreditUrl = item.imageUrl ? (item.imageCreditUrl || item.url) : ""
    }
    if (!item.imageUrl && old?.imageUrl) {
      item.imageUrl = normalizeImage(old.imageUrl) || ""
      item.imageCredit = item.imageUrl ? (old.imageCredit || item.sourceName) : ""
      item.imageCreditUrl = item.imageUrl ? (old.imageCreditUrl || item.url) : ""
    }
    // Keep last hour's longer page excerpt instead of the one-line feed description.
    if (old?.excerpt && (!item.excerpt || old.excerpt.length > item.excerpt.length)) item.excerpt = old.excerpt
    if (old?.excerptCheckedAt) item.excerptCheckedAt = old.excerptCheckedAt
    // Feed descriptions are often one line; the page adds the first paragraphs.
    const thin = !item.excerpt || item.excerpt.length < 160
    const skipPage = (item.imageUrl && !thin) || (old?.excerptCheckedAt && item.imageUrl && item.excerpt)
    const pageData = skipPage ? null : await loadPage(item.url)
    if (!skipPage) item.excerptCheckedAt = nowIso
    if (pageData) {
      if (!item.imageUrl && pageData.image) {
        item.imageUrl = pageData.image
        item.imageCredit = item.sourceName
        item.imageCreditUrl = item.url
        item.imageFetchedAt = nowIso
      }
      if (pageData.excerpt && (!item.excerpt || pageData.excerpt.length > item.excerpt.length)) item.excerpt = pageData.excerpt
    }
    if (!item.imageUrl) console.error(`[update] no image on ${item.url}`)
    // Large original + pixel size, so pages never stretch a 150px or 1000px rendition.
    await sizeImage(item, old)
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
        parsed = limitHorizon(source.parse(loaded.text, today, meta), today).map((e) => ({ ...e, fetchedAt, fetched_at: fetchedAt }))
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
      console.error(`[fetch] ${source.id}: ${error}`)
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
  await attachImages(events, prev?.events, fetchedAt)
  if (!events.length && prev?.events?.length) {
    console.error("[fetch] calendar produced no events; keeping the previous snapshot")
    return prev
  }
  const calendar = {
    fetched_at: fetchedAt,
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
      console.error(`[fetch] ${source.id}: ${error}`)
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
      fetched_at: event.fetched_at || event.fetchedAt,
      who: event.sourceName,
      partner: "",
      topicKey: "nyfw-applications",
      kind: "deadline",
      excerpt: event.excerpt || "",
    })
  }
  const unique = dedupeStories(stories).sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || "")).slice(0, 12)
  await attachImages(unique, prevIssue?.stories, nowIso)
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
    imageUrl: e.imageUrl || "",
    imageCredit: e.imageCredit || "",
    imageCreditUrl: e.imageCreditUrl || "",
    excerpt: e.excerpt || "",
  }))
  if (!unique.length && prevIssue?.stories?.length) {
    console.error("[fetch] issue produced no stories; keeping the previous issue")
    return prevIssue
  }
  const issue = {
    id,
    year,
    week,
    titleDate: today,
    fetched_at: nowIso,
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

// Hourly: give the current weekly issue the same large images and page excerpts
// as the live feed, so its cards are never image-less when the source has a photo.
export async function refreshIssueMedia(nowIso, latest, calendar) {
  const index = readJson(path.join(issuesDir, "index.json"))
  const id = index?.issues?.[0]?.id
  if (!id) return
  const file = path.join(issuesDir, `${id}.json`)
  const issue = readJson(file)
  if (!issue?.stories?.length) return
  const byUrl = new Map((latest?.stories || []).map((s) => [s.url, s]))
  const before = issue.stories.map((s) => ({ ...s }))
  for (const story of issue.stories) {
    const live = byUrl.get(story.url)
    if (!live) continue
    for (const k of ["imageUrl", "imageSrcUrl", "imageCredit", "imageCreditUrl", "imageW", "imageH", "excerptCheckedAt"]) if (live[k] !== undefined && !story[k]) story[k] = live[k]
    if ((live.excerpt || "").length > (story.excerpt || "").length) story.excerpt = live.excerpt
  }
  await attachImages(issue.stories, before, nowIso)
  const byId = new Map((calendar?.events || []).map((e) => [e.id, e]))
  for (const e of issue.diary || []) {
    const live = byId.get(e.id)
    if (!live) continue
    for (const k of ["imageUrl", "imageSrcUrl", "imageCredit", "imageCreditUrl", "imageW", "imageH"]) if (live[k] !== undefined) e[k] = live[k]
    if ((live.excerpt || "").length > (e.excerpt || "").length) e.excerpt = live.excerpt
  }
  writeJson(file, issue)
}

export async function refreshLatest(nowIso, calendar) {
  const today = nowIso.slice(0, 10)
  const prev = readJson(path.join(dataDir, "latest.json"))
  const sources = []
  const stories = []
  let partial = false
  for (const source of storySources) {
    const loaded = await loadSource(source)
    const ctx = { sourceId: source.id, sourceName: source.name, sourceUrl: source.url, fetchedAt: nowIso, today }
    let parsed = []
    let ok = loaded.ok
    let error = loaded.error
    if (ok) {
      try {
        parsed = source.parse(loaded.text, ctx).map((story) => ({ ...story, fetched_at: story.fetchedAt }))
      } catch {
        ok = false
        error = "parser failed"
      }
    }
    if (!ok) {
      partial = true
      console.error(`[fetch] ${source.id}: ${error}`)
      const kept = (prev?.stories || []).filter((story) => story.sourceId === source.id)
      stories.push(...kept)
      sources.push({
        id: source.id, name: source.name, url: source.url, ok: false,
        fetchedAt: kept[0]?.fetchedAt || prev?.fetched_at || null,
        error, storyCount: kept.length, keptPrevious: kept.length > 0,
      })
    } else {
      stories.push(...parsed)
      sources.push({
        id: source.id, name: source.name, url: source.url, ok: true,
        fetchedAt: nowIso, error: null, storyCount: parsed.length, keptPrevious: false,
      })
    }
  }
  const unique = dedupeStories(stories).sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || "")).slice(0, 12)
  await attachImages(unique, prev?.stories, nowIso)
  if (!unique.length && prev?.stories?.length) {
    console.error("[fetch] latest feed produced no stories; keeping the previous feed")
    return prev
  }
  const latest = {
    fetched_at: nowIso,
    updatedAt: nowIso,
    partial,
    notice: partial ? "One or more news sources did not refresh. Those items are the last good snapshot." : null,
    sources,
    stories: unique,
  }
  writeJson(path.join(dataDir, "latest.json"), latest)
  return latest
}

const args = new Set(process.argv.slice(2))
const nowIso = new Date().toISOString()
const hourly = args.has("--hourly")
const named = args.has("--calendar") || args.has("--issue") || args.has("--latest") || hourly
const doCalendar = hourly || args.has("--calendar") || !named
const doLatest = hourly || args.has("--latest") || !named
const doIssue = !hourly && (args.has("--issue") || !named)

// `--images` only upgrades and sizes the images already in the data files.
if (args.has("--images")) {
  const files = [path.join(dataDir, "latest.json"), path.join(dataDir, "calendar.json")]
  const index = readJson(path.join(issuesDir, "index.json"))
  if (index?.issues?.[0]?.id) files.push(path.join(issuesDir, `${index.issues[0].id}.json`))
  for (const file of files) {
    const data = readJson(file)
    if (!data) continue
    for (const item of [...(data.stories || []), ...(data.events || []), ...(data.diary || [])]) await sizeImage(item, null)
    writeJson(file, data)
    console.log(`[update] sized images in ${path.relative(root, file)}`)
  }
}

if (args.has("--issue-media")) {
  await refreshIssueMedia(nowIso, readJson(path.join(dataDir, "latest.json")), readJson(path.join(dataDir, "calendar.json")))
  console.log("[update] issue media refreshed")
}

if (!args.has("--images") && !args.has("--issue-media") && (doCalendar || doIssue || doLatest)) {
  const calendar = doCalendar ? await refreshCalendar(nowIso) : readJson(path.join(dataDir, "calendar.json"))
  if (doIssue) await refreshIssue(nowIso, calendar || { events: [], partial: true })
  const latest = doLatest ? await refreshLatest(nowIso) : readJson(path.join(dataDir, "latest.json"))
  const cal = readJson(path.join(dataDir, "calendar.json"))
  if (doLatest && latest?.stories?.length) {
    try { await refreshIssueMedia(nowIso, latest, cal) } catch (err) { console.error(`[update] issue media skipped: ${err.message}`) }
  }
  const index = readJson(path.join(issuesDir, "index.json"))
  const sourceErrors = [...(cal?.sources || []), ...(latest?.sources || [])].filter((s) => s && !s.ok).map((s) => ({ id: s.id, error: s.error }))
  for (const item of sourceErrors) console.error(`[fetch] kept previous data for ${item.id}: ${item.error}`)
  if (!cal?.events?.length || !latest?.stories?.length) {
    console.error("[fetch] refusing an empty snapshot")
    process.exitCode = 1
  }
  console.log(JSON.stringify({
    fetched_at: nowIso,
    events: cal?.events?.length || 0,
    latest: latest?.stories?.length || 0,
    partialCalendar: Boolean(cal?.partial),
    partialLatest: Boolean(latest?.partial),
    issue: index?.issues?.[0]?.id || null,
    sourceErrors,
  }, null, 2))
}
