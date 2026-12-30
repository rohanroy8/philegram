---
phase: "02"
slug: personal-folder-indexes
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-30"
---

# Phase 2 Validation

Use the repository's Node test runner through `npm test` and TypeScript/Vite through `npm run build`. Use fake TDWeb responses for signed-in UI checks and a real Telegram session for final acceptance.

| Task | Requirements and decisions | Observable check | Evidence |
| --- | --- | --- | --- |
| 02-01-01 | INDX-01, INDX-02, D-01, D-02 | One eligible existing index opens from Personal and receives a successful send. A Chat or All Chats send does not enqueue. | Index service tests and signed-in browser fixture. |
| 02-01-02 | INDX-01, D-02, D-03 | Canceling replacement causes no Telegram mutation. Confirming once maps the new index only after it is ready. Retry after partial failure keeps the old mapping, avoids duplicates, and retains old jobs at their original destinations. | Fake adapter and browser fixture, including missing versus unknown lookup and restart recovery. |
| 02-01-03 | INDX-02 | A deferred send keeps its starting destination after a folder/workspace switch. Protected, failed, and index-channel sends do not enqueue. Setup and update states do not block normal messaging. | `npm test`, browser fixture, and `npm run build`. |
| 02-02-01 | INDX-03, D-04 | A new section's original post opens and Back restores the exact index message. A direct original URL keeps ordinary Back. | Unit or fixture transition test and signed-in browser fixture. |
| 02-02-02 | INDX-03, D-04 | Native and app links to existing older sections open in place. An original moved back to Chat returns to its exact Personal index section. Failure or account changes do not reopen stale content. | Browser fixture with native links, malformed and mismatched targets, and 280px/desktop checks. |

## Live Acceptance

- The 22 automated tests, production build, and simulated TDWeb browser checks passed. The browser checks covered separate folder indexes, a delayed send, approved replacement, and returning to current and older index sections.
- The user accepted both [live acceptance scenarios](02-UAT.md) at closeout. No live Telegram observations were supplied.

## Validation Audit 2026-12-30

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
