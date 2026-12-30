# Phase 2 Personal Folder Indexes

**Gathered** 2026-12-30  
**Status** Ready for planning

<domain>
## Phase Boundary

Each named Personal folder has one private Telegram index channel. Users can access compatible existing indexes and follow entries to the original posts. New entries come from successful Philegram sends that start in the indexed Personal folder. The send retains its starting destination when the user changes workspace or folder.

</domain>

<decisions>
## Implementation Decisions

### Index placement

- **D-01:** Show a dedicated **Create index channel** or **Open folder index** control below the folder heading and above search in each named Personal folder. Keep the control independent of chat results. In Personal's All Chats view, guide users to a named folder.

### Index recovery

- **D-02:** Reuse a compatible private index for the same folder. If that index cannot be opened or updated, show a retry action and leave its channel and existing history intact.
- **D-03:** Keep pending entries tied to the index they were queued for. Ask for explicit confirmation before creating a replacement. Creating a replacement does not redirect the old pending entries or delete the old channel.

### Back navigation

- **D-04:** After opening an original post from an index, the conversation Back action returns to the same index section in the originating Personal folder, even if the original is opened in Chat. Subsequent Back from the index returns to that folder. A direct link with no originating index context uses the normal conversation Back action.

### Implementation discretion

- Choose the storage, navigation, and retry mechanisms that fit the existing app, preserving the approved user-visible behavior and folder mappings.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` — Phase 2 scope and success criteria.
- `.planning/REQUIREMENTS.md` — INDX-01 through INDX-03.
- `.planning/phases/02-personal-folder-indexes/02-UI-SPEC.md` — Approved placement, recovery, navigation, and state copy.
- `.planning/phases/01-chat-and-personal-workspaces/01-UI-SPEC.md` — Established workspace switch and responsive layout.
- `src/App.tsx` — Folder selection, composer, and conversation Back behavior.
- `src/folder-index.ts` — Current destination mapping, pending queue, and older index sections.
- `src/telegram.ts` — Current index channel lookup and private-channel checks.

</canonical_refs>

<code_context>
## Existing Code Insights

- `FolderIndex` already associates an account and folder ID with a channel, and queued jobs already carry the destination channel ID. Preserve those associations through recovery and upgrades.
- `App.tsx` already captures index destination before sending. Phase 2 needs to gate new destinations on the starting workspace and named folder.
- The existing conversation renderer can display the pinned index and older sections. The index-to-original round trip additionally needs to remember where the user started.

</code_context>

<deferred>
## Beyond This Phase

A global Personal index remains outside the milestone. No new scope was added in this discussion.

</deferred>
