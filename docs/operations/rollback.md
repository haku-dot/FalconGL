# Recovery

## Choose the recovery path

| Situation | Action |
| --- | --- |
| Only the deployment needs to change | Redeploy a previous release |
| A merged change needs to be undone | Open a revert PR |
| Repository history needs repair | Obtain a separate incident decision and explicit owner authorization |

## Revert a merge

1. Create a working branch from the latest `origin/main`.
2. Inspect both parents of the merge commit. Identify the parent that represents the mainline.
3. If the first parent is the mainline, run `git revert -m 1 <merge-sha>`.
4. Validate the result and [open a pull request](../development/pull-request.md).

**Never disable protections for routine rollback.**
