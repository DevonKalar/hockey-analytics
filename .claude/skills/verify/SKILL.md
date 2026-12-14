---
name: verify
description: Verify a change by using it in the running app or Storybook, not only by running tests. Use after changing anything in apps/web, apps/api or packages/ui, or when asked to run, start, screenshot or try out Forecheck.
---

# Verify a change

`check` proves the existing tests pass. This skill proves your change does what
it should. If a command or file below is missing, stop and report which one.

## 1. Confirm the target is local

Read `apps/web` and `apps/api` env files before running anything that writes.
`DATABASE_URL` and `AWS_ENDPOINT_URL` must point at localhost or a Compose
service. Production is the only Railway environment, so a remote value means you
would be writing to production. Stop and tell the user.

## 2. Pick the smallest setup

| Change | Setup |
| --- | --- |
| A component in `packages/ui` | Storybook only: `pnpm --filter @forecheck/ui storybook` |
| A page, or API behaviour a page shows | Full stack |
| An endpoint or task with no page | Full stack, then call it and read the database |

## 3. Start the full stack

Run long-lived processes with `run_in_background`.

```bash
docker compose up -d --wait   # Postgres, RustFS, api, worker
pnpm dev                      # Vite, proxies /api to localhost:8000
```

Ready when `curl -sf http://localhost:8000/api/health` succeeds.

**Data:** seed with the seed command from `apps/api` (see its
`management/commands/`). It imports the MoneyPuck files the user downloaded to
the git-ignored `data/` folder. If `data/` is empty, ask the user for the files.
Don't download them yourself and don't commit them.

**Admin pages** need a staff account: `createsuperuser` in the api container.
Use a throwaway local password.

## 4. Drive the change

Use the browser tools available in the session. Exercise the behaviour you
changed, then the empty, loading and error states.

For an import change, follow the whole flow: upload, job status, error report,
then the page refreshing on its own. Upload the same file twice and confirm the
row counts don't change.

## 5. Visual and accessibility review

Required for any UI change. Take screenshots and look at them.

- Both themes, Arena (dark) and Ice (light).
- Widths of 375, 768 and 1280 px, with no horizontal page scroll.
- Keyboard only: every control is reachable, in a sensible order, with a visible
  focus ring.
- Controls and charts have accessible names. Colour is never the only signal.
- Compare spacing, type and colour with the design. Ask for the design if you
  don't have it.
- Every chart and table shows "Data: MoneyPuck.com".
- The page looks the same in the app as in Storybook. If classes are missing in
  the app only, check the `@source` line in `apps/web/src/app/styles.css`.

## 6. Report and clean up

Say what you checked, what you saw and what you did **not** check. Stop the
processes you started, and `docker compose stop` if you started the stack.
