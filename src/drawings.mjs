const stroke = `fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"`

export function heroDrawing() {
  return `<svg class="ornament-hero" viewBox="0 0 420 520" aria-hidden="true">
    <path ${stroke} d="M210 36c18 28 16 48-2 62 14-6 28 2 34 16 22 8 40 28 36 52-18 6-28 2-34 14 8 36-6 70-28 92"/>
    <path ${stroke} d="M168 118c22-30 52-36 78-18"/>
    <path ${stroke} d="M146 168c8 18 28 28 64 24 30-4 48 8 58 28"/>
    <path ${stroke} d="M132 214c18 8 40 6 70 14 36 10 58 8 86 28l22 70-28 16-18-48-24 86h-28l-10-64-16 64h-30l18-92-26 18c-16-22-8-48-4-70"/>
    <path ${stroke} d="M154 250c22 18 48 20 78 8"/>
    <path ${stroke} d="M168 292c16 10 40 12 62 2"/>
    <path ${stroke} d="M40 86h78v96H40z"/>
    <path ${stroke} d="M52 104h54M52 122h54M52 140h36"/>
    <path ${stroke} d="M308 70h86v64h-86z"/>
    <path ${stroke} d="M320 86c18 8 28 8 46 0M320 104c16 10 30 10 46 0M322 118h48"/>
    <path ${stroke} d="M300 360c28-8 48 6 52 28 18 4 28 16 24 32-20 6-36 0-44 12 6 16-8 30-24 34"/>
    <path ${stroke} d="M318 392h28M326 406h18"/>
    <path ${stroke} d="M36 430c40-18 70-8 92 10 18 16 18 28 4 40"/>
    <path ${stroke} d="M48 448c22-6 40 0 52 12"/>
    <circle ${stroke} cx="78" cy="470" r="10"/>
  </svg>`
}

export function vignette(name) {
  const paths = {
    news: `<path ${stroke} d="M8 28V8h20l8 8v20H8z"/><path ${stroke} d="M28 8v8h8M14 20h16M14 26h10"/>`,
    calendar: `<rect ${stroke} x="6" y="8" width="28" height="24" rx="1"/><path ${stroke} d="M6 16h28M14 6v6M26 6v6M12 22h4M20 22h4M12 27h4"/>`,
    archive: `<path ${stroke} d="M8 12h24v20H8z"/><path ${stroke} d="M8 12l6-6h12l6 6M16 20h8"/>`,
    about: `<circle ${stroke} cx="20" cy="16" r="8"/><path ${stroke} d="M8 34c2-8 8-12 12-12s10 4 12 12"/>`,
  }
  return `<svg class="vignette" viewBox="0 0 40 40" aria-hidden="true">${paths[name] || paths.news}</svg>`
}

export function categoryIcon(kind) {
  const paths = {
    collaboration: `<path ${stroke} d="M8 28c6-10 8-14 12-14s6 4 12 14"/><path ${stroke} d="M28 28c-6-10-8-14-12-14"/><circle ${stroke} cx="14" cy="12" r="3"/><circle ${stroke} cx="26" cy="12" r="3"/>`,
    collection: `<path ${stroke} d="M8 14h24v16H8z"/><path ${stroke} d="M8 14l6-6h12l6 6M20 14v16"/>`,
    fair: `<path ${stroke} d="M6 30V16l14-8 14 8v14"/><path ${stroke} d="M16 30v-8h8v8"/>`,
    fashion_week: `<path ${stroke} d="M20 6v6M12 14h16l-2 16H14z"/><path ${stroke} d="M14 30c2 4 10 4 12 0"/>`,
    showroom: `<path ${stroke} d="M8 28V14h24v14"/><path ${stroke} d="M8 18h24M16 18v10M14 28h12"/>`,
    deadline: `<circle ${stroke} cx="20" cy="20" r="12"/><path ${stroke} d="M20 12v8l5 3"/>`,
    report: `<path ${stroke} d="M12 8h12l6 6v18H12z"/><path ${stroke} d="M24 8v6h6M16 20h8M16 26h6"/>`,
  }
  return `<svg class="cat-icon" viewBox="0 0 40 40" aria-hidden="true">${paths[kind] || paths.report}</svg>`
}

export function marginRule() {
  return `<svg class="margin-rule" viewBox="0 0 120 12" aria-hidden="true"><path ${stroke} d="M0 6h46M74 6h46"/><path ${stroke} d="M60 1l5 5-5 5-5-5z"/></svg>`
}

const wash = `fill="currentColor" opacity="0.14" stroke="none"`
const line = `fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"`

const covers = {
  fashion_week: `
    <path ${wash} d="M48 214 L168 62 L292 214 Z"/>
    <path ${line} d="M36 214h288M58 214 L168 48 L278 214"/>
    <path ${line} d="M168 36c10 0 16 8 16 16s-6 16-16 16-16-8-16-16 6-16 16-16z"/>
    <path ${line} d="M154 66c8-16 22-16 28 0"/>
    <path ${line} d="M132 92c18-16 54-16 72 0l14 78-28 8-8-36h-28l-8 36-28-8z"/>
    <path ${line} d="M154 108l14 28 14-28"/>
    <path ${line} d="M132 96 L108 142M204 96l28 38"/>
    <path ${line} d="M150 178l-22 48M186 178l26 48"/>
    <path ${line} d="M248 78c6 0 10 5 10 10s-4 10-10 10-10-5-10-10 4-10 10-10z"/>
    <path ${line} d="M232 104c10-8 28-8 36 0l6 36-16 4-4-16h-12l-4 16-14-4z"/>
    <path ${line} d="M86 168h28M250 168h24"/>`,
  fair: `
    <path ${wash} d="M28 206 V118 Q180 28 332 118 V206 Z"/>
    <path ${line} d="M28 206 V122 Q180 36 332 122 V206"/>
    <path ${line} d="M28 206h304M78 206 V128 M180 206 V96 M282 206 V128"/>
    <path ${line} d="M44 168h48v38H44zM112 156h52v50h-52zM204 156h52v50h-52zM272 168h44v38h-44z"/>
    <path ${line} d="M52 168v-16h32v16M120 156v-18h36v18M212 156v-18h36v18M280 168v-16h28v16"/>
    <path ${line} d="M156 108h48M164 118h32"/>
    <circle ${line} cx="96" cy="188" r="6"/><path ${line} d="M90 206c1-10 4-14 6-14s5 4 6 14"/>
    <circle ${line} cx="250" cy="186" r="6"/><path ${line} d="M244 206c1-12 4-16 6-16s5 4 6 16"/>`,
  collection: `
    <path ${wash} d="M40 78c28-24 70-24 96 0 18 16 18 36 0 48-30 22-78 18-96-8-10-14-10-28 0-40z"/>
    <path ${line} d="M36 86c30-28 78-28 108 2 20 18 18 40-2 52"/>
    <path ${line} d="M48 96c22-16 54-16 76 2M58 108c16-8 40-8 56 4"/>
    <path ${line} d="M118 112c28 8 70 6 112-8 36-12 70-8 96 10"/>
    <path ${line} d="M132 132c34 16 78 18 124 4 28-8 58-6 84 8"/>
    <path ${line} d="M146 154c30 18 74 22 120 8 32-10 60-6 86 10"/>
    <path ${line} d="M168 176c24 14 60 16 96 4"/>
    <path ${line} d="M292 92c16 6 22 20 14 32-6 8-4 16 4 24"/>
    <path ${line} d="M248 70l8 16M262 64l6 18"/>`,
  collaboration: `
    <path ${wash} d="M78 196c8-52 28-78 52-78 10 0 18 6 28 18 10-12 18-18 28-18 24 0 44 26 52 78"/>
    <path ${line} d="M118 70c8 0 14 7 14 14s-6 14-14 14-14-7-14-14 6-14 14-14z"/>
    <path ${line} d="M242 70c8 0 14 7 14 14s-6 14-14 14-14-7-14-14 6-14 14-14z"/>
    <path ${line} d="M104 96c8-14 22-16 28-2M228 96c8-14 22-16 28-2"/>
    <path ${line} d="M86 112c16-18 48-20 64-4l10 16"/>
    <path ${line} d="M274 112c-16-18-48-20-64-4l-10 16"/>
    <path ${line} d="M86 116l-16 52 26 6 10-28h16l-6 48h22l8-62"/>
    <path ${line} d="M274 116l16 52-26 6-10-28h-16l6 48h-22l-8-62"/>
    <path ${line} d="M156 150c12 10 36 10 48 0"/>
    <path ${line} d="M96 196l-8 28M140 196l-6 28M220 196l6 28M264 196l8 28"/>`,
  showroom: `
    <path ${wash} d="M40 70h280v18H40z"/>
    <path ${line} d="M36 78h288M48 62v24M312 62v24"/>
    <path ${line} d="M78 96c-8 8-10 18-6 28 8 4 16 2 20-6"/>
    <path ${line} d="M92 100c6 20 4 48-2 78 16 6 28 6 40 0 4-28 2-56-4-76-10 4-22 6-34-2z"/>
    <path ${line} d="M168 96c-6 10-8 20-4 30"/>
    <path ${line} d="M178 102c8 24 6 52-2 80 18 8 32 6 46-2 6-30 2-58-6-78-12 6-26 8-38 0z"/>
    <path ${line} d="M258 98c-8 8-10 16-4 26"/>
    <path ${line} d="M268 104c6 18 4 46-4 72 14 6 26 4 36-2 4-26 2-50-4-70-8 4-18 6-28 0z"/>
    <path ${line} d="M40 214h280"/>`,
  deadline: `
    <path ${wash} d="M58 40h168v168H58z"/>
    <path ${line} d="M58 40h168v168H58z"/>
    <path ${line} d="M58 78h168M86 28v24M198 28v24"/>
    <path ${line} d="M82 104h28M130 104h28M178 104h24M82 136h28M130 136h28M178 136h24M82 168h28M130 168h20"/>
    <path ${line} d="M214 126c28-6 52 8 58 32 16 2 28 14 26 30-18 8-34 2-42 14 4 16-10 32-28 36"/>
    <path ${line} d="M236 164h36M248 180h22"/>
    <path ${line} d="M248 118l46-22"/>`,
  report: `
    <path ${wash} d="M36 48h132v156H36z"/>
    <path ${line} d="M40 44h128v160H40zM180 44h140v160H180z"/>
    <path ${line} d="M168 36c6 40 6 132 0 176"/>
    <path ${line} d="M96 78c8 0 12 6 12 12s-4 12-12 12-12-6-12-12 4-12 12-12z"/>
    <path ${line} d="M78 112c8-10 28-10 36 0l8 28-14 4-4-12h-16l-4 12-14-4z"/>
    <path ${line} d="M204 72h88M204 92h72M204 112h80M204 148h88M204 168h60"/>
    <path ${line} d="M56 168h96"/>`,
}

export function coverSketch(kind) {
  const body = covers[kind] || covers.report
  return `<svg class="cover-sketch" viewBox="0 0 360 250" aria-hidden="true">${body}</svg>`
}

export const COVER_KINDS = Object.keys(covers)
