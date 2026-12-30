---
phase: "02"
slug: personal-folder-indexes
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-30"
---

# Phase 2 UI Design Contract

## Design System

| Property | Value |
| --- | --- |
| Tool | none |
| Preset | Not applicable |
| Component library | Existing Solid components and CSS in `src/styles.css` |
| Icons | Existing index and navigation icons, paired with visible labels |
| Font | Archivo, Inter, Segoe UI, system-ui, sans-serif |

## Layout and Interaction

- In **Personal**, place the index control below the folder heading and above chat search and results. Keep it visible independently of search and the number of chats. On a phone, opening the index uses the existing conversation view and Back returns to the Personal folder.
- In a named Telegram folder without an index, show **Create index channel**. Creating a channel is explicit. While setup is in progress, keep the same control in place, prevent a duplicate request, and announce progress.
- In a named folder with an available index, present **Open folder index** and the folder name. Reuse a compatible existing private index channel for that folder. Preserve its pinned index, older sections, and original-post links. Delay the create action while checking for an available index.
- **All Chats** is an aggregate view. In Personal, show a short instruction to choose a named folder to access its index. Keep setup and index controls scoped to named folders.
- Use the existing Telegram conversation renderer for the index. Open its pinned index first. Keep **Previous sections** and **Open original** as links. An original post opens in the workspace that currently contains it, with the existing message jump. Back from that original restores the same index section and Personal folder, with focus returned to the originating link when possible. Back from the index returns to the folder that opened it.
- **Chat** continues to list ordinary conversations. It offers no folder-index action. A successful post starts an index update only if the send began in a named Personal folder with an available index. Navigation during the send keeps that update tied to the starting folder.
- Keep index status visible within Personal and distinguish setup, pending updates, and update errors. Allow setup retries from the folder control and pending-write retries from the status area. Announce status changes without shifting focus. A successful send stays successful when indexing needs retry.
- If an existing index cannot be opened or updated, offer retry. A replacement requires confirmation and the original channel remains intact. Keep old pending updates tied to their original channel, even after replacement.
- Keep Phase 1's top-right **Chat / Personal** control on desktop and mobile. Use the existing folder selection and conversation navigation at 280 CSS px. Keep the index action and its status readable when the folder name is long or text is enlarged.

## Spacing

| Token | Value | Usage |
| --- | --- | --- |
| xs | 4px | Gap between label and status |
| sm | 8px | Gap between index action, label, and feedback |
| md | 16px | Inset inside the action and status area |
| lg | 24px | Empty-view padding |

Index actions have a minimum target of 44px in both dimensions, independent of their padding.

## Typography

| Role | Size | Weight | Line height |
| --- | --- | --- | --- |
| Label | 14px | 600 | 1.4 |
| Body | 16px | 400 | 1.5 |
| Heading | 20px | 600 | 1.2 |

## Color

| Role | Value | Usage |
| --- | --- | --- |
| Dominant (60%) | `--surface` `#20242b` | Conversation and status surfaces |
| Secondary (30%) | `--rail` `#131313`, `--raised` `#2e333d` | Folder controls and hover |
| Accent (10%) | `--accent` `#6b8afd`, `--accent-ink` `#0e1937` | Selected workspace segment |
| Linked text and focus | `--accent-text`, `--focus` `#aabaff` | Index links and keyboard outlines |
| Primary text | `--ink` `#f7f8fc` | Action labels and titles |
| Secondary text | `--muted` `#adb5c3` | Folder context and status |
| Error | `#ffaaa3` | Setup and update errors |

Reserve the accent fill for the selected workspace segment. Use the established text accent for **Open original** and **Previous sections**. The folder index control is the primary action in the folder sidebar, and the pinned index is the primary content in the index conversation.

## Copywriting Contract

| Element | Copy |
| --- | --- |
| Setup action | `Create index channel` |
| Looking for an existing index | `Checking for a folder index…` |
| Setup progress | `Preparing index channel…` |
| Open action | `Open folder index` |
| Index conversation subtitle | `Folder index` |
| All Chats guidance | `Choose a folder to open or create its index.` |
| Empty ready index | `No indexed posts yet. Posts you send from this Personal folder will appear here.` |
| Setup error | `Couldn’t prepare this folder’s index.` / `Retry index setup` |
| Existing index unavailable | `This folder’s index is unavailable.` / `Retry opening index` |
| Replacement action and confirmation | `Create replacement index` / `Create a new private index for this folder? Pending updates will stay with the previous index.` |
| Pending writes | `1 pending index update` / `N pending index updates` |
| Update error | `Your post was sent. The index still needs to update.` / `Retry index update` |
| Index conversation loading | `Loading messages…` |
| Index conversation load error | `Couldn’t load this folder’s index.` / `Retry loading conversation` |
| Index links | `Open original` / `Previous sections` |
| Return from an original post | `Back to index` |

## UI Considerations

| Category | Element(s) | Status | Resolution |
| --- | --- | --- | --- |
| Empty, populated, zero-one-many | Folder index control | ✅ covered | All Chats shows folder guidance. A named folder shows one creation or opening action independent of the number of chat rows. |
| Loading, partial | Folder index control | ✅ covered | Check for a compatible index before enabling creation. During setup, disable repeat submission and announce progress. Stale responses leave the selected folder's action in place. |
| Error | Folder index control | ✅ covered | Show retry in the same place. Creating a replacement requires explicit confirmation. Existing history and pending destinations are preserved. |
| Overflow, long-text | Folder index control | ✅ covered | The folder name may wrap. The action stays fully labeled and tappable at 280 CSS px and with enlarged text. |
| Empty, populated, zero-one-many, overflow | Index conversation | ✅ covered | Use the dedicated empty copy for zero entries. Render one or many entries in the scrollable conversation with reachable links. |
| Loading, error, partial | Index conversation | ✅ covered | Show normal history loading and retry states. A failed older section leaves a path back to the current index. |
| Back navigation | Index conversation | ✅ covered | Back from an original post opened via the index restores the originating section. Direct message links retain the ordinary conversation Back behavior. |
| Loading, error, long-text | Index update status | ✅ covered | Announce pending counts and offer retry on failure. Status text wraps. With no pending work or error, the area takes no space. |

## Registry Safety

Existing Solid components and CSS. No registry blocks are required.

## Checker Sign-Off

**Approval** 2026-12-30. Dedicated placement, index recovery, and Back navigation approved in [Phase 2 context](02-CONTEXT.md). Reviewed copy, hierarchy, color, typography, spacing, registry safety, and inventory applicability against the existing app.
