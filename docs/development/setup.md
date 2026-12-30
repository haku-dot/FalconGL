# Local Git hooks

## Before you start

Install Git and Node.js. Run the commands below from the repository root once per clone.

**Check existing hooks first.** Git runs hooks only from the configured directory. Review any custom hooks before changing that path.

## Install and verify

| Step | Command | Expected result |
| --- | --- | --- |
| 1. Enable | `node scripts/setup-hooks.mjs` | Git uses the tracked hooks for this clone. |
| 2. Verify | `git config --get core.hooksPath` | `.githooks` |
| 3. Test | `node scripts/test-hooks.mjs` | The checks pass in temporary repositories. |

## What local hooks can catch

| Hook | Check |
| --- | --- |
| `pre-commit` and `pre-merge-commit` | Reject commits on `main`. |
| `commit-msg` | Validate the commit subject. |
| `pre-push` | Reject updates targeting the remote `main` branch. |

## Limits

- A branch without the `.githooks` directory has no project hooks.
- Fast-forward merges create no commit, so commit hooks do not run.
- Local checks can be bypassed. Keep GitHub protections enabled.
