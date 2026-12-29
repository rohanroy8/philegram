---
last_mapped_commit: b6fb74034831eaec954975332f6a37406913bd2c
last_mapped_at: 2026-12-29
---
# Codebase Structure

**Analysis Date:** 2026-12-29

## Source Layout

- `src/main.tsx` — app mounting.
- `src/App.tsx` — primary shell, authentication, chat list, conversation, and composer.
- `src/ChatDetails.tsx` and `src/ChatFind.tsx` — details, search, and file browsing.
- `src/AccountMenu.tsx` — account profile, preferences, and settings.
- `src/InlineImage.tsx` — inline media loading and cleanup.
- `src/styles.css` — shell styles, responsive layout, and component styles.
- `src/inbox.ts`, `src/telegram.ts`, and `src/folder-index.ts` — models, TDWeb adapter, and indexing.

## Supporting Files

- `tests/` — TypeScript tests bundled and run by `scripts/run-tests.mjs`.
- `scripts/build-tdweb.mjs` — staging script for the browser runtime.
- `public/_headers` — static hosting headers.
- `.github/workflows/` — CI, runtime build, and deployment workflows.
- `public/tdweb/` and `dist/` — generated runtime and app output excluded from Git.

## Placement

- Keep protocol requests and TDWeb update handling in `src/telegram.ts`.
- Keep index persistence and index-message formatting in `src/folder-index.ts`.
- Locate new workspace views under `src/` alongside the existing Solid views.
