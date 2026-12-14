---
name: promote-to-prod
description: Release dev to production by opening and merge-committing a dev to main PR, rehearsing migrations first, tagging the release and checking the deploy. User-invoked only (/promote-to-prod).
disable-model-invocation: true
allowed-tools: Bash(git log:*), Bash(git diff:*), Bash(git fetch:*), Bash(git merge-base:*), Bash(git status:*), Bash(git switch:*), Bash(git pull:*), Bash(git tag:*), Bash(gh pr:*)
---

# Promote dev to production

`main` is production: Railway deploys every push to it, after CI passes, and
runs `migrate` before the new api goes live. The only way in is a PR from `dev`.

## Context

- Fetch: !`git fetch origin --tags --quiet && echo fetched`
- Release contents: !`git log --oneline --no-merges origin/main..origin/dev`
- On main but not dev: !`git log --oneline --no-merges origin/dev..origin/main`
- Open release PR: !`gh pr list --base main --head dev --json number,url --jq '.[0] // "none"'`
- Latest tag: !`git tag --list 'v*' --sort=-v:refname | head -1`

## Steps

1. **Preflight**, abort if any fail:
   - Release contents is empty: nothing to promote.
   - "On main but not dev" is non-empty: something reached `main` outside this
     flow. Show the commits and let the user decide.
   - An open release PR exists: reuse it.
2. **Classify** from `git diff --name-only origin/main...origin/dev`:
   - Any `migrations/` file means step 3 is required.
   - `.env.example`, `compose.yaml`, a Dockerfile or the Caddyfile: list what
     must change in Railway **before** the merge.
   - Collect each **Release notes** section from the included PRs:
     `gh pr list --base dev --state merged --limit 100 --json number,title,body,mergeCommit`,
     keeping those whose `mergeCommit.oid` is in
     `git rev-list origin/main..origin/dev`.
3. **Rehearse migrations**, only if there are any:
   - Check the migrations are backward-compatible. A rename or drop must be
     split over two releases. If one isn't, stop.
   - The user takes a `pg_dump` of production. Give them the command to run
     with `!`, and write the dump outside the repository. Don't run anything
     against production yourself without the user's go-ahead for that command.
   - Restore the dump into the local Compose Postgres, run
     `python manage.py migrate` on `dev`'s code, and check it succeeds and the
     changed pages load.
   - Keep the dump. It is the way back.
4. **Choose the version** `X.Y.0` from the latest tag (`0.1.0` if none) and a
   short name. Confirm both with the user.
5. **Open the PR**:

   ```bash
   gh pr create --base main --head dev \
     --title "chore(release): X.Y.0 <name>" --body "<body>"
   ```

   Title 50 characters or fewer. Body wrapped at 72, with `Included` (one line
   per PR: `#N title`) and `After deploy` (the checklist, or "None"). No
   trailers, no agent attribution, no emoji.
6. **Confirm** with the user, showing the included PRs, the rehearsal result and
   the checklist. Wait for CI to pass: `gh pr checks <number>`.
7. **Merge with a merge commit**:

   ```bash
   gh pr merge <number> --merge \
     --subject "chore(release): X.Y.0 <name>" --body "<included PR list>"
   ```

   Never `--rebase` or `--squash`: both rewrite the commits, so every later
   release would conflict. Never `--delete-branch`: it would delete `dev`.
8. **Verify** `gh pr view <number> --json state` is `MERGED`, then
   `git fetch origin && git merge-base --is-ancestor origin/dev origin/main`.
9. **Tag** the merge commit:

   ```bash
   git tag -a vX.Y.0 origin/main -m "chore(release): X.Y.0 <name>"
   git push origin vX.Y.0
   ```

10. **Check the deploy**: watch `railway logs` for the new commit, then confirm
    `https://forecheck.app/api/health` answers and one changed page loads. If
    the domain or the Railway project isn't set up yet, say the deploy is
    unchecked.
11. **Leave the checkout on `dev`**: `git switch dev && git pull --ff-only`.
