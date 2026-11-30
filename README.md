# Buyer Weekly

<p align="center">
  <img src="docs/readme/banner.png" alt="Buyer Weekly — independent labels, trade fairs, and showroom dates" width="1600">
</p>

<p align="center">
  <a href="https://buyer.incidental.site/"><img src="https://img.shields.io/badge/site-buyer.incidental.site-E6FF00?labelColor=111111&style=flat" alt="Live site"></a>
  <a href="#automation"><img src="https://img.shields.io/badge/updates-hourly-E6FF00?labelColor=111111&style=flat" alt="Hourly updates"></a>
  <a href="#automation"><img src="https://img.shields.io/badge/issue-every%20Monday-E6FF00?labelColor=111111&style=flat" alt="Weekly issue every Monday"></a>
  <a href="#data-sources-and-licensing"><img src="https://img.shields.io/badge/data-source--credited-E6FF00?labelColor=111111&style=flat" alt="Data is source-credited"></a>
  <a href="#highlights"><img src="https://img.shields.io/badge/languages-10-E6FF00?labelColor=111111&style=flat" alt="Ten languages"></a>
</p>

Buyer Weekly is a static folio of independent designer news, trade fairs, and showroom dates, published at [buyer.incidental.site](https://buyer.incidental.site/).

<table>
  <tr>
    <td align="center" valign="top" width="72%">
      <img src="docs/readme/desktop.png" alt="Buyer Weekly on a desktop browser" width="720">
      <br>
      <sub>Desktop</sub>
    </td>
    <td align="center" valign="top" width="28%">
      <img src="docs/readme/mobile.png" alt="Buyer Weekly on a phone" width="220">
      <br>
      <sub>Mobile</sub>
    </td>
  </tr>
</table>

## Highlights

- **Hourly live feed and calendar.** Latest notes and the trade-show / fashion-week calendar refresh every hour. Pages show when the data was last updated, and that line updates in the browser.
- **Weekly issue every Monday.** A dated issue is published on a Monday schedule, with an archive of earlier issues.
- **Ten languages.** English, Simplified Chinese, Traditional Chinese, Japanese, Korean, Malay, Vietnamese, French, Spanish, and German, each on its own indexable path, with `hreflang` tags and a sitemap.
- **Image credits.** When a source photograph is used, the card credits the publisher and links back to the original article or official event page.
- **Preview modal.** Cards open a centered preview at `?preview=`. The dialog includes a link to the full page, and the address is shareable.
- **Light and dark.** The folio follows the system color scheme.
- **Anti-scraping.** `robots.txt` blocks common AI crawlers (including GPTBot, CCBot, ClaudeBot, Bytespider, PerplexityBot, and Amazonbot), allows Google and Bing to index pages, and disallows `/data/`. Feed and calendar JSON are published as 50-item pages rather than as one downloadable dump.

## Data sources and licensing

There is no project license file in this repository. The site does not sell anything and does not claim ownership of the source reporting or official calendars it points to. Every card keeps the source URL and the time it was last updated. Summaries are written for this folio from those facts; they are not copies of the articles. Images come from the source page (`og:image`, `twitter:image`, or the first real article image) when one is available, and are credited and linked to the original publisher. If a picture is missing, the card shows a fallback cover made for this folio.

The pipeline checks each source `robots.txt` before fetching. If a source fails, the previous snapshot is kept and the page is not emptied.

**Notes** are parsed from public RSS, Atom, and sitemap feeds:

- [WWD](https://wwd.com/fashion-news/feed/)
- [Wallpaper](https://www.wallpaper.com/feeds/rss) (fashion stories)
- [FashionUnited](https://fashionunited.com/sitemap.xml)
- [ssstein](https://ssstein.com/blogs/news.atom)
- [The Industry](https://www.theindustry.fashion/feed/)
- [FHCM](https://www.fhcm.paris/en/rss.xml) (Fédération de la Haute Couture et de la Mode)

**Calendar dates** come from official public pages:

- [Pitti Immagine](https://www.pittimmagine.com/en)
- [Première Vision Paris](https://paris.premierevision.com/en/)
- [FHCM](https://www.fhcm.paris/en/upcoming-seasons-and-previous-editions)
- [Camera Nazionale della Moda Italiana](https://www.cameramoda.it/en/)
- [Tranoï](https://www.tranoi.com/en/)
- [Lineapelle](https://www.lineapelle-fair.it/en/)
- [WSN](https://wsn-events.com/en/)
- [CFDA](https://cfda.com/home/nyfw/) (New York Fashion Week)

## Tech stack

- Node.js 22 and plain ESM scripts (`scripts/pipeline.mjs`, `scripts/build.mjs`). There is no runtime application framework.
- The build writes a static site into `dist/` (HTML, CSS, and JS).
- Hosted on GitHub Pages with the custom domain `buyer.incidental.site`.
- Cloudflare proxies that domain.

Readers can also subscribe from the site. The form posts to `https://stats.incidental.site/api/subscribe` with `site: "buyer"`.

## Automation

Scheduled jobs are plain RSS and HTML parsers. They do not call a language model or any AI API, and they do not use AI credits at runtime. The weekly issue follows its Monday schedule; the homepage feed and calendar keep updating on the hour.

| Workflow | Schedule (UTC) | What it does |
| --- | --- | --- |
| `.github/workflows/hourly-refresh.yml` | `17 * * * *` | Refresh latest notes and the calendar, commit the snapshot if it changed, rebuild, and deploy Pages. Failures keep the previous data. |
| `.github/workflows/weekly-issue.yml` | `15 6 * * 1` | Publish the Monday issue. |
| `.github/workflows/keepalive.yml` | `0 9 1 * *` | Monthly timestamp commit so GitHub does not disable scheduled workflows after 60 quiet days. |
| `.github/workflows/pages.yml` | push to `main` | Build, test, and deploy. |

The hourly and weekly jobs use separate concurrency groups so one does not block the other.

## Local development

Requires Node.js 22 or later.

```bash
npm ci
npm run pipeline   # network; refreshes data/
npm run build      # writes dist/
npm test
```

`BASE_PATH` defaults to empty. `SITE_ORIGIN` defaults to `https://buyer.incidental.site`. `SUBSCRIBE_SITE` defaults to `buyer`.

Other scripts: `npm run pipeline:hourly`, `npm run pipeline:calendar`, and `npm run pipeline:issue`.

## Links

- Site: <https://buyer.incidental.site/>
- English edition: <https://buyer.incidental.site/en/>
- [`llms.txt`](https://buyer.incidental.site/llms.txt)
- [RSS](https://buyer.incidental.site/feed.xml)
- [Sitemap](https://buyer.incidental.site/sitemap.xml)
- [Scout](https://scout.incidental.site), the buying tool mentioned on the colophon
