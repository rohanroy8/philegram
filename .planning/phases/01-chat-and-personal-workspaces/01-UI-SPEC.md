---
phase: "01"
slug: chat-and-personal-workspaces
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-29"
---

# Phase 1 UI Design Contract

## Design System

| Property | Value |
| --- | --- |
| Tool | none |
| Preset | Not applicable |
| Component library | Existing Solid components and plain CSS in `src/styles.css` |
| Icons | Existing CSS icon styles. Workspace and move controls use text labels. |
| Font | Archivo, Inter, Segoe UI, system-ui, sans-serif |

## Layout and Interaction

- Place one `Chat` / `Personal` segmented control at the top right of the signed-in shell, above the workspace panes. On desktop, make the signed-in header visible above the three-pane workspace. On mobile, keep the header visible in both the list and conversation layouts. Preserve the conversation back button and account access.
- The selected workspace segment is the visual anchor in the header. Keep the chat title and message history prominent in the conversation. In Chat details, put the move action before the shared media hierarchy.
- Use two native buttons in a group labeled `Workspace`, with `aria-pressed` on each. The selected button has a distinct fill and weight. Changes complete on button activation. Focus stays on the activated button after switching.
- Keep the switch labels visible at 280 CSS px and 200% text zoom, with each target at least 44 × 44 CSS px. When the header runs out of room its other controls may wrap. The switch stays right-aligned and the page has no horizontal overflow.
- Use the existing folder list and chat list patterns in each workspace. Filter chat rows by the signed-in account's assignment. A chat moved to Personal belongs to Personal across all folder views. The `All Chats` folder remains available inside each workspace.
- Place one move button near the top of `Chat details`, before the shared media sections. Offer `Move to Personal` in Chat and `Move to Chat` in Personal. The same action applies to chats, bots, groups, and channels. The action changes their placement in Philegram without a confirmation dialog.
- After a successful move, stay in the current workspace, remove the moved row, close the conversation and details, and focus the next available chat row. If no row remains, focus the active workspace button. Announce the move through a polite status region.
- On persistence failure, keep the row, workspace, and open details in place. Keep focus on the action, announce the error, and let the user retry. Workspace assignments are scoped to the Telegram account and loaded before displaying its lists.
- Retain the existing connection indicator, folder context, and search. Render chat-row text with the existing truncation and accessible labels. Phase 2 supplies the Personal index interaction.

## Spacing Scale

| Token | Value | Usage |
| --- | --- | --- |
| xs | 4px | Gap between segments |
| sm | 8px | Header grouping and compact spacing |
| md | 16px | Horizontal header and details padding |
| lg | 24px | Empty-state inset |
| xl | 32px | Empty-state separation on wide layouts |

Use a 44px minimum in both directions for segment and move button touch targets, independent of their padding.

## Typography

| Role | Size | Weight | Line height |
| --- | --- | --- | --- |
| Label | 14px | 600 | 1.4 |
| Body | 16px | 400 | 1.5 |
| Heading | 20px | 600 | 1.2 |

## Color

| Role | Value | Usage |
| --- | --- | --- |
| Dominant (60%) | `--surface` `#20242b` | Main workspace and empty states |
| Secondary (30%) | `--rail` `#131313` and `--raised` `#2e333d` | Header, switch track, and neutral button hover |
| Accent (10%) | `--accent` `#6b8afd` with `--accent-ink` `#0e1937` | Selected workspace segment |
| Primary text | `--ink` `#f7f8fc` | Labels and headings |
| Supporting text | `--muted` `#adb5c3` | Help text and status copy |
| Focus | `--focus` `#aabaff` | Existing 2px focus outline |
| Error | `#ffaaa3` | Inline move errors |

Reserve the accent fill for the selected workspace segment. Use neutral styling for move buttons. No destructive action is part of this phase.

## Copywriting Contract

| Element | Copy |
| --- | --- |
| Workspace group and buttons | `Workspace` · `Chat` · `Personal` |
| Move action in Chat | `Move to Personal` |
| Move action in Personal | `Move to Chat` |
| Successful move | `Moved to Personal.` / `Moved to Chat.` |
| Move error | `Couldn’t move this chat. Try again.` |
| Personal empty heading | `No personal chats yet` |
| Personal empty body | `Open a chat in Chat, then choose Move to Personal in Chat details.` |
| Empty Personal folder with assignments elsewhere | `No personal chats in this folder` · `Choose All Chats to see your other personal chats.` |
| Chat empty after assignment filtering | `No chats in this view` · `Switch to Personal or choose another folder.` |
| Loading chat list | `Loading chats…` |
| Chat list load error | `Couldn’t load chats.` with `Retry loading chats` |
| Filtered search with no matches | `No matching chats` |
| Workspace assignments load error | `Couldn’t load your workspaces.` with `Reload workspaces` |
| Destructive confirmation | None |

## Registry Safety

Phase 1 uses the existing CSS and Solid components. There are no registry blocks.

## UI Considerations

| Category | Element(s) | Status | Resolution / Reason |
| --- | --- | --- | --- |
| Loading | Workspace switch, chat list | ✅ covered | During account assignment loading, the workspace buttons wait for assignment data and the list shows the loading copy. Switching a loaded workspace updates the selected button immediately and can then show the list loading state. |
| Error | Workspace switch, chat list | ✅ covered | If loading assignments fails, show the workspace load error and its reload action. If loading chats fails, show the chat list error and its retry action. |
| Long text | Workspace switch, move action | ✅ covered | Both workspace labels stay visible. Let neighboring header controls wrap and let the move label wrap inside its button without horizontal scrolling. |
| Empty | Chat list | ✅ covered | Use the corresponding copy for an unassigned Personal workspace, an empty Personal folder, an empty Chat view, or a search with no matching rows. |
| Populated | Chat list | ✅ covered | Each workspace renders only its assigned rows for the selected Telegram folder. Users can open them with the existing row action. |
| Partial | Chat list | ✅ covered | When more chat pages are available, retain the loaded matching rows and the existing load-more interaction. Wait for the folder to finish loading before presenting the empty state. |
| Overflow | Folder and chat lists | ✅ covered | Retain the existing scroll and long-name truncation behavior while keeping the workspace switch visible. |
| Zero, one, or many | Chat list | ✅ covered | Show the applicable empty state for zero items. Render one or many items with the same chat row layout. |
| Loading | Move action | ✅ covered | Block a repeated move while the assignment update is pending and leave the details visible until it completes. |
| Error | Move action | ✅ covered | Keep the row and details in place, announce the move error, and allow retry from the same action. |

## Checker Sign-Off

- [x] Dimension 1 Copywriting. Specific actions and distinct empty and error copy.
- [x] Dimension 2 Visuals. Focus and hierarchy defined for the header, conversation, and details.
- [x] Dimension 3 Color. Existing surfaces and a reserved accent for the active workspace.
- [x] Dimension 4 Typography. Three sizes, two weights, and declared line heights.
- [x] Dimension 5 Spacing. A 4px-based scale and a separate minimum touch target.
- [x] Dimension 6 Registry Safety. No third-party UI components.
- [x] Dimension 7 Inventory Provenance. No installed design-system inventory applies.

**Approval:** 2026-12-29. Workspace move behavior approved. The seven dimensions were checked against the written contract.
