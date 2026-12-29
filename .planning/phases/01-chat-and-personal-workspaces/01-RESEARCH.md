# Phase 1 Implementation Research

This research uses the existing repository and the approved UI spec. No ecosystem research was requested.

- `src/App.tsx` owns the signed-in shell and receives the Telegram account and active folder rows through separate callbacks. Until the current account's assignments load, do not classify that account's rows. Clear membership and UI errors when the client restarts or closes.
- The single TDWeb client selects a Telegram folder in `src/telegram.ts`. Filter its rows in the app after receipt. Keep the synthetic folder index out of membership actions and preserve existing index access during Phase 1.
- The desktop details panel is currently only reachable at the wide-layout breakpoint. Add a narrow-screen details view using the same `ChatDetails` component and an explicit trigger. Keep the mobile conversation back button and retain desktop details behavior.
- The mobile signed-in header currently hides when a conversation opens, and the desktop shell hides it by default. Scope the workspace header rules to the signed-in shell and make it visible in both cases.
- Folder pagination reports completion separately from the current row count. A filtered page with no matching rows is not a final empty list. Retain load-more and search behavior.
- Use a new account-scoped localStorage record for Personal membership. Existing app preferences and index storage use the same browser-local persistence boundary. A write failure must leave the previous in-memory membership and active conversation intact.

## Validation Architecture

- `npm test` exercises account separation, persistence, filtering, and failed moves through a focused workspace helper suite using mock browser storage.
- `npm run build` verifies types and a production bundle.
- Verify the signed-in switch, responsive details, focus, and live messages with a browser and Telegram session. Record which scenarios were exercised and any remaining manual checks.
