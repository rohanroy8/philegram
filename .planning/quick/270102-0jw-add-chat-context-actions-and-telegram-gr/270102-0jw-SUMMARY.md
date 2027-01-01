# Chat actions and creation

- Added a chat list menu for desktop right-click, touch long-press, and the keyboard context-menu shortcut.
- Added preview, chat selection and bulk archiving, unread state, folder assignment, pinning, mute, archive, and confirmed removal actions where supported by Telegram.
- Added a pencil button with group creation, optional contact selection, and private channel creation.
- Passed the production build and all 72 tests. Desktop and touch checks in Chromium exercised the menu and creation flows with controlled TDWeb responses.
- TDWeb can move the active session to a newly opened tab. The new text uses English in all language packs.

Implementation commit `881d1d3`.
