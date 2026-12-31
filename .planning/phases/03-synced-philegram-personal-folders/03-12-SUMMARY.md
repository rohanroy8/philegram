---
phase: 03-synced-philegram-personal-folders
plan: "12"
status: complete
plan_head_before: 3a98982
plan_head_after: 090cea6
---

# Expanded language pack

Added complete catalogs for German, Japanese, Nigerian Pidgin, Egyptian Arabic, Marathi, Vietnamese, Telugu, Swahili, and Latin-script Hausa. The registry presents the leading pack before the expanded pack and loads each dictionary on demand. Egyptian Arabic and Nigerian Pidgin have independent copy and browser formatting fallbacks.

All catalogs passed key and placeholder parity, and the full suite passed 72 tests. Chromium selected each locale through the normal Language screen and verified translated labels, document language and direction, and account-local persistence. At 280 CSS pixels, German and Japanese labels fit and remained usable. Egyptian Arabic kept the workspace switch at the physical top right at 280, 390, and 1280 CSS pixels. The browser used mocked Telegram data. Independent linguistic review and the full live UI matrix remain pending preview acceptance.
