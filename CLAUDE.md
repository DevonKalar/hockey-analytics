# Forecheck

NHL analytics web app built on MoneyPuck CSV data: a React client, a shared
Tailwind component package and a Django modular monolith, deployed on Railway.

The system overview is in [docs/architecture.md](docs/architecture.md), and the
decisions behind it are in [docs/adr/](docs/adr/0001-founding-decisions.md).
Read both for the area you are changing before you write code. If a change
contradicts them, say so and agree on it first, then update them in the same PR.

## Boundaries

- API modules: `ingest` → `insights` → `analytics` → `league` → `identity`.
  Imports only go rightward.
- A module imports another module's `contract.py` and nothing deeper.
- No foreign keys across modules. `domain/` has no Django imports.
- Web: `pages` → `data` → `api`. A page never imports another page.
- `@forecheck/ui` is presentational. It imports nothing from `apps/web`.
- `apps/web/src/api/schema.d.ts` is generated. Never edit it.

## Data

- Never commit MoneyPuck data. It lives in the git-ignored `data/` folder. Tests
  use made-up fixtures in MoneyPuck's column format.
- `.env.example` lists every variable production uses.
- Every chart and table shows "Data: MoneyPuck.com".

## Git

`main` is production and `dev` is integration. Neither takes direct commits. A
hook refuses agent edits while either is checked out. Never rebase `main`, or
`dev` once it is pushed. Hotfixes take the normal path through `dev`.

Commit subjects and PR titles are `<type>(<scope>): <title>`, 50 characters or
fewer. Bodies wrap at 72. No trailers and no agent attribution. See the
`commit` skill.

| Skill | Use it to |
| --- | --- |
| `start-branch` | Branch from `origin/dev` |
| `commit` | Commit in the format above |
| `check` | Run the CI checks locally |
| `verify` | See a change work in the running app or Storybook |
| `dev-pr` | Open a PR into `dev` |
| `/merge-to-dev` | Rebase-merge the PR (you run it) |
| `/promote-to-prod` | Release `dev` to `main` (you run it) |

The skills are written against the commands planned for the project. Update a skill
in the same PR that makes a command differ from it.

## To do

- When `.github/workflows/ci.yml` exists, add its jobs as required status checks
  to the `main` and `dev` rulesets on GitHub.
