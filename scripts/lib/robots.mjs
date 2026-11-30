import { fetchText } from "./http.mjs"

const cache = new Map()

function parseRobots(text) {
  const lines = text.replace(/\r/g, "").split("\n")
  const groups = []
  let current = null
  const star = (ua) => ua.trim().toLowerCase() === "*"
  for (const raw of lines) {
    const line = raw.split("#")[0].trim()
    if (!line) continue
    const idx = line.indexOf(":")
    if (idx < 0) continue
    const key = line.slice(0, idx).trim().toLowerCase()
    const value = line.slice(idx + 1).trim()
    if (key === "user-agent") {
      if (!current || current.rules.length) {
        current = { agents: [], rules: [] }
        groups.push(current)
      }
      current.agents.push(value.toLowerCase())
    } else if ((key === "allow" || key === "disallow") && current) {
      current.rules.push({ allow: key === "allow", path: value })
    }
  }
  const starGroup = groups.find((g) => g.agents.some(star))
  return starGroup ? starGroup.rules : []
}

function matches(rulePath, pathname) {
  if (!rulePath) return false
  const escaped = rulePath
    .replace(/[.+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\*/g, ".*")
  const end = rulePath.endsWith("$") ? "" : ""
  const source = "^" + escaped.replace(/\\\$$/, "") + (rulePath.endsWith("$") ? "$" : "")
  try {
    return new RegExp(source).test(pathname)
  } catch {
    return pathname.startsWith(rulePath.replace(/\*.*$/, ""))
  }
}

export async function isAllowed(url) {
  const u = new URL(url)
  const robotsUrl = `${u.origin}/robots.txt`
  if (!cache.has(u.origin)) {
    try {
      const res = await fetchText(robotsUrl, { timeout: 12000 })
      if (!res.ok) cache.set(u.origin, [])
      else cache.set(u.origin, parseRobots(res.text))
    } catch {
      cache.set(u.origin, null)
    }
  }
  const rules = cache.get(u.origin)
  if (rules == null) return { allowed: false, reason: "robots.txt could not be read" }
  const path = `${u.pathname}${u.search}`
  let winner = null
  for (const rule of rules) {
    if (!rule.path) continue
    if (!matches(rule.path, path) && !matches(rule.path, u.pathname)) continue
    const spec = rule.path.length
    if (!winner || spec > winner.spec || (spec === winner.spec && rule.allow && !winner.allow)) {
      winner = { allow: rule.allow, spec }
    }
  }
  if (winner && !winner.allow) return { allowed: false, reason: "disallowed by robots.txt" }
  return { allowed: true, reason: "" }
}
