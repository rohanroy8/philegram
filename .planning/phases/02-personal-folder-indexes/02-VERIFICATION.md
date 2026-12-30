---
phase: 02-personal-folder-indexes
verified: "2026-12-30T05:18:05Z"
status: passed
score: All implementation checks passed with automated evidence
covered_files:
  - .planning/phases/02-personal-folder-indexes/02-01-PLAN.md
  - .planning/phases/02-personal-folder-indexes/02-01-SUMMARY.md
  - .planning/phases/02-personal-folder-indexes/02-02-PLAN.md
  - .planning/phases/02-personal-folder-indexes/02-02-SUMMARY.md
  - src/App.tsx
  - src/folder-index.ts
  - src/styles.css
  - src/telegram.ts
  - tests/folder-index.test.ts
covered_digest: "v5:sha256:5b6d8c67787a4f2881de93611f4618e8a8d1479889b00a8d80fca9dc5def20bd"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: Reuse or create indexes in two Personal folders
    expected: Each named folder uses its own private index and records posts from that folder. A compatible existing index retains its history.
    why_human: The automated checks used simulated Telegram accounts and channels.
  - test: Original-post navigation and return from a live index
    expected: Back restores the same index section after opening an original post, including from an older section when available.
    why_human: The fixture verifies message-link resolution and focus paths. Live Telegram history and phone behavior need acceptance.
---

# Phase 2 Verification

| Requirement | Automated evidence | Live acceptance |
| --- | --- | --- |
| INDX-01 | Chromium reused an existing index, created a second, declined and then confirmed a replacement. Tests covered ambiguous discovery, interrupted creation, and retained old destinations. | User accepted closeout |
| INDX-02 | Chromium deferred a send through a folder switch and confirmed the entry reached its original folder. Chat and All Chats sends did not write an index entry. | User accepted closeout |
| INDX-03 | Chromium opened pinned and legacy older sections, recovered after a missing original, and restored the exact section and focused link after returning from Chat. Direct links retained ordinary Back. | User accepted closeout |

`npm test` passed all 22 tests and `npm run build` passed. The Phase 1 desktop and mobile browser regression checks also passed with simulated TDWeb data.

The user directed Phase 2 to pass and advance on 2026-12-30. The [UAT record](02-UAT.md) distinguishes their acceptance from observed live behavior. The execution evidence above uses simulated TDWeb data.
