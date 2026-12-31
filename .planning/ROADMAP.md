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
**Goal:** Users can organize conversations into Philegram Personal folders that sync across devices on the same account. Phase 3 also refreshes Philegram's branding, phone login, settings, and overall client experience.
**Mode:** mvp
**Depends on:** Phase 2
**Requirements:** PERS-01, PERS-02, PERS-03, PERS-04
**Success Criteria** (what must be true):
1. Users can create a named folder from Personal. The new folder appears only in Philegram and does not change the Telegram folder list used by Chat.
2. From Chat details, **Move to folder…** shows the named Personal folders and an option to create one. Selecting a folder moves the conversation directly there. Users can move it to another Personal folder or back to Chat.
3. Another device signed in to the same Telegram account shows the same Personal folders and conversation assignments. A different account sees its own folders and assignments.
4. A Personal folder can use its own index. Existing entries and pending updates remain associated with their original channels through the change.
5. The updated Philegram logo appears on the login screen and wherever the client displays its branding.
6. Users can choose a country and its calling code from a dropdown on the login screen, enter their phone number, and continue through Telegram sign-in.
7. Capture reference screenshots of Telegram settings to identify useful settings and flows. Implement the selected settings in Philegram's own visual design.
8. Identify and address usability issues in the client, then verify the updated flows on desktop and mobile.

**Plans:** 6/13 plans executed

Plans:
**Wave 1**
- [x] 03-01: Local Personal folders and direct moves

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 03-02: Private index migration and continuity
- [x] 03-03: Verified Telegram confirmation and sync sessions

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 03-04: Country-aware sign-in and Philegram branding

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 03-05: Account-scoped folder sync, offline edits and conflict resolution

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 03-06: Settings navigation and both Chat Folder scopes

**Wave 6** *(blocked on Wave 5 completion)*
- [ ] 03-07: Themes, chat appearance and night modes

**Wave 7** *(blocked on Wave 6 completion)*
- [ ] 03-08: Web Interface controls and responsive chat polish

**Wave 8** *(blocked on Wave 7 completion)*
- [ ] 03-09: Localization runtime and complete English message inventory

**Wave 9** *(blocked on Wave 8 completion)*
- [ ] 03-10: Localize folder settings, appearance, Interface and sync

**Wave 10** *(blocked on Wave 9 completion)*
- [ ] 03-11: Complete first ten non-English interface catalogs
- [ ] 03-12: Complete remaining nine non-English interface catalogs

**Wave 11** *(blocked on Wave 10 completion)*
- [ ] 03-13: Phase integration, preview infrastructure and live acceptance

### Progress

| Phase | Plans complete | Status | Completed |
| --- | --- | --- | --- |
| 1. Chat and Personal workspaces | 1/1 | Complete | 2026-12-30 |
| 2. Personal folder indexes | 2/2 | Complete | 2026-12-30 |
| 3. Synced Philegram Personal folders | 0/13 | In Progress | — |
