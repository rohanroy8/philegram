# Phase 3 Synced Philegram Personal Folders Pattern Map

**Mapped** 2026-12-31

## File Classification

Names for new modules are illustrative. The analogs in this map are tracked source files.

| Target | Role | Data flow | Closest existing analog |
| --- | --- | --- | --- |
| `src/workspaces.ts` or a new Personal folder model | Store and domain module | Account-scoped CRUD and legacy import | `src/workspaces.ts` |
| `src/folder-index.ts` | Index service | Durable queue and asynchronous Telegram requests | Existing `src/folder-index.ts` |
| `src/telegram.ts` and `src/inbox.ts` | Adapter and shared types | Request-response and event normalization | `src/telegram.ts` folder list methods and settings setters |
| `src/App.tsx` and `src/ChatDetails.tsx` | Shell and action panel | Account lifecycle, workspace moves, focus, and media navigation | Existing move, folder selection, and details flows |
| New sync client and IndexedDB persistence | Store and service | Account-scoped offline edits, transactional queue, and reconnect | `src/workspaces.ts`, `src/folder-index.ts`, and `src/App.tsx` for browser lifecycle only |
| `src/AccountMenu.tsx` and new settings panels | Components and preferences | Settings reads/writes and local publication | `src/AccountMenu.tsx` |
| New phone picker and normalization | Component and utility | Locale inference, filtering, and form submission | `src/App.tsx` sign-in form and folder picker for interaction only |
| `src/ChatFind.tsx` and `src/InlineImage.tsx` | Components | Filtered media reads and object URL lifecycle | Existing search, gallery, and inline image flows |
| `src/styles.css`, `index.html`, and app mark assets | Styles and assets | Shared tokens, responsive rendering, branding | `src/styles.css` and `index.html` |
| New locale loader and catalogs, `src/inbox.ts`, and app UI | Formatter, data, and components | Locale changes and presentation | Formatting call sites in `src/inbox.ts` and `src/ChatFind.tsx`. Catalog infrastructure is new. |
| New `functions/` handlers, D1 migration and Wrangler binding | Server routes and deployment | Verified identity, scoped requests and revisioned writes | No server analog. Reuse only the deployment seam in `.github/workflows/deploy-cloudflare-pages.yml`. |
| `tests/*.test.ts` | Unit and integration checks | Deterministic fakes and fixtures | `tests/workspaces.test.ts`, `tests/folder-index.test.ts`, `tests/inbox.test.ts` |

## Pattern Assignments

### Personal folders and index preservation

- `src/workspaces.ts:4-33` accepts an injected storage interface, scopes legacy state by account, validates each chat identity, and returns new state only after the write. Use the v1 reader as migration input. Represent Personal folder IDs and Telegram folder IDs separately. Preserve an explicit Chat destination in the new model.
- `src/App.tsx:338-398` owns reset, per-account load, workspace switch, and completion of a move. Preserve transition and focus behavior as the destination becomes a folder or Chat. Keep folder selectors and pagination workspace-aware.

  ```ts
  const account = accountId;
  const client = telegram;
  // The existing handler also checks destination, active chat and pending state.
  const isCurrentAccount = () => telegram === client && accountId === account && auth() === "ready";
  ```

- `src/folder-index.ts:96-102,121-173,178-180,228-239` derives channel identity from a folder binding, persists setup separately from queued jobs, serializes setup by destination key, and validates channel metadata. Preserve the legacy binding and aliases for old navigation. Reuse the stopped-instance guard and stable recovery token when introducing synced folder identities. Browser-local setup locking has no cross-device exclusion.
- `src/App.tsx:894-912,985-1024,1051-1062` owns index return, section lookup, and capture of the send destination. Capture the physical channel before the send begins and preserve it if folders are renamed, moved, or replaced during asynchronous work.

### TDWeb adapter and sync lifecycle

- `src/telegram.ts:178-180,642-669` maps Telegram folder IDs to list requests and reads an individual normalized chat by ID. Route Personal membership reads through `chat(id)` or the existing cache family. Keep Personal IDs out of `Number(folder)`.

  ```ts
  return folder === allChats ? { "@type": "chatListMain" } :
    { "@type": "chatListFolder", chat_folder_id: Number(folder) };
  ```

- `src/telegram.ts:390-397,476-543,642-669` demonstrates typed request boundaries, read-and-update settings, and TDLib response handling. Keep protocol tags in the adapter and normalized state in `src/inbox.ts`. Map failure through `errorText` at `src/telegram.ts:256-265`. Preserve omitted Telegram folder properties when editing an existing folder.
- `src/App.tsx:228-285,465-496,536-547` owns online/offline and storage listeners, current client/account checks, account-ready hydration, and teardown on account changes. Attach sync subscriptions and reconnect to that lifecycle. The existing TDWeb ready callback and `getMe` at `src/telegram.ts:1002-1013` initialize browser UI. The signed provider assertion belongs at the new backend boundary.
- `src/folder-index.ts:228-239` provides a precedent for account-scoped pending work. Implement synced state and pending edit persistence atomically in IndexedDB per research. Keep the local index queue independent of the sync outbox so an acknowledged folder operation cannot clear a pending Telegram index write.

### Phone login and UI composition

- `src/App.tsx:512-534,1185-1222` reads the credential at submit, preserves the distinct password input path, and ignores completion from a replaced Telegram client. Normalize only the phone step immediately before calling `authenticate`, leave other auth steps on the existing form, and preserve input on failure.
- `src/App.tsx:232-243,1280-1297` provides picker and focus-management examples. `src/ChatFind.tsx:88-106` provides a labeled search and native select example. Use these as behavioral references for the new search-enhanced country picker.
- `src/App.tsx:48-74` has one keyed row action and a single accessible selection state. `src/ChatDetails.tsx:28-64,66-119` loads media, documents, and links independently, guards unmount, and preserves successful results if another request fails. Build polish, preview density, and folder actions into those surfaces.
- `src/styles.css:9-40,443-499,629-645,733-747,815-874,983-1081` has shared tokens, responsive chat surfaces, chat row hierarchy, message bubbles, sign-in, and independent detail layout. Apply theme variables at the actual consumers and preserve the header position and existing media behavior. `index.html:2-11` owns root language and theme metadata and is the natural favicon integration point. The approved mark and screenshots are planning inputs, independent of tracked analogs.

### Settings, media, and locale

- `src/AccountMenu.tsx:47-59,132-159,186-243` shows preference loading by account, defaults for missing fields, a settings navigation stack, close focus restoration, and publication of changed preferences. Retain old boolean keys when migrating settings. Move static locale labels away from stable route identifiers when wiring localization.

  ```ts
  const saved = JSON.parse(localStorage.getItem(`philegram.preferences.${id}`) ?? "{}");
  ```

- `src/AccountMenu.tsx:351-405` keeps the last saved preference while a remote mutation is pending, publishes after success, and renders retryable feedback on error. Reuse this pattern for Telegram-managed settings. `src/App.tsx:1605` already honors Enter-to-send and guards composition input. Wire changes to existing usage points before adding controls.
- `src/ChatFind.tsx:8-13,37-85` shows size formatting and request-generation guards across multiple media queries. `src/InlineImage.tsx:10-27` disconnects its observer and revokes object URLs. Retain those lifecycles when adding media tabs, animation controls, or wallpaper previews.
- `src/inbox.ts:58-82` and `src/ChatFind.tsx:8-13` already format numbers and dates using `Intl` with implicit browser locale. Thread the effective UI locale into these formatters. Use `index.html:2` and `src/main.tsx` for the bootstrap seam for document language and direction. The app currently has no catalog, translation loader, or key parity check.

### Hosting and verification

- `.github/workflows/deploy-cloudflare-pages.yml:24-56` acquires the pinned runtime artifact, runs the test/build commands, and deploys `dist` via Wrangler. Add any Functions binding from the repository root and keep preview and production bindings distinct. `public/_headers:1-16` establishes static caching. Auth and account data require explicit no-store headers in handler responses.
- `scripts/run-tests.mjs:7-32` discovers top-level `tests/*.test.ts`, bundles them, and invokes Node's runner. `tests/workspaces.test.ts:5-42` models storage with an in-memory fake. `tests/folder-index.test.ts:7-54,57-126,165-308` shows injected storage failures, fake Telegram channel histories, lost setup response, and retry/idempotency checks. Reuse these fixtures for migration and channel invariants. Add narrow fake-provider and D1 checks for server contracts that have no current fixture.

## Shared File Sequencing

- Establish the Personal identity and migration contract before index binding changes, sync replication, and Personal management in Settings use it.
- `src/App.tsx`, `src/styles.css`, `src/AccountMenu.tsx`, `src/inbox.ts`, and `src/telegram.ts` are common edit surfaces. Sequence their integration edits or assign separate extraction files and merge at named seams. Keep independent service and test changes out of those shared components until the relevant integration task.
- Treat accounts and request generations as UI publication boundaries. Browser callbacks and request fields remain inputs. Backend authorization comes from the verified server session.

## No Close Analog

Cloudflare Function handlers and D1 migrations, provider verification and server session lifecycle, atomic IndexedDB state plus sync outbox, searchable telephone metadata, locale catalogs, and custom theme scheduling require the new patterns in `03-RESEARCH.md`. None has a current end-to-end implementation to copy.
