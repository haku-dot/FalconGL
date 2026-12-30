# Recovery

Create a revert branch from origin/main. For a merge commit inspect both parents and confirm the mainline before using git revert -m 1. Validate the result and open a pull request. Redeploy a previous release if only deployment needs to change.

History repair requires a separate incident decision and explicit owner authorization. Never disable protections for routine rollback.
