// Image helpers for the update pipeline: ask the publisher's CDN for the large
// original instead of a 150px or 1000px rendition, and read the pixel size from
// the first bytes of the file. No image is stored in the repo.
import { userAgent } from "./http.mjs"

const SIZE_PARAMS = new Set(["resize", "w", "h", "width", "height", "fit", "quality", "strip", "zoom", "ssl"])

export function largerImageUrl(url) {
  let u
  try { u = new URL(String(url || "")) } catch { return String(url || "") }
  if (/\.svg$/i.test(u.pathname)) return u.href
  const wordpress = /\/wp-content\/uploads\//.test(u.pathname)
  if (wordpress) {
    // WordPress renditions end in -150x150.jpg, -300x200.png ...
    u.pathname = u.pathname.replace(/-\d{2,4}x\d{2,4}(\.(?:jpe?g|png|webp|gif))$/i, "$1")
    // Photon / WP VIP: keep a pixel crop region, drop resize, w, h and crop=1.
    for (const key of [...u.searchParams.keys()]) {
      if (SIZE_PARAMS.has(key)) u.searchParams.delete(key)
      if (key === "crop" && !/px/.test(u.searchParams.get("crop") || "")) u.searchParams.delete("crop")
    }
  }
  // Shopify: _600x.jpg / _600x400.jpg renditions.
  if (/\/cdn\/shop\/|cdn\.shopify\.com/.test(u.href)) {
    u.pathname = u.pathname.replace(/_\d{2,4}x\d{0,4}(\.(?:jpe?g|png|webp))$/i, "$1")
    u.searchParams.delete("width")
  }
  return u.href.replace(/%2C/g, ",").replace(/\?$/, "")
}

// Width and height from PNG, GIF, JPEG or WebP header bytes.
export function imageSize(buf) {
  const b = Buffer.from(buf)
  if (b.length < 24) return null
  if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }
  if (b.toString("ascii", 0, 3) === "GIF") return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) }
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const kind = b.toString("ascii", 12, 16)
    if (kind === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) }
    if (kind === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff }
    if (kind === "VP8L") {
      const bits = b.readUInt32LE(21)
      return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >> 14) & 0x3fff) }
    }
    return null
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue }
      const marker = b[i + 1]
      if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue }
      const len = b.readUInt16BE(i + 2)
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) }
      i += 2 + len
    }
    return null
  }
  const text = b.toString("utf8", 0, Math.min(b.length, 4000))
  if (/<svg\b/i.test(text)) {
    const vb = text.match(/viewBox=["'][\d.\-]+[\s,]+[\d.\-]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i)
    if (vb) return { w: Math.round(Number(vb[1])), h: Math.round(Number(vb[2])), svg: true }
    return { w: 0, h: 0, svg: true }
  }
  return null
}

// Read at most 256 KB of an image and return its pixel size, or null.
export async function probeImage(url, { timeout = 12000 } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeout)
  try {
    const res = await fetch(url, { redirect: "follow", signal: ctrl.signal, headers: { "user-agent": userAgent(), accept: "image/*,*/*;q=0.5", range: "bytes=0-262143" } })
    if (!res.ok || !res.body) return null
    if (/text\/html/i.test(res.headers.get("content-type") || "")) return null
    const chunks = []
    let size = 0
    let found = null
    const reader = res.body.getReader()
    while (size < 262144) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(value)
      size += value.length
      found = imageSize(Buffer.concat(chunks))
      if (found && (found.w || found.svg)) break
    }
    try { await reader.cancel() } catch {}
    return found || imageSize(Buffer.concat(chunks))
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

// Swap in the larger original when it loads, and record imageW / imageH.
// Reuses last hour's numbers when the URL did not change.
export async function sizeImage(item, old) {
  if (!item?.imageUrl) { delete item.imageW; delete item.imageH; return item }
  if (old && old.imageW && (old.imageUrl === item.imageUrl || old.imageSrcUrl === item.imageUrl)) {
    item.imageSrcUrl = old.imageSrcUrl || item.imageUrl
    item.imageUrl = old.imageUrl
    item.imageW = old.imageW
    item.imageH = old.imageH
    return item
  }
  const original = item.imageSrcUrl || item.imageUrl
  const big = largerImageUrl(original)
  const tries = big !== original ? [big, original] : [original]
  for (const url of tries) {
    const size = await probeImage(url)
    if (size && (size.w > 0 || size.svg)) {
      item.imageSrcUrl = original
      item.imageUrl = url
      if (size.w) { item.imageW = size.w; item.imageH = size.h } else { delete item.imageW; delete item.imageH }
      return item
    }
  }
  return item
}
