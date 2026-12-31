---
name: create-pull-request
description: Prepare or open a GitHub pull request for a working branch (PR作成). Skip for reviewing, updating or merging existing PRs.
---

# Create Pull Request

Follow [AGENTS.md](../../../AGENTS.md), the [Git workflow](../../../docs/development/git-workflow.md) and the [PR guide](../../../docs/development/pull-request.md).

1. Inspect `git status -sb` and `git remote -v`. Identify the repository, working branch and base (normally main). Review `git log --oneline <base>..HEAD` and `git diff <base>...HEAD` against the target ref, normally `origin/main`. Resolve unexpected commits, missing changes or an empty diff before publishing.
2. Fill the [PR template](../../../.github/pull_request_template.md) in English. Include issue links, compatibility and migration when applicable, [verification](../../../docs/development/testing.md) results, skips and performance evidence or limitations. Check only verified items. Put the actual AI attribution last.
3. For a title or body proposal alone, return the text and stop. Publish only when requested. A GitHub draft PR also publishes the branch.
4. Before publishing, refresh the base and recheck the diff if it changed. Check for an open PR from the same repository and branch. Return its URL if present. Otherwise run the relevant checks for the intended head and update the body with the results.
5. Push the reviewed branch if needed with `git push -u origin <branch>`. Stop on divergence. Use GitHub or `gh pr create --base <base-branch> --head <branch> --title "<title>" --body-file <file>` with `--draft` only for a requested draft.
6. Verify the base, head SHA, draft state and attribution on GitHub. Report the URL, results and outstanding checks in Japanese. Leave the PR open for review.
