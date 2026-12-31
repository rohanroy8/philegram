---
phase: 03-synced-philegram-personal-folders
plan: "02"
subsystem: folder-index
status: complete
plan_head_before: 86c5b36305c9ed4b551042888c423ff8306d8f75
plan_head_after: 579a64f00c768b3428ed776370e6fad77b5e658b
actuals:
  tasks: 2
  commits: 1
key-files:
  created: []
  modified: [src/App.tsx, src/folder-index.ts, src/telegram.ts, tests/folder-index.test.ts]
requirements-completed: [PERS-04]
coverage:
  - id: D1
    description: Private index migration, distinct binding, and captured delivery
    requirement: PERS-04
    verification:
      - kind: unit
        ref: tests/folder-index.test.ts
        status: pass
      - kind: automated_ui
        ref: "Local Chromium with a fake Telegram client"
        status: pass
    human_judgment: true
    rationale: Live Telegram and Cloudflare preview acceptance remains in Plan 03-13.
---

# Phase 3 Plan 02 Private index migration and continuity

- Legacy Personal folders keep their existing private index channels. New Personal folders use stable marker IDs, and discovery works across main and archived chat lists even after a channel rename.
- Index discovery rejects ambiguous or public matches. Setup can resume, and pending entries keep their original physical channel through a folder rename, removal, or index replacement.
- The send handler captures the destination before awaiting Telegram confirmation and separates queue delivery from navigation-sensitive rendering. A confirmation from an old account cannot publish through the replacement account.

## Verification

- `npm test`, `npm run build`, and `git diff --check` passed.
- Local Chromium with fake Telegram opened both a migrated and a newly created index, followed links to the original message, and returned with **Back to index**. An eligible post updated the new channel.
- Live provider verification is pending the Plan 03-13 checkpoint.

## Task Commit

- `579a64f` covers both tasks. The orchestrator verified and committed the executor's work after its session hit a usage limit.
