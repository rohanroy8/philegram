# Roadmap for Philegram

## Overview

The v1.0 milestone gives personal collections a dedicated workspace in the existing Telegram client. Phase 1 makes the two workspaces usable. Phase 2 lets users save and retrieve posts through their Personal folder indexes. Phase 3 adds Philegram-only folders that sync across devices.

## v1.0 Personal Workspace

### Phases

- [x] **Phase 1: Chat and Personal workspaces** — Switch workspaces and move items between them. (completed 2026-12-30)
- [x] **Phase 2: Personal folder indexes** — Index posts in their Personal folders and return to the originals. (completed 2026-12-30)
- [ ] **Phase 3: Synced Philegram Personal folders** — Create folders in Personal and move conversations directly into an account-synced folder.

### Phase Details

### Phase 1: Chat and Personal workspaces
**Goal:** Users can set aside personal collections while keeping everyday communication accessible in Chat.
**Mode:** mvp
**Depends on:** None
**Requirements:** WORK-01, WORK-02, WORK-03, WORK-04
**Success Criteria** (what must be true):
1. On desktop and mobile, a signed-in user can switch views with the top-right control and identify the active workspace.
2. Moving an item in either direction updates both lists. From its destination list, the user can open the same Telegram conversation and its history.
3. Workspace assignments survive a refresh and another Telegram account in the same browser sees its own assignments.

**Plans:** 1/1 plans complete

Plans:
- [x] 01-01: Deliver the workspace switch, persistent moves, and responsive chat details.

### Phase 2: Personal folder indexes
**Goal:** Users can organize saved information in Personal folders and retrieve it through private Telegram index channels.
**Mode:** mvp
**Depends on:** Phase 1
**Requirements:** INDX-01, INDX-02, INDX-03
**Success Criteria** (what must be true):
1. A user can create and open separate private index channels for two Personal folders. A folder with a compatible index can continue using it.
2. A successful post sent from an indexed Personal folder appears in that folder's index. Switching workspaces during the send leaves the destination tied to where the send began. Sends from Chat stay out of Personal indexes.
3. From a new entry or an older index section, a user can follow a link to the original post.

**Plans:** 2/2 plans complete

Plans:
**Wave 1**
- [x] 02-01: Deliver Personal folder index setup, recovery, and send routing.

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02-02: Preserve older section links and return from originals to the originating index section.

### Phase 3: Synced Philegram Personal folders
**Goal:** Users can organize conversations into their own Philegram Personal folders and see the same organization on another device signed in to the same account.
**Mode:** mvp
**Depends on:** Phase 2
**Requirements:** PERS-01, PERS-02, PERS-03, PERS-04
**Success Criteria** (what must be true):
1. Users can create a named folder from Personal. The new folder appears only in Philegram and does not change the Telegram folder list used by Chat.
2. From Chat details, **Move to folder…** shows the named Personal folders and an option to create one. Selecting a folder moves the conversation directly there. Users can move it to another Personal folder or back to Chat.
3. Another device signed in to the same Telegram account shows the same Personal folders and conversation assignments. A different account sees its own folders and assignments.
4. A Personal folder can use its own index. Existing entries and pending updates remain associated with their original channels through the change.

**Plans:** TBD

### Progress

| Phase | Plans complete | Status | Completed |
| --- | --- | --- | --- |
| 1. Chat and Personal workspaces | 1/1 | Complete | 2026-12-30 |
| 2. Personal folder indexes | 2/2 | Complete | 2026-12-30 |
| 3. Synced Philegram Personal folders | 0/TBD | Not started | — |
