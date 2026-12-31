# Commit conventions

## Plan atomic commits

**Each commit must complete one logical change.** A reviewer should be able to explain why every part of the diff belongs together. Prior commits may supply prerequisites. Later commits must never be needed to restore a working build or fix tests broken by this commit.

Before editing, outline the changes in dependency order. Aim to make each step independently reviewable, testable and easy to revert.

### Decide where to split

Ask whether a reviewer could reasonably accept, reject or revert one part while keeping the rest. If so, split the changes. Separate motivations, unrelated areas or a subject that lists several tasks are signs to check the boundary.

| Split into separate commits | Keep in one commit |
| --- | --- |
| Independent features or bug fixes | A behavior change and its tests, including regression coverage for a fix |
| A preparatory refactor and the behavior change it enables | An API change, required caller updates and corresponding API documentation |
| Unrelated formatting, renames or cleanup | A file move and the import updates it requires |
| Independent tooling changes | A dependency change and its lockfile update |

Keep mechanical edits separate from manual logic changes where possible. Judge scope by purpose, regardless of line or file count. Two one-line fixes for unrelated bugs belong in separate commits. An algorithm and its tests belong together even when the diff is large.

### Check each step

- Run the [relevant checks](testing.md) for each step. Preserve passing builds and tests throughout the series.
- Write a subject that covers the entire diff. Explain non-obvious decisions in the body.
- Keep unfinished work and temporary checkpoints out of published history. Give review fixes descriptive subjects and [preserve published commits](git-workflow.md#preserve-history).

For example, split `feat(math): add vector length and normalization` into two steps, each with its own tests.

1. `feat(math): calculate vector length`
2. `feat(math): normalize vectors`

For a review fix, use a specific subject such as `fix(math): handle zero-length vectors during normalization`. Avoid vague subjects such as `fix: address feedback` or `chore: WIP`.

## Subject

Use English Conventional Commits and an imperative summary.

```text
type(scope)!: summary
```

The scope is optional. Use `!` to flag a breaking change. Explain motivation and migration in the body when needed.

## Choose a type

| Type | Purpose | Example |
| --- | --- | --- |
| `feat` | Add behavior | `feat(math): add vector normalization` |
| `fix` | Correct behavior | `fix: release unused buffers` |
| `perf` | Improve efficiency | `perf(renderer): reuse transform buffers` |
| `refactor` | Restructure code | `refactor: extract buffer pool` |
| `test` | Change tests | `test: cover singular matrices` |
| `docs` | Update documentation | `docs: clarify ownership` |
| `build` | Change the build | `build: generate declarations` |
| `ci` | Update automation | `ci: run tests on pull requests` |
| `chore` | Maintain the project | `chore: update editor settings` |
| `style` | Change formatting | `style: normalize indentation` |
| `revert` | Undo a change | `revert: restore buffer limits` |

Git-generated merge and revert subjects are also accepted.
