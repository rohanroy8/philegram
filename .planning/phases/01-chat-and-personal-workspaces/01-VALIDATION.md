---
phase: "01"
slug: chat-and-personal-workspaces
status: draft
nyquist_compliant: false
created: "2026-12-29"
---

# Phase 1 Validation

| Requirement | Check | Method |
| --- | --- | --- |
| WORK-01 | Switch visible at the top right in desktop and mobile list/conversation views. Button names, pressed state, and keyboard focus are correct. | Browser, with viewport checks at 280px, 720px, and desktop. |
| WORK-02 | Move any supported conversation type to Personal, open its history from Personal, and confirm the source remains absent across Chat folders. | Workspace tests and browser. |
| WORK-03 | Move the same item back. Success preserves the current workspace and restores focus. On storage failure, the item and open details stay in place and a retry is possible. | Workspace tests and browser. |
| WORK-04 | Reload the saved assignments and exercise two distinct account IDs. An unavailable or invalid workspace store produces a recoverable state without publishing another account's assignments. | `npm test` and browser account check. |

Run `npm test` and `npm run build` before marking automated evidence complete. Inspect narrow header wrapping, long names, pending pagination, and existing folder index entry points. Real Telegram verification requires a signed-in session.
