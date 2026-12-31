# Philegram

Philegram is an unofficial Telegram web client built with Solid, Vite, and TDWeb. It shows one Telegram folder at a time, using the folder name as the switcher. Open any conversation to search its history, browse files, download an attachment, or jump to its original post.

Choose **Create index channel** once per folder to create a private Telegram channel. Successful posts sent through Philegram are indexed in the folder active at send time. The pinned index links to older sections as it grows. The browser remembers the active folder and its index channel and retries pending writes while Philegram is open. Index entries preserve the original post summary.

## Development

Use Node.js 22.19 or newer.

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and enter your app ID and hash from [Telegram’s API development tools](https://my.telegram.org/apps). These identify the app and are included in its browser build. Enter your phone number, Telegram code, and any two-step verification password only in the running app.
3. Clone a current [TDLib checkout](https://github.com/tdlib/td) and set up the [upstream Web build prerequisites](https://github.com/tdlib/td/tree/master/example/web). Install and activate the Emscripten version required by the checkout's `example/web/build-tdlib.sh`.
4. In Bash, source the SDK's `emsdk_env.sh`, then run `npm run tdweb:build -- /path/to/tdlib` from this project. It runs the upstream WebAssembly build when needed and bundles TDWeb into `public/tdweb`.
5. Run `npm run dev` and open the URL Vite prints.

`npm run check` runs TypeScript checks. `npm run build` builds the static website in `dist`. Stage TDWeb before building a site you intend to run, and serve the result over HTTPS or localhost. TDWeb stores the Telegram session in the browser. Sign out before sharing a browser profile.

The client supports text, documents, photos, videos, and audio, plus incoming updates, channel posts, and basic sponsored-message cards. Other media appears as a label and caption where available.

## Personal folder sync preview

The Pages Functions in `functions/api/sync/` back optional cross-device sync. The normal Vite development server supports local folders. To emulate Pages and a separate local D1 database, run these commands from the repository root after staging TDWeb.

```sh
npm run build
npm exec -- wrangler d1 migrations apply SYNC_DB --local
npm exec -- wrangler pages dev dist
```

The local Wrangler file uses a local-only database. Use `npm test` to exercise both migrations and the sync handlers with a controlled Telegram identity provider. Without a configured identity provider the Pages endpoint returns an unavailable response and folders stay browser-local. [Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/) · [D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)

For credentialed acceptance, provision a separate Direct Upload Pages project named `philegram-sync-preview`. Keep its production branch set to `main` and use the non-production `sync-preview` branch. Restrict access to the preview to the authorized reviewers and test accounts. Keep the hosted project settings in Cloudflare's dashboard. The repository's `wrangler.toml` is for local development. [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Pages configuration](https://developers.cloudflare.com/pages/functions/wrangler-configuration/)

1. Create a D1 database named `philegram-sync-preview` in the preview account. Run `npm exec -- wrangler d1 migrations apply philegram-sync-preview --remote` from the repository root with an authenticated token scoped to D1 write access for that account. Confirm the account and database before applying migrations. In the preview project's **Preview** bindings, bind that database as `SYNC_DB`.
2. Choose the stable HTTPS URL of the preview branch alias, such as `https://sync-preview.philegram-sync-preview.pages.dev`. Set `SYNC_ORIGIN` to that exact origin without a trailing slash. Register the callback at that origin with the path `/api/sync/callback` in Telegram's Allowed URLs. Configure `TELEGRAM_LOGIN_CLIENT_ID` and the encrypted `TELEGRAM_LOGIN_CLIENT_SECRET` in the **Preview** environment. Enter those only in Pages settings or a gitignored `.dev.vars` file for authorized local testing. Vite's public TDWeb app ID and hash are separate settings. [Telegram Login setup](https://core.telegram.org/bots/telegram-login) · [Pages environment variables and secrets](https://developers.cloudflare.com/pages/functions/bindings/#environment-variables)
3. Configure the GitHub `sync-preview` environment with `CLOUDFLARE_API_TOKEN` scoped to Cloudflare Pages write access for the preview account, `CLOUDFLARE_ACCOUNT_ID`, and the public TDWeb build variables already used by CI. Run **Deploy to Cloudflare Pages** manually with target `sync-preview`. The workflow deploys from the repository root so Wrangler includes Pages Functions.
4. In the preview, confirm with Telegram using an authorized account matching the TDWeb account signed in to Philegram. Use two independent browser profiles for the matching account and a separate account for rejection checks. Keep only redacted verification evidence and the preview deployment identifier.

The production `philegram` project should keep sync credentials and the `SYNC_DB` binding unset while preview acceptance is pending. After separately authorized rollout, bind a dedicated production database as `SYNC_DB` in the **Production** environment and configure the production origin and its own exact Telegram callback. Apply migrations to that database before enabling sync. The production database must be distinct from the preview database. [Pages D1 bindings](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases)
