<!-- GSD:project-start source:PROJECT.md -->

## Project

**Philegram**

Philegram is an unofficial Telegram web client for everyday messaging and personal file and knowledge storage. Chat is the workspace for conversations, groups, and channels used to communicate with others. Personal is the workspace for collecting files and information in selected Telegram chats, bots, groups, and channels, with private index channels that link back to the original posts.

**Core Value:** Save files and information in Telegram and find the original posts again through a dedicated Personal workspace and its folder indexes.

### Constraints

- Both workspaces use the same Telegram account and session.
- Moving an item changes its Philegram workspace. Its Telegram name and membership stay as they are.
- The workspace switch belongs in the top-right header on desktop and mobile.

<!-- GSD:project-end -->

<!-- GSD:stack-start source:codebase/STACK.md -->

## Technology Stack

## Languages and Runtime

- TypeScript and TSX implement the app in `src/`.
- Plain CSS defines the interface in `src/styles.css`.
- Node.js 22.12 or newer runs development tools per `package.json`.
- The browser runs the app and the TDWeb WebAssembly client.

## Frameworks and Tooling

- Solid 2 and `@solidjs/web` provide reactivity and rendering.
- Vite 8 and `@solidjs/vite-plugin` build and serve the site.
- `tsconfig.json` enables strict checking and uses the DOM and ES2022 libraries.
- `scripts/run-tests.mjs` bundles TypeScript tests with Rolldown and runs Node's test runner.

## Configuration and Build

- `npm ci` installs dependencies from `package-lock.json`.
- `npm run dev` starts Vite. `npm run build` type-checks and emits static files to `dist/`.
- `scripts/build-tdweb.mjs` packages an upstream TDLib Web build into `public/tdweb/`.
- `vite.config.mjs` caches fingerprinted TDWeb worker and Wasm assets during development and preview.
- `public/_headers` defines deployed caching and browser headers.

<!-- GSD:stack-end -->

<!-- GSD:conventions-start source:CONVENTIONS.md -->

## Conventions

## TypeScript and Components

- Use PascalCase for component files and exported types, as in `src/ChatDetails.tsx`.
- Use lower-case or kebab-case file names for non-UI modules, as in `src/inbox.ts` and `src/folder-index.ts`.
- Import types with `import type` when they have no runtime role.
- Follow the strict compiler settings in `tsconfig.json`.
- Keep TDWeb request tags and payload types at the boundary in `src/telegram.ts`.

## Reactive State and Errors

- Use Solid signals and memoized derived state in components, following `src/App.tsx`.
- Guard async view updates with the active client or request ID when selection can change.
- Map request failures to readable text using `errorText` from `src/telegram.ts`.
- Cleanup browser listeners, timers, and object URLs where their owner is disposed.
- Use component class names and shared custom properties in `src/styles.css`.

## Feature Code

- Keep local storage keys account-scoped when they carry Telegram account state.
- Keep normalized chat and message data in `src/inbox.ts` as the interface shared across UI and adapter code.
- Keep generated runtime and build files out of normal app changes.

<!-- GSD:conventions-end -->

<!-- GSD:architecture-start source:ARCHITECTURE.md -->

## Architecture

## Layers

- `src/main.tsx` is the browser entry point.
- `src/App.tsx` owns login, folder and chat selection, history, composer state, and message navigation.
- `src/inbox.ts` defines the shared chat, folder, message, and attachment types.
- `src/telegram.ts` translates between TDWeb messages and the app's types.
- `src/folder-index.ts` owns index channel setup, queued writes, and the pinned index.

## Data Flow

- TDWeb sends updates to the Telegram adapter. The adapter updates its local view and invokes app callbacks.
- The app selects one Telegram folder and asks the adapter to load its chat list.
- Opening a chat loads its history. Search and files use the shared `src/ChatFind.tsx` surface.
- Sending captures the active index destination at submit time. A successful send can enqueue an index entry.
- Index entries link to original posts. Once the pinned root reaches its limits, the index links to older sections.

## Workspace Boundary

- The current top-level interface is a single folder-scoped inbox. Chat and Personal are proposed workspace concepts.
- Preserve a shared Telegram session and adapter when introducing the second interface.
- Define which chats belong to Personal and which workspace can trigger indexing before changing the send flow.

<!-- GSD:architecture-end -->

<!-- GSD:skills-start source:skills/ -->

## Project Skills

No project skills found. Add skills to any of: `.claude/skills/`, `.agents/skills/`, `.cursor/skills/`, `.github/skills/`, or `.codex/skills/` with a `SKILL.md` index file.
<!-- GSD:skills-end -->

<!-- GSD:workflow-start source:GSD defaults -->

## GSD Workflow Enforcement

Before using Edit, Write, or other file-changing tools, start work through a GSD command so planning artifacts and execution context stay in sync.

Use these entry points:
- `$gsd-fast` for a trivial task inline, with no subagents and no PLAN.md
- `$gsd-quick` for small fixes, doc updates, and ad-hoc tasks
- `$gsd-debug` for investigation and bug fixing
- `$gsd-execute-phase` for planned phase work

Do not make direct repo edits outside a GSD workflow unless the user explicitly asks to bypass it.

The text between the `GSD:` start and end marker comments in this file is generated and gets replaced, so project text goes outside them.
<!-- GSD:workflow-end -->

<!-- GSD:profile-start -->

## Developer Profile

> Profile not yet configured. Run `$gsd-profile-user` to generate your developer profile.
> This section is managed by `generate-claude-profile` -- do not edit manually.
<!-- GSD:profile-end -->
