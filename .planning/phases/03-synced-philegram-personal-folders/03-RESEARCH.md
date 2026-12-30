# Phase 3 Synced Philegram Personal Folders — Research

**Researched** 2026-12-31
**Domain** Telegram Web, Cloudflare Pages, local-first sync, and interface settings
**Confidence** High for the local integration paths. Medium for hosted provider behavior until the preview smoke test and for the last language slot because published totals are rounded.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked decisions

### Workspaces and sync

- **D-01:** Personal folders belong to Philegram only. Creating a Personal folder does not create or change a folder in the official Telegram app. Chat continues using the Telegram folder list.
- **D-02:** Replace **Move to Personal** in Chat details with **Move to folder…**. The dropdown lists Personal folders and offers **Create folder…**. Personal also offers folder creation directly.
- **D-03:** Sync folder names and conversation assignments across devices for the same Telegram account. Keep other Telegram accounts' data separate.
- **D-04:** Prefer automatic sync after normal Telegram sign-in when the account can be securely verified through that flow. Otherwise offer optional one-time Telegram confirmation. Personal folders remain usable locally until sync is enabled.
- **D-05:** On first sync, merge folders and assignments from both devices. Ask the user to choose a destination only where the same conversation has conflicting destinations.
- **D-06:** Allow folder and assignment edits offline and sync the changes when the device reconnects.

### Branding and layout

- **D-07:** Use the artwork in `logo.png` as the new Philegram mark. Adapt it for small icons, including the favicon.
- **D-08:** Keep the current Philegram palette and polish the existing desktop and mobile layout. Prioritize the chat list and details panel, especially previews, actions, and shared files. Take limited layout cues from the mockups in `ideas/`.

### Phone login

- **D-09:** Search the country picker by country name or calling code.
- **D-10:** Suggest a country using the explicit region in the browser language on first visit and allow changes. Show **Select country** when there is no region.
- **D-11:** Accept a pasted international number and update the country picker when the number identifies the country unambiguously.

### Settings

- **D-12:** Use the supplied Settings overview as the functional reference for Devices, Data and Storage, Privacy and Security, Themes and Chats, Interface, Chat Folders, and Language. Use Philegram's visual design.
- **D-13:** Let users manage Telegram folders for Chat and Philegram folders for Personal in clearly labeled sections. Keep Personal folder operations separate from Telegram folder operations.
- **D-14:** Keep folder appearance, badge counts, Archive as Folder, creating and reordering folders, and recommended folders in **Chat Folders**. Keep All Chats built in. Distinguish the recommended Telegram folder named Personal from Philegram's Personal workspace.
- **D-15:** Support separate message bubble toggles for chats and channels, chat list style, wallpaper, and message font size in **Themes and Chats**.
- **D-16:** Offer color presets and let users create a custom theme from a preset in **Themes and Chats**. Keep Philegram's current palette as the default.
- **D-17:** Offer disabled, system, automatic, and scheduled night-mode options in **Themes and Chats**.
- **D-18:** Support the 20 most common languages for Philegram's interface. Use total speakers as the working ranking, including English, and verify the list during planning.
- **D-19:** Select Interface options that work in the web client. Prioritize GIF autoplay, chat previews, reduced motion, Send with Enter, file size units, separate photo and video tabs, and system fonts. The final selection follows the existing web capabilities and the reference screenshots.

</user_constraints>

## Summary

Build local named Personal folders and an index-preserving upgrade first. The current browser TDWeb session authenticates the Telegram client and queries `getMe`, which returns a user object. The observed client path forwards a callback with the user ID to the app. It supplies no assertion to a Philegram backend. Use the user-approved optional Telegram Login confirmation as the initial secure sync flow on a new device. After that confirmation, reuse the valid Philegram sync session when normal TDWeb sign-in resolves to the matching account. If a future provider flow can furnish backend-verifiable proof during normal sign-in, the local model and sync protocol can stay the same. [VERIFIED: src/telegram.ts:400-425, 1002-1013, `setAuthenticationPhoneNumber`, `checkAuthenticationCode`, `getMe`, and `this.callbacks.auth("ready")`] [CITED: https://core.telegram.org/api/auth] [CITED: https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1get_me.html] [CITED: https://core.telegram.org/bots/telegram-login]

Keep the existing Cloudflare Pages deployment and add Functions and a D1 binding. Store names, assignments and operational sync metadata under a verified tenant. Put the account-bound browser outbox beside the local folder model. Do not sync message text, media, drafts, Telegram credentials, or queued index jobs. Treat the rest of Phase 3 as independent working slices for login and branding, settings navigation and folders, themes and interface, and full localization. [Recommendation]

## Architectural Responsibility Map

| Capability | Primary | Secondary | Assignment |
| --- | --- | --- | --- |
| Personal folders, migration, offline edits, conflict resolution | Browser | D1 via API | View state, dedicated IDs, durable queue, merge UI |
| Provider verification and tenant isolation | Pages Functions | Telegram Login | Server validates the identity and owns scoping |
| Revision serialization | D1 | Pages Functions | Bound predicates, atomic writes and idempotent retry |
| Telegram folder CRUD, suggestions, archive and badges | TDWeb adapter | Browser | Preserve Telegram-owned folder semantics and expose normalized data |
| Private index | Existing Telegram adapter and FolderIndex | Local folder model | Preserve channel identity, previous sections, and captured queued destination |
| Login picker, branding, settings and i18n | Solid browser UI | Static assets | Keep existing login steps and render preferences at their actual usage points |

<phase_requirements>
## Phase Requirements

| ID | Description | Research support |
| --- | --- | --- |
| PERS-01 | Create named Philegram-only Personal folders | Dedicated folder ID type, account-scoped data, local move tracer |
| PERS-02 | Move directly to or create a Personal folder, move again or return to Chat | Explicit destination including Chat, consistent storage before updating active UI |
| PERS-03 | Same-account sync across devices with account isolation | Signed identity, revisions, merge and persistent offline outbox |
| PERS-04 | A private index per Personal folder, with existing entries and pending destinations preserved | Stable binding identifiers, migration aliases and queue continuity tests |

</phase_requirements>

## Project Constraints (from AGENTS.md)

- Use the shared account, client, and session for Chat and Personal. Keep the labeled workspace switch in the top-right on desktop and mobile. Moves preserve Telegram names and membership.
- Follow GSD for repository edits. Use Solid 2 and TypeScript strict mode. Keep adapter request shapes in `src/telegram.ts` and normalized shared types in `src/inbox.ts`. Keep CSS conventions, browser-resource cleanup, stale client/request guards, and readable Telegram errors.
- Keep Telegram-owned browser data scoped to the account. Preserve generated TDWeb and build outputs outside normal changes. Dependencies and deployment changes belong only to a slice that needs them. [VERIFIED: AGENTS.md, project, conventions and workflow sections]

## Standard Stack and Package Legitimacy Audit

- Retain Solid, TypeScript, Vite, the existing Telegram adapter, and the existing Node test harness. [VERIFIED: package.json:6-20, `"node": ">=22.12.0"`, `"solid-js": "^2.0.0"`, `"typescript": "~5.9.3"`, `"vite": "^8.3.8"`; scripts/run-tests.mjs:19-31, `"--platform", "node"`, `"--test"`]
- Use the maintainer's `libphonenumber-js` library for numbering-plan parsing and country metadata. The public registry page reported 1.13.18 during research. Do not use country identity from a calling-code prefix alone. [CITED: https://www.npmjs.com/package/libphonenumber-js] [CITED: https://github.com/catamphetamine/libphonenumber-js]
- Use `openid-client` v6 with the Cloudflare Workers-compatible runtime and explicitly enable ID token signature checks for Telegram. The public registry page reported 6.9.1. The package provides the redirect and grant implementation, and its explicit signature-validation setting is documented. [CITED: https://www.npmjs.com/package/openid-client?activeTab=versions] [CITED: https://github.com/panva/openid-client] [CITED: https://github.com/panva/openid-client/blob/main/docs/functions/enableNonRepudiationChecks.md]
- Use the existing Wrangler-based Pages CI flow. Pin the CLI version used for development and CI once the Pages Functions and local D1 smoke commands pass. [VERIFIED: .github/workflows/deploy-cloudflare-pages.yml:45-56, `npx wrangler@3 pages project create philegram`, `cloudflare/wrangler-action@v3`, `pages deploy dist`]

| Package | Official source | Audit disposition |
| --- | --- | --- |
| libphonenumber-js | [Maintainer](https://github.com/catamphetamine/libphonenumber-js) and npm | Registry DNS blocked the local legitimacy and lifecycle metadata probes. The GSD seam returned SUS with no registry metadata. Repeat those checks at dependency adoption before installing. |
| openid-client | [Maintainer](https://github.com/panva/openid-client) and npm | Same inconclusive local registry probe and required adoption check. |
| wrangler | [Cloudflare CLI docs](https://developers.cloudflare.com/workers/wrangler/) | Existing CI tool. If changing the version or dependency, verify pinned registry metadata before selecting it. |

## Architecture Patterns

### Personal data and indexing

Start with a vertical slice that creates a local Personal folder, moves one real conversation there through Chat Details, survives reload, and moves it back. Use stable opaque Personal IDs, a workspace discriminator, explicit assignment targets, and an account-scoped versioned record. Preserve the old per-account key as migration input. Import old Personal assignments into an accessible built-in Personal view or deterministic migration destination. Avoid losing old membership if a chat has no loaded Telegram folder or is unavailable. Do not migrate by display name. Treat absent legacy assignment as lack of data on first import and record a later explicit move to Chat so it survives sync. Same-title folders keep separate IDs unless they share a known migration ID. [Recommendation] [VERIFIED: src/workspaces.ts:1-32, `["Chat", "Personal"]` and `philegram.workspace.`; src/inbox.ts:1-5, `"all"` and `Folder { id: string; name: string }`]

Historic index channels are bound to a Telegram-folder identifier in their channel descriptions. Preserve legacy binding identity for migrated folders and stable new binding identity for new folders. Carry explicit mapping aliases for legacy Back/deep-link context and use the old channel for old jobs even after a rename, move, delete, or replacement. Resolve by verified channel metadata and pinned root. If multiple compatible channels exist, report ambiguity and require explicit recovery. Two devices starting setup concurrently need a single effective destination: serialize setup for a synced folder through a server reservation or reuse a verified existing channel and handle ambiguous duplicates without redirecting jobs. Preserve tokens used for setup recovery. [Recommendation] [VERIFIED: src/folder-index.ts:96-102, 121-173, 228-239, `Philegram index for Telegram folder`, `.setup`, `destination`, and `.pending.`; src/App.tsx:1051-1062, `const originFolder = folderId()`]

Avoid calling the Telegram folder-list adapter with opaque Personal IDs. The current list mapping uses `Number(folder)` for non-main lists. Obtain Personal chat summaries from the Telegram adapter by assigned chat ID with bounded fetch and a per-account cache, then order by normal chat order. Represent missing or unloaded rows separately from deleted assignments. [Recommendation] [VERIFIED: src/telegram.ts:178-180, 642-665, `chatListMain`, `chatListFolder`, and `Number(folder)`]

### Sync and account proof

```text
TDWeb account ready -> local account store -> offline local edits/outbox
                               |
                     sign-in sync session available?
                       yes -> verify match -> pull/merge/push
                       no  -> optional redirect through Telegram Login
                                      -> Pages callback verifies signed identity
                                      -> cookie-backed sync session -> D1
```

Use Telegram's standard redirect authorization-code flow with PKCE, server-held client secret, an exact allowlisted callback, and browser-bound one-use state. Request `openid profile`; use the signed provider-specific `id` for TDWeb matching and retain issuer/subject if useful for provider identity consistency. Telegram documents `id` and `sub` as separate claims. Send the expected local account only as a mismatch guard. The API derives tenancy exclusively from the verified login, never from an account field, path, header, email, or phone supplied by the browser. Before any pull, merge, or upload, the app checks that the sync session matches the current TDWeb account and cancels in-flight work on account change. Wrong-account confirmation shows retry and leaves both data sets untouched. A live matching ID and cancellation smoke on a credentialed preview is required before releasing, with tests for callback, session restoration, account switching, and sign-out. Use the configured issuer/origin throughout, validate signature, audience, expiry and flow binding, and check nonce if sent. No phone or bot messaging scope is required. [Recommendation] [CITED: https://core.telegram.org/bots/telegram-login] [CITED: https://oauth.telegram.org/.well-known/openid-configuration] [CITED: https://openid.net/specs/openid-connect-core-1_0.html#IDTokenValidation]

Use an opaque first-party session cookie with HttpOnly, Secure, SameSite and expiry. For writes require the same trusted origin, validate bounded payloads server-side, and keep tokens out of URLs, logs, client storage, and Vite public config. Return no-store for auth and sync API responses. This is independent of TDWeb credentials. Use distinct preview and production database and callback configuration. Keep the client usable if the sync binding or secrets are absent. Pages Functions use a root `functions/` directory and can be deployed through Wrangler from the existing workflow. [Recommendation] [CITED: https://developers.cloudflare.com/pages/functions/get-started/] [CITED: https://developers.cloudflare.com/pages/functions/bindings/]

Start with a revisioned, bounded per-account state and set of accepted operation IDs. Atomically persist local state and its pending edit in IndexedDB, and clear only acknowledged operations. On D1 compare the expected revision in the write predicate. Commit all associated changes and acknowledgment rows together or condition each dependent write on the same successful transition. A stale conditional write returning zero rows is a valid SQL outcome, so atomic batching alone does not enforce a revision predicate. On stale base refetch and rebase. Merge independent folder and assignment changes using stable IDs. Surface only actual competing destinations for an individual conversation, preserve local/remote values until resolved, and keep unrelated operations moving. Use account and generation guards for retries, reconnect and tab focus, and test duplicate delivery, reload while offline, simultaneous edits, deletion versus queued move, and sign-out during a request. Use primary-first reads or a compatible D1 session where the UI requires its own write to be visible. [Recommendation] [CITED: https://developers.cloudflare.com/d1/worker-api/d1-database/] [CITED: https://developers.cloudflare.com/d1/reference/migrations/] [CITED: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API]

### Telegram-owned folder settings

Use the bundled TDWeb contract and verify runtime compatibility in a test account, since upstream reference pages describe upstream TDLib. Add typed adapter methods for get/create/edit/delete/reorder and add recommendations through create; preserve icon, flags, pin lists, includes/excludes, and invite rules while editing. Deleting a folder supplies an empty leave list. Reorder keeps the main chat position and honors Premium limits. Treat Archive as browse placement for Telegram's archive list, separate from actual Telegram archive membership and from the local Personal folder model. Capture unread counts from TDLib list updates for Telegram folders and derive equivalent counts from Personal membership data. Do not display partial counts as authoritative. Give the recommendation named Personal a clear Telegram/Chat label. [Recommendation] [CITED: https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1get_chat_folder.html] [CITED: https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1create_chat_folder.html] [CITED: https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1delete_chat_folder.html] [CITED: https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1reorder_chat_folders.html] [CITED: https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1get_recommended_chat_folders.html] [CITED: https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1chat_list_archive.html] [CITED: https://core.telegram.org/tdlib/docs/classtd_1_1td__api_1_1update_unread_chat_count.html]

### Login, branding and settings

- For phone login derive the default from `Intl.Locale(navigator.language).region` only if supported, with no locale maximization or location lookup. If absent, display Select country. Filter localized names, ISO territory where useful, and calling code. Accept a complete international number independently of the picker, updating country only when the numbering plan resolves it. For national numbers require a selected region. Keep pasted numbers with ambiguous shared codes and never prepend the selected country code twice. Handle errors in the existing TDWeb sequence, including change-phone, code and 2FA. Use keyboard-operable search and stable labels. [Recommendation] [CITED: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Locale/region] [CITED: https://github.com/catamphetamine/libphonenumber-js]
- Keep the supplied artwork and current palette. Create an optimized app mark and small-size favicon. Preserve responsive navigational relationships, top-right workspace switch, list focus and unread state. Improve row hierarchy and the details panel using the conceptual references and Philegram's stylesheet. Screenshots are design references, never production assets. [Recommendation]
- Reuse current device, privacy, cache and archive behaviors, as well as notifications and existing local preferences. The preferences object currently models booleans and reads them from a per-account localStorage key. Move or extend it compatibly to support other preference types. Apply each exposed preference to an actual consumer such as the composer, media tabs, formatter or motion surfaces. [VERIFIED: src/AccountMenu.tsx:18-21, 47-59, 256-292, `inlineImages`, `linkPreviews`, `optimizePhotos`, `enterSends`, and `philegram.preferences.`]
- Add appearance preferences for chat bubbles, channel bubbles, list density, message size, wallpaper, color presets, and custom theme editing. Keep styles tokenized and apply wallpaper via bounded browser-local image blobs and revocable object URLs. System mode follows the media query. Disabled fixes the user-selected mode. Scheduled uses user-defined local start/end, including overnight. For Automatic, a transparent built-in local time schedule is a practical cross-browser baseline with no location permission, distinct from the user-defined schedule. Record these semantics in the UI specification. Ambient-light sensing is not considered portable. Honor OS reduced motion and explicit application preference. [Recommendation] [CITED: https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-color-scheme] [CITED: https://developer.mozilla.org/en-US/docs/Web/API/AmbientLightSensor]
- Interface fits modal or movable web settings with GIF autoplay only where the playback element can actually be controlled. For raw animated GIFs show a static poster and a play control if supported by the content data, since toggling CSS cannot pause the decoded image. Reuse Send with Enter with IME composition guarded, add chat preview, binary/decimal size units, media tab split, system fonts and reduced motion. Share the size formatter across storage and file views. [Recommendation]

### Language roster and verification

Use the 29th edition Ethnologue total-speaker definition, counting both L1 and L2, and use the 2026 publicly transcribed list for the actual rank ordering. Keep language varieties separate as ranked by the source. This selects the listed Hausa slot at rank 20 and excludes Turkish at rank 21, whose displayed total rounds to the same figure. The publisher's full CSV was not accessed. [CITED: https://shop.ethnologue.com/products/2026-ethnologue-200] [CITED: https://en.wikipedia.org/wiki/List_of_languages_by_total_number_of_speakers#Ethnologue_(2026)]

| Rank | UI language | Recommended tag |
| --- | --- | --- |
| 1 | English | en |
| 2 | Mandarin Chinese | zh-Hans |
| 3 | Hindi | hi |
| 4 | Spanish | es |
| 5 | Modern Standard Arabic | ar, RTL |
| 6 | French | fr |
| 7 | Bengali | bn |
| 8 | Portuguese | pt-BR |
| 9 | Indonesian | id |
| 10 | Urdu | ur, RTL |
| 11 | Russian | ru |
| 12 | Standard German | de |
| 13 | Japanese | ja |
| 14 | Nigerian Pidgin | pcm |
| 15 | Egyptian Arabic | arz, RTL |
| 16 | Marathi | mr |
| 17 | Vietnamese | vi |
| 18 | Telugu | te |
| 19 | Swahili | sw |
| 20 | Hausa | ha-Latn |

The tags are implementation choices for one complete catalog per ranked language. Keep Nigerian Pidgin and Egyptian Arabic as genuine separate catalogs. Extract typed keys and interpolation placeholders from the login, settings, inbox, search, errors and accessibility strings. Lazy-load selected catalogs and use formatting from the closest supported locale if the browser lacks formatter data for that tag. Set document language and direction, use bidi isolation for user content and phone numbers, and preserve physical top-right workspace controls across directions. Require key/placeholder parity, persistence, and a linguistic review for each of the twenty languages plus representative mobile/desktop screenshots. [Recommendation]

## Don't Hand-Roll and Common Pitfalls

- Use provider-backed OIDC and its maintained implementation, library country metadata, and browser-supported internationalization, storage, and CSS primitives. These details belong in their respective platform conventions.
- Keep relative names distinct from stable ids and visible ordering. Use account-bound namespaces, validate id ranges at the TDWeb boundary, and keep new IDs out of Telegram calls.
- Retrying a committed edit after a lost response must return acknowledgment without applying it twice. Persist first-sync resolution once chosen and preserve the offline queue if auth expires.
- Keep D1 release evidence separate from npm test output. Migrate locally first and preview against an isolated binding before any live rollout. CI deploy by Wrangler includes Functions only when the deployment context is configured correctly. [CITED: https://developers.cloudflare.com/pages/functions/get-started/] [CITED: https://developers.cloudflare.com/workers/wrangler/commands/d1/]

## Runtime State Inventory

| Area | Existing state and handling |
| --- | --- |
| Stored data | Preserve per-account workspace, preferences, index mapping/setup/queue, and TDWeb instance. Read old values before writing replacement schema. Retain pending index destinations and test corrupt records without overwrites. |
| Live services | Existing Pages deploy plus Telegram account settings and private channels. Add isolated preview D1 and Telegram Login app configuration as execution prerequisites. |
| OS-level state | No OS registrations in the observed browser/deploy paths. Preserve any existing installed-browser branding identity while refreshing icon assets. |
| Configuration and secrets | Preserve TDWeb config and instance. Add server-only Telegram Login client secret/credential handling. No inspection of live values was required. |
| Outputs | Keep fingerprinted TDWeb assets and release workflow production behavior. Rebuild static dist and preview actual Functions bundle. |

[VERIFIED: src/workspaces.ts:6-18, `philegram.workspace.`; src/AccountMenu.tsx:50-57, `philegram.preferences.`; src/folder-index.ts:121-133, 228-239, `.folder.` and `.pending.`; src/telegram.ts:376-386, `instanceName: "stillline-telegram"`; .github/workflows/deploy-cloudflare-pages.yml:24-56, `tdweb-dist.tar.gz` and `pages deploy dist`]

## Validation Architecture

| Coverage | Automated baseline and gaps | Observable verification |
| --- | --- | --- |
| PERS-01 and PERS-02 | Extend workspace tests with migration idempotence, isolated records, create/rename/reorder/move/remove and storage failure | Desktop/mobile create, move existing chat, browse destination, move back with unchanged Telegram membership |
| PERS-03 | Add fake-provider/session, local-D1 integration and sync model tests for tenant isolation, revision conflict, persistence, idempotency and reconnect | Credentialed preview with same account on two fresh profiles, second account isolation, offline edit and reconnect, disputed destination resolution |
| PERS-04 | Extend folder-index tests for migrated binding aliases, queue destination invariance, duplicate setup and return history | Live old and new index, successful send, original and Back, channel preserved after rename or move |
| D-07 through D-11 | Phone parser and search table, unresolved shared-code case, local fallback and mocked sign-in transition | Icon legibility including favicon, focus and keyboard, paste and custom country entry at mobile and desktop sizes |
| D-12 through D-19 | Settings model, route behavior, theme mode transitions/contrast, IME, unit formatting, language parity and RTL smoke | Verify every exposed control updates behavior, localization and accessibility labels, existing settings remain functional |

Run `npm test` and `npm run check` per implemented slice, `npm run build` before preview, and a credentialed live smoke for the external provider and Telegram semantics. The observed baseline is 22 passing automated tests with the Node test runner and Rolldown. [VERIFIED: scripts/run-tests.mjs:7-32, `".test.ts"`, `rolldown`, and `"--test"`; npm test run 2026-12-31, `tests 22`, `pass 22`]

## Environment Availability

Node v26.15.0 and npm 12.2.3 are present locally. The bundled TDWeb runtime files are present. No Wrangler executable was observed on PATH. Use a verified package or existing CI invocation, and provision a development-only D1 and allowlisted Telegram redirect for integration verification. No credentials or live Cloudflare state were inspected. Local folder, UI and sync-protocol tests can proceed without deployment credentials. [VERIFIED: local version/PATH/asset probes, 2026-12-31]

## Security Domain

Use OWASP ASVS Level 1 as configured. Apply authentication, session lifecycle, access control, input validation, frontend output encoding, and sensitive data controls to the parts they affect. Validate ownership and account isolation at the server on every endpoint. Use parameter binding, OIDC with explicit signature verification, bounded schemas, no shared caches, origin enforcement for writes, and non-sensitive logs. Verify no cross-account publication when asynchronous results return after sign-out. Treat user wallpapers and theme input as data and constrain colors and file input. [CITED: https://owasp.org/www-project-application-security-verification-standard/] [CITED: https://openid.net/specs/openid-connect-core-1_0.html#IDTokenValidation] [CITED: https://developers.cloudflare.com/d1/worker-api/d1-database/]

## Open Questions

- No new user decision is required to plan. The real provider identity compatibility and deploy bindings require a preview smoke test. D-04 already covers secure fallback behavior and D-19 delegates selection of web-appropriate controls.

## Metadata

Primary references are the official Telegram TDLib and Telegram Login docs, OIDC Core, Cloudflare Pages/D1/Wrangler documentation, the translation ranking publisher, and MDN. The 20-row cutoff is based on the attributed public transcript given the publisher's full CSV access restriction. Verify runtime and package versions again before executing the corresponding tasks.

