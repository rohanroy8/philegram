---
status: testing
phase: 01-chat-and-personal-workspaces
source: [01-VERIFICATION.md]
started: "2026-12-30T04:34:01Z"
updated: "2026-12-30T04:34:01Z"
---

## Current Test

number: 1
name: Move a live Telegram conversation between Chat and Personal
expected: |
  Open an existing conversation from Chat. In Chat details, choose Move to Personal.
  Open it from Personal and confirm its history is present. Refresh, reopen Personal,
  and use Move to Chat to restore it.
awaiting: user response

## Tests

### 1. Move a live Telegram conversation between Chat and Personal
expected: The same conversation appears only in its destination workspace. Its original history and assignment remain available after refresh, and the move can be reversed.
result: [pending]

### 2. Open Chat details and use the workspace switch on a phone
expected: Open a conversation on a phone. The Chat and Personal switch remains visible at the top right. Open Chat details and confirm the move action can be reached. Close details and use the existing back button to return to the conversation list.
result: [pending]

## Summary

total: 2
passed: 0
issues: 0
pending: 2
skipped: 0
blocked: 0

## Gaps
