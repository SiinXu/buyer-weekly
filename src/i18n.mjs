export const LANGS = ["en", "zh-CN", "zh-TW", "ja", "ko", "ms", "vi", "fr", "es", "de"]

export const LANG_LABELS = {
  en: "English",
  "zh-CN": "简体中文",
  "zh-TW": "繁體中文",
  ja: "Japanese",
  ko: "한국어",
  ms: "Bahasa Melayu",
  vi: "Tiếng Việt",
  fr: "Français",
  es: "Español",
  de: "Deutsch",
}

const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  "zh-CN": ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  "zh-TW": ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
  fr: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
  de: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
  ms: ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"],
  vi: ["tháng 1", "tháng 2", "tháng 3", "tháng 4", "tháng 5", "tháng 6", "tháng 7", "tháng 8", "tháng 9", "tháng 10", "tháng 11", "tháng 12"],
}

export function formatDate(iso, lang) {
  if (!iso) return ""
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  if (lang === "zh-CN" || lang === "zh-TW") return `${y}年${m}月${d}日`
  if (lang === "ja" || lang === "ko") return `${y}.${String(m).padStart(2, "0")}.${String(d).padStart(2, "0")}`
  const month = MONTHS[lang][m - 1]
  if (lang === "de") return `${d}. ${month} ${y}`
  if (lang === "vi") return `${d} ${month} ${y}`
  return `${d} ${month} ${y}`
}

export function formatRange(start, end, lang) {
  if (!end || start === end) return formatDate(start, lang)
  if (start.slice(0, 7) === end.slice(0, 7) && lang !== "zh-CN" && lang !== "zh-TW" && lang !== "ja" && lang !== "ko") {
    const [y, m, d1] = start.split("-").map(Number)
    const d2 = Number(end.slice(8, 10))
    const month = MONTHS[lang][m - 1]
    if (lang === "de") return `${d1}.–${d2}. ${month} ${y}`
    return `${d1}–${d2} ${month} ${y}`
  }
  return `${formatDate(start, lang)} – ${formatDate(end, lang)}`
}

function dateParts(iso, lang) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number)
  const when = new Date(Date.UTC(y, m - 1, d))
  const bits = new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", timeZone: "UTC" }).formatToParts(when)
  const month = bits.find((part) => part.type === "month")?.value || ""
  const day = bits.find((part) => part.type === "day")?.value || String(d)
  return { y, m, d, month, day, formatted: new Intl.DateTimeFormat(lang, { month: "short", day: "numeric", timeZone: "UTC" }).format(when) }
}

export function formatShortRange(start, end, lang) {
  if (!start) return ""
  const a = dateParts(start, lang)
  if (!end || start.slice(0, 10) === end.slice(0, 10)) {
    if (lang === "zh-CN" || lang === "zh-TW" || lang === "ja") return `${a.month}月${a.day}日`
    if (lang === "ko") return `${a.month} ${a.day}일`
    return a.formatted
  }
  const b = dateParts(end, lang)
  if (a.y === b.y && a.m === b.m) {
    if (lang === "zh-CN" || lang === "zh-TW" || lang === "ja") return `${a.month}月${a.day}–${b.day}日`
    if (lang === "ko") return `${a.month} ${a.day}–${b.day}일`
    if (lang === "en" || lang === "ms") return `${a.month} ${a.day}–${b.day}`
    return `${a.day}–${b.day} ${a.month}`
  }
  if (lang === "zh-CN" || lang === "zh-TW" || lang === "ja") return `${a.month}月${a.day}日–${b.month}月${b.day}日`
  if (lang === "ko") return `${a.month} ${a.day}일–${b.month} ${b.day}일`
  return `${a.formatted}–${b.formatted}`
}

const SEASON_WORD = {
  "autumn/winter": { en: "Autumn/Winter", "zh-CN": "秋冬", "zh-TW": "秋冬", ja: "秋冬", ko: "가을/겨울", ms: "luruh/sejuk", vi: "thu/đông", fr: "automne/hiver", es: "otoño/invierno", de: "Herbst/Winter" },
  "fall/winter": { en: "Fall/Winter", "zh-CN": "秋冬", "zh-TW": "秋冬", ja: "秋冬", ko: "가을/겨울", ms: "luruh/sejuk", vi: "thu/đông", fr: "automne/hiver", es: "otoño/invierno", de: "Herbst/Winter" },
  "spring/summer": { en: "Spring/Summer", "zh-CN": "春夏", "zh-TW": "春夏", ja: "春夏", ko: "봄/여름", ms: "bunga/panas", vi: "xuân/hè", fr: "printemps/été", es: "primavera/verano", de: "Frühling/Sommer" },
}
const GENDER_WORD = {
  men: { en: "Men's", "zh-CN": "男装", "zh-TW": "男裝", ja: "メンズ", ko: "남성", ms: "lelaki", vi: "nam", fr: "homme", es: "hombre", de: "Herren" },
  women: { en: "Women's", "zh-CN": "女装", "zh-TW": "女裝", ja: "ウィメンズ", ko: "여성", ms: "wanita", vi: "nữ", fr: "femme", es: "mujer", de: "Damen" },
}
const FW_CITY = {
  milan: { en: "Milan", "zh-CN": "米兰", "zh-TW": "米蘭", ja: "ミラノ", ko: "밀라노", ms: "Milan", vi: "Milan", fr: "Milan", es: "Milán", de: "Mailand" },
  paris: { en: "Paris", "zh-CN": "巴黎", "zh-TW": "巴黎", ja: "パリ", ko: "파리", ms: "Paris", vi: "Paris", fr: "Paris", es: "París", de: "Paris" },
}
const MONTH_INDEX = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 }
const CITY_TAIL = { london: "london", "new york": "new-york", paris: "paris", tokyo: "tokyo", florence: "florence", milan: "milan" }

function seasonKey(text) {
  const value = String(text || "").toLowerCase().replace(/\s+/g, "")
  if (value.startsWith("autumn")) return "autumn/winter"
  if (value.startsWith("fall")) return "fall/winter"
  if (value.startsWith("spring")) return "spring/summer"
  return ""
}

function genderKey(text) {
  const value = String(text || "").toLowerCase()
  if (value.startsWith("men")) return "men"
  if (value.startsWith("women")) return "women"
  return "women"
}

function yearSpan(y1, y2) {
  return y2 ? `${y1}/${y2}` : String(y1)
}

function fashionWeekName(lang, cityKey, gender, key, y1, y2) {
  const years = yearSpan(y1, y2)
  const season = SEASON_WORD[key][lang]
  const who = GENDER_WORD[gender][lang]
  const city = FW_CITY[cityKey][lang]
  if (lang === "zh-CN") return `${city}${who}周 ${years} ${season}`
  if (lang === "zh-TW") return `${city}${who}週 ${years} ${season}`
  if (lang === "ja" || lang === "ko") return `${city} ${who} ${years} ${season}`
  if (lang === "fr") return `Semaine de la mode ${who} de ${city}, ${season} ${years}`
  if (lang === "es") return `Semana de la moda ${who} de ${city}, ${season} ${years}`
  if (lang === "de") return `${city} ${who}mode ${season} ${years}`
  if (lang === "ms") return `Minggu fesyen ${who} ${city}, ${season} ${years}`
  if (lang === "vi") return `Tuần thời trang ${who} ${city}, ${season} ${years}`
  return ""
}

function coutureName(lang, key, y1, y2) {
  const years = yearSpan(y1, y2)
  const season = SEASON_WORD[key][lang]
  const label = { "zh-CN": "高级定制", "zh-TW": "高級訂製", ja: "オートクチュール", ko: "오트 쿠튀르", ms: "Haute couture", vi: "Haute couture", fr: "Haute couture", es: "Alta costura", de: "Haute Couture" }[lang]
  if (!label) return ""
  if (lang === "zh-CN" || lang === "zh-TW" || lang === "ja" || lang === "ko") return `${label} ${years} ${season}`
  return `${label} ${season} ${years}`
}

function nyfwName(lang, monthName, year) {
  const n = MONTH_INDEX[String(monthName || "").toLowerCase()]
  if (!n) return ""
  if (lang === "zh-CN") return `纽约时装周 ${year}年${n}月官方日程申请截止`
  if (lang === "zh-TW") return `紐約時裝週 ${year}年${n}月官方日程申請截止`
  if (lang === "ja") return `NYFW ${year}年${n}月 公式スケジュール申請締切`
  if (lang === "ko") return `NYFW ${year}년 ${n}월 공식 일정 신청 마감`
  const month = (MONTHS[lang] || MONTHS.en)[n - 1]
  if (lang === "fr") return `Candidatures officielles au calendrier NYFW, ${month} ${year}`
  if (lang === "es") return `Solicitudes oficiales del calendario NYFW, ${month} ${year}`
  if (lang === "de") return `Offizielle NYFW-Kalenderbewerbungen, ${month} ${year}`
  if (lang === "ms") return `Permohonan jadual rasmi NYFW, ${month} ${year}`
  if (lang === "vi") return `Hạn nộp lịch chính thức NYFW, tháng ${n} ${year}`
  return ""
}

export function displayEventName(name, lang) {
  const raw = String(name || "").replace(/\s+/g, " ").trim()
  if (!raw || !lang || lang === "en") return raw
  const deadline = raw.match(/^Official NYFW schedule applications(?:,\s+([A-Za-z]+)\s+(\d{4}))?$/i)
  if (deadline) return nyfwName(lang, deadline[1], deadline[2]) || raw
  const couture = raw.match(/^Haute Couture (Spring\/Summer|Fall\/Winter|Autumn\/Winter) (\d{4})(?:[/-](\d{4}))?$/i)
  if (couture) return coutureName(lang, seasonKey(couture[1]), couture[2], couture[3]) || raw
  const week = raw.match(/^(Milan|Paris) Fashion Week(?: (Men's|Women's|Menswear|Womenswear))? (Autumn\/Winter|Fall\/Winter|Spring\/Summer) (\d{4})(?:[/-](\d{4}))?$/i)
  if (week) return fashionWeekName(lang, week[1].toLowerCase(), genderKey(week[2]), seasonKey(week[3]), week[4], week[5]) || raw
  const tail = raw.match(/^(.*\S)\s+(London|New York|Paris|Tokyo|Florence|Milan)$/i)
  if (tail && CITY_TAIL[tail[2].toLowerCase()]) {
    const city = cityName(CITY_TAIL[tail[2].toLowerCase()], lang)
    if (city) return `${tail[1]} ${city}`
  }
  return raw
}

export function displayVenue(venue, lang) {
  const raw = String(venue || "").replace(/\s+/g, " ").trim()
  if (!raw) return ""
  const halls = raw.match(/^Halls?\s+(\d+)\s*(?:&|and)\s*(\d+)$/i)
  if (!halls) return raw
  const a = halls[1]
  const b = halls[2]
  return {
    en: `Halls ${a} & ${b}`,
    "zh-CN": `${a}号及${b}号馆`,
    "zh-TW": `${a}號及${b}號館`,
    ja: `ホール ${a} と ${b}`,
    ko: `${a}·${b}홀`,
    ms: `Dewan ${a} & ${b}`,
    vi: `Sảnh ${a} và ${b}`,
    fr: `Halls ${a} et ${b}`,
    es: `Pabellones ${a} y ${b}`,
    de: `Hallen ${a} und ${b}`,
  }[lang] || raw
}

export const CITIES = {
  florence: { en: "Florence", "zh-CN": "佛罗伦萨", "zh-TW": "佛羅倫斯", ja: "Florence", ko: "피렌체", ms: "Florence", vi: "Florence", fr: "Florence", es: "Florencia", de: "Florenz" },
  paris: { en: "Paris", "zh-CN": "巴黎", "zh-TW": "巴黎", ja: "Paris", ko: "파리", ms: "Paris", vi: "Paris", fr: "Paris", es: "París", de: "Paris" },
  milan: { en: "Milan", "zh-CN": "米兰", "zh-TW": "米蘭", ja: "Milan", ko: "밀라노", ms: "Milan", vi: "Milan", fr: "Milan", es: "Milán", de: "Mailand" },
  london: { en: "London", "zh-CN": "伦敦", "zh-TW": "倫敦", ja: "London", ko: "런던", ms: "London", vi: "London", fr: "Londres", es: "Londres", de: "London" },
  "new-york": { en: "New York", "zh-CN": "纽约", "zh-TW": "紐約", ja: "New York", ko: "뉴욕", ms: "New York", vi: "New York", fr: "New York", es: "Nueva York", de: "New York" },
  tokyo: { en: "Tokyo", "zh-CN": "东京", "zh-TW": "東京", ja: "Tokyo", ko: "도쿄", ms: "Tokyo", vi: "Tokyo", fr: "Tokyo", es: "Tokio", de: "Tokio" },
}

export function cityName(key, lang) {
  if (!key || !CITIES[key]) return ""
  return CITIES[key][lang] || CITIES[key].en
}

const THING = {
  "alpine-collection": {
    en: "a collection shaped by alpine country",
    "zh-CN": "一组以高山地带为线索的系列",
    "zh-TW": "一組以高山地帶為線索的系列",
    ja: "アルプスの風景から着想したコレクション",
    ko: "알프스 풍경에서 온 컬렉션",
    ms: "koleksi yang berpunca dari kawasan alp",
    vi: "bộ sưu tập lấy cảm hứng từ vùng núi cao",
    fr: "une collection menée par les alpages",
    es: "una colección llevada por el paisaje alpino",
    de: "eine Kollektion aus alpinem Gelände",
  },
  "holiday-collection": {
    en: "a holiday collection",
    "zh-CN": "一个节日系列",
    "zh-TW": "一個節日系列",
    ja: "ホリデーコレクション",
    ko: "홀리데이 컬렉션",
    ms: "koleksi perayaan",
    vi: "bộ sưu tập mùa lễ",
    fr: "une collection de fêtes",
    es: "una colección de fiesta",
    de: "eine Festtagskollektion",
  },
  "new-collection": {
    en: "a new collection",
    "zh-CN": "一个新系列",
    "zh-TW": "一個新系列",
    ja: "新しいコレクション",
    ko: "새 컬렉션",
    ms: "koleksi baharu",
    vi: "bộ sưu tập mới",
    fr: "une nouvelle collection",
    es: "una colección nueva",
    de: "eine neue Kollektion",
  },
  collaboration: {
    en: "a new collaboration",
    "zh-CN": "一次新的合作",
    "zh-TW": "一次新的合作",
    ja: "新しいコラボレーション",
    ko: "새 협업",
    ms: "kolaborasi baharu",
    vi: "một hợp tác mới",
    fr: "une nouvelle collaboration",
    es: "una colaboración nueva",
    de: "eine neue Zusammenarbeit",
  },
  "collaboration-ended": {
    en: "the end of a collaboration",
    "zh-CN": "一段合作的结束",
    "zh-TW": "一段合作的結束",
    ja: "コラボレーションの終了",
    ko: "협업의 종료",
    ms: "tamatnya satu kolaborasi",
    vi: "việc kết thúc một hợp tác",
    fr: "la fin d'une collaboration",
    es: "el fin de una colaboración",
    de: "das Ende einer Zusammenarbeit",
  },
  "knit-pre-fall": {
    en: "open knitwear as a pre-fall transitional piece",
    "zh-CN": "作为早秋过渡单品的镂空针织",
    "zh-TW": "作為早秋過渡單品的鏤空針織",
    ja: "プレフォールのオープンニット",
    ko: "프리폴 사이 옷으로서의 오픈 니트",
    ms: "rajutan terbuka sebagai pakaian peralihan pra-luruh",
    vi: "knit hở như món đồ chuyển mùa pre-fall",
    fr: "la maille ajourée comme pièce de transition pré-automne",
    es: "el punto calado como prenda de transición de pre-otoño",
    de: "offene Strickware als Übergangsstück für Pre-Fall",
  },
  "nyfw-applications": {
    en: "applications for the February 2027 official schedule",
    "zh-CN": "2027年2月官方日程的申请",
    "zh-TW": "2027年2月官方日程的申請",
    ja: "2027年2月の公式スケジュール申請",
    ko: "2027년 2월 공식 일정 신청",
    ms: "permohonan untuk jadual rasmi Februari 2027",
    vi: "đơn đăng ký lịch chính thức tháng 2 năm 2027",
    fr: "les candidatures au calendrier officiel de février 2027",
    es: "las solicitudes del calendario oficial de febrero de 2027",
    de: "Bewerbungen für den offiziellen Kalender im Februar 2027",
  },
  "linked-note": {
    en: "a trade note",
    "zh-CN": "一则行业短讯",
    "zh-TW": "一則行業短訊",
    ja: "業界の短報",
    ko: "업계 단신",
    ms: "nota perdagangan",
    vi: "một tin ngành",
    fr: "une note de marché",
    es: "una nota de mercado",
    de: "eine Branchennotiz",
  },
}

function thing(lang, key) {
  return (THING[key] || THING["linked-note"])[lang]
}

export function storyTitle(lang, story) {
  if (story.topicKey === "collaboration-ended") {
    const pair = `${story.who} + ${story.partner}`
    const map = {
      en: pair,
      "zh-CN": pair,
      "zh-TW": pair,
      ja: pair,
      ko: pair,
      ms: pair,
      vi: pair,
      fr: pair,
      es: pair,
      de: pair,
    }
    return map[lang]
  }
  if (story.topicKey === "knit-pre-fall") {
    return {
      en: "Open knit for pre-fall",
      "zh-CN": "早秋的镂空针织",
      "zh-TW": "早秋的鏤空針織",
      ja: "プレフォールのオープンニット",
      ko: "프리폴의 오픈 니트",
      ms: "Knit terbuka untuk pra-luruh",
      vi: "Knit hở cho pre-fall",
      fr: "Maille ajourée, pré-automne",
      es: "Punto calado para pre-otoño",
      de: "Offener Strick für Pre-Fall",
    }[lang]
  }
  if (story.topicKey === "nyfw-applications") {
    return {
      en: "NYFW schedule applications",
      "zh-CN": "纽约时装周日程申请",
      "zh-TW": "紐約時裝週日程申請",
      ja: "NYFWスケジュール申請",
      ko: "NYFW 일정 신청",
      ms: "Permohonan jadual NYFW",
      vi: "Đơn lịch NYFW",
      fr: "Candidatures au calendrier NYFW",
      es: "Solicitudes del calendario NYFW",
      de: "Bewerbungen für den NYFW-Kalender",
    }[lang]
  }
  if (story.partner) return `${story.who} × ${story.partner}`
  return story.who || story.sourceName
}

export function storySummary(lang, story) {
  const date = formatDate(story.publishedAt, lang)
  const source = story.sourceName
  const who = story.who
  const partner = story.partner
  const noun = thing(lang, story.topicKey)
  const line = {
    en: {
      collection: `On ${date}, ${source} reported that ${who} has ${noun}. The linked page is the source.`,
      collaboration: `On ${date}, ${source} posted that ${who} and ${partner || "a partner"} have ${noun}. The linked page is the source.`,
      ended: `On ${date}, ${source} reported ${noun} between ${who} and ${partner}. The linked page is the source.`,
      report: `On ${date}, ${source} published a briefing on ${noun}. The linked page is the source.`,
      deadline: `${who} says ${noun} close on ${date}. The date is taken from ${source}.`,
    },
    "zh-CN": {
      collection: `${source}在${date}报道，${who}带来${noun}。以链接页面为准。`,
      collaboration: `${source}在${date}写到，${who}与${partner || "合作方"}有${noun}。以链接页面为准。`,
      ended: `${source}在${date}报道了${who}与${partner}之间${noun}。以链接页面为准。`,
      report: `${source}在${date}发表了一则关于${noun}的简报。以链接页面为准。`,
      deadline: `${who}写明，${noun}于${date}截止。日期来自${source}。`,
    },
    "zh-TW": {
      collection: `${source}在${date}報導，${who}帶來${noun}。以連結頁面為準。`,
      collaboration: `${source}在${date}寫到，${who}與${partner || "合作方"}有${noun}。以連結頁面為準。`,
      ended: `${source}在${date}報導了${who}與${partner}之間${noun}。以連結頁面為準。`,
      report: `${source}在${date}發表了一則關於${noun}的簡報。以連結頁面為準。`,
      deadline: `${who}寫明，${noun}於${date}截止。日期來自${source}。`,
    },
    ja: {
      collection: `${date}、${source}が${who}の${noun}を報じた。リンク先がソース。`,
      collaboration: `${date}、${source}が${who}と${partner || "パートナー"}の${noun}を書いた。リンク先がソース。`,
      ended: `${date}、${source}が${who}と${partner}の${noun}を報じた。リンク先がソース。`,
      report: `${date}、${source}が${noun}についてのブリーフィングを公開した。リンク先がソース。`,
      deadline: `${who}は${noun}の締切を${date}としている。日付は${source}から。`,
    },
    ko: {
      collection: `${date}에 ${source}가 ${who}의 ${noun}을 전했다. 출처는 링크된 페이지다.`,
      collaboration: `${date}에 ${source}가 ${who}와 ${partner || "파트너"}의 ${noun}을 적었다. 출처는 링크된 페이지다.`,
      ended: `${date}에 ${source}가 ${who}와 ${partner} 사이의 ${noun}을 전했다. 출처는 링크된 페이지다.`,
      report: `${date}에 ${source}가 ${noun}에 대한 브리핑을 냈다. 출처는 링크된 페이지다.`,
      deadline: `${who}는 ${noun}이 ${date}에 마감된다고 적었다. 날짜는 ${source}에서 가져왔다.`,
    },
    ms: {
      collection: `Pada ${date}, ${source} melaporkan bahawa ${who} mempunyai ${noun}. Halaman yang dipautkan ialah sumber.`,
      collaboration: `Pada ${date}, ${source} menulis bahawa ${who} dan ${partner || "rakan"} mempunyai ${noun}. Halaman yang dipautkan ialah sumber.`,
      ended: `Pada ${date}, ${source} melaporkan ${noun} antara ${who} dan ${partner}. Halaman yang dipautkan ialah sumber.`,
      report: `Pada ${date}, ${source} menerbitkan taklimat tentang ${noun}. Halaman yang dipautkan ialah sumber.`,
      deadline: `${who} menyatakan ${noun} ditutup pada ${date}. Tarikh daripada ${source}.`,
    },
    vi: {
      collection: `Ngày ${date}, ${source} đưa tin ${who} có ${noun}. Trang được liên kết là nguồn.`,
      collaboration: `Ngày ${date}, ${source} viết rằng ${who} và ${partner || "đối tác"} có ${noun}. Trang được liên kết là nguồn.`,
      ended: `Ngày ${date}, ${source} đưa tin ${noun} giữa ${who} và ${partner}. Trang được liên kết là nguồn.`,
      report: `Ngày ${date}, ${source} đăng một bản tin về ${noun}. Trang được liên kết là nguồn.`,
      deadline: `${who} ghi ${noun} đóng vào ${date}. Ngày lấy từ ${source}.`,
    },
    fr: {
      collection: `Le ${date}, ${source} a signalé que ${who} a ${noun}. La page liée est la source.`,
      collaboration: `Le ${date}, ${source} a écrit que ${who} et ${partner || "un partenaire"} ont ${noun}. La page liée est la source.`,
      ended: `Le ${date}, ${source} a signalé ${noun} entre ${who} et ${partner}. La page liée est la source.`,
      report: `Le ${date}, ${source} a publié une note sur ${noun}. La page liée est la source.`,
      deadline: `${who} indique que ${noun} se terminent le ${date}. La date vient de ${source}.`,
    },
    es: {
      collection: `El ${date}, ${source} informó de que ${who} tiene ${noun}. La página enlazada es la fuente.`,
      collaboration: `El ${date}, ${source} escribió que ${who} y ${partner || "un colaborador"} tienen ${noun}. La página enlazada es la fuente.`,
      ended: `El ${date}, ${source} informó de ${noun} entre ${who} y ${partner}. La página enlazada es la fuente.`,
      report: `El ${date}, ${source} publicó una nota sobre ${noun}. La página enlazada es la fuente.`,
      deadline: `${who} indica que ${noun} cierran el ${date}. La fecha sale de ${source}.`,
    },
    de: {
      collection: `Am ${date} berichtete ${source}, dass ${who} ${noun} hat. Die verlinkte Seite ist die Quelle.`,
      collaboration: `Am ${date} schrieb ${source}, dass ${who} und ${partner || "ein Partner"} ${noun} haben. Die verlinkte Seite ist die Quelle.`,
      ended: `Am ${date} berichtete ${source} über ${noun} zwischen ${who} und ${partner}. Die verlinkte Seite ist die Quelle.`,
      report: `Am ${date} veröffentlichte ${source} eine Notiz über ${noun}. Die verlinkte Seite ist die Quelle.`,
      deadline: `${who} nennt ${date} als Schluss für ${noun}. Das Datum stammt von ${source}.`,
    },
  }[lang]
  if (story.topicKey === "collaboration-ended") return line.ended
  if (story.kind === "deadline" || story.topicKey === "nyfw-applications") return line.deadline
  if (story.kind === "report") return line.report
  if (story.kind === "collaboration" || story.partner) return line.collaboration
  return line.collection
}

export function eventSummary(lang, event) {
  const range = formatRange(event.start, event.end, lang)
  const place = cityName(event.cityKey, lang)
  const where = [displayVenue(event.venue, lang), place].filter(Boolean).join(", ")
  const name = displayEventName(event.name, lang)
  const source = event.sourceName
  if (event.kind === "deadline") {
    return {
      en: `${name} closes on ${range}. The date is taken from ${source}.`,
      "zh-CN": `${name}于${range}截止。日期来自${source}。`,
      "zh-TW": `${name}於${range}截止。日期來自${source}。`,
      ja: `${name}の締切は${range}。日付は${source}から。`,
      ko: `${name}은 ${range}에 마감된다. 날짜는 ${source}에서 가져왔다.`,
      ms: `${name} ditutup pada ${range}. Tarikh daripada ${source}.`,
      vi: `${name} đóng vào ${range}. Ngày lấy từ ${source}.`,
      fr: `${name} se termine le ${range}. La date vient de ${source}.`,
      es: `${name} cierra el ${range}. La fecha sale de ${source}.`,
      de: `${name} endet am ${range}. Das Datum stammt von ${source}.`,
    }[lang]
  }
  const loc = where
    ? {
        en: ` in ${where}`,
        "zh-CN": `，地点在${where}`,
        "zh-TW": `，地點在${where}`,
        ja: `、場所は${where}`,
        ko: `, 장소는 ${where}`,
        ms: ` di ${where}`,
        vi: ` tại ${where}`,
        fr: ` à ${where}`,
        es: ` en ${where}`,
        de: ` in ${where}`,
      }[lang]
    : ""
  return {
    en: `${name} is scheduled ${range}${loc}. The date is taken from ${source}.`,
    "zh-CN": `${name}的档期是${range}${loc}。日期来自${source}。`,
    "zh-TW": `${name}的檔期是${range}${loc}。日期來自${source}。`,
    ja: `${name}は${range}に開かれる${loc}。日付は${source}から。`,
    ko: `${name}은 ${range}에 열린다${loc}. 날짜는 ${source}에서 가져왔다.`,
    ms: `${name} dijadualkan ${range}${loc}. Tarikh daripada ${source}.`,
    vi: `${name} diễn ra ${range}${loc}. Ngày lấy từ ${source}.`,
    fr: `${name} est annoncé du ${range}${loc}. La date vient de ${source}.`,
    es: `${name} está anunciado para ${range}${loc}. La fecha sale de ${source}.`,
    de: `${name} ist für ${range} angesetzt${loc}. Das Datum stammt von ${source}.`,
  }[lang]
}

const UI = {
  en: {
    mast: "Buyer Weekly",
    dek: "A weekly folio of independent designer labels, trade fairs, and showroom dates.",
    kicker: "Incidental AI",
    navIssue: "Issue",
    navCalendar: "Calendar",
    navArchive: "Archive",
    navColophon: "Colophon",
    menu: "Menu",
    latest: "This week",
    read: "Read the source",
    diary: "On the diary",
    diaryDek: "The next fairs, fashion weeks, and showrooms already dated by their organisers.",
    allDates: "All dates",
    subscribeTitle: "The Monday note",
    subscribeDek: "One letter when a new issue is set. Unsubscribe any time.",
    email: "Email address",
    subscribe: "Subscribe",
    sending: "Sending…",
    subscribed: "You are on the list. Thank you.",
    already: "This address is already on the list.",
    emailErr: "Check the address and try again.",
    rate: "Too many attempts. Try again later.",
    net: "The network failed. Try again later.",
    siteFallback: "This address was not stored. Buyer Weekly is not open on the list yet. The same form starts working when the site id is allowed. Scout is open in the meantime.",
    scoutTitle: "When the list is in hand",
    scoutDek: "Scout is the buyer tool from Incidental AI. It looks for independent designer labels worth a buying appointment.",
    scoutCta: "Open Scout",
    fetched: "Updated",
    source: "Source",
    updated: "Last updated",
    stale: "Last updated from the previous good snapshot",
    kinds: { fair: "Fair", fashion_week: "Fashion week", showroom: "Showroom", deadline: "Deadline", collection: "Collection", collaboration: "Collaboration", report: "Briefing" },
    filterAll: "All",
    empty: "No dated event in this view.",
    archiveDek: "Every issue kept on the page, with the sources it was built from.",
    noIssue: "The first issue is not on the desk yet.",
    colophonTitle: "How this folio is made",
    colophon: [
      "Buyer Weekly is published by Incidental AI. It is a buying diary, not a shop. There is no payment and no affiliate link.",
      "Dates and stories come from official fair and fashion-week pages, public trade-media feeds, and brand journals, and are updated every hour. Each card links to the page it came from and shows the day it was last updated.",
      "Each summary is taken from the source's own description, trimmed to a few sentences. Read original opens the full article. If a source does not answer, the last good snapshot stays and the page says so.",
      "The letter uses the Incidental subscribe endpoint. A valid address is confirmed on the page. If the request fails, the form says so.",
    ],
    issueWord: "Issue",
    stories: "Notes",
    sourcesUsed: "Sources this run",
    back: "The issue",
    place: "Place",
    when: "When",
    langLabel: "Language",
  },
  "zh-CN": {
    mast: "买手周报",
    dek: "独立设计师品牌、商贸展会与订货档期的一周手记。",
    kicker: "偶然 AI",
    navIssue: "本期",
    navCalendar: "日历",
    navArchive: "往期",
    navColophon: "编后",
    menu: "目录",
    latest: "本周",
    read: "阅读来源",
    diary: "日程",
    diaryDek: "主办方已经写明日期的下一档展会、时装周与订货场。",
    allDates: "全部日期",
    subscribeTitle: "周一短信",
    subscribeDek: "新的一期排好时寄一封。可以随时退订。",
    email: "邮箱",
    subscribe: "订阅",
    sending: "正在送出…",
    subscribed: "已写入名单。谢谢。",
    already: "这个地址已经在名单上。",
    emailErr: "请核对邮箱后再试。",
    rate: "尝试太多次了。请稍后再试。",
    net: "网络没有通。请稍后再试。",
    siteFallback: "这个地址没有被保存。买手周报还没有被订阅接口允许。站点编号开通后，同一张表单才会生效。在此之前，Scout 是开着的。",
    scoutTitle: "名单在手之后",
    scoutDek: "Scout 是偶然 AI 的买手工具，用来寻找值得订货的独立设计师品牌。",
    scoutCta: "打开 Scout",
    fetched: "更新于",
    source: "来源",
    updated: "最近更新",
    stale: "这一处沿用了上一次成功的快照",
    kinds: { fair: "展会", fashion_week: "时装周", showroom: "订货场", deadline: "截止", collection: "系列", collaboration: "合作", report: "简报" },
    filterAll: "全部",
    empty: "这个视图里没有已写明的日期。",
    archiveDek: "每一期都留在页面上，并保留它所用的来源。",
    noIssue: "创刊号还没有放上桌面。",
    colophonTitle: "这份手记如何做成",
    colophon: [
      "买手周报由偶然 AI 出版。它是买手日记，不是商店。没有付款，也没有联盟链接。",
      "日期与短讯来自展会和时装周的官方页面、公开的行业媒体源，以及品牌日志。每小时更新一次。每张卡片都链向原页面，并写明最近更新的日期。",
      "摘要取自来源页面自己的简介，只做删减，点「阅读原文」可看全文。如果某个来源没有回应，就保留上一次成功的快照，并在页面上说明。",
      "来信使用偶然的订阅接口。地址有效时，页面会确认。如果请求失败，表单会直接说明。",
    ],
    issueWord: "第",
    stories: "短讯",
    sourcesUsed: "这一次用到的来源",
    back: "本期",
    place: "地点",
    when: "时间",
    langLabel: "语言",
  },
  "zh-TW": {
    mast: "買手週報",
    dek: "獨立設計師品牌、商貿展會與訂貨檔期的一週手記。",
    kicker: "偶然 AI",
    navIssue: "本期",
    navCalendar: "日曆",
    navArchive: "往期",
    navColophon: "編後",
    menu: "目錄",
    latest: "本週",
    read: "閱讀來源",
    diary: "日程",
    diaryDek: "主辦方已經寫明日期的下一檔展會、時裝週與訂貨場。",
    allDates: "全部日期",
    subscribeTitle: "週一短信",
    subscribeDek: "新的一期排好時寄一封。可以隨時退訂。",
    email: "信箱",
    subscribe: "訂閱",
    sending: "正在送出…",
    subscribed: "已寫入名單。謝謝。",
    already: "這個地址已經在名單上。",
    emailErr: "請核對信箱後再試。",
    rate: "嘗試太多次了。請稍後再試。",
    net: "網路沒有通。請稍後再試。",
    siteFallback: "這個地址沒有被保存。買手週報還沒有被訂閱接口允許。站點編號開通後，同一張表單才會生效。在此之前，Scout 是開著的。",
    scoutTitle: "名單在手之後",
    scoutDek: "Scout 是偶然 AI 的買手工具，用來尋找值得訂貨的獨立設計師品牌。",
    scoutCta: "打開 Scout",
    fetched: "更新於",
    source: "來源",
    updated: "最近更新",
    stale: "這一處沿用了上一次成功的快照",
    kinds: { fair: "展會", fashion_week: "時裝週", showroom: "訂貨場", deadline: "截止", collection: "系列", collaboration: "合作", report: "簡報" },
    filterAll: "全部",
    empty: "這個檢視裡沒有已寫明的日期。",
    archiveDek: "每一期都留在頁面上，並保留它所用的來源。",
    noIssue: "創刊號還沒有放上桌面。",
    colophonTitle: "這份手記如何做成",
    colophon: [
      "買手週報由偶然 AI 出版。它是買手日記，不是商店。沒有付款，也沒有聯盟連結。",
      "日期與短訊來自展會和時裝週的官方頁面、公開的行業媒體源，以及品牌日誌。每小時更新一次。每張卡片都連向原頁面，並寫明最近更新的日期。",
      "摘要取自來源頁面自己的簡介，只做刪減，點「閱讀原文」可看全文。如果某個來源沒有回應，就保留上一次成功的快照，並在頁面上說明。",
      "來信使用偶然的訂閱接口。地址有效時，頁面會確認。如果請求失敗，表單會直接說明。",
    ],
    issueWord: "第",
    stories: "短訊",
    sourcesUsed: "這一次用到的來源",
    back: "本期",
    place: "地點",
    when: "時間",
    langLabel: "語言",
  },
  ja: {
    mast: "Buyer Weekly",
    dek: "独立デザイナーズレーベル、見本市、ショールームの日程を週ごとにまとめたフォリオ。",
    kicker: "Incidental AI",
    navIssue: "イシュー",
    navCalendar: "カレンダー",
    navArchive: "アーカイブ",
    navColophon: "コロフォン",
    menu: "メニュー",
    latest: "今週",
    read: "ソースを開く",
    diary: "ダイアリー",
    diaryDek: "主催者が日付を記した、次のフェア、ファッションウィーク、ショールーム。",
    allDates: "すべての日付",
    subscribeTitle: "月曜の手紙",
    subscribeDek: "新しい号ができたときに一通。いつでも解除できます。",
    email: "メールアドレス",
    subscribe: "登録",
    sending: "送信中…",
    subscribed: "リストに入れました。ありがとう。",
    already: "このアドレスはすでにリストにあります。",
    emailErr: "アドレスを確認して、もう一度。",
    rate: "試行が多すぎます。あとで試してください。",
    net: "ネットワークがつながりません。あとで試してください。",
    siteFallback: "このアドレスは保存されていません。Buyer Weekly はまだリストに許可されていません。サイト ID が許可されたら、同じフォームが動きます。それまでは Scout が開いています。",
    scoutTitle: "リストが手元にあるとき",
    scoutDek: "Scout は Incidental AI のバイヤーツールです。発注する価値のある独立デザイナーズレーベルを探します。",
    scoutCta: "Scout を開く",
    fetched: "更新",
    source: "ソース",
    updated: "最終更新",
    stale: "ここは、前に成功したスナップショットのままです",
    kinds: { fair: "フェア", fashion_week: "ファッションウィーク", showroom: "ショールーム", deadline: "締切", collection: "コレクション", collaboration: "コラボレーション", report: "ブリーフ" },
    filterAll: "すべて",
    empty: "このビューに、日付のあるイベントはありません。",
    archiveDek: "どの号もページに残り、使ったソースも残ります。",
    noIssue: "最初の号はまだ机の上にありません。",
    colophonTitle: "このフォリオの作り方",
    colophon: [
      "Buyer Weekly は Incidental AI が発行する。買うための日記であり、店ではない。支払いはなく、アフィリエイトリンクもない。",
      "日付とノートは、公式のフェアとファッションウィークのページ、公開の業界メディア、ブランドのジャーナルから毎時更新する。どのカードも元のページへリンクし、更新日を示す。",
      "要約は元のページ自身の説明文を短くしたもの。「原文を読む」で全文を開ける。ソースが答えないときは、前の良いスナップショットを残し、ページにその旨を書く。",
      "手紙は Incidental の登録エンドポイントを使う。アドレスが正しければページが確認する。失敗したときはフォームがそう告げる。",
    ],
    issueWord: "Issue",
    stories: "ノート",
    sourcesUsed: "この回のソース",
    back: "イシュー",
    place: "場所",
    when: "日時",
    langLabel: "言語",
  },
  ko: {
    mast: "Buyer Weekly",
    dek: "독립 디자이너 레이블, 트레이드 페어, 쇼룸 날짜를 한 주 단위로 모은 폴리오.",
    kicker: "Incidental AI",
    navIssue: "이번 호",
    navCalendar: "캘린더",
    navArchive: "아카이브",
    navColophon: "판권",
    menu: "메뉴",
    latest: "이번 주",
    read: "출처 열기",
    diary: "다이어리",
    diaryDek: "주최자가 날짜를 적어 둔 다음 페어, 패션 위크, 쇼룸.",
    allDates: "모든 날짜",
    subscribeTitle: "월요일 편지",
    subscribeDek: "새 호가 놓이면 한 통. 언제든 해지할 수 있다.",
    email: "이메일",
    subscribe: "구독",
    sending: "보내는 중…",
    subscribed: "명단에 올렸다. 고맙다.",
    already: "이 주소는 이미 명단에 있다.",
    emailErr: "주소를 확인한 뒤 다시 시도한다.",
    rate: "시도가 너무 많다. 나중에 다시.",
    net: "네트워크가 실패했다. 나중에 다시.",
    siteFallback: "이 주소는 저장되지 않았다. Buyer Weekly 는 아직 명단에 열려 있지 않다. 사이트 아이디가 허용되면 같은 양식이 작동한다. 그 전까지 Scout 는 열려 있다.",
    scoutTitle: "목록이 손에 있을 때",
    scoutDek: "Scout 는 Incidental AI 의 바이어 도구다. 발주할 만한 독립 디자이너 레이블을 찾는다.",
    scoutCta: "Scout 열기",
    fetched: "갱신",
    source: "출처",
    updated: "마지막 갱신",
    stale: "여기는 앞서 성공한 스냅샷을 유지한다",
    kinds: { fair: "페어", fashion_week: "패션 위크", showroom: "쇼룸", deadline: "마감", collection: "컬렉션", collaboration: "협업", report: "브리핑" },
    filterAll: "전체",
    empty: "이 보기에는 날짜가 적힌 일정이 없다.",
    archiveDek: "모든 호가 페이지에 남고, 그때 쓴 출처도 남는다.",
    noIssue: "첫 호가 아직 책상 위에 없다.",
    colophonTitle: "이 폴리오를 만드는 방식",
    colophon: [
      "Buyer Weekly 는 Incidental AI 가 낸다. 바이어의 일기지 상점이 아니다. 결제와 제휴 링크는 없다.",
      "날짜와 노트는 공식 페어와 패션 위크 페이지, 공개된 업계 매체, 브랜드 저널을 바탕으로 매시간 갱신한다. 카드마다 원문 링크와 갱신 날짜가 있다.",
      "요약은 출처 페이지의 소개 문구를 몇 문장으로 줄인 것이다. '원문 읽기'로 전체 기사를 연다. 출처가 응답하지 않으면 마지막 성공 스냅샷을 남기고 페이지에 알린다.",
      "편지는 Incidental 구독 엔드포인트를 쓴다. 주소가 맞으면 페이지가 확인해 준다. 요청이 실패하면 양식이 알려 준다.",
    ],
    issueWord: "호",
    stories: "노트",
    sourcesUsed: "이번 실행의 출처",
    back: "이번 호",
    place: "장소",
    when: "언제",
    langLabel: "언어",
  },
  ms: {
    mast: "Buyer Weekly",
    dek: "Folio mingguan untuk label pereka bebas, pameran dagang, dan tarikh bilik pameran.",
    kicker: "Incidental AI",
    navIssue: "Isu",
    navCalendar: "Kalendar",
    navArchive: "Arkib",
    navColophon: "Kolofon",
    menu: "Menu",
    latest: "Minggu ini",
    read: "Buka sumber",
    diary: "Diari",
    diaryDek: "Pameran, minggu fesyen, dan bilik pameran yang tarikhnya sudah ditulis penganjur.",
    allDates: "Semua tarikh",
    subscribeTitle: "Surat Isnin",
    subscribeDek: "Satu surat apabila isu baharu siap. Berhenti bila-bila masa.",
    email: "Alamat e-mel",
    subscribe: "Langgan",
    sending: "Menghantar…",
    subscribed: "Anda ada dalam senarai. Terima kasih.",
    already: "Alamat ini sudah ada dalam senarai.",
    emailErr: "Semak alamat dan cuba lagi.",
    rate: "Terlalu banyak cubaan. Cuba lagi nanti.",
    net: "Rangkaian gagal. Cuba lagi nanti.",
    siteFallback: "Alamat ini tidak disimpan. Buyer Weekly belum dibuka pada senarai. Borang yang sama akan berfungsi apabila id tapak dibenarkan. Scout terbuka sementara itu.",
    scoutTitle: "Apabila senarai di tangan",
    scoutDek: "Scout ialah alat pembeli dari Incidental AI. Ia mencari label pereka bebas yang layak untuk temujanji belian.",
    scoutCta: "Buka Scout",
    fetched: "Dikemas kini",
    source: "Sumber",
    updated: "Kemas kini terakhir",
    stale: "Bahagian ini masih gambar terakhir yang berjaya",
    kinds: { fair: "Pameran", fashion_week: "Minggu fesyen", showroom: "Bilik pameran", deadline: "Tarikh tutup", collection: "Koleksi", collaboration: "Kolaborasi", report: "Taklimat" },
    filterAll: "Semua",
    empty: "Tiada acara bertarikh dalam paparan ini.",
    archiveDek: "Setiap isu kekal di halaman, bersama sumber yang membina ia.",
    noIssue: "Isu pertama belum di atas meja.",
    colophonTitle: "Cara folio ini dibuat",
    colophon: [
      "Buyer Weekly diterbitkan oleh Incidental AI. Ia diari pembelian, bukan kedai. Tiada bayaran dan tiada pautan afiliasi.",
      "Tarikh dan nota datang dari halaman rasmi pameran dan minggu fesyen, suapan media perdagangan awam, dan jurnal jenama, dan dikemas kini setiap jam. Setiap kad memaut ke halaman asal dan menunjukkan hari ia dikemas kini.",
      "Ringkasan berasal daripada huraian sumber sendiri dan dipendekkan. Baca asal membuka artikel penuh. Jika sumber tidak menjawab, gambar terakhir yang baik kekal dan halaman menyatakannya.",
      "Surat menggunakan titik langganan Incidental. Alamat yang sah disahkan pada halaman. Jika permintaan gagal, borang menyatakannya.",
    ],
    issueWord: "Isu",
    stories: "Nota",
    sourcesUsed: "Sumber larian ini",
    back: "Isu",
    place: "Tempat",
    when: "Bila",
    langLabel: "Bahasa",
  },
  vi: {
    mast: "Buyer Weekly",
    dek: "Tập san tuần về thương hiệu thiết kế độc lập, hội chợ và lịch showroom.",
    kicker: "Incidental AI",
    navIssue: "Số này",
    navCalendar: "Lịch",
    navArchive: "Lưu trữ",
    navColophon: "Lời cuối",
    menu: "Mục lục",
    latest: "Tuần này",
    read: "Mở nguồn",
    diary: "Nhật ký",
    diaryDek: "Hội chợ, tuần lễ thời trang và showroom mà ban tổ chức đã ghi ngày.",
    allDates: "Mọi ngày",
    subscribeTitle: "Thư thứ Hai",
    subscribeDek: "Một lá thư khi số mới được xếp. Hủy lúc nào cũng được.",
    email: "Email",
    subscribe: "Đăng ký",
    sending: "Đang gửi…",
    subscribed: "Bạn đã vào danh sách. Cảm ơn.",
    already: "Địa chỉ này đã có trong danh sách.",
    emailErr: "Kiểm tra địa chỉ rồi thử lại.",
    rate: "Quá nhiều lần thử. Hãy thử lại sau.",
    net: "Mạng không thông. Hãy thử lại sau.",
    siteFallback: "Địa chỉ này chưa được lưu. Buyer Weekly chưa được mở trên danh sách. Biểu mẫu này sẽ chạy khi mã trang được phép. Trong lúc đó Scout vẫn mở.",
    scoutTitle: "Khi danh sách đã ở trong tay",
    scoutDek: "Scout là công cụ mua hàng của Incidental AI. Nó tìm thương hiệu thiết kế độc lập đáng một buổi đặt hàng.",
    scoutCta: "Mở Scout",
    fetched: "Cập nhật",
    source: "Nguồn",
    updated: "Cập nhật lần cuối",
    stale: "Chỗ này giữ ảnh chụp tốt gần nhất",
    kinds: { fair: "Hội chợ", fashion_week: "Tuần lễ thời trang", showroom: "Showroom", deadline: "Hạn", collection: "Bộ sưu tập", collaboration: "Hợp tác", report: "Bản tin" },
    filterAll: "Tất cả",
    empty: "Khung này không có sự kiện đã ghi ngày.",
    archiveDek: "Mỗi số ở lại trên trang, cùng các nguồn đã dùng.",
    noIssue: "Số đầu chưa được đặt lên bàn.",
    colophonTitle: "Tập san này được làm thế nào",
    colophon: [
      "Buyer Weekly do Incidental AI xuất bản. Đây là nhật ký mua hàng, không phải cửa hàng. Không thanh toán, không liên kết tiếp thị.",
      "Ngày và ghi chép đến từ trang chính thức của hội chợ và tuần lễ thời trang, nguồn truyền thông ngành công khai, và nhật ký thương hiệu, cập nhật mỗi giờ. Mỗi thẻ nối tới trang gốc và ghi ngày cập nhật.",
      "Tóm tắt lấy từ phần mô tả của chính nguồn, rút gọn vài câu. Đọc bài gốc mở toàn bài. Nếu một nguồn không trả lời, ảnh chụp tốt gần nhất được giữ và trang nói rõ.",
      "Thư dùng điểm đăng ký của Incidental. Địa chỉ hợp lệ được xác nhận trên trang. Nếu yêu cầu thất bại, biểu mẫu nói rõ.",
    ],
    issueWord: "Số",
    stories: "Ghi chép",
    sourcesUsed: "Nguồn của lần chạy này",
    back: "Số này",
    place: "Nơi",
    when: "Khi nào",
    langLabel: "Ngôn ngữ",
  },
  fr: {
    mast: "Buyer Weekly",
    dek: "Un folio hebdomadaire : labels de créateurs indépendants, salons et dates de showroom.",
    kicker: "Incidental AI",
    navIssue: "Numéro",
    navCalendar: "Calendrier",
    navArchive: "Archives",
    navColophon: "Colophon",
    menu: "Menu",
    latest: "Cette semaine",
    read: "Lire la source",
    diary: "Au carnet",
    diaryDek: "Les prochains salons, semaines de la mode et showrooms déjà datés par leurs organisateurs.",
    allDates: "Toutes les dates",
    subscribeTitle: "La note du lundi",
    subscribeDek: "Une lettre quand un numéro est prêt. Désinscription libre.",
    email: "Adresse e-mail",
    subscribe: "S'inscrire",
    sending: "Envoi…",
    subscribed: "Vous êtes sur la liste. Merci.",
    already: "Cette adresse est déjà sur la liste.",
    emailErr: "Vérifiez l'adresse et réessayez.",
    rate: "Trop de tentatives. Réessayez plus tard.",
    net: "Le réseau a échoué. Réessayez plus tard.",
    siteFallback: "Cette adresse n'a pas été enregistrée. Buyer Weekly n'est pas encore ouvert sur la liste. Le même formulaire marchera quand l'identifiant du site sera autorisé. Scout reste ouvert en attendant.",
    scoutTitle: "Quand la liste est en main",
    scoutDek: "Scout est l'outil d'acheteur d'Incidental AI. Il cherche des labels indépendants qui valent un rendez-vous de commande.",
    scoutCta: "Ouvrir Scout",
    fetched: "Mis à jour",
    source: "Source",
    updated: "Dernière mise à jour",
    stale: "Ce bloc garde le dernier instantané réussi",
    kinds: { fair: "Salon", fashion_week: "Semaine de la mode", showroom: "Showroom", deadline: "Échéance", collection: "Collection", collaboration: "Collaboration", report: "Note" },
    filterAll: "Tout",
    empty: "Aucune date dans cette vue.",
    archiveDek: "Chaque numéro reste en page, avec les sources qui l'ont construit.",
    noIssue: "Le premier numéro n'est pas encore sur la table.",
    colophonTitle: "Comment ce folio est fait",
    colophon: [
      "Buyer Weekly est publié par Incidental AI. C'est un journal d'achat, pas une boutique. Aucun paiement, aucun lien d'affiliation.",
      "Les dates et les notes viennent des pages officielles des salons et des semaines de la mode, de flux publics de la presse professionnelle, et des journaux de marques, mis à jour chaque heure. Chaque carte lie la page d'origine et indique le jour de mise à jour.",
      "Chaque résumé reprend la description de la source, raccourcie. Lire l'original ouvre l'article complet. Si une source ne répond pas, le dernier instantané valide reste et la page le dit.",
      "La lettre utilise le point d'inscription d'Incidental. Une adresse valide est confirmée sur la page. Si la demande échoue, le formulaire le dit.",
    ],
    issueWord: "Numéro",
    stories: "Notes",
    sourcesUsed: "Sources de ce passage",
    back: "Le numéro",
    place: "Lieu",
    when: "Quand",
    langLabel: "Langue",
  },
  es: {
    mast: "Buyer Weekly",
    dek: "Un folio semanal de marcas de diseñadores independientes, ferias y fechas de showroom.",
    kicker: "Incidental AI",
    navIssue: "Número",
    navCalendar: "Calendario",
    navArchive: "Archivo",
    navColophon: "Colofón",
    menu: "Menú",
    latest: "Esta semana",
    read: "Leer la fuente",
    diary: "En la agenda",
    diaryDek: "Las próximas ferias, semanas de la moda y showrooms ya fechados por quienes los organizan.",
    allDates: "Todas las fechas",
    subscribeTitle: "La nota del lunes",
    subscribeDek: "Una carta cuando un número queda listo. Puedes darte de baja cuando quieras.",
    email: "Correo",
    subscribe: "Suscribirse",
    sending: "Enviando…",
    subscribed: "Estás en la lista. Gracias.",
    already: "Esta dirección ya está en la lista.",
    emailErr: "Revisa la dirección e inténtalo de nuevo.",
    rate: "Demasiados intentos. Prueba más tarde.",
    net: "La red falló. Prueba más tarde.",
    siteFallback: "Esta dirección no se guardó. Buyer Weekly aún no está abierto en la lista. El mismo formulario funcionará cuando el id del sitio esté permitido. Mientras tanto, Scout está abierto.",
    scoutTitle: "Cuando la lista está en la mano",
    scoutDek: "Scout es la herramienta de compra de Incidental AI. Busca marcas independientes que merecen una cita de pedido.",
    scoutCta: "Abrir Scout",
    fetched: "Actualizado",
    source: "Fuente",
    updated: "Última actualización",
    stale: "Este bloque conserva la última copia buena",
    kinds: { fair: "Feria", fashion_week: "Semana de la moda", showroom: "Showroom", deadline: "Cierre", collection: "Colección", collaboration: "Colaboración", report: "Nota" },
    filterAll: "Todo",
    empty: "No hay una fecha en esta vista.",
    archiveDek: "Cada número permanece en la página, con las fuentes que lo formaron.",
    noIssue: "El primer número aún no está sobre la mesa.",
    colophonTitle: "Cómo se hace este folio",
    colophon: [
      "Buyer Weekly lo publica Incidental AI. Es un diario de compra, no una tienda. No hay pago ni enlace de afiliación.",
      "Las fechas y las notas salen de páginas oficiales de ferias y semanas de la moda, de fuentes públicas de prensa profesional y de diarios de marcas, y se actualizan cada hora. Cada ficha enlaza la página de origen y muestra el día de la actualización.",
      "Cada resumen toma la descripción de la propia fuente, recortada. Leer el original abre el artículo completo. Si una fuente no responde, queda la última copia buena y la página lo dice.",
      "La carta usa el punto de suscripción de Incidental. Una dirección válida se confirma en la página. Si la petición falla, el formulario lo dice.",
    ],
    issueWord: "Número",
    stories: "Notas",
    sourcesUsed: "Fuentes de esta pasada",
    back: "El número",
    place: "Lugar",
    when: "Cuándo",
    langLabel: "Idioma",
  },
  de: {
    mast: "Buyer Weekly",
    dek: "Ein wöchentliches Folio zu unabhängigen Designerlabels, Messen und Showroom-Terminen.",
    kicker: "Incidental AI",
    navIssue: "Ausgabe",
    navCalendar: "Kalender",
    navArchive: "Archiv",
    navColophon: "Kolophon",
    menu: "Menü",
    latest: "Diese Woche",
    read: "Quelle lesen",
    diary: "Im Kalender",
    diaryDek: "Die nächsten Messen, Modewochen und Showrooms, deren Termine die Veranstalter bereits genannt haben.",
    allDates: "Alle Termine",
    subscribeTitle: "Die Montagsnotiz",
    subscribeDek: "Ein Brief, wenn eine Ausgabe steht. Abbestellen geht jederzeit.",
    email: "E-Mail-Adresse",
    subscribe: "Abonnieren",
    sending: "Wird gesendet…",
    subscribed: "Sie stehen auf der Liste. Danke.",
    already: "Diese Adresse steht schon auf der Liste.",
    emailErr: "Adresse prüfen und erneut versuchen.",
    rate: "Zu viele Versuche. Bitte später erneut.",
    net: "Das Netz hat versagt. Bitte später erneut.",
    siteFallback: "Diese Adresse wurde nicht gespeichert. Buyer Weekly ist auf der Liste noch nicht offen. Dasselbe Formular arbeitet, sobald die Site-Kennung erlaubt ist. Bis dahin ist Scout offen.",
    scoutTitle: "Wenn die Liste in der Hand liegt",
    scoutDek: "Scout ist das Einkaufswerkzeug von Incidental AI. Es sucht unabhängige Designerlabels, die einen Ordertermin wert sind.",
    scoutCta: "Scout öffnen",
    fetched: "Aktualisiert",
    source: "Quelle",
    updated: "Zuletzt aktualisiert",
    stale: "Dieser Block behält die letzte gute Aufnahme",
    kinds: { fair: "Messe", fashion_week: "Modewoche", showroom: "Showroom", deadline: "Frist", collection: "Kollektion", collaboration: "Zusammenarbeit", report: "Notiz" },
    filterAll: "Alle",
    empty: "In dieser Ansicht liegt kein datierter Termin.",
    archiveDek: "Jede Ausgabe bleibt auf der Seite, mit den Quellen, aus denen sie gebaut wurde.",
    noIssue: "Die erste Ausgabe liegt noch nicht auf dem Tisch.",
    colophonTitle: "Wie dieses Folio entsteht",
    colophon: [
      "Buyer Weekly gibt Incidental AI heraus. Es ist ein Einkaufstagebuch, kein Laden. Keine Zahlung, kein Affiliate-Link.",
      "Termine und Notizen kommen von offiziellen Messe- und Modewochen-Seiten, öffentlichen Fachmedien und Markenjournalen und werden stündlich aktualisiert. Jede Karte verlinkt die Ursprungsseite und nennt den Tag der Aktualisierung.",
      "Jede Zusammenfassung stammt aus der Beschreibung der Quelle, gekürzt. Original lesen öffnet den ganzen Artikel. Antwortet eine Quelle nicht, bleibt die letzte gute Aufnahme und die Seite sagt es.",
      "Der Brief nutzt den Anmeldepunkt von Incidental. Eine gültige Adresse wird auf der Seite bestätigt. Schlägt die Anfrage fehl, sagt das Formular das.",
    ],
    issueWord: "Ausgabe",
    stories: "Notizen",
    sourcesUsed: "Quellen dieses Laufs",
    back: "Die Ausgabe",
    place: "Ort",
    when: "Wann",
    langLabel: "Sprache",
  },
}

export function ui(lang) {
  return UI[lang] || UI.en
}

export const AGO = {
  just: {
    en: "Updated just now",
    "zh-CN": "刚刚更新",
    "zh-TW": "剛剛更新",
    ja: "たった今更新",
    ko: "방금 갱신",
    ms: "Baru dikemas kini",
    vi: "Vừa cập nhật",
    fr: "Mis à jour à l'instant",
    es: "Actualizado ahora",
    de: "Gerade aktualisiert",
  },
  one: {
    en: "Updated 1 minute ago",
    "zh-CN": "更新于 1 分钟前",
    "zh-TW": "更新於 1 分鐘前",
    ja: "1分前に更新",
    ko: "1분 전 갱신",
    ms: "Dikemas kini 1 minit lalu",
    vi: "Cập nhật 1 phút trước",
    fr: "Mis à jour il y a 1 minute",
    es: "Actualizado hace 1 minuto",
    de: "Vor 1 Minute aktualisiert",
  },
  many: {
    en: "Updated {n} minutes ago",
    "zh-CN": "更新于 {n} 分钟前",
    "zh-TW": "更新於 {n} 分鐘前",
    ja: "{n}分前に更新",
    ko: "{n}분 전 갱신",
    ms: "Dikemas kini {n} minit lalu",
    vi: "Cập nhật {n} phút trước",
    fr: "Mis à jour il y a {n} minutes",
    es: "Actualizado hace {n} minutos",
    de: "Vor {n} Minuten aktualisiert",
  },
}

export const CHROME = {
  close: { en: "Close", "zh-CN": "关闭", "zh-TW": "關閉", ja: "閉じる", ko: "닫기", ms: "Tutup", vi: "Đóng", fr: "Fermer", es: "Cerrar", de: "Schliessen" },
  original: { en: "Original", "zh-CN": "原始出处", "zh-TW": "原始出處", ja: "原文", ko: "원문", ms: "Sumber asal", vi: "Nguồn gốc", fr: "Source d'origine", es: "Fuente original", de: "Originalquelle" },
  fullIssue: { en: "Full issue", "zh-CN": "完整一期", "zh-TW": "完整一期", ja: "この号", ko: "이번 호 전체", ms: "Isu penuh", vi: "Trọn số", fr: "Le numéro", es: "El número", de: "Ganze Ausgabe" },
  fullCalendar: { en: "Full calendar", "zh-CN": "完整日历", "zh-TW": "完整日曆", ja: "カレンダー全体", ko: "캘린더 전체", ms: "Kalendar penuh", vi: "Trọn lịch", fr: "Le calendrier", es: "El calendario", de: "Ganzer Kalender" },
  more: { en: "More", "zh-CN": "更多", "zh-TW": "更多", ja: "続き", ko: "더 보기", ms: "Lagi", vi: "Xem thêm", fr: "Suite", es: "Más", de: "Weiter" },
  image: { en: "Image", "zh-CN": "图片", "zh-TW": "圖片", ja: "画像", ko: "이미지", ms: "Imej", vi: "Ảnh", fr: "Image", es: "Imagen", de: "Bild" },
  readOriginal: { en: "Read original", "zh-CN": "阅读原文", "zh-TW": "閱讀原文", ja: "原文を読む", ko: "원문 읽기", ms: "Baca asal", vi: "Đọc bài gốc", fr: "Lire l'original", es: "Leer el original", de: "Original lesen" },
  excerpt: { en: "Summary (from the source)", "zh-CN": "摘要（来源原文）", "zh-TW": "摘要（來源原文）", ja: "要約（元記事より）", ko: "요약 (출처 원문)", ms: "Ringkasan (daripada sumber)", vi: "Tóm tắt (từ nguồn)", fr: "Résumé (d'après la source)", es: "Resumen (de la fuente)", de: "Zusammenfassung (aus der Quelle)" },
  viewGroup: { en: "Calendar view", "zh-CN": "日历视图", "zh-TW": "日曆檢視", ja: "表示切替", ko: "캘린더 보기", ms: "Paparan kalendar", vi: "Chế độ xem lịch", fr: "Vue du calendrier", es: "Vista del calendario", de: "Kalenderansicht" },
  viewMonth: { en: "Month", "zh-CN": "月历", "zh-TW": "月曆", ja: "月表示", ko: "월간", ms: "Bulan", vi: "Tháng", fr: "Mois", es: "Mes", de: "Monat" },
  viewList: { en: "List", "zh-CN": "列表", "zh-TW": "列表", ja: "リスト", ko: "목록", ms: "Senarai", vi: "Danh sách", fr: "Liste", es: "Lista", de: "Liste" },
  prevMonth: { en: "Previous month", "zh-CN": "上个月", "zh-TW": "上個月", ja: "前の月", ko: "이전 달", ms: "Bulan sebelumnya", vi: "Tháng trước", fr: "Mois précédent", es: "Mes anterior", de: "Voriger Monat" },
  nextMonth: { en: "Next month", "zh-CN": "下个月", "zh-TW": "下個月", ja: "次の月", ko: "다음 달", ms: "Bulan berikutnya", vi: "Tháng sau", fr: "Mois suivant", es: "Mes siguiente", de: "Nächster Monat" },
  today: { en: "Today", "zh-CN": "今天", "zh-TW": "今天", ja: "今日", ko: "오늘", ms: "Hari ini", vi: "Hôm nay", fr: "Aujourd'hui", es: "Hoy", de: "Heute" },
  upNext: { en: "Up next", "zh-CN": "接下来", "zh-TW": "接下來", ja: "次の予定", ko: "다음 일정", ms: "Seterusnya", vi: "Sắp tới", fr: "À venir", es: "Próximamente", de: "Als Nächstes" },
  inside: { en: "In this issue", "zh-CN": "本期看点", "zh-TW": "本期看點", ja: "今号の注目", ko: "이번 호 주요 기사", ms: "Dalam isu ini", vi: "Trong số này", fr: "Dans ce numéro", es: "En este número", de: "In dieser Ausgabe" },
  excerptNote: { en: "Quoted from the source page. The full article stays on the publisher's site.", "zh-CN": "摘自来源页面，完整文章请在原网站阅读。", "zh-TW": "摘自來源頁面，完整文章請在原網站閱讀。", ja: "元記事からの引用です。全文は掲載元のサイトでお読みください。", ko: "출처 페이지에서 인용했습니다. 전체 기사는 원 사이트에서 읽을 수 있습니다.", ms: "Dipetik daripada halaman sumber. Artikel penuh kekal di laman penerbit.", vi: "Trích từ trang nguồn. Bài viết đầy đủ nằm trên trang của nhà xuất bản.", fr: "Extrait de la page source. L'article complet reste sur le site de l'éditeur.", es: "Cita de la página de origen. El artículo completo está en el sitio del editor.", de: "Zitat von der Quellseite. Der ganze Artikel steht auf der Seite des Verlags." },
  readMore: { en: "Read more", "zh-CN": "展开阅读", "zh-TW": "展開閱讀", ja: "続きを読む", ko: "더 읽기", ms: "Baca lagi", vi: "Đọc thêm", fr: "Lire la suite", es: "Leer más", de: "Weiterlesen" },
  readLess: { en: "Show less", "zh-CN": "收起", "zh-TW": "收起", ja: "閉じる", ko: "접기", ms: "Tutup", vi: "Thu gọn", fr: "Réduire", es: "Mostrar menos", de: "Weniger" },
  legend: { en: "Key", "zh-CN": "图例", "zh-TW": "圖例", ja: "凡例", ko: "범례", ms: "Petunjuk", vi: "Chú giải", fr: "Légende", es: "Leyenda", de: "Legende" },
  noDay: { en: "No dates on this day.", "zh-CN": "这一天没有档期。", "zh-TW": "這一天沒有檔期。", ja: "この日の予定はありません。", ko: "이날은 일정이 없습니다.", ms: "Tiada tarikh pada hari ini.", vi: "Không có lịch vào ngày này.", fr: "Aucune date ce jour-là.", es: "No hay fechas este día.", de: "An diesem Tag keine Termine." },
  dayCount: { en: "{n} dates", "zh-CN": "{n} 个档期", "zh-TW": "{n} 個檔期", ja: "{n}件", ko: "{n}건", ms: "{n} tarikh", vi: "{n} sự kiện", fr: "{n} dates", es: "{n} fechas", de: "{n} Termine" },
}

export const STATS = {
  shows: { en: "Shows", "zh-CN": "展会", "zh-TW": "展會", ja: "ショー", ko: "쇼", ms: "Pameran", vi: "Sự kiện", fr: "Salons", es: "Ferias", de: "Messen" },
  deadlines: { en: "Deadlines", "zh-CN": "截止", "zh-TW": "截止", ja: "締切", ko: "마감", ms: "Tarikh tutup", vi: "Hạn", fr: "Échéances", es: "Cierres", de: "Fristen" },
  collections: { en: "Collections", "zh-CN": "系列", "zh-TW": "系列", ja: "コレクション", ko: "컬렉션", ms: "Koleksi", vi: "Bộ sưu tập", fr: "Collections", es: "Colecciones", de: "Kollektionen" },
}

export function chrome(lang, key) {
  return CHROME[key][lang] || CHROME[key].en
}

const HAN = /\p{Script=Han}/u

export function creditLine(lang, author, source) {
  const name = author && author !== source ? author : ""
  if (!name || (lang !== "zh-CN" && lang !== "zh-TW" && HAN.test(name))) return source
  return `${name} · ${source}`
}

export function issueLabel(lang, issue) {
  const n = String(issue.week).padStart(2, "0")
  if (lang === "zh-CN") return `第 ${n} 期`
  if (lang === "zh-TW") return `第 ${n} 期`
  if (lang === "ko") return `${n}호`
  if (lang === "ja") return `No. ${n}`
  if (lang === "fr") return `Numéro ${n}`
  if (lang === "es") return `Número ${n}`
  if (lang === "de") return `Ausgabe ${n}`
  if (lang === "vi") return `Số ${n}`
  if (lang === "ms") return `Isu ${n}`
  return `No. ${n}`
}

// One concise card line per story, built only from parsed facts (who, partner,
// topic, source, date). No model, no invented detail.
const STRIP_ARTICLE = {
  "zh-CN": /^(一个|一组|一次|一段|一则)/,
  "zh-TW": /^(一個|一組|一次|一段|一則)/,
  vi: /^(một )/,
}
function shortDate(iso, lang) {
  if (!iso) return ""
  const [, m, d] = iso.slice(0, 10).split("-").map(Number)
  if (lang === "zh-CN" || lang === "zh-TW" || lang === "ja") return `${m}月${d}日`
  if (lang === "ko") return `${m}월 ${d}일`
  const out = formatDate(iso, lang).replace(/\s*\d{4}$/, "")
  return lang === "es" ? out.replace(/^(\d+) /, "$1 de ") : out
}
const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)

export function cardLine(lang, story) {
  const who = story.who || story.sourceName
  const partner = story.partner
  const source = story.sourceName
  let n = thing(lang, story.topicKey)
  if (STRIP_ARTICLE[lang]) n = n.replace(STRIP_ARTICLE[lang], "")
  const date = shortDate(story.publishedAt, lang)
  const fullDate = formatDate(story.publishedAt, lang)
  // A fair or show named as "who" is news about the event, not a label's collection.
  const eventish = /\b(fair|week|show|salon|expo|trade|festival)\b|\b20\d\d\b/i.test(who) && !partner
  const type = story.topicKey === "collaboration-ended" ? "E"
    : eventish && story.kind !== "deadline" && story.topicKey !== "nyfw-applications" ? "N"
    : (story.kind === "deadline" || story.topicKey === "nyfw-applications") ? "D"
    : story.kind === "report" ? "R"
    : story.topicKey === "collaboration" ? "K"
    : partner ? "CP" : "C"
  const L = {
    en: { N: `Latest on ${who}`, C: `${who} unveils ${n}`, CP: `${who} and ${partner} unveil ${n}`, K: `${who} and ${partner} launch ${n}`, E: `${who} and ${partner} part ways`, R: `A closer look at ${n}`, D: `${cap(n)} close on ${fullDate}` },
    "zh-CN": { N: `${who}最新消息`, C: `${who}推出${n}`, CP: `${who}与${partner}推出${n}`, K: `${who}与${partner}推出新合作`, E: `${who}与${partner}结束合作`, R: `聚焦${n}`, D: `${n}于${fullDate}截止` },
    "zh-TW": { N: `${who}最新消息`, C: `${who}推出${n}`, CP: `${who}與${partner}推出${n}`, K: `${who}與${partner}推出新合作`, E: `${who}與${partner}結束合作`, R: `聚焦${n}`, D: `${n}於${fullDate}截止` },
    ja: { N: `${who}の最新情報`, C: `${who}が${n}を発表`, CP: `${who}と${partner}が${n}を発表`, K: `${who}と${partner}が新しいコラボレーションを発表`, E: `${who}と${partner}がコラボレーションを終了`, R: `${n}に注目`, D: `${n}は${fullDate}締切` },
    ko: { N: `${who} 최신 소식`, C: `${who}, ${n} 공개`, CP: `${who}·${partner}, ${n} 공개`, K: `${who}·${partner}, 새 협업 공개`, E: `${who}·${partner}, 협업 종료`, R: `${n} 조명`, D: `${n} ${fullDate} 마감` },
    ms: { N: `Berita terkini ${who}`, C: `${who} memperkenalkan ${n}`, CP: `${who} dan ${partner} memperkenalkan ${n}`, K: `${who} dan ${partner} melancarkan ${n}`, E: `${who} dan ${partner} menamatkan kolaborasi`, R: `Tinjauan: ${n}`, D: `${cap(n)} ditutup pada ${fullDate}` },
    vi: { N: `Tin mới về ${who}`, C: `${who} ra mắt ${n}`, CP: `${who} và ${partner} ra mắt ${n}`, K: `${who} và ${partner} ra mắt ${n}`, E: `${who} và ${partner} kết thúc hợp tác`, R: `Góc nhìn: ${n}`, D: `Hạn ${n}: ${fullDate}` },
    fr: { N: `Du nouveau pour ${who}`, C: `${who} dévoile ${n}`, CP: `${who} et ${partner} dévoilent ${n}`, K: `${who} et ${partner} lancent ${n}`, E: `${who} et ${partner} mettent fin à leur collaboration`, R: `Regard sur ${n}`, D: `${cap(n)} : clôture le ${fullDate}` },
    es: { N: `Novedades de ${who}`, C: `${who} presenta ${n}`, CP: `${who} y ${partner} presentan ${n}`, K: `${who} y ${partner} lanzan ${n}`, E: `${who} y ${partner} ponen fin a su colaboración`, R: `Una mirada a ${n}`, D: `${cap(n)}: cierre el ${fullDate}` },
    de: { N: `Neues von ${who}`, C: `${who} zeigt ${n}`, CP: `${who} und ${partner} zeigen ${n}`, K: `${who} und ${partner} starten ${n}`, E: `${who} und ${partner} beenden ihre Zusammenarbeit`, R: `Im Blick: ${n}`, D: `${cap(n)}: Schluss am ${fullDate}` },
  }[lang] || null
  const pack = L || null
  if (!pack) return storySummary(lang, story)
  const core = pack[type]
  const by = type === "D" ? who : source
  const when = type === "D" ? "" : date
  if (lang === "zh-CN" || lang === "zh-TW") return `${core}（${[by, when].filter(Boolean).join("，")}）。`
  if (lang === "ja") return `${core}（${[by, when].filter(Boolean).join("・")}）。`
  return `${core} (${[by, when].filter(Boolean).join(", ")}).`
}
