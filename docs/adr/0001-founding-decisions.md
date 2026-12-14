# ADR 0001: Founding decisions

**Status:** Draft for review · **Date:** 13 Dec 2026

These are the decisions behind the [architecture](../architecture.md).

**Critical** decisions shape the deployment or the code structure and are
expensive to change later. **Important** ones are easy to change but worth
fixing early.

## Same origin: Caddy in the web container proxies /api (critical)

The web service serves the build and reverse-proxies `/api/*` to
`api.railway.internal` over Railway's private network. The API gets no public
domain.

**Why:** there's no CORS, no cross-site cookie setup, and one less public attack
surface. The browser sees one site.

Instead of a public api subdomain with CORS and `SameSite=None` cookies.

## Auth uses Django sessions with CSRF, not JWTs (critical)

Log in through a session endpoint. The client sends `X-CSRFToken` on every
unsafe request. With one staff user, `identity` is Django's built-in User plus
an `is_staff` check: no roles, sign-up or user management pages.

**Why:** same origin makes this the simplest secure option. There are no tokens
in localStorage and no refresh flow to build.

Instead of JWTs, which only pay off with several clients or third-party callers.

## Public read, staff-only write (critical)

Every analytics page works without an account. Only the `/admin/imports` page
and write endpoints need a staff session. Create your account with
`createsuperuser`, not through the app.

**Why:** it's a portfolio piece, so a reviewer should see real dashboards in one
click without signing up.

Instead of putting the whole app behind a login.

## Lines come from MoneyPuck's line and pairing files (critical)

MoneyPuck has no shift data, so the overlapping-shift method can't run on it.
Import its season and game-by-game line/pairing files instead. `analytics`
resolves each row to a Line Subject keyed by team, season and the sorted set of
player IDs.

**Why:** line stats are already aggregated upstream, and MoneyPuck handles the
overlap at line changes. Your job becomes getting line identity right, so the
same three players are one line across files and seasons.

Instead of adding NHL shift charts as a second source. If you do later, keep the
guard: ignore time together below a few seconds around changes and require a
minimum combined TOI before a combination counts as a line.

## Imports are idempotent and replace by file type and season (critical)

Each MoneyPuck file type (skaters, goalies, lines, teams, game-by-game, shots,
player lookup) has an import profile that recognises it by its header row.
Re-importing a file replaces that season's rows for that file type in one
transaction.

**Why:** MoneyPuck refreshes current-season files, so you'll upload the same file
many times. Uploading it again must give the same result, never duplicate rows.

Instead of append-only imports, which double-count the first time a refreshed
file is uploaded.

## Credit MoneyPuck, keep it non-commercial, don't commit its data (critical)

Show "Data: MoneyPuck.com" in the footer and under every chart and table. Keep
raw CSVs out of the repository: tests use small made-up fixtures in MoneyPuck's
column format, and the seed command reads files you've downloaded locally.

**Why:** MoneyPuck offers the data free for non-commercial use and asks for clear
credit wherever it's used. A public portfolio repo full of their CSVs would be
redistribution.

Instead of automating downloads. Keep manual uploads unless MoneyPuck approves
something else.

## OpenAPI is the contract, and TypeScript types are generated (critical)

DRF with drf-spectacular produces the schema. openapi-typescript generates
`schema.d.ts`, and openapi-fetch gives a typed client. CI fails if the
generated types are out of date.

**Why:** an API change that breaks the client fails the build instead of failing
in the browser.

Instead of hand-written types, or Django Ninja (also good, with Pydantic schemas
and built-in OpenAPI, but less widely recognised).

## Background work runs in a worker on Django Tasks (critical)

Use Django 6.0's `@task` API with the django-tasks database backend. A worker
service runs `db_worker` from the API image.

**Why:** CSV parsing and metric recompute are too slow for a request. Django 6.0
defines tasks but doesn't run them, so a backend and a worker process are still
needed. The database backend avoids adding Redis.

Instead of Celery with Redis, which brings more moving parts than this load
needs.

## Raw CSVs go straight to a Railway bucket (critical)

The admin page asks the API for a presigned URL and uploads the file directly to
the bucket. Then it tells the API to start the import. Import jobs keep the
object key so a failed import can be re-run.

**Why:** season shot files hold hundreds of thousands of rows. Sending them
through Caddy and gunicorn risks timeouts, and a bucket keeps the original file
for reprocessing.

Instead of uploading through Django, or a Railway volume, which ties files to
one service. The bucket needs a CORS rule allowing PUT from your domain.

## Store MoneyPuck's metrics; compute only what's yours (critical)

Keep xG, Corsi and other provider numbers as imported facts, tagged with their
source. `analytics` computes only derived views: per-60 rates, rolling game
windows, line identity and situation splits.

**Why:** recomputing xG would put your numbers in conflict with the source you
credit. The interesting engineering is in identity, windows and comparisons.

Instead of rebuilding metrics from shot-level data. Shot data still feeds shot
maps.

## Bulk load through staging tables (important)

The worker streams each file into a staging table with Postgres `COPY`,
validates it there, then swaps it into module tables per season.

**Why:** it's fast on the 100k-row-plus shot files, and bad rows are caught
before they touch real data.

Instead of saving rows one at a time through the Django ORM.

## No foreign keys across modules (critical)

Modules refer to each other by ID columns and call through `contract.py`. Tables
are prefixed with each Django app's label.

**Why:** cross-module foreign keys are where a modular monolith quietly turns
into one big model. This keeps a module extractable.

Instead of a Postgres schema per module, which is clean on paper but fights
Django's migration defaults.

## The web build context is the repo root (critical)

The web service on Railway uses the root directory with Dockerfile path
`apps/web/Dockerfile`, and watch paths cover `apps/web/**`, `packages/ui/**`
and `packages/config/**`.

**Why:** the client needs the UI package's source and the shared `tsconfig` at
build time. A web service rooted at `apps/web` can't see them.

Instead of publishing `@forecheck/ui` to a registry, which adds a release step
for no benefit here.

## TanStack Router with typed search params (important)

Use file- or code-based routes per page folder. Filters are validated search
params, and route loaders prefetch with `queryClient.ensureQueryData`.

**Why:** analytics pages are mostly filters. Typed URL state and Query
integration fit that better than anything else.

Instead of React Router, which is just as valid and better known. Pick one and
record it in an ADR.

## Tokens as CSS variables, themed by data-theme (important)

Arena (dark) and Ice (light) set variables, and Tailwind's `@theme inline` maps
utilities onto them.

**Why:** components stay free of `dark:` variants, and Storybook can switch
themes with one attribute.

Instead of the `dark:` variant on every component.

## Migrations run before each API deploy (important)

Run `python manage.py migrate` as the api service's pre-deploy command. The
worker never runs migrations.

**Why:** only one place applies schema changes, and a failed migration stops the
deploy before traffic moves.

Instead of migrating in the container's start command, where every replica races
to do it.

## One Railway environment: production, deployed from main (critical)

Railway watches `main` only, with wait-for-CI on. Local development is the only
other environment, so `compose.yaml` runs the same images, Postgres version and
storage API as production.

**Why:** there's one staff user and no outside traffic to protect from a staging
run, so parity with local dev gives the same safety for less upkeep.

Instead of a staging environment. The cost is that a migration's first run
against real data happens in production. The next decision covers that.

## Migrations stay backward-compatible, with a dump before risky releases (critical)

Split changes that rename or drop columns over two releases: add the new column
first, then remove the old one once nothing uses it. Before merging a release
that contains migrations, take a `pg_dump` of production and restore it locally
to rehearse the migration.

**Why:** with no staging environment, restoring the dump locally is your
rehearsal, and the dump itself is your way back.

Instead of trusting migrations tested only against seed data.

## One S3 API: RustFS locally, Railway Buckets in production (important)

django-storages and the presigned-upload code read the endpoint, keys, bucket
name and **addressing style** from environment variables. Locally that's RustFS
in Compose; in production, Railway's reference variables.

**Why:** RustFS uses path-style URLs by default, while Railway Buckets use
virtual-hosted URLs. If addressing style is hard-coded, uploads work in one
environment and fail in the other. Set CORS for presigned PUTs on both.

Instead of local file storage in development, which would never exercise the
presigned-upload path.
