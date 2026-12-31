---
phase: 03-synced-philegram-personal-folders
plan: "11"
status: complete
plan_head_before: 477c522
plan_head_after: b080281
---

# Leading language pack

The Language page now offers all ten leading non-English locales alongside English. The catalog for each locale loads on demand. Every catalog passed key and placeholder parity. The 68-test suite, production build and diff check passed.

Chromium selected all ten languages through the normal Settings route. Checks verified translated labels and document direction for each locale. Arabic and Urdu kept the physical top-right workspace switch and page width at 1280, 390 and 280 CSS pixels. Reload checks preserved the selected language and original chat name. These runs used mocked Telegram data. Live sign-in acceptance and the full locale review are still part of the final preview checkpoint.
