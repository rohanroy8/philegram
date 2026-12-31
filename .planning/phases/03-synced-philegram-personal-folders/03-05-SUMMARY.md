---
phase: 03-synced-philegram-personal-folders
plan: "05"
subsystem: workspace-sync
status: complete
plan_head_before: c0e08fe
plan_head_after: ee47036
actuals:
  tasks: 3
  commits: 1
key-files:
  created: [migrations/0002_folder_sync.sql, server/sync-store.ts, src/PersonalSync.tsx, src/workspace-sync.ts, tests/workspace-sync.test.ts]
  modified: [functions/api/sync/[[route]].ts, src/App.tsx, src/folder-index.ts, src/styles.css, src/workspaces.ts]
requirements-completed: [PERS-03, PERS-04]
coverage:
  - id: D-03/D-05/D-06
    description: Account-scoped folder sync, offline edits, first-sync merge, conflict resolution and index reservation
    verification:
      - kind: integration
        ref: tests/workspace-sync.test.ts
        status: pass
    human_judgment: true
    rationale: Live Telegram confirmation and credentialed Cloudflare preview verification remain in Plan 03-13.
---

# Phase 3 Plan 05 Account-scoped folder sync, offline edits and conflict resolution

- Added D1 migration `migrations/0002_folder_sync.sql`, `server/sync-store.ts`, and `/api/sync/workspace` and `/api/sync/index` routes with session-derived tenant scoping, expected-account header checks, conditional expected-revision atomic batches, accepted operation receipts, and index reservation/recovery leases.
- Added `src/workspace-sync.ts` with durable IndexedDB journaling (`BroadcastChannel` cross-tab refresh), rebase/retry handling, empty-outbox initial snapshot import using deterministic SHA-256 UUID operation IDs, explicit `chat` destination preservation, and competing-destination conflict tracking.
- Added `src/PersonalSync.tsx`, wired sync lifecycle and sign-out revocation in `src/App.tsx`, and coordinated private index discovery/creation in `src/folder-index.ts` while keeping prior index channels and queued destinations preserved locally.

## Verification

- Added an empty-outbox first-sync import test in `tests/workspace-sync.test.ts` verifying lost-response recovery, disjoint merge, explicit `chat` conflict retention, and idempotent replay with the same deterministic import ID.
- `npm test` passed all 52 tests across 9 suites, including 9 local D1 workspace sync integration cases.
- `npm run check`, `npm run build`, strict TypeScript checks on `functions/api/sync/[[route]].ts`, `server/sync-store.ts`, and `server/sync-auth.ts`, and `git diff --check` all passed.
- Real Telegram confirmation and credentialed preview acceptance remain pending the blocking checkpoint in Plan 03-13.

## Execution handoff

- Implementation is in commit `ee47036`.
- Next up is Wave 5: Plan `03-06` (*Settings navigation and both Chat Folder scopes*). All Settings overview and Chat Folders reference attachments under `.codex-attachments/` are present and readable.
