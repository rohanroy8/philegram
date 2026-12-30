# API Coverage for Phase 3

The matrix covers the relevant capability surface for Telegram Login, the Phase 3 TDLib integration, Cloudflare Pages and D1, and phone metadata.

| capability | decision | reason |
| --- | --- | --- |
| Telegram Login discovery and issuer keys | INTEGRATE | 03-03. Use the fixed Telegram issuer and the documented discovery and JWKS metadata. |
| Telegram Login authorize redirect | INTEGRATE | 03-03. Start account confirmation only after explicit opt-in when a valid matching session is unavailable. |
| Telegram Login authorization-code exchange and ID token | INTEGRATE | 03-03. Validate signed identity server-side with the standard OIDC client. |
| Telegram Login UserInfo or phone scope | OPT-OUT | The verified ID token supplies the account identity. The phase does not require phone data. |
| Telegram Login refresh or offline access | OPT-OUT | Use an expiring Philegram session and request confirmation again when needed. |
| Telegram Login bot-message permission | OPT-OUT | Folder sync does not require sending messages through a login bot. |
| Telegram Login implicit, widget or JavaScript-popup flow | OPT-OUT | Use the standard authorization-code redirect with server verification. |
| TDLib authentication and getMe | INTEGRATE | 03-03, 03-04 and 03-05. Preserve TDWeb sign-in and use the current account only to confirm that the verified sync session matches. |
| TDLib individual chat read | INTEGRATE | 03-01. Hydrate assigned conversations while keeping Personal IDs out of Telegram folder-list requests. |
| TDLib chat-folder get, create, edit, delete, reorder and update | INTEGRATE | 03-06. Manage explicitly selected Telegram folders without changing memberships when removing a folder. |
| TDLib recommended folders | INTEGRATE | 03-06. Add selected recommendations as Telegram folders. |
| TDLib archive list and unread chat-count updates | INTEGRATE | 03-06. Expose the archive in folder navigation and apply count settings using available data. |
| TDLib shared folder invite creation, joins and exits | OPT-OUT | Phase scope is folder management and navigation. Preserve any existing invitation metadata and chat memberships. |
| TDLib index channel lookup, create and privacy checks | INTEGRATE | 03-02 and 03-05. Reuse the verified legacy or new channel for the selected binding. |
| TDLib confirmed sends, pinned index updates and original links | INTEGRATE | 03-02 and 03-05. Preserve the original destination, existing history, pinned index and Back behavior. |
| TDLib chat settings, devices, storage and notifications | INTEGRATE | 03-06 through 03-10. Preserve the existing supported settings and workflow consumers. |
| TDLib filtered shared media and thumbnails | INTEGRATE | 03-08. Reuse available photo, video, and animation filter and content data. |
| TDLib Telegram folder or status modification for Personal | OPT-OUT | The Personal model is Philegram-only and has its own account-scoped identity. |
| Cloudflare Pages Functions routes and environment bindings | INTEGRATE | 03-03, 03-05 and 03-13. Same-origin auth and folder API with separated preview and production config. |
| Cloudflare D1 prepared statements and migrations | INTEGRATE | 03-03, 03-05 and 03-13. Account-bound schema and statements with atomic conditional revisions. |
| Cloudflare D1 stale replica reads for client sync | OPT-OUT | The first sync and post-write reads require a current snapshot. Use primary-first reads or matching session consistency. |
| Cloudflare public or shared cache for auth and sync | OPT-OUT | Auth and tenant data require no-store responses. |
| libphonenumber-js metadata, country, parse and number-format APIs | INTEGRATE | 03-04. Enable national input and safe full international paste with a searchable country picker. |
