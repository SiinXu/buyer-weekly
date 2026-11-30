const UA = "BuyerWeeklyBot/1.0 (+https://github.com/SiinXu/buyer-weekly; public editorial research)"

const lastHit = new Map()

export function userAgent() {
  return UA
}

function originOf(url) {
  return new URL(url).origin
}

async function pause(ms) {
  if (ms > 0) await new Promise((r) => setTimeout(r, ms))
}

export async function fetchText(url, { timeout = 22000 } = {}) {
  const host = originOf(url)
  const wait = 1100 - (Date.now() - (lastHit.get(host) || 0))
  await pause(wait)
  lastHit.set(host, Date.now())
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "user-agent": UA,
        accept: "text/html,application/xhtml+xml,application/xml,application/rss+xml,application/atom+xml,text/plain,*/*;q=0.8",
      },
    })
    const text = await res.text()
    return {
      ok: res.ok,
      status: res.status,
      url: res.url,
      text,
      contentType: res.headers.get("content-type") || "",
    }
  } finally {
    clearTimeout(timer)
  }
}
