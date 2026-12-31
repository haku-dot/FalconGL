# Git workflow

**Never commit or push directly to `main`.** Use a pull request and select **Create a merge commit**.

## Plan the work

| Unit | Purpose |
| --- | --- |
| Issue | Describe the problem to solve. |
| Branch | Work toward one objective. |
| Pull request | Present the related changes for review and integration. |
| Commit | Complete [one logical change](commit-convention.md#plan-atomic-commits). |

A focused PR can contain several commits. Order them so reviewers can follow the work from prerequisites to the final behavior.

## Start a branch

1. Fetch the latest `origin/main`.
2. Choose a prefix and short slug. Include the issue number when available.
3. Create a branch for one purpose.

```sh
git fetch origin
git switch --no-track -c feature/12-vector3 origin/main
```

| Purpose | Example |
| --- | --- |
| New feature | `feature/12-vector3` |
| Bug fix | `fix/23-buffer-disposal` |
| Performance | `perf/31-transform-memory` |
| Refactoring | `refactor/35-render-queue` |
| Documentation | `docs/42-api-guide` |
| Tests | `test/45-matrix-inverse` |
| Maintenance | `chore/50-tooling` |

## Preserve history

| Operation | Policy |
| --- | --- |
| Update local `main` | Fast-forward only |
| Sync a working branch | Fetch and merge `origin/main` into the working branch as needed |
| Change published commits | Avoid force pushes, rebases and amends |
| Merge a PR | Merge commit only. Squash and rebase merges are prohibited. |

See [Commit conventions](commit-convention.md), [Pull requests](pull-request.md) and [Recovery](../operations/rollback.md).
