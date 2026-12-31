# Phase 3 credentialed preview checkpoint

Plan 03-13 tasks 1 and 2 have passed locally. The user deferred task 3 and will return to live testing later. Phase 3 sign-off remains pending an authorized, isolated Cloudflare Pages deployment. The local work is recorded in commits `090cea6` and `462cd86`. Nothing has been deployed from this session.

## Local evidence

- The real Language page offered all 20 choices. Chromium confirmed translated Settings labels, account-scoped persistence, document direction, preserved user-provided chat names and narrow layout using mocked Telegram data.
- The 72-test suite passed with the real sync handler and local D1 fixtures. It checked account isolation, stale revisions, one-time acknowledgments, offline replay and index reservation recovery.
- Wrangler 4.177.0 generated a Pages Functions bundle for `/api/sync/*` and successfully applied both migrations to a fresh local D1 store.
- A configured local HTTPS Pages process returned `401 confirmation-required`, `403 wrong-origin` and `400 expected-account-required` from the compiled routes. Each response used `Cache-Control: no-store`.

## Required preview evidence

Use the separate `philegram-sync-preview` Pages project and preview D1 database described in the README. Record the preview deployment identifier and redacted results in 03-VALIDATION.md.

- Confirm Telegram Login using two independently populated browser profiles on the same authorized test account and a separate authorized account. Check wrong-account rejection, a first-sync conflict with unrelated data merged, offline reload and reconnect.
- Open an original post from an existing and a new private index and verify the Back action. Exercise the dedicated Telegram test folder and confirm actual phone sign-in.
- Check responsive settings and representative language choices, including long labels and RTL, and review the remaining copy in context.

Production rollout requires separate authorization after preview acceptance.
