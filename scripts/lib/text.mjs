export function decode(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<(?:[^>"']|"[^"]*"|'[^']*')*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&ndash;|&#8211;/g, "-")
    .replace(/&mdash;|&#8212;/g, "-")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&hellip;/g, "…")
    .replace(/\s+/g, " ")
    .trim()
}

export function stripTags(html) {
  return decode(String(html || "").replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " "))
}

const MONTHS = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
  jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
}

export function isoDate(year, month, day) {
  if (!year || !month || !day) return null
  const m = String(month).padStart(2, "0")
  const d = String(day).padStart(2, "0")
  const iso = `${year}-${m}-${d}`
  const dt = new Date(`${iso}T00:00:00Z`)
  if (Number.isNaN(dt.getTime())) return null
  if (dt.getUTCFullYear() !== Number(year) || dt.getUTCMonth() + 1 !== Number(month) || dt.getUTCDate() !== Number(day)) return null
  return iso
}

export function monthNumber(name) {
  return MONTHS[String(name || "").toLowerCase().replace(/\./g, "")] || null
}

export function parseEnglishDate(text) {
  const t = String(text || "").replace(/(\d+)(st|nd|rd|th)/gi, "$1")
  let m = t.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/)
  if (m) return isoDate(Number(m[3]), monthNumber(m[1]), Number(m[2]))
  m = t.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/)
  if (m) return isoDate(Number(m[3]), monthNumber(m[2]), Number(m[1]))
  return null
}

export function parseRange(text) {
  const raw = String(text || "").replace(/\u2013|\u2014/g, "-").replace(/\bto\b/gi, "-")
  const clean = raw.replace(/(\d+)(st|nd|rd|th)/gi, "$1")
  let m = clean.match(/(\d{1,2})\s+([A-Za-z]+)\s*-\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/)
  if (m) {
    const year = Number(m[5])
    const start = isoDate(year, monthNumber(m[2]), Number(m[1]))
    let endYear = year
    const sm = monthNumber(m[2])
    const em = monthNumber(m[4])
    if (sm && em && em < sm) endYear = year
    const end = isoDate(endYear, em, Number(m[3]))
    if (start && end) return { start, end }
  }
  m = clean.match(/([A-Za-z]+)\s+(\d{1,2})\s*-\s*([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/)
  if (m) {
    const year = Number(m[5])
    const start = isoDate(year, monthNumber(m[1]), Number(m[2]))
    const end = isoDate(year, monthNumber(m[3]), Number(m[4]))
    if (start && end) return { start, end }
  }
  m = clean.match(/(\d{1,2})\s*-\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/)
  if (m) {
    const month = monthNumber(m[3])
    const start = isoDate(Number(m[4]), month, Number(m[1]))
    const end = isoDate(Number(m[4]), month, Number(m[2]))
    if (start && end) return { start, end }
  }
  m = clean.match(/([A-Za-z]+)\s+(\d{1,2})\s*-\s*(\d{1,2}),?\s*(\d{4})/)
  if (m) {
    const month = monthNumber(m[1])
    const start = isoDate(Number(m[4]), month, Number(m[2]))
    const end = isoDate(Number(m[4]), month, Number(m[3]))
    if (start && end) return { start, end }
  }
  m = clean.match(/(\d{1,2})\s+([A-Za-z]+)\s*-\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/)
  if (m) {
    const year = Number(m[5])
    return {
      start: isoDate(year, monthNumber(m[2]), Number(m[1])),
      end: isoDate(year, monthNumber(m[4]), Number(m[3])),
    }
  }
  const one = parseEnglishDate(clean)
  if (one) return { start: one, end: one }
  return null
}

export function withinDays(iso, now, days) {
  if (!iso) return false
  const t = new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime()
  const n = new Date(`${now.slice(0, 10)}T00:00:00Z`).getTime()
  return n - t <= days * 86400000 && t <= n + 86400000
}

export function onOrAfter(iso, today) {
  return iso && iso >= today
}

export function slug(s) {
  return String(s || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80)
}

export function isoWeek(isoDay) {
  const [y, m, d] = isoDay.split("-").map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const day = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7)
  return { year: date.getUTCFullYear(), week }
}

export function cleanAuthor(value) {
  const text = String(value || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, " ")
    .replace(/[()<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  if (text.length < 2 || text.length > 80) return ""
  return text
}

export function rssItems(xml) {
  const chunks = String(xml || "").split(/<item\b/i).slice(1)
  return chunks.map((chunk) => {
    const body = chunk.split(/<\/item>/i)[0]
    const grab = (tag) => {
      const m = body.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"))
      return m ? decode(m[1]) : ""
    }
    const link = grab("link") || (body.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || ""
    const media = (body.match(/<media:content[^>]+url=["']([^"']+)["']/i) || body.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']image/i) || [])[1] || ""
    return {
      title: grab("title"),
      link: link.trim(),
      date: grab("pubDate") || grab("dc:date") || grab("published"),
      author: cleanAuthor(grab("dc:creator") || grab("creator") || grab("author")),
      image: media,
      description: grab("description") || grab("content:encoded"),
    }
  }).filter((it) => it.title && it.link)
}

export function normalizeImage(url, pageUrl = "") {
  let value = String(url || "").trim().replace(/&amp;/g, "&").replace(/&#0?38;/g, "&")
  if (!value) return ""
  if (value.startsWith("//")) value = `https:${value}`
  else if (value.startsWith("http://")) value = `https://${value.slice(7)}`
  else if (value.startsWith("/") && pageUrl) {
    try { value = new URL(value, pageUrl).href } catch { return "" }
  }
  if (!/^https:\/\//i.test(value)) return ""
  if (/pixel|spacer|1x1|blank\.gif|google-play|app-store|facebook\.com\/tr|doubleclick|\/analytics|badge/i.test(value)) return ""
  return value
}

export function imageIsMark(url) {
  return /logo|wordmark|\.svg(?:$|\?)/i.test(String(url || ""))
}

export function imageFromMarkup(html, pageUrl = "") {
  const text = String(html || "")
  const meta = (name) => {
    const a = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]+content=["']([^"']+)["']`, "i")
    const b = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${name}["']`, "i")
    return (text.match(a) || text.match(b) || [])[1] || ""
  }
  let url = meta("og:image:secure_url") || meta("og:image") || meta("twitter:image") || meta("twitter:image:src")
  if (!url) {
    const img = text.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i)
    url = img ? img[1] : ""
  }
  return normalizeImage(url, pageUrl)
}

export function atomEntries(xml) {
  const chunks = String(xml || "").split(/<entry\b/i).slice(1)
  return chunks.map((chunk) => {
    const body = chunk.split(/<\/entry>/i)[0]
    const title = decode((body.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "")
    const href = (body.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/i) || body.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || ""
    const published = decode((body.match(/<published[^>]*>([\s\S]*?)<\/published>/i) || [])[1] || "")
    const updated = decode((body.match(/<updated[^>]*>([\s\S]*?)<\/updated>/i) || [])[1] || "")
    const author = cleanAuthor((body.match(/<author[^>]*>[\s\S]*?<name>([\s\S]*?)<\/name>/i) || [])[1] || "")
    const summary = decode((body.match(/<summary[^>]*>([\s\S]*?)<\/summary>/i) || body.match(/<content[^>]*>([\s\S]*?)<\/content>/i) || [])[1] || "")
    return { title, link: href, date: published || updated, author, description: summary }
  }).filter((it) => it.title && it.link)
}

export function toIsoFromRfc(date) {
  if (!date) return null
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) {
    const day = String(date).slice(0, 10)
    return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null
  }
  return d.toISOString().slice(0, 10)
}

// Summary text taken only from the source page itself: its meta description and
// its first paragraphs. Deterministic trimming, no model involved.
function metaContent(text, name) {
  const a = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i")
  const b = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, "i")
  return decode((text.match(a) || text.match(b) || [])[1] || "")
}

const BOILER = /affiliate|commission|cookie|subscribe|newsletter|sign up|log in|javascript|all rights reserved|privacy policy|terms of use|click here|advertis|copyright|©/i

export function splitSentences(text) {
  const clean = String(text || "").replace(/\s+/g, " ").replace(/\s*\[(?:…|\.\.\.)\]\s*$/, "").trim()
  if (!clean) return []
  const parts = clean.match(/[^.!?。！？]+(?:[.!?。！？]+["'”’)]*|$)/g) || [clean]
  const out = []
  for (const raw of parts) {
    const s = raw.trim()
    if (!s) continue
    // Re-join splits on abbreviations like "Mr." "St." "U.S." or a lone initial.
    if (out.length && /(?:\b(?:Mr|Mrs|Ms|Dr|St|Inc|Co|Jr|Sr|vs|No)\.|\b[A-Z]\.)$/.test(out[out.length - 1])) {
      out[out.length - 1] = `${out[out.length - 1]} ${s}`
      continue
    }
    out.push(s)
  }
  return out
}

const NOISE = /appeared first on|continue reading|read more|read the full|click to|share this/i

export function trimSentences(text, max = 3, maxChars = 420) {
  const list = splitSentences(decode(decode(text))).filter((s) => !NOISE.test(s) && /[\p{L}]{2}/u.test(s))
  let out = ""
  for (const raw of list.slice(0, max)) {
    const s = raw.replace(/\s+([’',.;:!?)])/g, "$1")
    const next = out ? `${out} ${s}` : s
    if (next.length > maxChars && out) break
    out = next
  }
  if (out.length > maxChars) out = `${out.slice(0, maxChars - 1).replace(/\s+\S*$/, "")}…`
  return out
}

export function excerptFromMarkup(html) {
  const text = String(html || "")
  const metaText = metaContent(text, "og:description") || metaContent(text, "description") || metaContent(text, "twitter:description")
  const scope = (text.match(/<article\b[\s\S]*?<\/article>/i) || text.match(/<main\b[\s\S]*?<\/main>/i) || [text])[0]
  const paras = []
  for (const m of scope.matchAll(/<p\b(?:[^>"']|"[^"]*"|'[^']*')*>([\s\S]*?)<\/p>/gi)) {
    const p = decode(m[1])
    if (p.length < 60 || BOILER.test(p)) continue
    paras.push(p)
    if (paras.length >= 3) break
  }
  const pieces = []
  const seen = new Set()
  for (const piece of [metaText, ...paras]) {
    const key = piece.slice(0, 60).toLowerCase()
    if (!piece || BOILER.test(piece) && piece.length < 120 || seen.has(key)) continue
    if (pieces.some((p) => p.includes(piece.slice(0, 60)) || piece.includes(p.slice(0, 60)))) continue
    seen.add(key)
    pieces.push(/[.!?。！？…"”’)]$/.test(piece) ? piece : `${piece}.`)
  }
  return trimSentences(pieces.join(" "), 5, 760)
}
