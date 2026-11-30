# Buyer Weekly

买手周报。A static folio of independent designer labels, trade fairs, and showroom dates, published by Incidental AI.

The site is [https://buyer.incidental.site/](https://buyer.incidental.site/). The build uses an empty base path and writes `CNAME` into the Pages artifact.

## Pages

Ten languages, the same set as [skills.incidental.site](https://skills.incidental.site/): `en`, `zh-CN`, `zh-TW`, `ja`, `ko`, `ms`, `vi`, `fr`, `es`, `de`. Each language has its own indexable path, with `hreflang` in the pages and in `sitemap.xml`.

- `/{lang}/` current issue
- `/{lang}/calendar/` dated fairs, fashion weeks, showrooms, and deadlines
- `/{lang}/archive/` earlier issues
- `/{lang}/issues/{id}/` one issue
- `/{lang}/colophon/` how the folio is made
- `/llms.txt`, `/feed.xml`, `/data/calendar.json`

## Data

`npm run pipeline` updates from public pages, checks `robots.txt` first, and writes JSON under `data/`. It is plain RSS and HTML parsing. It does not call a language model or any AI API, and it does not need an AI key. Every card keeps the source URL and the time it was fetched. Summaries are generated for this folio from those facts. They are not copies of the articles. If a source fails, and an older snapshot exists, that snapshot is kept, the error is logged, and the page is not emptied.

`data/latest.json` and `data/calendar.json` each carry `fetched_at`. The pages turn that into “updated N minutes ago” in the browser, and refresh the phrase every minute.

- Latest notes and calendar: every hour at minute 17 (`.github/workflows/hourly-refresh.yml`, `17 * * * *`). This job also rebuilds and redeploys Pages. Its concurrency group is `buyer-weekly-hourly`.
- Weekly issue: Mondays 06:15 UTC (`.github/workflows/weekly-issue.yml`, `15 6 * * 1`). Its concurrency group is `buyer-weekly-weekly`, so it does not queue behind the hourly job.
- Keepalive: 09:00 UTC on the 1st of each month (`.github/workflows/keepalive.yml`, `0 9 1 * *`). It writes a timestamp commit with `contents: write`, so GitHub does not disable the crons after 60 quiet days.
- Pages deploy on push to `main`: `.github/workflows/pages.yml`

A push made with the default `GITHUB_TOKEN` does not start another `push` workflow. The hourly job deploys Pages itself.

## Build

```bash
npm ci
npm run pipeline   # network; refreshes data/
npm run build      # writes dist/
npm test
```

`BASE_PATH` defaults to empty. `SITE_ORIGIN` defaults to `https://buyer.incidental.site`. `SUBSCRIBE_SITE` defaults to `buyer`.

## Subscribe

```http
POST https://stats.incidental.site/api/subscribe
Content-Type: application/json
Origin: https://buyer.incidental.site

{
  "email": "reader@example.com",
  "site": "buyer",
  "lang": "zh-CN",
  "source": "/zh-CN/",
  "t": 1764470000000,
  "hp": ""
}
```

`t` is `Date.now()` from when the form was drawn. The browser waits until at least 1700ms after `t` before sending. `hp` stays empty. A new address returns `{ "ok": true }`. An address already on the list returns `{ "ok": true, "status": "already" }`. A bad address returns `{ "ok": false, "err": "email" }`. Too many tries return `rate_limited` or `too_fast`. The page shows those states. It does not say the address was left unsaved.
