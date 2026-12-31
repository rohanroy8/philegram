---
phase: 03-synced-philegram-personal-folders
plan: "03"
subsystem: sync-auth
status: complete
plan_head_before: ffdd693e13d63247b4c533eb4bb86e958f45113a
plan_head_after: 2f085576266bd1b3d50b438ae2eb6bf1ac994860
actuals:
  tasks: 2
  commits: 1
key-files:
  created: ["functions/api/sync/[[route]].ts", server/sync-auth.ts, migrations/0001_sync.sql, tests/sync-auth.test.ts, tests/fixtures/local-d1.ts, tests/fixtures/wrangler.d1.toml]
  modified: [package.json, package-lock.json, README.md, .github/workflows/ci.yml, .github/workflows/deploy-cloudflare-pages.yml, .github/workflows/build-tdweb.yml]
requirements-completed: [PERS-03]
coverage:
  - id: D-04
    description: Telegram-confirmed account identity and revocable first-party session
    requirement: PERS-03
    verification:
      - kind: integration
        ref: tests/sync-auth.test.ts
        status: pass
    human_judgment: true
    rationale: Live Telegram and Cloudflare preview acceptance remains in Plan 03-13.
---

# Phase 3 Plan 03 Telegram confirmation and sync sessions

- Added Pages Functions start, callback, session status, and sign-out handlers under `/api/sync`. Account-scoped routes compare the expected TDWeb account with the verified account and return a typed mismatch without disclosing another account.
- Browser-bound PKCE flows expire and are consumed once in D1. OpenID client verifies the signature, issuer, audience, and expiry before using the signed Telegram ID. Secure first-party session cookies rotate on re-confirmation. The database holds only hashes of session tokens.
- A disposable Wrangler D1 fixture runs the real SQL migration and Pages handlers against signed test-provider responses. Missing configuration leaves the browser local.

## Verification

- `npm test` passed all 37 tests, including six new local D1 integration cases.
- `npm run build`, strict TypeScript checking of the Functions entry point, and `git diff --check` passed.
- The lockfile includes approved openid-client 6.9.1, Wrangler 4.177.0 and Miniflare's ws 8.23.4 override. The install audit found zero vulnerabilities. Node.js 22.19 is the development and CI minimum. No live provider credentials were used.

## Execution handoff

- Plan 03-05 can use `POST /api/sync/start`, `GET /api/sync/session`, and `POST /api/sync/sign-out` with `X-Philegram-Account`. POSTs carry the matching request origin. The provider callback redirects to the app root with a typed `sync` result.
- Plan 03-13 needs distinct preview bindings for SYNC_DB, SYNC_ORIGIN, TELEGRAM_LOGIN_CLIENT_ID, and TELEGRAM_LOGIN_CLIENT_SECRET and a registered /api/sync/callback URL.
- Implementation is in commit `2f08557`.
