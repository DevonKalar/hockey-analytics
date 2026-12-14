---
name: start-branch
description: Create a feature branch from the latest origin/dev with a conventional name. Use when the user wants to start, open or create a branch, and ALSO proactively before any code-modifying work while main or dev is checked out, because a repo hook refuses edits on those branches.
allowed-tools: Bash(git fetch:*), Bash(git switch:*), Bash(git branch:*), Bash(git status:*), Bash(git rev-parse:*), Bash(git ls-remote:*)
---

# Start a branch from dev

Every change starts here: feature branch → `dev-pr` → `/merge-to-dev` →
`/promote-to-prod`. `main` is production and `dev` is integration. Neither is
ever committed to directly. Hotfixes take the same path.

## Context

- Current branch: !`git branch --show-current`
- Working tree: !`git status --short`
- Local branches: !`git branch --format='%(refname:short)'`

## Steps

1. **Name the branch** `<type>/<slug>`:
   - Type: the commit types from the `commit` skill (`feat`, `fix`, `refactor`,
     `docs`, `test`, `infra`, `chore`).
   - Slug: 2 to 5 lower-case hyphenated words, such as `feat/line-identity` or
     `fix/season-replace-duplicates`.
   - Ambiguous between two types? Propose one and ask before creating.
2. **Check before creating.**
   - Name already exists locally or on origin: stop and offer another name.
   - Dirty working tree: warn that the changes carry over. Never stash or commit
     them.
3. **Create from fresh `dev`**, whatever is checked out now:

   ```bash
   git fetch origin
   git switch -c <type>/<slug> origin/dev --no-track
   ```

   Never branch from `main`. Branch from another feature branch only when the
   user asks for a stacked branch by name.
4. **Report** the branch name.

When you got here because you were about to edit on `main` or `dev`, name the
branch from the pending work, create it without asking, then continue the task.
