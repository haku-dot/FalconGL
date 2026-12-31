---
name: commit-changes
description: Create atomic Git commits for requested changes (コミット作成). Skip for message suggestions, diff reviews or commit plans alone.
---

# Commit Changes

Read [AGENTS.md](../../../AGENTS.md) and [commit conventions](../../../docs/development/commit-convention.md). For proposals alone, return the plan or message without staging or committing.

1. Inspect `git status -sb`, `git diff`, `git diff --cached` and relevant untracked files. Confirm a working branch before committing. Preserve unrelated edits and staging.
2. Map the requested scope to independently revertible changes in dependency order. Plan before editing. Include related tests and documentation in each step.
3. For each step, stage reviewed paths with `git add -- <paths>` or hunks with `git add -p -- <paths>`. Inspect `git diff --cached`. If the index includes unrelated changes, resolve the scope before committing.
4. Run `git diff --cached --check` and the [relevant checks](../../../docs/development/testing.md). Isolate the staged snapshot if unstaged edits affect results, or disclose the limitation. Fix failures introduced by the step.
5. Commit with an English imperative subject and the AI trailer required by AGENTS.md. Check `git log -1 --format=full --stat` and status before repeating.
6. Report hashes, checks, skips and remaining edits in Japanese. Push only when the requested scope includes publication.
