# Commit messages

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
