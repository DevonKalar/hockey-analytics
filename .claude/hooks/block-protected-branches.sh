#!/usr/bin/env bash
#
# PreToolUse guard: refuse agent edits to files checked out on `main` or `dev`.
# GitHub can't protect branches on this repo's plan, so this is the enforcement
# point for the feature branch → dev → main flow (see the root CLAUDE.md).
#
# The branch is resolved from the target file's directory, not the session's
# cwd, so a `.claude/worktrees/*` checkout on a feature branch passes while the
# main checkout sitting on `dev` is blocked. Paths outside any git repo pass.

set -u

# The target path is unreadable without jq; fail closed rather than allow.
if ! command -v jq >/dev/null 2>&1; then
	echo "block-protected-branches.sh needs jq to read the edit target. Install jq." >&2
	exit 2
fi

target=$(jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
[[ -z "$target" ]] && exit 0

# Write may create a file in a directory that doesn't exist yet; walk up to
# the nearest existing ancestor so git can still resolve the checkout.
dir=$(dirname "$target")
while [[ ! -d "$dir" && "$dir" != "/" ]]; do
	dir=$(dirname "$dir")
done

git -C "$dir" rev-parse --show-toplevel >/dev/null 2>&1 || exit 0
branch=$(git -C "$dir" branch --show-current 2>/dev/null)

case "$branch" in
	main | dev)
		echo "Direct edits on $branch are refused — branch from dev first (start-branch skill)." >&2
		exit 2
		;;
esac

exit 0
