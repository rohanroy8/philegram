---
phase: "03"
slug: synced-philegram-personal-folders
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-31"
---

# Phase 3 UI Design Contract

## Design System

| Property | Value |
| --- | --- |
| Tool | none |
| Preset | Not applicable |
| Component library | Existing Solid components with native form controls and `src/styles.css` |
| Icon library | Existing inline and CSS icons paired with labels or accessible names |
| Font | Archivo, Inter, Segoe UI, system-ui, sans-serif |

Use [Phase 3 decisions](03-CONTEXT.md) for the approved logo and functional screenshot references. Take the compact row hierarchy and distinct details sections from the two layout references. Use Philegram's palette, components, and wording. Keep the existing Chat / Personal switch at the physical top right on both layouts and in right-to-left languages.

## Layout and interaction

### Logo, login, and country picker

- Use a compressed derivative of `logo.png` in the sign-in card and existing brand buttons. Preserve the illustration and crop unnecessary margin in the favicon variant. Keep **Open menu** as the brand button's accessible name. Hide decorative duplicate artwork from assistive technology.
- Center one card on `--surface` with the existing 390px maximum width, 16px minimum outer gutters, and `--rail` background. Place a centered 48px logo above the heading, followed by the subtitle, full-width stacked fields, and a full-width phone submission button. On mobile use the same single-column order and keep the submission and any validation errors in the normal scroll flow.
- In the phone step, place **Country or calling code** above **Phone number**, with labels and input on separate lines. Show the selected country and code in the closed picker. Suggest a country only from an explicitly supported browser-language region. The picker remains editable and starts at **Select country** if no region is available.
- Search country names and calling codes. Support Tab, arrow-key navigation, Enter to select, Escape to close, and visible focus. Selecting a country updates the country field and moves focus to the phone field. Closing without selection returns focus to the trigger.
- Paste a complete international number directly into **Phone number**. Update the selection when the country can be resolved unambiguously. An ambiguous prefix can still be submitted as a full international number. Local-only input requires a chosen country. Retain editable country and phone values after an error. Keep the existing login states for change-phone, codes, and passwords.

### Chat list, details, and Personal folders

- On desktop, keep the existing rail, list, and conversation arrangement. Use the existing adjacent detail panel at widths from 1000 CSS px and the existing overlay below it. At 720 CSS px and below, keep the list-to-conversation flow and use the full-width details view. Restoring a view should restore its selection, scroll, and focus where practical.
- Put the conversation name first in each row and keep the timestamp and unread badge visible. The preview wraps or truncates according to **Chat list style**. When previews are disabled, keep the title and metadata legible without leaving a blank preview row. In Details, group actions, shared media, files, and links. Retain access to the shared search and files views.
- In Personal, show **Create folder** in the folder navigator, including when no named folders exist. **All Chats** is the built-in aggregate. Display unavailable conversations with retry when appropriate and preserve their assignments. Show folder label, selected state, index action or status, and chat count independently of the current search.
- From Chat Details, **Move to folder…** lists named Personal destinations and **Create folder…**. From Personal, include **Move to Chat**. Keep the current destination distinguishable and offer no redundant move to it. Use one labeled name form from both entry points. A failed create or move retains the user's input and previous destination. Select the new destination only after the local move succeeds. Preserve the existing conversation and navigation context.
- Follow the [Phase 2 index contract](../02-personal-folder-indexes/02-UI-SPEC.md). In a named Personal folder, show one index setup or open action above chat search regardless of results. In All Chats, show the named-folder guidance. Preserve explicit creation, setup and write retries, confirmation before replacement, old update destinations, and Back to the original index section across migration.

### Sync

- Keep sync controls inside the Personal area, accessible from its folder navigation. Show the local-only state and **Enable sync** when verified sync is unavailable. Offer **Confirm with Telegram** only at opt-in. On return, continue automatically when the verified account matches the active Philegram Telegram session.
- Show syncing, waiting to reconnect, and retryable errors in a stable place with polite status announcements. Preserve local edits through offline, reauthentication, and retry. Offer a retry or confirmation action for the current state. Never show a completed sync state until the change is acknowledged. Local folder actions stay available while sync is disabled or waiting.
- When the same chat has different first-sync destinations, list the chat and clearly label the two choices as **This device** and **Synced** with destination names. Require an explicit selection, followed by **Save destination**. Preserve unresolved decisions if the user leaves. Keep unrelated folders and accepted changes available. An account mismatch leaves both sets of data intact and offers a new confirmation.

### Settings

- Open through the existing account menu. Use labeled rows and an in-page Back action, with the heading and current control values visible. Feature the seven agreed sections in the Settings overview. Preserve access to working account and notification settings via the existing navigation. Reuse existing Devices, Data and Storage, and Privacy and Security views with their loading, retry, and confirmation states. Show browser-local preferences separately from settings applied to Telegram.
- Use the existing `--rail` account panel spanning the rail and chat list on desktop. At 720 CSS px and below, carry the same one-column settings view into the existing full-width overlay. Keep the Back action and section title in a `--surface` header above the scrolling body. In Settings rows, place the icon and label at the leading edge and align each current value, chevron, or switch at the trailing edge. Reserve wrapping space below the label for long supporting values.
- **Chat Folders** has folder appearance (position and labels as supported by the layout), badge count mode, and **Archive as Folder**. Preserve All Chats and present separately labeled **Telegram folders** and **Personal folders** management. Each supports create, edit, reorder, and delete in its own scope. Offer labeled move-up and move-down controls for keyboard users even if pointer reordering is available. Treat an enabled Archive as the existing Telegram archive presented in folder navigation, with no change to chat membership. Group **Recommended Telegram folders** with Telegram folders and label the named Personal suggestion **Personal · Telegram folder**. Show badge counts when complete and hide unavailable partial counts.
- **Themes and Chats** presents separate **Bubbles in chats** and **Bubbles in channels** switches. Include **Chat list style**, **Wallpaper**, and **Message font size** with readable live previews. Retain the current density and message size as defaults. Wallpaper supports choosing, previewing, and removing a local image. Use theme surfaces behind text so wallpaper never determines legibility.
- **Themes and Chats** shows labeled, selected-state swatches for the Philegram default, Blue, Red, Orange, Green, Pink, Cyan, Night Blue, and Night Black. Use the current palette for the default. **Create theme** starts from the chosen preset and previews surface and accent changes before saving. Keep readable foreground and focus colors for each preset and custom value.
- **Night mode** provides **Disabled**, **System**, **Automatic**, and **Scheduled**. Disabled retains the selected theme. System follows the device appearance. Automatic uses a default 22:00–07:00 local window and explains the times. Scheduled exposes editable local start and end times, supports overnight intervals, and shows an error for equal times. Keep the chosen theme outside the night window and preserve the user's theme selection across mode changes.
- **Interface** places reduced motion, chat previews, Send with Enter, file size units, separate photo/video tabs, and system fonts in the settings layout. Honor OS reduced motion regardless of the app switch. Keep Shift+Enter as a newline when Send with Enter is on, and preserve IME composition. Apply file size units across chat and storage, and apply separate tabs in shared-media browsing. Offer GIF autoplay for controllable media and a manual play control when appropriate. Preserve existing working browser preferences.
- **Language** lists all 20 complete catalog choices from [Phase 3 research](03-RESEARCH.md), using native names and indicating the current language. Use English as the default when there is no saved selection. Apply and persist the selected language and use the corresponding document direction. Preserve the English fallback if the selected catalog fails to load. Isolate chat content and phone numbers from surrounding bidirectional UI. Mirror directional arrows and align localized content with logical directions while keeping the workspace switch at the physical top right.

## Spacing Scale

| Token | Value | Usage |
| --- | --- | --- |
| xs | 4px | Labels and supporting text |
| sm | 8px | Inside list rows and between icon and label |
| md | 16px | Section inset, cards, and form field groups |
| lg | 24px | Break between settings and details groups |
| xl | 32px | Space around the sign-in section |

Keep new actions at least 44px high with a 44px hit area for icon-only buttons. Retain existing navigation widths and responsive breakpoints. Keep the UI operable at 280 CSS px with wrapping headings and labels, and no page-wide horizontal scrolling.

## Typography

| Role | Size | Weight | Line Height |
| --- | --- | --- | --- |
| Label and secondary metadata | 14px | 400 | 1.4 |
| Control label and body | 16px | 400 | 1.5 |
| Section heading | 18px | 600 | 1.3 |
| Screen heading | 20px | 600 | 1.2 |

These are the defaults for new or touched surfaces. Message font size is user adjustable and keeps the 1.5 line height. Use system fonts as the script fallback and for the full interface when enabled.

## Color

| Role | Value | Usage |
| --- | --- | --- |
| Dominant (60%) | `--surface` `#20242b` | Sign-in backdrop, chat and settings surfaces |
| Secondary (30%) | `--rail` `#131313`, `--raised` `#2e333d` | Rail, panels, and raised surfaces |
| Accent (10%) | `--accent` `#6b8afd` with `--accent-ink` `#0e1937` | Primary action, selected workspace, unread badge, selected controls |
| Text | `--ink` `#f7f8fc`, `--muted` `#adb5c3` | Body, headings, and supporting labels |
| Focus and links | `--focus`, `--accent-text` `#aabaff` | Keyboard outline, actionable links |
| Destructive | `#ffaaa3` | Error and destructive action text |

Accent is reserved for the main action on a surface, selected workspace segment, unread badge, selected option or checked switch, linked text, and focus. Maintain visible focus and selected labels independent of color. Require 4.5:1 normal text and 3:1 for focus indicators and control boundaries against adjacent surfaces when rendering presets or custom colors.

## Copywriting Contract

| Element | Copy |
| --- | --- |
| Phone sign-in action | `Continue with phone number` |
| Country picker | `Country or calling code` / `Select country` / `Search country or code` |
| Empty country results | `No matching countries.` / `Try a country name or calling code.` |
| Phone error | `Check the phone number and country code.` |
| Unselected country for local input | `Choose a country or enter the full international number.` |
| Empty Personal | `No Personal folders yet.` / `Create a folder to organize conversations.` |
| Folder creation and move | `Create folder` / `Move to folder…` / `Move to Chat` |
| Folder error | `Couldn’t save this change.` / `Try again` |
| Sync actions | `Enable sync` / `Confirm with Telegram` |
| Local or offline sync | `Folders are saved on this device.` / `Waiting to sync. Your changes are saved here.` |
| Sync progress or error | `Syncing folders…` / `Couldn’t sync folders.` / `Retry sync` |
| Sync account mismatch | `This Telegram account doesn’t match the one signed in to Philegram.` / `Confirm again` |
| Merge conflict | `Choose a destination for {chat}.` / `This device` / `Synced` / `Save destination` |
| Settings read or save error | `Couldn’t load this setting.` / `Try again` / `Couldn’t save this setting. Try again.` |
| Language load error | `Couldn’t load this language.` / `Try again` |
| Folder removal confirmation | `Remove {folder}?` / `Conversations will remain in your account.` / `Remove folder` / `Keep folder` |
| Account, index, cache and session confirmations | Keep existing action-specific wording. Identify the affected device, index, cache, or account before confirmation. |

## UI Considerations

| Category | Element(s) | Status | Resolution / Reason |
| --- | --- | --- | --- |
| Empty, populated, overflow | Country picker | ✅ covered | Region-free locale shows Select country. A searchable list remains keyboard operable when labels wrap. Zero results show the copy above and keep the search editable. |
| Partial, error | Phone form | ✅ covered | Ambiguous international input stays intact. Incorrect or partial input preserves the picker and number for retry and leaves other auth steps reachable. |
| Empty, populated, zero-one-many | Personal folders and Chat Details | ✅ covered | All Chats remains available at any folder count. The move menu keeps a create action when no destinations exist and labels each named destination when there are several. |
| Loading, partial, error | Folder and index actions | ✅ covered | A pending create or move prevents concurrent submission. Existing assignments or index actions stay visible on error and expose a retry or equivalent recovery. |
| Partial, error | Sync status and conflicts | ✅ covered | Offline state shows queued edits while remaining usable. A mismatch preserves both accounts' data. A conflict keeps both destinations discoverable until an explicit choice is saved. |
| Loading, error, populated | Settings controls | ✅ covered | Remote-dependent settings show loading, retain the last saved value on failure, and offer retry. Local settings apply to their named consumer and persist on reload. |
| Empty, populated | Folder counts and recommendations | ✅ covered | Missing counts do not display as zero. Empty recommendation results hide their add actions and leave folder creation available. |
| Partial, error | Themes and schedule | ✅ covered | Preview or a validation error precedes saving custom color, wallpaper, and schedule values. An error keeps the saved theme active. |
| Loading, error | Language selection | ✅ covered | Applying a language updates labels and direction together. A load failure retains readable English and an accessible retry. |
| Overflow, long-text | Login, folder list, settings, details | 🧪 backstop | At 280 CSS px, 200% zoom, and in Arabic, verify that action labels, focus indicators, and scrollable content remain usable with the workspace switch physically top right. |
| Populated, overflow | Chat list, details, logo | 🧪 backstop | Compare light and dark variants on mobile and desktop. Verify the default palette, logo legibility including the favicon, readable previews, action grouping, and shared file access. |

## Registry Safety

Existing Solid components, native controls, and stylesheet. No registry blocks are required.

## Checker Sign-Off

- [x] Dimension 1 Copywriting
- [x] Dimension 2 Visuals
- [x] Dimension 3 Color
- [x] Dimension 4 Typography
- [x] Dimension 5 Spacing
- [x] Dimension 6 Registry Safety
- [x] Dimension 7 Inventory Provenance

**Approval** 2026-12-31
