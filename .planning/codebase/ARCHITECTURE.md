---
last_mapped_commit: b6fb74034831eaec954975332f6a37406913bd2c
last_mapped_at: 2026-12-29
---
# Architecture

**Analysis Date:** 2026-12-29

## Layers

- `src/main.tsx` is the browser entry point.
- `src/App.tsx` owns login, folder and chat selection, history, composer state, and message navigation.
- `src/inbox.ts` defines the shared chat, folder, message, and attachment types.
- `src/telegram.ts` translates between TDWeb messages and the app's types.
- `src/folder-index.ts` owns index channel setup, queued writes, and the pinned index.

## Data Flow

- TDWeb sends updates to the Telegram adapter. The adapter updates its local view and invokes app callbacks.
- The app selects one Telegram folder and asks the adapter to load its chat list.
- Opening a chat loads its history. Search and files use the shared `src/ChatFind.tsx` surface.
- Sending captures the active index destination at submit time. A successful send can enqueue an index entry.
- Index entries link to original posts. Once the pinned root reaches its limits, the index links to older sections.

## Workspace Boundary

- The current top-level interface is a single folder-scoped inbox. Chat and Personal are proposed workspace concepts.
- Preserve a shared Telegram session and adapter when introducing the second interface.
- Define which chats belong to Personal and which workspace can trigger indexing before changing the send flow.
