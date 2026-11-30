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

## How to verify

```bash
npm run build
npm test
curl -s https://buyer.incidental.site/robots.txt
```

After deploy, confirm the blocked agents have `Disallow: /`, that Googlebot and Bingbot still have `Allow: /` plus `Disallow: /data/`, and that `https://buyer.incidental.site/data/calendar.json` is not the published file. `npm test` checks the same rules on `dist/`.
