# Philegram

Philegram is an unofficial Telegram web client built with Solid, Vite, and TDWeb. It shows one Telegram folder at a time, using the folder name as the switcher. Open any conversation to search its history, browse files, download an attachment, or jump to its original post.

Choose **Create index channel** once per folder to create a private Telegram channel. Successful posts sent through Philegram are indexed in the folder active at send time. The pinned index links to older sections as it grows. The browser remembers the active folder and its index channel and retries pending writes while Philegram is open. Index entries preserve the original post summary.

## Development

Use Node.js 22.12 or newer.

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and enter your app ID and hash from [Telegram’s API development tools](https://my.telegram.org/apps). These identify the app and are included in its browser build. Enter your phone number, Telegram code, and any two-step verification password only in the running app.
3. Clone a current [TDLib checkout](https://github.com/tdlib/td) and set up the [upstream Web build prerequisites](https://github.com/tdlib/td/tree/master/example/web). Install and activate the Emscripten version required by the checkout's `example/web/build-tdlib.sh`.
4. In Bash, source the SDK's `emsdk_env.sh`, then run `npm run tdweb:build -- /path/to/tdlib` from this project. It runs the upstream WebAssembly build when needed and bundles TDWeb into `public/tdweb`.
5. Run `npm run dev` and open the URL Vite prints.

`npm run check` runs TypeScript checks. `npm run build` builds the static website in `dist`. Stage TDWeb before building a site you intend to run, and serve the result over HTTPS or localhost. TDWeb stores the Telegram session in the browser. Sign out before sharing a browser profile.

The client supports text, documents, photos, videos, and audio, plus incoming updates, channel posts, and basic sponsored-message cards. Other media appears as a label and caption where available.
