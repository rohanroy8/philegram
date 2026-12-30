# Roadmap for Philegram

## Overview

The v1.0 milestone gives personal collections a dedicated workspace in the existing Telegram client. Phase 1 makes the two workspaces usable. Phase 2 lets users save and retrieve posts through their Personal folder indexes.

## v1.0 Personal Workspace

### Phases

- [x] **Phase 1: Chat and Personal workspaces** — Switch workspaces and move items between them. (completed 2026-12-30)
- [ ] **Phase 2: Personal folder indexes** — Index posts in their Personal folders and return to the originals.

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

**Plans:** 2 plans

Plans:
**Wave 1**
- [x] 02-01: Deliver Personal folder index setup, recovery, and send routing.

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02-02: Preserve older section links and return from originals to the originating index section.

### Progress

| Phase | Plans complete | Status | Completed |
| --- | --- | --- | --- |
| 1. Chat and Personal workspaces | 1/1 | Complete | 2026-12-30 |
| 2. Personal folder indexes | 2/2 | Awaiting live verification | — |
