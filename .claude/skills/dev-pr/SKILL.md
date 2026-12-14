---
name: dev-pr
description: Run the local checks, then push the current feature branch and open a pull request into dev. Use when the user asks to open a PR, create a pull request, or ship a branch in this repo.
allowed-tools: Bash(git log:*), Bash(git diff:*), Bash(git branch:*), Bash(git status:*), Bash(git fetch:*), Bash(git push:*), Bash(gh pr create:*), Bash(gh pr view:*)
---

# Open a PR into dev

Feature PRs always target `dev`. Only `/promote-to-prod` opens PRs into `main`.

## Context

- Current branch: !`git branch --show-current`
- Upstream: !`git branch -vv --list "$(git branch --show-current)"`
- Working tree: !`git status --short`
- Existing PR: !`gh pr view --json number,url,baseRefName,state 2>/dev/null || echo "none"`

## Steps

1. **Refuse** on `main` or `dev`. Tell the user to use `start-branch`.
2. **Existing open PR**: print its URL and base, and stop. If its base isn't
   `dev`, say so, and don't retarget without asking.
3. **Dirty tree**: refuse. The checks run on the working tree but the push sends
   commits. Point the user to the `commit` skill. Don't stage or commit here.
4. **Rebase if behind**: `git fetch origin`. If `origin/dev` has commits the
   branch lacks, ask before rebasing. Never merge `dev` into the branch.
5. **Run the `check` skill.** Any failed or broken check stops here: don't push,
   don't open the PR. "Not set up" doesn't block, but goes in the PR body. If
   every path in `git diff --name-only origin/dev...HEAD` ends in `.md`, skip
   the run and say "checks skipped: docs-only diff".
6. **UI change** (`apps/web` or `packages/ui`): if `verify` hasn't been run on
   this code, run it now.
7. **Push**: `git push --set-upstream origin <branch>` the first time, else
   `git push`. Never force-push without the user asking.
8. **Read what ships**: `git log origin/dev..HEAD` and
   `git diff --stat origin/dev...HEAD`.
9. **Create**: `gh pr create --base dev --title "<title>" --body "<body>"`.
   - Title: the commit format, `<type>(<scope>): <title>`, 50 characters or
     fewer.
   - Body:

     ```md
     ## Summary

     <1-2 sentences: what and why>

     ## Changes

     - <concern>: <what changed>

     ## Testing

     - [x] `check`: <passed, and which were not set up>
     - [ ] <browser checks and anything else; say what was NOT checked>

     ## Release notes

     - <only lines that apply; omit the section if none>
     ```

   - Release notes flag what `/promote-to-prod` must act on: a new file under
     any `migrations/` folder, new or renamed env vars, a bucket CORS change, a
     Railway service setting, or a season that must be re-imported.
   - No trailers, no agent attribution, no emoji.
10. **Report** the PR URL and the check result. Merging is a separate step the
    user runs: `/merge-to-dev`.
