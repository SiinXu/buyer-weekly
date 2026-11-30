# Buyer Weekly

买手周报。A static folio of independent designer labels, trade fairs, and showroom dates, published by XU SIYIN for Incidental AI.

The public preview is [https://siinxu.github.io/buyer-weekly/](https://siinxu.github.io/buyer-weekly/). A future subdomain can serve the same build from the site root. This repository does not bind a custom domain.

## Pages

Ten languages, the same set as [skills.incidental.site](https://skills.incidental.site/): `en`, `zh-CN`, `zh-TW`, `ja`, `ko`, `ms`, `vi`, `fr`, `es`, `de`. Each language has its own indexable path, with `hreflang` in the pages and in `sitemap.xml`.

- `/{lang}/` current issue
- `/{lang}/calendar/` dated fairs, fashion weeks, showrooms, and deadlines
- `/{lang}/archive/` earlier issues
- `/{lang}/issues/{id}/` one issue
- `/{lang}/colophon/` how the folio is made
- `/llms.txt`, `/feed.xml`, `/data/calendar.json`

## Data

`npm run pipeline` fetches public pages, checks `robots.txt` first, and writes JSON under `data/`. Every card keeps the source URL and the time it was fetched. Summaries are generated for this folio from those facts. They are not copies of the articles. If a source fails, and an older snapshot exists, that snapshot is kept and the page says so.

- Weekly issue: Mondays 06:15 UTC (`.github/workflows/weekly-issue.yml`)
- Calendar refresh: daily 05:20 UTC (`.github/workflows/daily-calendar.yml`)
- Pages deploy: push to `main` (also `leetcode` if that branch exists), and after either data workflow succeeds (`.github/workflows/pages.yml`)

A push made with the default `GITHUB_TOKEN` does not start another `push` workflow. The Pages workflow also listens to `workflow_run`, so a data commit still rebuilds the site.

## Build

```bash
npm ci
npm run pipeline   # network; refreshes data/
npm run build      # writes dist/
npm test
```

`BASE_PATH` defaults to `/buyer-weekly`. Set `BASE_PATH=` (empty) and `SITE_ORIGIN=https://buyer.example` when the site is served from a subdomain root. `SUBSCRIBE_ENDPOINT` defaults to `https://stats.incidental.site/api/subscribe` and `SUBSCRIBE_SITE` defaults to `buyer-weekly`.

## Subscribe

The form posts to the same endpoint documented by `https://stats.incidental.site/subscribe.js`: `POST /api/subscribe` with `email`, `site`, `lang`, `source`, `t`, and `hp`. `mail-api.incidental.site` answers `/api/*` with `Invalid address credential` and is not a public subscribe API. As of the first issue, `site: "buyer-weekly"` is not on the allowlist (`err: "site"`). The form says so and does not pretend the address was stored. `events.js` is left as a comment until this host is allowlisted.
