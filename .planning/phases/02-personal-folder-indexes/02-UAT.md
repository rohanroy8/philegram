---
status: testing
phase: 02-personal-folder-indexes
source: [02-VERIFICATION.md]
started: "2026-12-30T05:17:13Z"
updated: "2026-12-30T05:17:13Z"
---

## Current Test

number: 1
name: Reuse or create indexes in two Personal folders
expected: |
  In Personal, open a named folder with an existing compatible private index if available.
  Confirm the folder opens its existing channel. In another named Personal folder,
  create an index. Send a harmless test message from each and open both indexes.
  Each entry should appear in the folder where the send began.
awaiting: user response

## Tests

### 1. Reuse or create indexes in two Personal folders
expected: Each named Personal folder uses its own private index. A compatible existing index opens with its prior entries. Posts sent from the two indexed Personal folders appear in their respective indexes.
result: [pending]

### 2. Original-post navigation and return from a live index
expected: Open an original post from a Personal folder index, then choose Back to index. The same index section opens again. If the index has previous sections, repeat from an older section. Check the Back action on a phone or narrow layout.
result: [pending]

## Summary

total: 2
passed: 0
issues: 0
pending: 2
skipped: 0
blocked: 0

## Gaps
