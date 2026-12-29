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

### Active

- [ ] Switch between Chat and Personal using a labeled control in the top-right header on desktop and mobile. The active workspace is clear.
- [ ] Move a chat, bot, group, or channel between workspaces using explicit actions in its details menu. Chat shows the ordinary Telegram inbox with Personal items excluded.
- [ ] Keep one private Telegram index channel per Personal folder so users can look up saved posts and open the originals.

### Out of Scope

- Name markers for automatic Personal classification are deferred. The first milestone gives users explicit control over membership.
- A single global Personal index is outside the first milestone because the agreed organization is per folder.

## Context

- The existing Solid, Vite, and TDWeb app operates as one folder-scoped inbox. See [Architecture](codebase/ARCHITECTURE.md) and [Integration details](codebase/INTEGRATIONS.md).
- Existing indexing is tied to the folder active at send time. It stores account-scoped mappings and a pending queue in the browser and writes the index to a private channel in Telegram.
- The first milestone needs to define how the existing folder and index data carries over to Personal and how the workspace appears when no chats have been moved yet.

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

## Evolution

After each phase, update the requirement statuses, record decisions, and check the project description against the implementation. After each milestone, revisit the core value, deferred work, and current codebase context.

---

*Last updated 2026-12-29 after project definition.*
