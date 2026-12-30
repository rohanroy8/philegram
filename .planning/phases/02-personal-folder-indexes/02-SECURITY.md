---
phase: "02"
slug: personal-folder-indexes
status: verified
threats_open: 0
asvs_level: 1
created: "2026-12-30"
---

# Phase 2 Security Review

| Threat | Verified control | Status |
| --- | --- | --- |
| T-02-01 | App captures eligible Personal-folder sends only. FolderIndex verifies the account/folder mapping and the private writable destination before posting. Chat and All Chats negative cases passed in Chromium. | Closed |
| T-02-02 | Replacement is explicit and staged before the create request. The old mapping and destination-bound queue are preserved until the successor is ready and saved. Unit tests exercise concurrent and interrupted creation, replacement, and retention of old jobs. | Closed |
| T-02-03 | Native section links are resolved only from known index messages. The resolved target must be in the same index channel and have index section content. Ordinary links keep their prior behavior. | Closed |
| T-02-04 | Navigation results are guarded by client and request identity. The return target is cleared with unrelated conversation navigation and session changes. | Closed |
| T-02-SC | No package dependencies were added. | Closed |

The plan's controls were reviewed against the implementation and available test evidence. No risks were accepted.
