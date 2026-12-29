---
last_mapped_commit: b6fb74034831eaec954975332f6a37406913bd2c
last_mapped_at: 2026-12-29
---
# External Integrations

**Analysis Date:** 2026-12-29

## Telegram and Authentication

- `src/telegram.ts` loads the staged TDWeb client and wraps its requests and updates.
- Build-time app credentials come from environment configuration. The Telegram login flow runs in the browser.
- TDWeb handles Telegram account sessions and persists its state in browser storage.
- Telegram supplies chats, folders, history, search, media, account settings, and message updates.
- The frontend is a static app. The tracked source contains no separate application server.

## Index Storage and Navigation

- `src/folder-index.ts` uses a private Telegram channel as the readable index.
- The browser stores account-scoped folder mappings, root IDs, and pending writes in localStorage.
- `src/App.tsx` follows Philegram message hashes. The adapter can also obtain native Telegram links when available.
- `src/folder-index.ts` uses Web Locks where available to serialize writes to the same destination.

## Build and Hosting

- `.github/workflows/build-tdweb.yml` builds TDWeb from TDLib and packages release assets.
- `.github/workflows/deploy-cloudflare-pages.yml` stages released TDWeb assets and publishes the static app to Cloudflare Pages.
- `.github/workflows/ci.yml` installs dependencies, runs the tests, and builds the app.
