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

## Run an individual check

| Command | What it checks or produces |
| --- | --- |
| `pnpm typecheck` | Strict TypeScript checks for the library |
| `pnpm lint` | ESLint checks for source and tests |
| `pnpm format` | Prettier formatting check without rewriting files |
| `pnpm test` | Vitest import test in Node.js |
| `pnpm build` | ES module and type declarations in `dist/` |
| `pnpm test:browser` | Playwright tests for the built module and WebGL 2 engine |

**Run `pnpm build` before `pnpm test:browser`** when running these steps separately.

## Current coverage

Node.js tests cover importing the public entry point without a DOM. Browser tests cover module loading, pixel clearing, unavailable WebGL 2, repeated disposal and context loss when the browser supports `WEBGL_lose_context`. The package is private to prevent accidental publication.
