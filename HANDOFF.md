# Handoff

Buyer Weekly is a static site at https://buyer.incidental.site/. Scheduled jobs are plain Node parsers. They do not call a language model or any AI API.

## Schedules

| File | Cron | What it does |
| --- | --- | --- |
| `.github/workflows/hourly-refresh.yml` | `17 * * * *` | Refresh the latest notes and the calendar, keep the previous snapshot if a fetch fails, redeploy Pages. Concurrency group `buyer-weekly-hourly`, cancel-in-progress false. |
| `.github/workflows/weekly-issue.yml` | `15 6 * * 1` | Monday issue. Concurrency group `buyer-weekly-weekly`, so it does not wait on the hourly job. |
| `.github/workflows/keepalive.yml` | `0 9 1 * *` | Timestamp commit with `contents: write`, so GitHub does not disable the crons after 60 days without activity. |
| `.github/workflows/pages.yml` | push to `main` | Build and deploy. |

## Anti-scraping

`robots.txt` in the published site:

- Disallow every path for GPTBot, CCBot, ClaudeBot, anthropic-ai, Google-Extended, Bytespider, PerplexityBot and Amazonbot.
- Allow Googlebot, Bingbot and `*` to crawl pages.
- Disallow `/data/` for Googlebot, Bingbot and `*`.
- Sitemap: `https://buyer.incidental.site/sitemap.xml`.

The subscribe form posts only after 1700ms and sends an empty honeypot field `hp`. The pipeline does not collect personal data.

## Data pages

The repo keeps `data/latest.json` and `data/calendar.json` so a failed fetch can keep the last good snapshot. The site does not publish those whole files. It publishes pages of 50 items:

- `/data/feed/{lang}/index.json` and `/data/feed/{lang}/1.json`
- `/data/calendar/{lang}/index.json` and `/data/calendar/{lang}/1.json`

A later page is fetched only when someone asks for more.

## Images

Before this pass the live folio was a text list: one small line drawing, hairline rules between items, and no photographs. The first screen is now a paper-grain cover with the lead photograph, the issue number, and a line illustration. Stories sit in a bento (large photo cards, thumbnail briefs, a burgundy / ochre / ink count band, and a dated agenda). Cards, buttons, tags and inputs are colour blocks with radius and shadow. There is no structural hairline.

Each fetch stores `imageUrl` from the source page `og:image`, `twitter:image`, or the first real article image, plus `imageCredit` (the source name) and `imageCreditUrl` (the article or official event page). The hourly job runs the same image step. Tracking pixels, store badges and logos are dropped. If a picture is missing or fails to load, the card shows the category line drawing. The credit line is `Image: WWD` (translated) and links to the original page. No stock photo and no generated photo is used as a stand-in for a real event.

Image size (2026-11-30): `scripts/lib/image.mjs` swaps WordPress / Photon renditions (`-150x150.png`, `?resize=1000,563`, `?w=1000&h=563&crop=1`) for the large original, keeping a pixel `crop=` region, then reads the real pixel size from the first bytes and stores `imageW` / `imageH`. The hourly job reuses last hour's size when the URL did not change. `node scripts/pipeline.mjs --images` re-sizes the images already in the data files. Pages never list a wsrv.nl width above the original (`capWidths`), the home cover goes to the newest story with an original of 1400px or more, and an image under 640px (1100px for the cover) is shown at no more than 1.25x its width on a blurred copy of itself. Event cards without an image get a typographic cover that carries the name, so the card body drops its title (`npm test` checks this).

## How to verify

```bash
npm run build
npm test
curl -s https://buyer.incidental.site/robots.txt
```

After deploy, confirm the blocked agents have `Disallow: /`, that Googlebot and Bingbot still have `Allow: /` plus `Disallow: /data/`, and that `https://buyer.incidental.site/data/calendar.json` is not the published file. `npm test` checks the same rules on `dist/`.
