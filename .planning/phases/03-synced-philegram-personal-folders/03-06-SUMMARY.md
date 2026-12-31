---
phase: 03-synced-philegram-personal-folders
plan: "06"
subsystem: folder-settings
status: complete
plan_head_before: dcab6d3
plan_head_after: ce57e60
actuals:
  tasks: 3
  commits: 1
key-files:
  created: [src/FolderSettings.tsx, tests/telegram-folders.test.ts]
  modified: [src/AccountMenu.tsx, src/App.tsx, src/inbox.ts, src/styles.css, src/telegram.ts]
requirements-completed: [PERS-01, PERS-02]
coverage:
  - id: D-12/D-13/D-14
    description: Settings Chat Folders navigation, separated Telegram and Personal scopes, appearance, badge counts, recommendations and Archive as Folder
    verification:
      - kind: unit
        ref: tests/telegram-folders.test.ts
        status: pass
    human_judgment: true
    rationale: Live Telegram folder CRUD, recommendation add, and Archive routing on a dedicated test folder remain for Plan 03-13.
---

# Phase 3 Plan 06 Settings navigation and both Chat Folder scopes

- Added `Chat Folders` to the Settings overview in `src/AccountMenu.tsx` alongside existing working screens (`Devices`, `Data and Storage`, `Privacy and Security`, `General Settings`, `Notifications`, `Log Out`), keeping `Themes and Chats`, `Interface`, and `Language` ready for their owning plans (`03-07`, `03-08`, `03-09`).
- Extended `src/telegram.ts` with typed Telegram folder CRUD (`folderDetails`, `createTelegramFolder`, `editTelegramFolder`, `deleteTelegramFolder`, `reorderTelegramFolders`), `recommendedTelegramFolders`/`addRecommendedTelegramFolder`, `main_chat_list_position` tracking, and `updateUnreadChatCount` tracking. Verified exact bundled TDLib field names in `public/tdweb/*.wasm`. Enforced strict scope guards blocking opaque Personal IDs and built-in IDs, empty `leave_chat_ids` on delete, and metadata preservation on edit.
- Created `src/FolderSettings.tsx` with per-account folder appearance (`left`/`top` bar, `always`/`active`/`icons` labels, `off`/`unread`/`unmuted`/`total` badges, and `Archive as Folder` switch routing to `chatListArchive`), separated **Telegram folders (Chat)** and **Personal folders (Philegram)** sections, `Personal · Telegram folder` tagging on matching recommendations, and target-specific delete confirmation.

## Verification

- Added `tests/telegram-folders.test.ts` (5 unit tests) covering metadata-preserving edits, Personal/built-in ID scope rejection, empty `leave_chat_ids` on delete, `main_chat_list_position` preservation on reorder, `Personal · Telegram folder` recommendation labeling, and missing-count hiding.
- `npm run build`, `npm test` (57/57 passing across 10 suites), and `git diff --check` all passed.
- Reference attachments `1000207217.png` (Settings overview) and `1000207218.png` (Chat Folders controls) were inspected prior to implementation.

## Execution handoff

- Implementation is in commit `ce57e60`.
- Next up is Wave 6: Plan `03-07` (*Themes, chat appearance and night modes*).
