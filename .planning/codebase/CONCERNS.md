---
last_mapped_commit: b6fb74034831eaec954975332f6a37406913bd2c
last_mapped_at: 2026-12-29
---
# Codebase Concerns

**Analysis Date:** 2026-12-29

## Design and Migration

- `src/App.tsx` combines the inbox, login, settings entry points, transfers, and indexing. Workspace navigation will touch several state transitions in the same component.
- `src/inbox.ts` exposes basic chat and folder types without a Personal classification. Decide how a chat gets into Personal before filtering it out of Chat.
- `src/folder-index.ts` maps one index channel per Telegram folder. A different index scope needs explicit migration behavior for existing channels and pending writes.

## Persistence and Concurrency

- The current folder and pending writes live in browser storage. If storage is unavailable, `src/folder-index.ts` keeps pending writes in memory until it can send them or the page closes.
- Locking in `src/folder-index.ts` is conditional on Web Locks. A change to queue semantics should preserve the existing behavior across supported browsers.
- Index links can contain the deployment's origin. Hosting changes and cross-device navigation need care when working with persisted index messages.

## Verification Gaps

- Tests in `tests/folder-index.test.ts` cover the index service with fakes. They do not exercise the composer and folder switch together in a browser.
- `src/telegram.ts` communicates with a separately staged TDWeb runtime. A static build alone does not exercise login, Telegram permissions, or live indexing.
- A two-workspace release should exercise older saved folder preferences and existing index channels along with fresh setup.
- No live Telegram session was exercised during this map.
