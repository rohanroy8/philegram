---
phase: "03"
slug: synced-philegram-personal-folders
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-31"
---

# Phase 3 Validation Strategy

The project runs bundled TypeScript tests through Node's test runner using `scripts/run-tests.mjs`. The baseline is 22 passing tests.

| Stage | Command or evidence |
| --- | --- |
| After each automated task | `npm test` and `npm run check` |
| After each wave | `npm test` and `npm run build` |
| Before phase verification | Run the full suite and the credentialed preview checks below |

## Per-Task Verification Map

The commands run from the repository root. The behavior-specific tests named in the plans are created with their corresponding features. Pending indicates that Phase 3 implementation and checks have yet to run.

| Task ID | Wave | Coverage | Threat ref | Behavior | Verification | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 03-01-01 | 1 | PERS-01, PERS-02, D-01–02 | T-03-01 | Create a named Personal folder and move one conversation through Chat Details | `npm test && npm run check` | Pending |
| 03-01-02 | 1 | PERS-01, PERS-02, D-01–02 | T-03-01 | Complete folder operations and import existing Personal assignments | `npm test && npm run check` | Pending |
| 03-02-01 | 2 | PERS-04 | T-03-02 | Open a migrated index and write one eligible Personal send | `npm test && npm run check` | Pending |
| 03-02-02 | 2 | PERS-04 | T-03-02 | Create and recover distinct private indexes for new Personal folders | `npm test && npm run check` | Pending |
| 03-03-GATE | 2 | PERS-03, D-03–04 | T-03-SC | Check OpenID client and local Wrangler test-tool provenance and pin both exact releases before installation | Human provenance check | Pending |
| 03-03-01 | 2 | PERS-03, D-03–04 | T-03-03 | Create a signed confirmation session through the production handlers | `npm test && npm run check` | Pending |
| 03-03-02 | 2 | PERS-03, D-03–04 | T-03-03 | Verify origin checks and session boundaries | `npm test && npm run check` | Pending |
| 03-04-GATE | 3 | D-07, D-09–11 | T-03-SC | Package registry metadata and exact release checked before installation | Human provenance check | Pending |
| 03-04-01 | 3 | D-07, D-09–11 | T-03-04 | Search for a country and submit a working national phone number | `npm test && npm run check` | Pending |
| 03-04-02 | 3 | D-07, D-09–11 | T-03-04 | Apply the approved mark to sign-in, brand controls and the favicon | `npm test && npm run check` | Pending |
| 03-05-01 | 4 | PERS-03, PERS-04, D-03–06 | T-03-05 | Round-trip one folder from a verified device to another | `npm test && npm run check` | Pending |
| 03-05-02 | 4 | PERS-03, PERS-04, D-03–06 | T-03-05 | Persist edits durably and reconcile concurrent device changes | `npm test && npm run check` | Pending |
| 03-05-03 | 4 | PERS-03, PERS-04, D-03–06 | T-03-05 | Resolve competing destinations and recover from sync or index setup failures | `npm test && npm run check` | Pending |
| 03-06-01 | 5 | PERS-01, PERS-02, D-12–14 | T-03-06 | Reach Chat Folders from Settings and edit one Telegram-owned folder | `npm test && npm run check` | Pending |
| 03-06-02 | 5 | PERS-01, PERS-02, D-12–14 | T-03-06 | Complete Telegram and Personal management with scope-safe operations | `npm test && npm run check` | Pending |
| 03-06-03 | 5 | PERS-01, PERS-02, D-12–14 | T-03-06 | Apply folder appearance, badge count, and archive placement | `npm test && npm run check` | Pending |
| 03-07-01 | 6 | D-15–17 | T-03-07 | Set and persist one working chat appearance change | `npm test && npm run check` | Passed locally |
| 03-07-02 | 6 | D-15–17 | T-03-07 | Add contrast-checked presets, custom themes, and local wallpaper | `npm test && npm run check` | Passed locally |
| 03-07-03 | 6 | D-15–17 | T-03-07 | Implement Disabled, System, Automatic and Scheduled modes | `npm test && npm run check` | Passed locally |
| 03-08-01 | 7 | D-08, D-19 | T-03-08 | Connect Interface settings to the composer and browser preferences | `npm test && npm run check` | Passed locally |
| 03-08-02 | 7 | D-08, D-19 | T-03-08 | Wire file units, photo/video tabs and controllable GIF playback | `npm test && npm run check` | Passed locally |
| 03-08-03 | 7 | D-08, D-19 | T-03-08 | Improve chat list and details layout on desktop and mobile | `npm test && npm run check` | Passed locally |
| 03-09-01 | 8 | D-18 | T-03-09 | Apply a language choice through Settings and document direction | `npm test && npm run check` | Passed locally |
| 03-09-02 | 8 | D-18 | T-03-09 | Localize login, conversation, folders and media UI | `npm test && npm run check` | Passed locally |
| 03-09-03 | 8 | D-18 | T-03-09 | Localize settings and sync with a parity test seam | `npm test && npm run check` | Passed locally |
| 03-10-01 | 9 | D-12–19 | T-03-10 | Render localized folder management and sync conflict choices | `npm test && npm run check` | Passed locally |
| 03-10-02 | 9 | D-12–19 | T-03-10 | Finish localizing Themes, Interface and adapter errors | `npm test && npm run check` | Passed locally |
| 03-11-01 | 10 | D-18 | T-03-11 | Publish a complete Mandarin Chinese catalog and exercise language switching | `npm test && npm run check` | Passed locally |
| 03-11-02 | 10 | D-18 | T-03-11 | Provide Hindi, Spanish, Modern Standard Arabic, French and Bengali | `npm test && npm run check` | Passed locally |
| 03-11-03 | 10 | D-18 | T-03-11 | Provide Portuguese, Indonesian, Urdu and Russian | `npm test && npm run check` | Passed locally |
| 03-12-01 | 10 | D-18 | T-03-12 | Publish German and begin testing the second locale pack | `npm test && npm run check` | Passed locally |
| 03-12-02 | 10 | D-18 | T-03-12 | Translate Japanese, Nigerian Pidgin, Egyptian Arabic and Marathi | `npm test && npm run check` | Passed locally |
| 03-12-03 | 10 | D-18 | T-03-12 | Translate Vietnamese, Telugu, Swahili and Hausa and register the full pack | `npm test && npm run check` | Passed locally |
| 03-13-01 | 11 | PERS-01–04, D-07–19 | T-03-13 | Verify the complete roster through the real Language screen | `npm test && npm run check` | Passed locally |
| 03-13-02 | 11 | PERS-01–04, D-07–19 | T-03-13 | Define Cloudflare local and preview sync configuration | `npm test && npm run check` and `npm run build` | Passed locally |
| 03-13-03 | 11 | PERS-01–04, D-07–19 | T-03-13 | Verify real Telegram confirmation, folder and index flows, account isolation and UI on an authorized preview | Blocking human verification with redacted preview evidence | Deferred by the user. Authorized preview and test accounts needed to resume. |

## Wave 0 Requirements

Reuse the existing test runner. Plan 03-03 creates a credential-free local D1 fixture using Wrangler's platform proxy, applies the auth migration, and tests the production handlers with a controlled identity provider. Plan 03-05 uses the same fixture to run both migrations and test populated local snapshots, merge conflicts, concurrent writes, offline recovery, and a shared browser cookie changed between two tabs. Plan 03-13 verifies the real provider independently on the deployed preview. The check remains pending if credentials, accounts, or evidence are unavailable.

Before applying the design, verify that the approved `logo.png`, `ideas/2.1.webp`, `ideas/2.webp`, and Settings, Chat Folders, Themes and Interface attachments listed in [Phase 3 context](03-CONTEXT.md) are readable in the execution workspace. Request missing originals before doing the affected task.

## Source Coverage

| Source | Scope | Plans |
| --- | --- | --- |
| Roadmap criteria 1–2 | Named local folders and direct moves | 03-01, 03-06 |
| Roadmap criteria 3–4 | Verified sync, offline edits and existing private index continuity | 03-02, 03-03, 03-05, 03-13 |
| Roadmap criteria 5–6 | Supplied logo and country-aware sign-in | 03-04, 03-13 |
| Roadmap criteria 7–8 | Selected settings and responsive improvements using the supplied references | 03-06 to 03-13 |
| PERS-01 and PERS-02 | Account-scoped local folders and assignments | 03-01, 03-06, 03-13 |
| PERS-03 | Verified account identity and same-account sync | 03-03, 03-05, 03-13 |
| PERS-04 | Independent bindings and channel/destination preservation | 03-02, 03-05, 03-13 |
| Context D-01 and D-02 | Local identity and direct moves | 03-01 |
| Context D-03 to D-06 | Verification, merge and offline sync | 03-03, 03-05 |
| Context D-07 to D-11 | Logo, layout and country picker | 03-04, 03-08 |
| Context D-12 to D-14 | Settings sections, controlled folder edits and archive | 03-06, 03-10 |
| Context D-15 to D-17 | Theme behavior and night modes | 03-07, 03-10 |
| Context D-18 and D-19 | Twenty complete locales and supported Interface controls | 03-08 to 03-13 |
| Research architecture | Local storage, stable ID migration, captured index destinations, account proof, D1 conditional writes and durable outbox | 03-01 to 03-03, 03-05, 03-13 |
| Research UI and environment | Phone metadata, Telegram folder adapter, existing Settings behaviors, locale roster, credentialed runtime | 03-04, 03-06 to 03-13 |
| UI contract | Loading, errors, empty and populated states, responsive, keyboard and mixed-direction content | 03-01 to 03-10, 03-13 |

## Local Locale Verification

Simplified Chinese passed key and placeholder parity. Chromium verified keyboard selection in the normal Language page, setting persistence after reload, translated workspace and theme controls, original chat names, and layout at 280 CSS pixels. The full suite passed 68 tests.

All ten leading catalogs passed key and placeholder parity and real language selection in Chromium. Arabic and Urdu rendered right-to-left at 1280, 390 and 280 CSS pixels with the workspace switch at the physical top right. Dates and numbers use the selected locale. Live sign-in and linguistic acceptance remain pending on preview.

All nine expanded catalogs passed parity and selection through the same Language page. The final browser run covered all 20 choices, including Latin-script Hausa and Egyptian Arabic. It exercised real labels, document language and direction, persisted selections, and narrow RTL layout using mock data.

## Local Pages Verification

Wrangler 4.177.0 compiled repository-root Functions for `/api/sync/*` and applied both D1 migrations locally. The HTTPS loopback check confirmed the session, origin and account-header error paths return no-store responses. The 72-test suite and Vite build passed. Find the remaining live checks in [the preview checkpoint](03-13-CHECKPOINT.md).

## Manual-Only Verifications

| Behavior | Coverage | Check |
| --- | --- | --- |
| Folder and index lifecycle | PERS-01, PERS-02, PERS-04 | On desktop and mobile, create a folder, move a real conversation, open its index, follow an original message link, and return to the originating section. Confirm legacy channels and queued destinations stay associated. |
| Cross-device account sync | PERS-03 | With two independently populated browser profiles on the same Telegram account and a separate test account, verify real provider confirmation, first-sync merge and conflict, wrong-account rejection, and offline edits after reconnection. Complete this at the blocking 03-13 preview checkpoint. |
| Login and visual settings | D-07 through D-19 | Verify phone sign-in on preview, logo legibility, each exposed setting's effect and persistence, responsive layout and keyboard navigation, and long labels in a right-to-left locale. |

**Approval** Pending until execution verifies the results.
