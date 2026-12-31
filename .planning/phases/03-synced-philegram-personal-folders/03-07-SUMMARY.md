---
phase: 03-synced-philegram-personal-folders
plan: "07"
status: complete
plan_head_before: b3d699a
plan_head_after: 745e358
---

# Themes and Chats

Settings applies browser-local, account-scoped chat appearance to the active conversation and chat list. The existing one-line previews and chat and channel bubbles remain the defaults. The nine presets, custom theme editor, and wallpaper picker validate inputs before applying them. Night mode supports Disabled, System, Automatic (22:00–07:00), and a custom local schedule.

The production build, all 61 tests, and `git diff --check` passed. Chromium with mocked Telegram data confirmed the font-size preview and actual messages, persistence across reload, corrupt wallpaper rejection, wallpaper removal, preset application, system appearance switching, and equal-time and low-contrast error messages. Automated tests also exercised night-window boundaries. Credentialed preview acceptance remains in Plan 03-13.
