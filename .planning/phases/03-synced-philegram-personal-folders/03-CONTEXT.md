# Phase 3 Synced Philegram Personal Folders

**Gathered** 2026-12-30  
**Status** Product decisions recorded. Sync sign-in is open for design.

<domain>
## Phase Boundary

Give Personal its own named folders, let users move a conversation directly into a chosen folder, and sync Personal folders and assignments across devices signed in to the same Telegram account. Preserve the existing private folder indexes during the transition.

</domain>

<decisions>
## Implementation Decisions

- **D-01:** Personal folders belong to Philegram only. Creating a Personal folder does not create or change a folder in the official Telegram app. Chat continues using the Telegram folder list.
- **D-02:** Replace **Move to Personal** in Chat details with **Move to folder…**. The dropdown lists Personal folders and offers **Create folder…**. Personal also offers folder creation directly.
- **D-03:** Sync folder names and conversation assignments across devices for the same Telegram account. Keep other Telegram accounts' data separate.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` — Phase 3 goal, scope, and acceptance criteria.
- `.planning/REQUIREMENTS.md` — PERS-01 through PERS-04.
- `.planning/phases/02-personal-folder-indexes/02-CONTEXT.md` — Private index placement, recovery, and navigation decisions to carry forward.
- `src/workspaces.ts` — Existing browser-local, per-account workspace assignments.
- `src/folder-index.ts` — Existing account/folder mapping, pending writes, and index channel records.
- `.github/workflows/deploy-cloudflare-pages.yml` — Current deployment of the browser client.

</canonical_refs>

## Open Design Question

The current TDWeb session is browser-local. A Philegram-managed sync service is the recommended approach for keeping folder data out of Telegram's conversation interface. It needs a server-verified account identity. Cloudflare can host the sync endpoint and folder metadata, and Telegram Login can provide a separate account verification for enabling sync on a device. This is a proposal awaiting confirmation, with setup and conflict handling to be planned afterward.

- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- [Cloudflare D1](https://developers.cloudflare.com/d1/)
- [Telegram Login](https://core.telegram.org/bots/telegram-login)
