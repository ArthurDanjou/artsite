<div align="center">

# [Arthur Danjou | Portfolio](https://arthurdanjou.fr/)

AI Research Intern at CMAP, Ecole Polytechnique. Personal portfolio built with Nuxt 4 and deployed to Cloudflare Workers.

[![Nuxt.js](https://img.shields.io/badge/Nuxt.js-00DC82?style=for-the-badge&logo=nuxt.js&logoColor=white)](https://nuxt.com/)
[![Vue.js](https://img.shields.io/badge/Vue.js-4FC08D?style=for-the-badge&logo=vue.js&logoColor=white)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://cloudflare.com/)

[🌐 Live](https://arthurdanjou.fr/) · [🐛 Issues](https://github.com/ArthurDanjou/artsite/issues)

</div>

## Overview

This repository contains my personal portfolio and research site. It presents my research focus, projects, talks, news, setup, and live homelab telemetry. Content lives in Markdown and JSON under `content/`, pages live under `app/pages/`, and the site is deployed to Cloudflare Workers.

## Tech Stack

- **Framework** — [Nuxt 4](https://nuxt.com/) with Cloudflare Workers preset
- **UI** — [Nuxt UI v4](https://ui.nuxt.com/) plus Tailwind CSS
- **Content** — [Nuxt Content](https://content.nuxt.com/) with Zod schemas in `content.config.ts`
- **Math** — remark-math and rehype-katex for formulas, plus Satori for OG images
- **SEO** — [@nuxtjs/seo](https://nuxtseo.com/) bundle (Robots, Sitemap, OG Image, Schema.org, Link Checker, SEO Utils, Site Config)
- **AEO** — [nuxt-ai-ready](https://nuxtseo.com/docs/ai-ready/getting-started/introduction) (`/llms.txt`, `/llms-full.txt`, `.md` twins, `/sitemap.md`, MCP at `/mcp`, WebMCP, Content Signals, Agent Skills, IndexNow) plus [nuxt-skew-protection](https://nuxtseo.com/docs/skew-protection/getting-started/introduction) (polling + update prompt)
- **Data** — Cloudflare D1 through SQLite and Drizzle, with Cloudflare KV cache
- **Deployment** — [NuxtHub](https://hub.nuxt.com/) and Wrangler on Cloudflare
- **Package Manager** — [Bun](https://bun.sh/)
- **Composables** — [VueUse](https://vueuse.org/)
- **Icons** — [Iconify](https://iconify.design/)

## Getting Started

```bash
# Install
bun install

# Dev server
bun run dev

# Production build
bun run build

# Preview the production build with Wrangler
bun run preview

# Lint
bun run lint

# Generate Cloudflare types, build, and deploy
bun run deploy
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

```env
NUXT_HA_URL=           # Home Assistant instance URL
NUXT_HA_TOKEN=         # Home Assistant long-lived access token
NUXT_DISCORD_USER_ID=  # Discord user ID for activity
NUXT_WAKATIME_*        # WakaTime API keys (optional)
NUXT_AI_READY_RUNTIME_SYNC_SECRET=  # Stable secret for /__ai-ready/* admin endpoints (required when cron/runtimeSync is enabled)
NUXT_INDEX_NOW_KEY=    # 32-char hex key for IndexNow submissions (optional)
NUXT_INDEX_NOW_SITE_URL=https://arthurdanjou.fr
NUXT_PUBLIC_AUTHENTIK_URL=https://auth.arthurdanjou.fr   # custom login page
NUXT_PUBLIC_AUTHENTIK_FLOW_SLUG=default-authentication-flow
```

Only `NUXT_HA_URL` plus `NUXT_HA_TOKEN` are needed for the live status widget. The site works without any env vars.

### Custom Authentik login (prototype)

`/auth/login` renders an Authentik flow with Nuxt UI. The browser calls the same-origin Worker route `/api/auth/flow`, which proxies `GET/POST /api/v3/flows/executor/<slug>/` and keeps Authentik's cookies and CSRF header in an HttpOnly cookie. The `query` parameter is forwarded unchanged so external OIDC applications keep their authorization parameters.

Two limits of this prototype: only the identification, password, TOTP validation and TOTP enrollment stages are rendered (other stages fall back to Authentik's own executor), and the session lives on this origin. For an OIDC flow started by another app the final redirect still reaches that app with its code, but a first-party login here does not create an `auth.arthurdanjou.fr` browser session, so other apps would still ask Authentik to sign in.

## Project Structure

```
artsite/
├── app/
│   ├── components/
│   │   ├── AppHeader.vue
│   │   ├── AppFooter.vue
│   │   ├── AppBackground.vue
│   │   ├── ThemeSwitcher.vue
│   │   ├── content/             # MDC components (HoverText, ProjectCard, TalkCard, ProseH1, ProseH2, ProseIcon)
│   │   ├── home/                # Homepage sections (Name, Skills, Quote, CatchPhrase, Link, live widgets)
│   │   └── OgImage/             # Pergel.satori template for social images
│   ├── composables/             # useContent helper
│   ├── pages/
│   │   ├── index.vue            # Home
│   │   ├── links/
│   │   │   └── index.vue        # /links
│   │   ├── research.vue         # /research
│   │   ├── publications.vue     # /publications
│   │   ├── projects/
│   │   │   ├── index.vue        # /projects
│   │   │   └── [slug].vue       # /projects/[slug]
│   │   ├── telemetry.vue        # /telemetry
│   │   └── uses.vue             # /uses
│   └── app.vue
├── content/
│   ├── index.md                 # Homepage content
│   ├── research.md              # Research page
│   ├── publications.md          # Publications and talks page
│   ├── publications.json        # Publications data feeding the publications page
│   ├── talks.json               # Talks data
│   ├── uses.md                  # Hardware and software setup
│   ├── telemetry.md             # Live telemetry page
│   ├── projects/*.md            # Project pages
│   ├── skills.json              # Skills data
│   ├── languages.json           # Languages data
│   ├── contact.json             # Contact links
│   └── links/*.json             # Short links, one file per link (edited in Nuxt Studio)
├── server/
│   ├── api/                     # Read endpoints (projects, skills, talks, languages, contact, stats, activity)
│   │   ├── __sitemap__/         # Dynamic sitemap source (project URLs)
│   │   └── ha/                  # Home Assistant proxy (status, media, media-cover, monitors)
│   ├── routes/
│   │   ├── indexnow-key.txt.get.ts  # IndexNow ownership verification
│   │   └── qr/[slug].get.ts     # SVG QR code for a short link
│   ├── middleware/
│   │   ├── 05-links-host.ts     # Short link redirects on links./go.
│   │   └── 10-errors-guard.ts   # errors. host routing
│   ├── plugins/
│   │   ├── ai-ready-markdown.ts # mdream excludes + .md provenance footer
│   │   └── indexnow.ts          # Submit changed pages to IndexNow on reindex
│   ├── utils/
│   │   ├── indexnow.ts          # IndexNow submission helper
│   │   ├── links.ts             # Click tracking (link_clicks inserts)
│   │   └── request-host.ts      # Actual request host on Cloudflare
│   └── db/
│       ├── schema.ts            # Drizzle schema for link_clicks
│       ├── seed-links.json      # Historical Dub import (content files are the source of truth)
│       └── migrations/          # SQLite migrations
├── skills/
│   └── portfolio/SKILL.md       # Agent Skill published via AI Ready discovery
├── types/                       # TypeScript definitions plus navigation config
├── nuxt.config.ts
├── content.config.ts            # Content collections with Zod schemas
├── wrangler.jsonc               # Cloudflare Workers config
├── wrangler.dev.jsonc           # Dev-only Wrangler config
└── package.json
```

## Pages

| Route                        | Description                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------- |
| `/`                          | Home with research focus, skills, news, and quotes                                    |
| `/research`                  | Research interests and thesis direction                                               |
| `/publications`              | Publications and talks, with slides when available                                    |
| `/projects`                  | Project portfolio grouped by type                                                     |
| `/projects/[slug]`           | Individual project page                                                               |
| `/links`                     | Link hub, also served at the root of `links.arthurdanjou.fr` and `go.arthurdanjou.fr` |
| `/telemetry`                 | Live homelab telemetry with environment, status, and activity                         |
| `/uses`                      | Hardware, software, and homelab infrastructure                                        |
| `https://cv.arthurdanjou.fr` | Hosted resume                                                                         |

## Links & Short URLs

Links live in `content/links/*.json`, one file per link, and are edited in Nuxt Studio (GitHub OAuth, form generated from the `links` collection schema). Publishing commits to GitHub and triggers the Cloudflare deployment. The public hub is `/links`; the root of `links.arthurdanjou.fr` and `go.arthurdanjou.fr` redirects to it, and every other single-segment path on those hosts is treated as a short link.

Every redirect is recorded in the D1 `link_clicks` table (country, referrer, device, browser, OS) with bot filtering. `/qr/:slug.svg` returns a QR code for the public short URL. The historical Dub import lives in `server/db/seed-links.json`; regenerate its SQL with `bun scripts/generate-links-seed.ts > server/db/migrations/sqlite/0001_seed_links.sql`.

## Content Model

Page collections use `pageSeoSchema` and pair one Markdown file with one page component. The SEO title and description come from the Markdown frontmatter, following the `research` pattern. Data collections back the portfolio sections and the homepage skills grid.

## API Overview

The server exposes read-only public JSON endpoints and a Home Assistant proxy under `server/api/ha/`. Responses are cached through Cloudflare KV where configured.

## SEO & AEO

- **Crawl** — `/robots.txt` (allows search and RAG/grounding, refuses AI training via `Content-Usage` / `Content-Signal`), `/sitemap.xml` (28 URLs incl. all `/projects/:slug` via `server/api/__sitemap__/urls.ts`).
- **Share** — Satori OG images (`Pergel.satori`), canonical URLs, Schema.org `Person` identity, breadcrumbs and per-project `Article`.
- **AI Ready** — `/llms.txt` + `/llms-full.txt`, every route as `.md`, `/sitemap.md`, `rel="describedby"` headers, D1-backed index restored from the build dump, `/mcp` tools (`list_pages`, `search_pages`, `get_page_markdown`), WebMCP, SEP-2127 server card + `/.well-known/ai-catalog.json`, RFC 9727 `/.well-known/api-catalog`, Agent Skill `portfolio`, runtime sync (`/__ai-ready/*`, cron every 5 min) and IndexNow submission on `contentChanged`.
- **Skew Protection** — polling every 5 min with `<SkewNotification>` prompt; previous build assets cached in CI (`node_modules/.cache/nuxt-seo`).

Verify after deploy: `/llms.txt`, `/llms-full.txt`, `/sitemap.md`, `/research.md`, `/robots.txt`, `/sitemap.xml`, `/mcp` (Streamable HTTP), `/indexnow-key.txt` (once `NUXT_INDEX_NOW_KEY` is set).

## Deployment

The site builds with Nuxt and deploys to Cloudflare Workers with Wrangler. Pull requests get a versioned preview URL through the Cloudflare workflow. The production domain is served from `arthurdanjou.fr`.

## License

[MIT](./LICENSE) © Arthur Danjou
