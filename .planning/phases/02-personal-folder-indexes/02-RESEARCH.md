# Phase 2 Implementation Research

**Date** 2026-12-30

## Existing Implementation

- `src/App.tsx` mounts one `FolderIndex` service per account, reads a saved index when selecting a Telegram folder, and captures the destination before waiting for `sendPost`. Today the control and the synthetic index row live in Chat. Move the control to the Personal folder header and restrict new index jobs at the send boundary.
- `src/folder-index.ts` stores folder mappings under `philegram.index.<account>.folder.<folder>` and stores pending entries with immutable destination IDs. Setup currently combines discovery, creation, and pinned-message initialization. Separate read-only availability checking from create, repair, and explicit replacement.
- `src/telegram.ts` looks up candidate channels by title and verifies the folder ID marker in the description for discovered candidates. `ensurePrivateIndexChannel` checks channel type, active public usernames, and posting access. Reuse those checks, verify the folder binding for stored IDs before offering an index for that folder, and revalidate the destination before writing. An indeterminate lookup is different from a successful lookup with no match.
- The current queue already retries by destination and skips protected posts and the destination channel itself. Preserve stored jobs, pin/section formatting, and the current diagnosis when the destination becomes unavailable. New sends after a confirmed replacement can use the new destination. Retrying an older pending job must use the original ID.
- The conversation renderer accepts a pinned target or a stable message ID. `navigateMessageLink` currently sends same-origin Philegram hashes into that renderer. Existing **Previous sections** links can point to native Telegram URLs. TDLib's message-link lookup can resolve a supported Telegram link to a chat ID and message. Treat a missing message, unexpected channel ID, or lookup failure as an unavailable section. Resolve old links without editing their stored messages.

## Planning Decisions

- Use a distinct state for checking, missing, ready, and retryable failure. Prevent stale responses after switching accounts, folders, or workspaces from enabling the wrong button or index destination.
- Only a successful send started from an eligible Personal chat in a named folder with a verified ready index can write a new index entry. Capture the account, source, and destination at submission. Keep the queued destination even if the folder's index changes while the send is in flight.
- Disambiguate an index conversation from an ordinary chat by the resolved channel identity. Open the pinned entry from the folder control. When following **Open original**, save the index folder, channel, and source section message ID before navigating. Use that return point for in-app Back and clear it on unrelated navigation or an account change.
- Start with the existing adapter, test runner, and UI primitives. No new dependency is needed.

## Validation Architecture

- Baseline `npm test` passed 17 tests and `npm run check` passed before planning.
- Extend `tests/folder-index.test.ts` for discovery, setup and retry, failed and interrupted replacement, legacy destination retention, and link emission. Use a focused fixture or dependency-free unit test for routing state that the existing service suite cannot observe.
- Run `npm test`, `npm run build`, and signed-in browser scenarios with fake TDWeb data. Use deferred send and lookup responses to observe switch races and retries.
- Live acceptance uses a real Telegram account to confirm that an existing private channel is reused, two folders stay separate, and an older index section opens and round-trips. Unit and fixture results should remain distinct from live acceptance.

## TDLib References

- [getMessageLinkInfo](https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1get_message_link_info.html)
- [messageLinkInfo return fields](https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1message_link_info.html)
