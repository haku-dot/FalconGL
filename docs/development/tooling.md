# Development tools

Use Node.js 24, the pnpm version pinned in package.json and Google Chrome. Run `pnpm install --frozen-lockfile` from the repository root, then `pnpm check`.

The check runs strict TypeScript checks on the library, ESLint, Prettier, Vitest, Vite and a Playwright smoke test against the built ES module. Run `pnpm build` before running `pnpm test:browser` separately. Set CHROME_CHANNEL to chromium to use a Playwright-installed Chromium.

The entry point is intentionally empty until the first public API is approved. The smoke tests cover module loading only. The package is private to prevent accidental publication.
