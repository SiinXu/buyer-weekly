import { trimSentences, atomEntries, isoDate, normalizeImage, onOrAfter, parseRange, rssItems, slug, stripTags, toIsoFromRfc, withinDays } from "./text.mjs"

const DROP = /\b(red carpet|parade|streaming online|movie|celebrity|gown to|boots to|christmas tour|thanksgiving)\b/i
const KEEP = /\b(collection|collaborat|runway|lookbook|debut|fashion week|trade show|tradeshow|showroom|buyer|buying appointment|fair\b|presentation|pre-fall|couture)\b/i

function eventBase(partial) {
  return {
    season: partial.season || "",
    venue: partial.venue || "",
    cityKey: partial.cityKey || "",
    kind: partial.kind,
    name: partial.name.replace(/\s+/g, " ").trim(),
    start: partial.start,
    end: partial.end,
    url: partial.url,
    sourceId: partial.sourceId,
    sourceName: partial.sourceName,
    sourceUrl: partial.sourceUrl,
  }
}

function keepFuture(events, today) {
  return events.filter((e) => e.start && e.end && e.name && e.url && onOrAfter(e.end, today))
}

export function parsePitti(html, today, meta) {
  const events = []
  const re = /<a href="(https?:\/\/[^"]+)"[\s\S]*?<div class="eyelet">([^<]+)<\/div>[\s\S]*?<div>\s*([^<]+)<\/div>[\s\S]*?<span class="subtitle-link">([^<]*)<\/span>/gi
  let m
  while ((m = re.exec(html))) {
    const name = stripTags(m[2])
    if (!/uomo|bimbo|filati/i.test(name)) continue
    const range = parseRange(m[3])
    if (!range?.start) continue
    events.push(eventBase({
      ...meta,
      name,
      start: range.start,
      end: range.end,
      url: m[1],
      cityKey: "florence",
      venue: stripTags(m[4]).replace(/,?\s*Firenze/i, "").replace(/^,\s*/, "").trim(),
      kind: "fair",
    }))
  }
  return keepFuture(events, today).map((e) => ({ ...e, id: `${meta.sourceId}-${slug(e.name)}-${e.start}` }))
}

export function parsePremiereVision(html, today, meta) {
  const text = stripTags(html)
  const m = text.match(/(\d{1,2})\s*-\s*(\d{1,2})\s+January\s+(20\d{2})/i) || text.match(/(\d{1,2})\s*-\s*(\d{1,2})\s+([A-Za-z]+)\s+(20\d{2})/)
  if (!m) return []
  const range = parseRange(`${m[1]} - ${m[2]} ${m[3] && isNaN(m[3]) ? m[3] : "January"} ${m[4] || m[3]}`)
  if (!range?.start) return []
  const halls = /HALLS\s+5\s*&\s*6/i.test(text) ? "Halls 5 & 6" : ""
  const events = keepFuture([eventBase({
    ...meta,
    name: "Première Vision Paris",
    start: range.start,
    end: range.end,
    url: meta.sourceUrl,
    cityKey: "paris",
    venue: halls,
    kind: "fair",
    season: "",
  })], today)
  return events.map((e) => ({ ...e, id: `${meta.sourceId}-${e.start}` }))
}

export function parseFhcm(html, today, meta) {
  const text = stripTags(html).replace(/\u00a0/g, " ")
  const events = []
  const re = /((?:Menswear|Womenswear|Haute Couture)\s+[A-Za-z/ -]+?\d{4}(?:\s*-\s*\d{4})?)\s+from\s+\w+,\s+([A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?)\s+to\s+\w+,\s+([A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?)\s+(\d{4})/gi
  let m
  while ((m = re.exec(text))) {
    const name = m[1].replace(/\s+/g, " ").trim()
    const range = parseRange(`${m[2]} - ${m[3]} ${m[4]}`)
    if (!range?.start) continue
    const section = text.slice(Math.max(0, m.index - 420), m.index)
    const cityKey = /Paris Fashion Week/i.test(section) || /Paris Fashion Week/i.test(name) ? "paris" : (/Paris/i.test(section) ? "paris" : "")
    const kind = "fashion_week"
    const fullName = cityKey === "paris" && !/paris|couture/i.test(name) ? `Paris Fashion Week ${name}` : name
    events.push(eventBase({
      ...meta,
      name: fullName.replace(/\s+/g, " "),
      start: range.start,
      end: range.end,
      url: meta.sourceUrl,
      cityKey,
      kind,
      season: name,
    }))
  }
  const seen = new Set()
  return keepFuture(events, today).filter((e) => {
    const id = `${slug(e.name)}-${e.start}`
    if (seen.has(id)) return false
    seen.add(id)
    e.id = `${meta.sourceId}-${id}`
    return true
  })
}

export function parseCamera(html, today, meta) {
  const blocks = [
    { id: "modal-dates-mmd", name: "Milan Fashion Week", cityKey: "milan", url: "https://www.cameramoda.it/en/milano-moda-donna/" },
    { id: "modal-dates-mmu", name: "Milan Fashion Week Men's", cityKey: "milan", url: "https://www.cameramoda.it/en/milano-moda-uomo/" },
  ]
  const events = []
  for (const block of blocks) {
    const start = html.indexOf(`id="${block.id}"`)
    if (start < 0) continue
    const slice = html.slice(start, start + 6000)
    const nextIdx = slice.search(/NEXT EDITIONS/i)
    const prevIdx = slice.search(/PREVIOUS EDITIONS/i)
    const nextHtml = slice.slice(nextIdx >= 0 ? nextIdx : 0, prevIdx > 0 ? prevIdx : undefined)
    const text = stripTags(nextHtml)
    const re = /([A-Za-z/]+\s+\d{4}(?:\/\d{4})?)\s+(\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]+\s*[–-]\s*\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]+\s+\d{4}|\d{1,2}(?:st|nd|rd|th)?\s*[–-]\s*\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]+\s+\d{4})/gi
    let m
    while ((m = re.exec(text))) {
      const range = parseRange(m[2])
      if (!range?.start) continue
      events.push(eventBase({
        ...meta,
        name: `${block.name} ${m[1].replace(/\s+/g, " ").trim()}`,
        start: range.start,
        end: range.end,
        url: block.url,
        cityKey: block.cityKey,
        kind: "fashion_week",
        season: m[1].replace(/\s+/g, " ").trim(),
      }))
    }
  }
  return keepFuture(events, today).map((e) => ({ ...e, id: `${meta.sourceId}-${slug(e.name)}-${e.start}` }))
}

export function parseTranoi(html, today, meta) {
  const events = []
  const re = /<h4 class="title">([^<]+)<\/h4>\s*<div class="desc[^"]*">([\s\S]*?)<\/div>/gi
  let m
  while ((m = re.exec(html))) {
    const name = stripTags(m[1])
    if (!/trano/i.test(name)) continue
    const desc = stripTags(m[2])
    const range = parseRange(desc)
    if (!range?.start) continue
    const cityKey = /tokyo/i.test(name) ? "tokyo" : /paris/i.test(name) ? "paris" : ""
    const season = (desc.match(/(Fall\/Winter|Spring\/Summer)\s+[\d-]+/i) || [])[0] || ""
    events.push(eventBase({
      ...meta,
      name: name.replace(/\s+/g, " "),
      start: range.start,
      end: range.end,
      url: meta.sourceUrl,
      cityKey,
      kind: "showroom",
      season,
    }))
  }
  const seen = new Set()
  return keepFuture(events, today).filter((e) => {
    const id = `${slug(e.name)}-${e.start}`
    if (seen.has(id)) return false
    seen.add(id)
    e.id = `${meta.sourceId}-${id}`
    return true
  })
}

export function parseLineapelle(html, today, meta) {
  const events = []
  const at = html.search(/SAVE THE DATE/i)
  const scope = at >= 0 ? html.slice(at, at + 6000) : ""
  const re = /<time class="date" datetime="([^"]+)"[^>]*>[\s\S]*?<\/time>[\s\S]*?<a href="([^"]+)"[^>]*>\s*([^<]+)\s*<\/a>/gi
  let m
  while ((m = re.exec(scope))) {
    const name = stripTags(m[3])
    if (!/lineapelle/i.test(name)) continue
    const parts = m[1].split("/")
    const start = parts[0]
    const end = parts[1] || parts[0]
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) continue
    let cityKey = ""
    if (/london/i.test(name)) cityKey = "london"
    else if (/new york/i.test(name)) cityKey = "new-york"
    const href = m[2].startsWith("http") ? m[2] : new URL(m[2], meta.sourceUrl).href
    events.push(eventBase({
      ...meta,
      name,
      start,
      end,
      url: href,
      cityKey,
      kind: "fair",
    }))
  }
  return keepFuture(events, today).map((e) => ({ ...e, id: `${meta.sourceId}-${slug(e.name)}-${e.start}` }))
}

export function parseWsn(html, today, meta) {
  const start = html.indexOf('id="carousel-event-container"')
  if (start < 0) return []
  const end = html.indexOf("</ul>", start)
  const block = html.slice(start, end > start ? end : start + 20000)
  const events = []
  for (const li of block.split("<li>").slice(1)) {
    const dateText = stripTags((li.match(/<p>\s*([^<]*\d{4}[^<]*)<\/p>/i) || [])[1] || "")
    const name = stripTags((li.match(/<h3>([\s\S]*?)<\/h3>/i) || [])[1] || "")
    const loc = stripTags((li.match(/Location<\/span>\s*<p>([\s\S]*?)<\/p>/i) || [])[1] || "")
    const range = parseRange(dateText.replace(/,/g, ""))
    if (!name || !range?.start) continue
    const href = (li.match(/href="(https:\/\/wsn-events\.com\/en\/events\/[^"]+)"/i) || [])[1]
      || (li.match(/href="(https:\/\/wsn-events\.com\/en\/[^"]+)"/i) || [])[1]
      || meta.sourceUrl
    const cityKey = /paris/i.test(loc) ? "paris" : ""
    const venue = loc.replace(/,?\s*Paris/i, "").replace(/\s+/g, " ").trim()
    events.push(eventBase({
      ...meta,
      name,
      start: range.start,
      end: range.end,
      url: href,
      cityKey,
      venue,
      kind: "fair",
    }))
  }
  const seen = new Set()
  return keepFuture(events, today).filter((e) => {
    const id = `${slug(e.name)}-${e.start}`
    if (seen.has(id)) return false
    seen.add(id)
    e.id = `${meta.sourceId}-${id}`
    return true
  })
}

export function parseCfda(html, today, meta) {
  const text = stripTags(html)
  const m = text.match(/close on [A-Za-z]+,\s+([A-Za-z]+\s+\d{1,2},\s+\d{4})/i)
  if (!m) return []
  const day = parseRange(m[1])
  if (!day?.start) return []
  const season = (text.match(/February\s+\d{4}/) || [])[0] || ""
  const events = keepFuture([eventBase({
    ...meta,
    name: season ? `Official NYFW schedule applications, ${season}` : "Official NYFW schedule applications",
    start: day.start,
    end: day.end,
    url: meta.sourceUrl,
    cityKey: "new-york",
    kind: "deadline",
    season,
  })], today)
  return events.map((e) => ({ ...e, id: `${meta.sourceId}-${e.start}` }))
}

function niceSlug(slugText) {
  return slugText.split("-").filter(Boolean).map((part) => {
    const low = part.toLowerCase()
    if (low === "mcqueen") return "McQueen"
    if (low === "rh") return "Rh+"
    return part.charAt(0).toUpperCase() + part.slice(1)
  }).join(" ")
}

function leadingWho(title) {
  const stop = /^(links|with|for|latest|collaborates|unveils|debuts|launches|opens|and)$/i
  const words = []
  for (const word of title.split(/\s+/)) {
    const bare = word.replace(/[^A-Za-z+]/g, "")
    if (stop.test(bare)) break
    if (!/^[A-Z0-9(“"]/.test(word)) break
    words.push(word.replace(/[“”"]/g, ""))
    if (words.length === 3) break
  }
  return words.join(" ")
}

function classifyStory(item, sourceName) {
  const title = item.title.replace(/\s+/g, " ").trim()
  const url = item.link || ""
  if (!title || DROP.test(title)) return null
  const low = title.toLowerCase()
  const runway = url.match(/\/runway\/[^/]+\/[^/]+\/([^/]+)\//i)
  if (runway) {
    return { who: niceSlug(runway[1]), partner: "", topicKey: "new-collection", kind: "collection" }
  }
  if (/saman amel/.test(low)) {
    return { who: "Saman Amel", partner: "", topicKey: "alpine-collection", kind: "collection" }
  }
  if (/simone rocha/.test(low)) {
    return { who: "Simone Rocha", partner: "(RED)", topicKey: "holiday-collection", kind: "collection" }
  }
  if (/blumarine/.test(low) && /david koma/.test(low)) {
    return { who: "Blumarine", partner: "David Koma", topicKey: "collaboration-ended", kind: "collaboration" }
  }
  if (/ssstein/.test(low) && /fritz hansen/.test(low)) {
    return { who: "ssstein", partner: "Fritz Hansen", topicKey: "collaboration", kind: "collaboration" }
  }
  if (/open-?knit|knitwear/.test(low)) {
    return { who: sourceName, partner: "", topicKey: "knit-pre-fall", kind: "report" }
  }
  if (!KEEP.test(title) && !/[×]/.test(title)) return null
  if (/\b(showroom|trade show|tradeshow|fashion week|buyer)\b/i.test(title)) {
    const who = leadingWho(title) || sourceName
    return { who, partner: "", topicKey: "linked-note", kind: "report" }
  }
  const who = leadingWho(title)
  if (!who || /^(The|How|From|Meet|All|This|New|Cult)$/i.test(who)) return null
  let partner = ""
  const withPartner = title.match(/\bwith\s+([A-Z][\w+.-]*)/i)
  if (withPartner && who.split(/\s+/).length <= 2) partner = withPartner[1]
  const kind = /collaborat/i.test(title) ? "collaboration" : "collection"
  return {
    who,
    partner,
    topicKey: partner ? "collaboration" : (kind === "collaboration" ? "collaboration" : "new-collection"),
    kind: partner ? "collaboration" : kind,
  }
}

export function storiesFromFeed(items, { sourceId, sourceName, sourceUrl, fetchedAt, today, windowDays = 16 }) {
  const stories = []
  for (const item of items) {
    const publishedAt = toIsoFromRfc(item.date)
    if (!withinDays(publishedAt, today, windowDays)) continue
    let url = item.link.trim()
    try { url = new URL(url).href } catch { continue }
    url = url.split("?")[0]
    const classified = classifyStory(item, sourceName)
    if (!classified) continue
    stories.push({
      id: `${sourceId}-${slug(url).slice(-48)}`,
      url,
      sourceId,
      sourceName,
      sourceUrl,
      publishedAt,
      fetchedAt,
      author: item.author || "",
      excerpt: trimSentences(item.description || "", 5, 760),
      imageUrl: normalizeImage(item.image),
      imageCredit: normalizeImage(item.image) ? sourceName : "",
      imageCreditUrl: normalizeImage(item.image) ? url : "",
      ...classified,
    })
  }
  return stories
}

export function parseRss(xml, ctx) {
  return storiesFromFeed(rssItems(xml), ctx)
}

export function parseAtom(xml, ctx) {
  return storiesFromFeed(atomEntries(xml), ctx)
}

export function parseFashionUnitedSitemap(xml, ctx) {
  const blocks = String(xml).split(/<url\b/i).slice(1)
  const items = blocks.map((block) => {
    const loc = (block.match(/<loc>([\s\S]*?)<\/loc>/i) || [])[1] || ""
    const title = (block.match(/<news:title>([\s\S]*?)<\/news:title>/i) || [])[1] || ""
    const date = (block.match(/<news:publication_date>([\s\S]*?)<\/news:publication_date>/i) || [])[1] || ""
    return { title: stripTags(title), link: stripTags(loc), date: stripTags(date) }
  })
  return storiesFromFeed(items, ctx)
}

export function horizonEnd(today, days = 370) {
  const dt = new Date(`${today}T00:00:00Z`)
  dt.setUTCDate(dt.getUTCDate() + days)
  return dt.toISOString().slice(0, 10)
}

export function limitHorizon(events, today, days = 370) {
  const end = horizonEnd(today, days)
  return events.filter((e) => e.start <= end)
}

export { isoDate }
