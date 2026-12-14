---
name: merge-to-dev
description: Rebase-merge the current branch's open PR into dev, sync local dev and delete the feature branch. User-invoked only (/merge-to-dev).
disable-model-invocation: true
allowed-tools: Bash(git log:*), Bash(git branch:*), Bash(git status:*), Bash(git push:*), Bash(git fetch:*), Bash(git switch:*), Bash(git pull:*), Bash(git rev-parse:*), Bash(gh pr:*)
---

# Merge a PR into dev

## Context

- Current branch: !`git branch --show-current`
- Working tree: !`git status --short`
- Sync: !`git status -sb | head -1`
- PR: !`gh pr view --json number,title,url,state,baseRefName,mergeable 2>/dev/null || echo "none"`

## Steps

1. **Abort unless all hold**, and say which failed:
   - Current branch is not `main` or `dev`.
   - Working tree is clean.
   - An `OPEN` PR exists for the branch. Otherwise: run `dev-pr` first.
   - Its `baseRefName` is `dev`. A PR based on `main` bypasses the flow.
   - The branch is pushed (`git status -sb` shows no `ahead`).
   - `gh pr checks <number>` shows nothing failing or pending. No checks at all
     is fine only while `.github/workflows/` doesn't exist.
   - `mergeable` is not `CONFLICTING`. If it is, rebase on `origin/dev` first.
2. **Confirm** with the user: PR number, title, "rebase-merge into dev".
3. **Merge**: `gh pr merge <number> --rebase --delete-branch`. Never `--squash`
   and never `--merge` here.
4. **Verify** `gh pr view <number> --json state,mergedAt` reports `MERGED`. If
   not, stop and leave the branch alone.
5. **Sync and clean up**, only after step 4:

   ```bash
   git switch dev
   git pull --ff-only origin dev
   git branch -D <branch>   # rebase rewrote the commits, so -d would refuse
   ```

   `gh` may already have switched branches and deleted it. That is fine.
6. **Report**: PR merged, local `dev` at `<sha>`, branch deleted. Production
   only changes on `/promote-to-prod`. Repeat any release notes from the PR.
