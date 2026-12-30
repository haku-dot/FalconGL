# Git workflow

Start each change from an up-to-date origin/main. Use feature/, fix/, perf/, refactor/, docs/, test/ or chore/ with an issue number when available and a short slug. Keep one purpose per branch.

Never commit or push directly to main. Update a local main with fast-forward only. Open a pull request and use Create a merge commit. Squash and rebase merges are prohibited. Preserve published commits by merging origin/main into a working branch when needed. Avoid force pushes, rebases and amends of published history.

For rollback, follow the [recovery procedure](../operations/rollback.md).
