# Forecheck architecture

**Status:** Draft for review · **Updated:** 13 Dec 2026 · **Scope:** repository
layout, module boundaries, deployment · **Data:** MoneyPuck.com, credited on
every view

Forecheck is one monorepo deployed as three Railway services. The **web**
container serves the React build and forwards `/api` to a private Django API.
The browser only ever talks to one origin, so login stays a plain session
cookie with no CORS setup. The OpenAPI schema is the contract between the client
and the API, and CI fails if they drift apart. All data comes from MoneyPuck
CSVs that one staff user uploads, covering several NHL seasons.

The reasoning behind this design is in
[ADR 0001](adr/0001-founding-decisions.md).

## System diagram

```mermaid
flowchart LR
  browser["Browser<br>forecheck.app"]
  subgraph railway["Railway project (private network)"]
    web["web (public domain)<br>Caddy + Vite build<br>/ → SPA<br>/api/* → api"]
    api["api (private)<br>Django modular monolith, gunicorn<br>identity, ingest, league, analytics, insights"]
    worker["worker<br>same image as api, runs db_worker"]
    db[("Postgres<br>module tables + task queue")]
    bucket[("Bucket<br>raw CSV uploads, private, S3-compatible")]
  end
  browser -- HTTPS --> web
  web -- api.railway.internal --> api
  api --> db
  api --> bucket
  worker --> db
  worker --> bucket
  browser -. presigned PUT .-> bucket
```

Only **web** has a public domain. The API, the worker and the database are
reachable only inside the Railway project. The bucket is private. The browser
reaches it only through a presigned URL.

## Repository

One monorepo, two apps, one shared package. The JavaScript side uses pnpm
workspaces and the Python side uses uv. The API doesn't depend on any
JavaScript package, so Railway can build it from `apps/api` alone. The web build
needs `packages/ui` and `packages/config`, so it builds from the repository root.

```text
forecheck/
├─ apps/
│  ├─ web/                  # React client (Vite) + Caddyfile + Dockerfile
│  └─ api/                  # Django project + Dockerfile, pyproject.toml, uv.lock, package.json (scripts)
├─ packages/
│  ├─ ui/                   # @forecheck/ui: components, theme.css, Storybook
│  └─ config/               # shared tsconfig, eslint, dependency-cruiser presets
├─ docs/
│  ├─ adr/                  # decision records
│  └─ architecture.md       # this document, with the module map
├─ compose.yaml             # local Postgres, RustFS, api, worker
├─ pnpm-workspace.yaml
├─ package.json             # root scripts: dev, lint, test, gen:api
├─ CLAUDE.md                # conventions for coding agents
└─ .github/workflows/ci.yml
```

## UI package

`@forecheck/ui` holds the Forecheck design system as React components. It's an
internal package that ships TypeScript source, so the web app's Vite build
compiles it directly and there's no separate library build to keep in sync. Run
`pnpm --filter @forecheck/ui storybook` to see every component in both themes.

```text
packages/ui/
├─ .storybook/
│  ├─ main.ts               # @storybook/react-vite
│  └─ preview.tsx           # imports theme.css, Arena/Ice toggle
├─ src/
│  ├─ theme.css             # tokens → Tailwind @theme
│  ├─ primitives/           # Button, Segmented, Tag, Input
│  ├─ data/                 # StatTile, StatTable, DataCredit, PercentileBar
│  ├─ hockey/               # Rink, ShotMap, LineCard, ScoutNote
│  │  └─ ShotMap/
│  │     ├─ ShotMap.tsx
│  │     ├─ ShotMap.stories.tsx
│  │     └─ ShotMap.test.tsx
│  └─ index.ts              # the public exports
└─ package.json             # exports "." and "./theme.css"
```

Rules for the package:

- Components take props and emit events. They never import React Query, the API
  client or anything from `apps/web`.
- Props use UI-level types such as `{ x, y, kind: "goal" | "shot" }`, not API
  DTOs. Pages map API data into them.
- Every exported component has a story. A component gets promoted here from a
  page folder once a second page needs it.
- Every chart and table renders `DataCredit` itself, so a page can't leave the
  MoneyPuck credit out.

### Theme

`src/theme.css` is the source of truth for the design tokens. Arena (dark) is
the default and `data-theme="ice"` switches to Ice (light). Utilities use the
token names, such as `bg-surface-100`, and Tailwind's default colours, fonts,
type sizes, radii and shadows are removed. Fonts are self-hosted through
`@fontsource`, so the app makes no font request to a third party.

### Tests

`pnpm --filter @forecheck/ui test` runs behaviour tests with Testing Library,
checks token contrast, and runs every story in Chromium once per theme with
axe violations failing the run.

## Web client

The client is organised by page, with data and transport pulled out. Pages own
screens. Everything they share sits in four folders outside `pages/`, and
imports only flow downward.

```text
apps/web/src/
├─ app/                     # app concerns, wired once
│  ├─ main.tsx
│  ├─ providers.tsx         # QueryClientProvider, theme, router
│  ├─ router.tsx            # route tree, typed search params
│  ├─ query-client.ts       # defaults: staleTime, retry, errors
│  ├─ session/              # useSession, RequireAdmin guard
│  ├─ shell/                # AppShell, Nav, ErrorBoundary
│  └─ styles.css
├─ api/                     # transport only
│  ├─ schema.d.ts           # generated from OpenAPI, never edited
│  ├─ client.ts             # openapi-fetch + CSRF header
│  └─ errors.ts             # ApiError, problem+json parsing
├─ data/                    # React Query, one folder per API module
│  ├─ league/     keys.ts  queries.ts
│  ├─ analytics/  keys.ts  queries.ts
│  ├─ insights/   keys.ts  queries.ts
│  ├─ ingest/     keys.ts  queries.ts  mutations.ts
│  └─ identity/   keys.ts  queries.ts  mutations.ts
├─ pages/
│  ├─ players/
│  │  ├─ PlayersPage.tsx
│  │  ├─ PlayerPage.tsx
│  │  └─ components/        # page-local pieces
│  ├─ teams/
│  ├─ lines/
│  ├─ compare/
│  └─ admin/
│     └─ imports/           # upload MoneyPuck CSV, job status, errors
└─ lib/                     # pure helpers: formatToi, per60
```

### Who can import what

| Layer | Rule |
| --- | --- |
| `pages/*` | Can use `data`, `@forecheck/ui`, `lib` and `app/session`. Never another page. |
| `data/*` | Can use `api`. Holds every query key, hook and cache rule. |
| `api/` | Can use the generated schema only. Knows nothing about React. |
| `lib/`, `ui` | Pure. They import nothing from the app. |

dependency-cruiser enforces this in CI, the same way import-linter does on the
Python side.

### React Query conventions

- **One key factory per module,** for example
  `analyticsKeys.subject(subject, filters)`. Invalidation targets factories,
  never hand-typed arrays.
- **Filters live in the URL.** Season, strength (5v5, PP, PK) and game window
  are typed search params, so every view can be shared and React Query keys come
  straight from the URL.
- **Cache rules follow the data.** League data such as names and rosters stays
  fresh for minutes. Metrics are treated as fresh until an import finishes, then
  the import mutation invalidates the `analytics` and `insights` keys.
- **Import jobs poll.** `useImportJob(id)` sets `refetchInterval` while the job
  is queued or running, and stops when it finishes.
- **No global store.** Server state lives in React Query, view state in the URL,
  and short-lived UI state in components.

## API

Five Django apps with one public contract each. Django finds models and
migrations at the app's root, so those stay there and count as infrastructure.
Pure domain logic goes in `domain/`, which has no Django imports. The public
facade is called `contract.py` rather than `api/`, because in a Django project
"api" already means the HTTP layer.

```text
apps/api/
├─ config/
│  ├─ settings/  base.py  dev.py  prod.py
│  ├─ urls.py               # everything under /api/
│  └─ wsgi.py
├─ forecheck/
│  ├─ shared/
│  │  ├─ kernel.py          # PlayerId, TeamId, GameId, SeasonId, Strength
│  │  └─ events.py          # event types + dispatch
│  ├─ identity/
│  ├─ ingest/
│  ├─ league/
│  ├─ analytics/
│  │  ├─ contract.py        # the ONLY import other modules use
│  │  ├─ domain/            # pure Python: Subject, line_identity.py, rates.py, windows.py
│  │  ├─ application/       # use cases: replace_season_facts, derive_season
│  │  ├─ models.py          # persistence
│  │  ├─ migrations/
│  │  ├─ repositories.py
│  │  ├─ http/              # DRF views, serializers, urls.py
│  │  ├─ tasks.py           # @task functions run by the worker
│  │  └─ tests/
│  └─ insights/
├─ .importlinter
├─ manage.py
└─ pyproject.toml
```

### Boundaries enforced by tooling

- **Data flows one way:** `ingest` → `insights` → `analytics` → `league` →
  `identity`. A module imports only modules to its right. import-linter
  enforces this.
- **Domain code has no Django.** `analytics.domain` and `league.domain` import
  neither `django` nor `rest_framework`. import-linter enforces this too.
- **Contracts only.** A module may import another module's `contract` and
  nothing deeper. A short pytest architecture test enforces this.

### Database rules

- **No foreign keys across modules.** `analytics` stores a `player_id` as a plain
  column, not as a `ForeignKey` to `league.Player`. Joins between modules happen
  in application code through a contract.
- **Tables are prefixed by app label,** as Django does by default
  (`league_player`, `analytics_subjectmetric`). That gives a clear owner per
  table without the extra work of a Postgres schema per app.
- **Metrics are stored, not computed per request.** `analytics` writes
  MoneyPuck's facts and its own derived rows after each import, and `insights`
  reads them. Page loads never re-aggregate shot data.
- **Every key starts with season.** Fact tables are unique on season, file type
  and the subject or game key, which makes replacing one season's data a single
  delete-and-insert.
- **NHL player IDs are the natural keys** in `league`, as MoneyPuck uses them,
  so there is no ID-matching layer.
- **Playoffs are recorded, not split out.** MoneyPuck's `isPlayoffGame` is
  stored on each game and shot, and is never part of a key.

## Import flow

A CSV import travels one way, from upload to refreshed pages. It crosses every
module, runs in the background, and the client knows when it's done.

1. **Upload.** The admin imports page gets a presigned URL from
   `/api/ingest/uploads` and PUTs the MoneyPuck CSV straight into the bucket. It
   then posts the object key to `/api/ingest/imports`. `ingest` creates an
   ImportJob and enqueues `parse_import` in the same transaction.
2. **Detect and validate.** The worker reads the header row to choose the import
   profile (for example skaters, lines or shots) and the season. It streams the
   rows into a staging table with `COPY` and validates them. Bad rows go to the
   job's error report, which the client shows in a table.
3. **Hand off.** `ingest` calls `league.contract.upsert_players(...)` using NHL
   player IDs, then
   `analytics.contract.replace_season_facts(profile, season, rows)`. It never
   writes another module's tables.
4. **Derive.** `analytics` enqueues `derive_season`. It resolves line and pairing
   rows to Line Subjects, then computes per-60 rates and rolling windows for
   every Subject: player, line, pairing and team.
5. **Refresh views.** A `MetricsUpdated` event enqueues the `insights` rebuild of
   percentile baselines and comparisons.
6. **Client catches up.** `useImportJob` sees the job finish, stops polling, and
   invalidates the analytics and insights query keys. Open pages refetch on
   their own.

**Why no separate outbox:** the task queue lives in the same Postgres database.
A task enqueued inside the import transaction commits or rolls back with the
data, so the queue table already does the outbox's job. If you ever move to an
external broker such as Redis, enqueue with `transaction.on_commit` instead.

## Railway

Three services from two images. Both apps are containerised, and the client
deploys as its own service. The worker reuses the API image with a different
start command, so there's no third image to maintain.

| Service | Build | Start | Networking | Watch paths |
| --- | --- | --- | --- | --- |
| web | `apps/web/Dockerfile`, root = repo | Caddy (image default) | Public domain; `API_HOST` and `API_PORT` as reference variables | `apps/web/**`, `packages/ui/**`, `packages/config/**` |
| api | `apps/api/Dockerfile`, root = `apps/api` | gunicorn; pre-deploy: migrate | Private only; health check at `/api/health` | `apps/api/**` |
| worker | Same as api | `python manage.py db_worker` | Private only; no port | `apps/api/**` |
| Postgres | Railway database | n/a | Private; `DATABASE_URL` referenced by api and worker | n/a |
| Bucket | Railway bucket | n/a | Private; S3 credentials referenced by api and worker | n/a |

## Open questions

- **How do line files name players?** Open one MoneyPuck lines file and see
  whether each row has player IDs or only surnames. If it's only names, line
  identity needs a matching step against the player lookup file, scoped by team
  and season.
- **Do season totals include playoffs?** Season totals come from MoneyPuck's
  season-level files, and rolling windows come from game-by-game rows. If one
  includes playoffs and the other doesn't, sum the game rows the same way the
  season files do, so the two never disagree on the same page.
