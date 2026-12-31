---
name: create-branch
description: Create a Git working branch for a task or issue (ブランチ作成). Skip for naming advice, switching existing branches or syncing with main.
---

# Create Branch

For naming advice alone, return a suggested name without changing Git state. Use the task summary and any issue number. Follow [AGENTS.md](../../../AGENTS.md) and the [Git workflow](../../../docs/development/git-workflow.md).

1. Inspect `git status -sb`, `git worktree list` and `git remote -v`. Fetch origin and verify the base. If the fetch fails, report the limitation before relying on a cached base.
2. Derive a name from the guide. Check `git check-ref-format --branch <name>` and `git branch -a --list <name> origin/<name>`. On collision, preserve existing work and resolve which branch the user wants.
3. Run `git switch --no-track -c <name> origin/main`. If switching would disrupt other work, use `git worktree add --no-track -b <name> <unused-path> origin/main` instead. Never discard or silently move pending edits.
4. In the destination, check `git status -sb` and compare both IDs from `git rev-parse HEAD origin/main`. Report path, branch, base SHA and any discrepancies in Japanese. Stop before pushing unless requested.
