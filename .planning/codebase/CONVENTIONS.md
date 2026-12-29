---
last_mapped_commit: b6fb74034831eaec954975332f6a37406913bd2c
last_mapped_at: 2026-12-29
---
# Coding Conventions

**Analysis Date:** 2026-12-29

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
