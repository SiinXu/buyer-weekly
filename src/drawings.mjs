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
