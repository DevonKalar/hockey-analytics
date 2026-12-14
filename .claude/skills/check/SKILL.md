---
name: check
description: Run the same checks CI runs (lint, types, module boundaries, OpenAPI drift, tests, Docker builds) and report each result. Use before opening a PR, after finishing a change, or when the user asks whether the code passes.
---

# Check

Run what CI runs, from the repository root. CI runs on every pull request into
`dev` or `main` and on every push to `main`. Once `.github/workflows/ci.yml`
exists it is the source of truth: where it differs from the table below, run
what it runs and fix this skill.

## Which state is each check in?

Decide this for every row before running anything.

| State | Meaning | Action |
| --- | --- | --- |
| **Ready** | The code and the command exist | Run it |
| **Not set up** | The code it checks doesn't exist on this branch | Skip, report as "not set up", never as passed |
| **Broken** | The code exists but the command or its config is missing | **Stop and report.** This is a failure |

## Checks

Root `package.json` holds the JavaScript scripts. Read it to see what they
already cover, and don't run a tool twice.

| # | Check | Needs | Command |
| --- | --- | --- | --- |
| 1 | Format | `package.json` | `pnpm format:check` |
| 2 | Lint | `package.json` | `pnpm lint` |
| 3 | Types | `package.json` | `pnpm typecheck` |
| 4 | Module boundaries | `package.json` | `pnpm boundaries` |
| 5 | Contract-only imports | a module with a `contract.py` | the pytest architecture test |
| 6 | OpenAPI drift | OpenAPI schema generation in `apps/api` | `pnpm gen:api`, then `git diff --exit-code -- apps/web/src/api/schema.d.ts` |
| 7 | API tests | Python test files | `uv run --directory apps/api pytest` |
| 8 | Web and UI tests | JS test files | `pnpm test` |
| 9 | Storybook build | `packages/ui` stories | `pnpm --filter @forecheck/ui build-storybook` |
| 10 | API image | `apps/api/Dockerfile` | `docker build apps/api` |
| 11 | Web image | `apps/web/Dockerfile` | `docker build -f apps/web/Dockerfile .` |

Rows 1 to 4 cover both languages: each root script also runs the matching
script in `apps/api/package.json`. To check one side only, use
`pnpm --filter @forecheck/api <script>`.

Row 8 also runs every story, with its accessibility checks, in both themes.
It needs a browser once per machine:
`pnpm --filter @forecheck/ui exec playwright install --only-shell chromium`.

Run `pnpm install --frozen-lockfile` first. When you add the code a row needs,
add its command to the CI workflow in the same PR.

- API tests need Postgres: `docker compose up -d --wait` first, using the
  database service name in `compose.yaml`.
- Check 6 compares against the last commit. A difference on a dirty tree can be
  your own uncommitted regeneration: read the diff before calling it drift.

## Failures

Run every ready check even after one fails, so the report is complete. Never
rerun to get a pass, and never skip, disable or loosen a check to make it pass.

## Report

One line per row: passed, failed, or not set up. For each failure give the
command and the first real error. Say plainly when the result is partial, for
example "7 passed, 6 not set up".
