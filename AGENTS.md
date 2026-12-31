# Agent instructions

## Before editing

1. Read the [project goals](README.md) and [guide index](docs/README.md).
2. Inspect the current branch and working tree.
3. Follow the guides for the task and keep edits scoped.

## Repository protection

Respect repository protections. Obtain explicit owner approval for emergency operations.

## AI attribution

When an AI agent creates a commit or opens a pull request, it must identify itself. Use the actual tool name in the attribution line, for example `AI-Assisted-By: OpenAI Codex`.

| Artifact | Placement |
| --- | --- |
| Commit | Add the line as a Git trailer after a blank line. Keep the [subject](docs/development/commit-convention.md) unchanged. |
| Pull request | Put the line at the end of the visible PR body. Preserve it when editing the description. |

This attribution records AI involvement. It does not replace cryptographic signing or authorize a human sign-off.

## Handoff

Report test results, skipped checks and outstanding assumptions to the owner in Japanese.
