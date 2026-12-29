---
last_mapped_commit: b6fb74034831eaec954975332f6a37406913bd2c
last_mapped_at: 2026-12-29
---
# Technology Stack

**Analysis Date:** 2026-12-29

## Languages and Runtime

- TypeScript and TSX implement the app in `src/`.
- Plain CSS defines the interface in `src/styles.css`.
- Node.js 22.12 or newer runs development tools per `package.json`.
- The browser runs the app and the TDWeb WebAssembly client.

## Frameworks and Tooling

- Solid 2 and `@solidjs/web` provide reactivity and rendering.
- Vite 8 and `@solidjs/vite-plugin` build and serve the site.
- `tsconfig.json` enables strict checking and uses the DOM and ES2022 libraries.
- `scripts/run-tests.mjs` bundles TypeScript tests with Rolldown and runs Node's test runner.

## Configuration and Build

- `npm ci` installs dependencies from `package-lock.json`.
- `npm run dev` starts Vite. `npm run build` type-checks and emits static files to `dist/`.
- `scripts/build-tdweb.mjs` packages an upstream TDLib Web build into `public/tdweb/`.
- `vite.config.mjs` caches fingerprinted TDWeb worker and Wasm assets during development and preview.
- `public/_headers` defines deployed caching and browser headers.
