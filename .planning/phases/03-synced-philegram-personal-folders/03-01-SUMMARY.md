---
phase: 03-synced-philegram-personal-folders
plan: "01"
subsystem: workspaces
tags: [solid, telegram, local-storage]
requires:
  - phase: 02-personal-folder-indexes
    provides: Account-scoped workspace assignments and private folder index bindings
provides:
  - Account-scoped personal folder repository and direct conversation moves
  - Legacy assignment migration and index aliases
affects: [folder-index, sync, settings]
tech-stack:
  added: []
  patterns: [versioned account-scoped storage, browser write locks, bounded chat hydration]
key-files:
  created: []
  modified: [src/workspaces.ts, src/App.tsx, src/ChatDetails.tsx, src/styles.css, tests/workspaces.test.ts]
key-decisions:
  - Unknown legacy assignments remain reachable through Personal All Chats. Known local index bindings get deterministic folder aliases.
  - Personal folders load conversations by Telegram chat ID and preserve conversation history during direct moves.
requirements-completed: [PERS-01, PERS-02]
coverage:
  - id: D1
    description: Personal folder creation, management, migration, and account isolation
    requirement: PERS-01
    verification:
      - kind: unit
        ref: "tests/workspaces.test.ts"
        status: pass
      - kind: automated_ui
        ref: "/tmp/philegram-phase3-01-smoke.mjs (fake Telegram)"
        status: pass
    human_judgment: true
    rationale: Live Telegram and Cloudflare acceptance uses the authorized Phase 3 preview.
  - id: D2
    description: Direct conversation moves and history-preserving navigation
    requirement: PERS-02
    verification:
      - kind: unit
        ref: "tests/workspaces.test.ts"
        status: pass
      - kind: automated_ui
        ref: "/tmp/philegram-phase3-01-smoke.mjs (fake Telegram)"
        status: pass
    human_judgment: true
    rationale: Live Telegram and Cloudflare acceptance uses the authorized Phase 3 preview.
status: complete
actuals:
  tasks: 2
  commits: 1
plan_head_after: 86c5b36305c9ed4b551042888c423ff8306d8f75
plan_head_before: 9045f8f0a448d42d797880b143a23bb02ad078ff
---

# Phase 3 Plan 01 Local Personal folders and direct moves

Users can create named Personal folders, move the same Telegram conversation directly between folders and workspaces, and keep their organization after reload.

## Accomplishments

- Added ordered account-scoped folders, explicit destinations, local migration, and reusable create and rename controls. Removing a named folder returns its assignments to Personal All Chats.
- Connected Chat details to the folder repository and kept Telegram folder lists and conversation history separate. Personal rows load by assigned chat ID and unavailable assignments remain saved.
- Preserved existing local index bindings through deterministic aliases. Plan 03-02 owns broader index continuity and discovery.

## Verification

- `npm test` passed, including all five new Personal folder tests.
- `npm run build` passed, including TypeScript.
- The local fake-Telegram Chromium fixture passed desktop create and move, reload, the mobile move back to Chat, and opening the original pinned index.
- Live Telegram preview evidence is pending the blocking Plan 03-13 checkpoint.

## Deviations from Plan

- The browser fixture caught delayed Solid state updates. Workspace data and index lookup are now deferred until their selection settles.
- Both verified tasks were committed together by the orchestrator on the current branch.

## Task Commits

- `86c5b36` adds and verifies Personal folders, moves, and migration.
