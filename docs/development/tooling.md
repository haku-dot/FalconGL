# Development tools

## Prerequisites

| Tool | Version or setting |
| --- | --- |
| Node.js | 24 |
| pnpm | Use the version pinned in [package.json](../../package.json). |
| Browser | Google Chrome by default. Set `CHROME_CHANNEL=chromium` for Playwright-installed Chromium. |

## Run all checks

From the repository root, install the locked dependencies and run the checks in order.

```sh
pnpm install --frozen-lockfile
pnpm check
```

GitHub Actions runs the same checks on Ubuntu for pull requests targeting
`main` and pushes to `main`. The `CI` workflow installs the Playwright-managed
Chromium and runs `pnpm check` with `CHROME_CHANNEL=chromium`.

To use that browser locally, run `pnpm exec playwright install chromium` and
set `CHROME_CHANNEL=chromium` in your shell before running `pnpm check`.

## Run an individual check

| Command | What it checks or produces |
| --- | --- |
| `pnpm typecheck` | Strict TypeScript checks for the library |
| `pnpm lint` | ESLint checks for source and tests |
| `pnpm format` | Prettier formatting check without rewriting files |
| `pnpm test` | Vitest unit tests in Node.js |
| `pnpm build` | ES module and type declarations in `dist/` |
| `pnpm test:browser` | Playwright tests for the built module and WebGL 2 engine |

**Run `pnpm build` before `pnpm test:browser`** when running these steps separately.

## Current coverage

The unit tests cover Vector3 operations and confirm that the entry point loads in Node.js. Browser tests cover loading the built module, pixel clearing, unavailable WebGL 2, repeated disposal and context loss when the browser supports `WEBGL_lose_context`. The package is private to prevent accidental publication.
