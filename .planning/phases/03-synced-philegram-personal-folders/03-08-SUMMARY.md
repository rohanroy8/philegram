---
phase: 03-synced-philegram-personal-folders
plan: "08"
status: complete
plan_head_before: 745e358
plan_head_after: f433045
---

# Interface settings and chat layout

The Interface page preserves the existing account preference record and connects chat previews, system fonts, reduced motion, Send with Enter, file-size units, GIF autoplay, and separate photo and video browsing. Chat Details groups search, shared media, files, and links, with additional spacing and readable metadata.

The production build, all 64 tests, and `git diff --check` passed. Chromium with mocked Telegram data exercised keyboard focus return, composer newline handling, manual GIF play and stop, decimal file sizes, and the actual photo and video search filters. Checks covered desktop and mobile at 1300, 390, and 280 CSS pixels, plus CSS zoom at 200%. OS motion restrictions are combined with the app preference. Visual acceptance across the full light/dark and credentialed preview matrix remains open.
