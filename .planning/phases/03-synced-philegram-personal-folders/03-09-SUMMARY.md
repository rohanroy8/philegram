---
phase: 03-synced-philegram-personal-folders
plan: "09"
status: complete
plan_head_before: 8e8e50a
plan_head_after: 2e182a3
---

# Language settings and catalog runtime

Added the Language page, a typed English catalog, locale pack discovery through Vite, account-scoped persistence, fallback and retry, and direction changes. Login, conversation, search, media, and the account shell consume catalog keys. User-provided names and messages retain their original text.

All 67 tests and the production build passed. A separate Chromium build with fixture catalogs used the production Settings path to verify failed-load recovery, Arabic text and document direction, reload persistence, layout at 280 CSS pixels, and the physical top-right workspace switch. The fixture packs were temporary. Shipping additional translations is the work of Plans 03-11 and 03-12.
