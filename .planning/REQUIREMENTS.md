# Requirements for Philegram

**Defined:** 2026-12-29  
**Core value:** Save files and information in Telegram and find the original posts again through Personal and its folder indexes.

## v1 Requirements

### Workspaces

- [x] **WORK-01**: Users can switch between Chat and Personal with a labeled control in the top-right header on desktop and mobile. The control identifies the active workspace.
- [x] **WORK-02**: Users can move a Telegram chat, bot, group, or channel to Personal from its details menu. It appears in Personal and leaves the Chat list.
- [x] **WORK-03**: Users can move an item back to Chat from its details menu. It leaves the Personal list and appears in Chat.
- [x] **WORK-04**: A user's workspace assignments survive a browser refresh and stay separate from other Telegram accounts using the same browser.

### Personal indexes

- [ ] **INDX-01**: Users can set up and open one private Telegram index channel per Personal folder. A compatible existing folder index stays usable.
- [ ] **INDX-02**: Successful posts sent from a Personal folder with an index appear in that folder's index. Posts sent from Chat stay out of Personal indexes.
- [ ] **INDX-03**: Users can open the original post from an index entry and reach older entries when the pinned index has rolled over to a new section.

## v2 Requirements

- Consider name markers as an optional shortcut for assigning items to Personal in bulk.

## Out of Scope

| Feature | Reason |
| --- | --- |
| A single index channel covering all of Personal | The milestone uses a private index channel per folder. |

## Traceability

| Requirement | Phase | Status |
| --- | --- | --- |
| WORK-01 | Phase 1 | Complete |
| WORK-02 | Phase 1 | Complete |
| WORK-03 | Phase 1 | Complete |
| WORK-04 | Phase 1 | Complete |
| INDX-01 | Phase 2 | In Progress |
| INDX-02 | Phase 2 | In Progress |
| INDX-03 | Phase 2 | In Progress |

**Coverage:** 7 v1 requirements, 7 mapped, 0 unmapped.
