---
phase: "01"
slug: chat-and-personal-workspaces
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-29"
---

# Phase 1 Validation

| Requirement | Check | Method |
| --- | --- | --- |
| WORK-01 | Switch visible at the top right in desktop and mobile list/conversation views. Button names, pressed state, and keyboard focus are correct. | Browser, with viewport checks at 280px, 720px, and desktop. |
| WORK-02 | Move any supported conversation type to Personal, open its history from Personal, and confirm the source remains absent across Chat folders. | Workspace tests and browser. |
| WORK-03 | Move the same item back. Success preserves the current workspace and restores focus. On storage failure, the item and open details stay in place and a retry is possible. | Workspace tests and browser. |
| WORK-04 | Reload the saved assignments and exercise two distinct account IDs. An unavailable or invalid workspace store produces a recoverable state without publishing another account's assignments. | `npm test` and browser account check. |

## Verification Results

| Task | Automated evidence | Result |
| --- | --- | --- |
| 01-01-01 | `npm run build` and Chromium fixtures covering moves between workspaces, history, folder filtering, a bot, a group, and a channel | Passed |
| 01-01-02 | Chromium at 280px, 720px, and 1260px covering the switch, details, focus, empty state, and storage error recovery | Passed |
| 01-01-03 | `npm test` passed 17 tests, including the existing index suite and four workspace tests. Chromium verified refresh and fixture-account isolation. | Passed |

## Manual-Only Verification

The [live Telegram acceptance checks](01-UAT.md) passed. They covered history and refresh after a move, the reverse move, and the workspace switch and details actions on a phone.

## Validation Audit 2026-12-30

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
