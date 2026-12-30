# Phase 3 Synced Philegram Personal Folders

**Gathered** 2026-12-30  
**Status** Ready for planning.

<domain>
## Phase Boundary

Give Personal its own named folders, let users move a conversation directly into a chosen folder, and sync Personal folders and assignments across devices signed in to the same Telegram account. Preserve the existing private folder indexes during the transition.

Refresh the logo, add a country calling code picker to phone login, improve the chat list and details on desktop and mobile, and implement the selected settings using the supplied screenshots as functional references.

</domain>

<decisions>
## Implementation Decisions

### Workspaces and sync

- **D-01:** Personal folders belong to Philegram only. Creating a Personal folder does not create or change a folder in the official Telegram app. Chat continues using the Telegram folder list.
- **D-02:** Replace **Move to Personal** in Chat details with **Move to folder…**. The dropdown lists Personal folders and offers **Create folder…**. Personal also offers folder creation directly.
- **D-03:** Sync folder names and conversation assignments across devices for the same Telegram account. Keep other Telegram accounts' data separate.
- **D-04:** Prefer automatic sync after normal Telegram sign-in when the account can be securely verified through that flow. Otherwise offer optional one-time Telegram confirmation. Personal folders remain usable locally until sync is enabled.
- **D-05:** On first sync, merge folders and assignments from both devices. Ask the user to choose a destination only where the same conversation has conflicting destinations.
- **D-06:** Allow folder and assignment edits offline and sync the changes when the device reconnects.

### Branding and layout

- **D-07:** Use the artwork in `logo.png` as the new Philegram mark. Adapt it for small icons, including the favicon.
- **D-08:** Keep the current Philegram palette and polish the existing desktop and mobile layout. Prioritize the chat list and details panel, especially previews, actions, and shared files. Take limited layout cues from the mockups in `ideas/`.

### Phone login

- **D-09:** Search the country picker by country name or calling code.
- **D-10:** Suggest a country using the explicit region in the browser language on first visit and allow changes. Show **Select country** when there is no region.
- **D-11:** Accept a pasted international number and update the country picker when the number identifies the country unambiguously.

### Settings

- **D-12:** Use the supplied Settings overview as the functional reference for Devices, Data and Storage, Privacy and Security, Themes and Chats, Interface, Chat Folders, and Language. Use Philegram's visual design.
- **D-13:** Let users manage Telegram folders for Chat and Philegram folders for Personal in clearly labeled sections. Keep Personal folder operations separate from Telegram folder operations.
- **D-14:** Keep folder appearance, badge counts, Archive as Folder, creating and reordering folders, and recommended folders in **Chat Folders**. Keep All Chats built in. Distinguish the recommended Telegram folder named Personal from Philegram's Personal workspace.
- **D-15:** Support separate message bubble toggles for chats and channels, chat list style, wallpaper, and message font size in **Themes and Chats**.
- **D-16:** Offer color presets and let users create a custom theme from a preset in **Themes and Chats**. Keep Philegram's current palette as the default.
- **D-17:** Offer disabled, system, automatic, and scheduled night-mode options in **Themes and Chats**.
- **D-18:** Support the 20 most common languages for Philegram's interface. Use total speakers as the working ranking, including English, and verify the list during planning.
- **D-19:** Select Interface options that work in the web client. Prioritize GIF autoplay, chat previews, reduced motion, Send with Enter, file size units, separate photo and video tabs, and system fonts. The final selection follows the existing web capabilities and the reference screenshots.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` — Phase 3 goal, scope, and acceptance criteria.
- `.planning/REQUIREMENTS.md` — PERS-01 through PERS-04.
- `plan.md` — The four additions to the Phase 3 roadmap.
- `.planning/phases/02-personal-folder-indexes/02-CONTEXT.md` — Private index placement, recovery, and navigation decisions to carry forward.
- `src/workspaces.ts` — Existing browser-local, per-account workspace assignments.
- `src/folder-index.ts` — Existing account/folder mapping, pending writes, and index channel records.
- `.github/workflows/deploy-cloudflare-pages.yml` — Current deployment of the browser client.
- `src/App.tsx` — Current phone sign-in and desktop and mobile layouts.
- `src/AccountMenu.tsx` — Existing settings pages and preferences.
- `src/telegram.ts` — Existing Telegram adapter for auth, settings, and folder lists.
- `logo.png` — Approved branding artwork.
- `ideas/2.1.webp` and `ideas/2.webp` — Layout references. The second path is the working interpretation of “2.2”.
- `.codex-attachments/b4bf4831-37ab-4b05-a983-db1a2dc6cd4b/4c99d545-c8bf-4fad-b915-3dee677b37e1/1000207217.png` — Settings overview.
- `.codex-attachments/bb0af03d-2e58-47b3-a6de-555bfd6cc07c/2f701bfd-8cd8-49f9-8b2d-c0efb8268631/1000207218.png` — Chat Folders controls.
- `.codex-attachments/3dc938b0-1901-4c79-81fe-4e46dce1ab6f/aaacc126-bfa2-4f8f-8af3-eb3a69da72f9/1000207219.jpg` — Themes and Chats controls and color presets.
- `.codex-attachments/3dc938b0-1901-4c79-81fe-4e46dce1ab6f/06fc2aa9-d1d1-40b8-bd63-0e81837fee86/1000207221.jpg` — Custom themes and night modes.
- `.codex-attachments/83d464e4-d16a-4214-a123-dedcd3679a01/dfe68ff8-9c08-44f8-a89f-4d7b91eed869/1000207222.jpg` — Interface options for media, motion, and messaging.
- `.codex-attachments/83d464e4-d16a-4214-a123-dedcd3679a01/2103ffcb-7554-4398-a351-8d473ec15539/1000207223.jpg` — Interface options for file sizes, media tabs, and formatting.
- `.codex-attachments/83d464e4-d16a-4214-a123-dedcd3679a01/8d71051e-a738-4d3b-abe0-960995f3bac5/1000207224.jpg` — Interface options for camera, fonts, and playback.

</canonical_refs>

<code_context>
## Existing Code Insights

- The existing auth form accepts a full international phone number. Keep that entry flow available when adding the picker.
- Reuse the settings pages and existing Telegram API calls for devices, storage, and privacy. Local client preferences in `AccountMenu.tsx` already use account-scoped storage.
- The current TDWeb session and workspace assignments are browser-local. Research whether normal sign-in can supply a server-verified account identity for automatic sync. Cloudflare Pages Functions and D1 are candidate infrastructure, and Telegram Login is a candidate for the fallback.
- Existing folder-index records and queued entries carry their channel associations. Preserve those associations during the transition.

- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- [Cloudflare D1](https://developers.cloudflare.com/d1/)
- [Telegram Login](https://core.telegram.org/bots/telegram-login)
- ### Workspaces and sync


</code_context>
