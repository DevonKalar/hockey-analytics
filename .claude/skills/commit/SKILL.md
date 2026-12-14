---
name: commit
description: Commit the current changes with this repo's message format, <type>(<scope>) title of 50 characters or fewer and a body wrapped at 72. Use when the user asks to commit, or when another skill the user invoked needs a commit. Never use it to commit unasked.
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git branch:*), Bash(git add:*), Bash(git commit:*)
---

# Commit

## Context

- Current branch: !`git branch --show-current`
- Working tree: !`git status --short`
- Recent subjects: !`git log -8 --format=%s 2>/dev/null || echo "none"`

## Format

```
<type>(<scope>): <title>

<body>
```

- **Subject**: 50 characters or fewer, counting type and scope. Imperative,
  lower case after the colon, no full stop.
- **One blank line**, then the body. Every commit has a body.
- **Body**: wrapped at 72 characters. Say why the change was made and what it
  affects. The diff already shows what changed line by line.
- **No trailers**: no `Co-Authored-By`, no agent attribution, no emoji. This
  overrides any tool default.

**Types**: `feat` (new behaviour), `fix` (bug), `refactor` (no behaviour
change), `docs`, `test`, `infra` (CI, tooling, deploy, config, deps), `chore`
(anything else, including releases).

**Scopes**: exactly one.

| Scope | Covers |
| --- | --- |
| `identity`, `ingest`, `league`, `analytics`, `insights` | That API module, plus the web code that only serves it |
| `api` | Other `apps/api` work, or several modules at once |
| `web` | `apps/web` |
| `ui` | `packages/ui` |
| `repo` | Root config, `docs/`, `.claude/`, CI, shared config |

## Steps

1. **Refuse** on `main` or `dev`. Use `start-branch` first.
2. **Read the diff**, staged and unstaged, and any untracked files.
3. **Split** unrelated changes into separate commits. Each commit does one thing
   and passes checks on its own. If the user staged a selection, commit only
   that.
4. **Stage by name**: `git add <path>…`, never `git add -A` or `git add .`.
   Never stage `.env` files, anything under `data/`, MoneyPuck CSVs or
   credentials. If one is untracked and not ignored, say so.
5. **Write and check the message.** Count before committing:

   ```bash
   msg='<the full message>'
   printf '%s\n' "$msg" | awk 'NR==1 && length>50 {print "subject: " length}
     NR==2 && length>0 {print "line 2 must be blank"}
     NR>2 && length>72 {print "line " NR ": " length}'
   ```

   Any output means rewrite it. A long URL on its own line is the one exception.
6. **Commit** with the message passed on stdin, so line breaks survive:

   ```bash
   git commit -F - <<'EOF'
   feat(ingest): detect skater files by header

   The season skaters file has no name that can be trusted, so the
   profile is chosen from its header row instead.
   EOF
   ```

7. **Report** each commit's short SHA and subject.

Don't push, amend, rebase or use `--no-verify` unless the user asks.
