---
last_mapped_commit: b6fb74034831eaec954975332f6a37406913bd2c
last_mapped_at: 2026-12-29
---
# Testing

**Analysis Date:** 2026-12-29

## Framework

- `npm test` runs `scripts/run-tests.mjs`.
- The runner bundles each `tests/*.test.ts` file with Rolldown into a temporary directory.
- It invokes Node's test runner on the bundles and cleans up the temporary directory.
- Tests use the built-in test and assertion APIs.

## Current Coverage

- `tests/inbox.test.ts` covers date and label formatting.
- `tests/folder-index.test.ts` covers message links, setup persistence, excluded posts, queue recovery, storage failures, and index rollover.
- The index suite uses a mock Telegram adapter and browser storage, so it runs without a Telegram account.

## Verification and Gaps

- `npm test` passed all 13 tests during mapping.
- `npm run check` passed during mapping.
- `.github/workflows/ci.yml` runs tests and the production build on main pushes and pull requests.
- There is no checked-in browser test suite for navigation, authentication, live TDWeb, or responsive UI.
- Changes to workspace membership and index routing need coverage for mode switches and send completion.
