# Philegram

## What This Is

Philegram is an unofficial Telegram web client for everyday messaging and personal file and knowledge storage. Chat is the workspace for conversations, groups, and channels used to communicate with others. Personal is the workspace for collecting files and information in selected Telegram chats, bots, groups, and channels, with private index channels that link back to the original posts.

## Core Value

Save files and information in Telegram and find the original posts again through a dedicated Personal workspace and its folder indexes.

## Requirements

### Validated

- ✓ Sign in to Telegram, browse a Telegram folder, and open conversations from the existing inbox.
- ✓ Send supported messages and attachments, search conversation history, browse files, and open an original post.
- ✓ Create a private index channel for a Telegram folder. Successful posts sent through Philegram can be added to the pinned index, which links to older sections as it grows.
- ✓ Switch between Chat and Personal from the top-right header on desktop and mobile. Phase 1 verified this on a phone with a live Telegram account.
- ✓ Move conversations between workspaces from Chat details. Phase 1 verified the live move, existing history, refresh persistence, and return to Chat. Assignments are stored per account in the browser.
- ✓ Use one private index per Personal folder, index eligible sends, and return from an original post to the originating index section. Phase 2 passed automated checks and was accepted by the user at closeout.

### Active

- [ ] Let users create Philegram-only Personal folders, choose a folder from Chat details, and sync folders and conversation assignments across devices on the same Telegram account.

### Out of Scope

- Name markers for automatic Personal classification are deferred. The first milestone gives users explicit control over membership.
- A single global Personal index is outside the first milestone because the agreed organization is per folder.

## Context

- The Solid, Vite, and TDWeb app currently shares one account session and Telegram folder list between the two workspaces. Phase 3 introduces a separate Philegram-only folder list for Personal. See [Phase 1 implementation](phases/01-chat-and-personal-workspaces/01-01-SUMMARY.md) and [Integration details](codebase/INTEGRATIONS.md).
- Existing indexing is tied to the folder active at send time. It stores account-scoped mappings and a pending queue in the browser and writes the index to a private channel in Telegram.
- Phase 2 delivered index setup, recovery, and navigation for the current folder model. Phase 3 will preserve existing indexes as Personal gains its own folder structure.

## Constraints

- Both workspaces use the same Telegram account and session.
- Moving an item changes its Philegram workspace. Its Telegram name and membership stay as they are.
- The workspace switch belongs in the top-right header on desktop and mobile.

## Key Decisions

| Decision | Rationale | Outcome |
| --- | --- | --- |
| Provide Chat and Personal workspaces | Give everyday communication and personal collections distinct places in the same client. | Agreed |
| Use explicit Move to Personal and Move to Chat actions | Users control membership without encoding it in Telegram chat names. | Agreed |
| Place the labeled switch in the top-right header | Makes the workspace switch available in the agreed location across layouts. | Agreed |
| Keep a private index channel per Personal folder | Builds on the existing indexing feature and lets users browse individual collections. | Agreed |
| Give Personal its own Philegram-only folders | Users can choose a destination from Chat details and keep their Telegram folder list separate. | Agreed for Phase 3 |
| Sync Personal folders and assignments per account | Users see the same organization when they open Philegram on another device. | Agreed for Phase 3 |

## Evolution

After each phase, update the requirement statuses, record decisions, and check the project description against the implementation. After each milestone, revisit the core value, deferred work, and current codebase context.

---

*Last updated 2026-12-30 after Phase 2 acceptance.*
