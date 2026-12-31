import type { CustomFetch } from "openid-client";
import {
  beginSyncConfirmation, completeSyncConfirmation, requireSyncOrigin, requireSyncSession, revokeSyncSession,
  SyncAuthError, syncConfig,
} from "../../../server/sync-auth";
import type { SyncEnv } from "../../../server/sync-auth";
import {
  completeSyncIndex, readSyncIndex, readSyncWorkspace, reserveSyncIndex, syncBody, writeSyncWorkspace,
} from "../../../server/sync-store";

export function syncResponse(body: object, status = 200, cookie?: string) {
  const headers = new Headers({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  if (cookie) headers.append("Set-Cookie", cookie);
  return Response.json(body, { status, headers });
}

export async function handleSyncRequest(request: Request, env: SyncEnv, fetcher?: CustomFetch) {
  try {
    const config = syncConfig(request, env);
    const url = new URL(request.url);
    switch (`${request.method} ${url.pathname}`) {
      case "POST /api/sync/start": {
        const { authorizationUrl, cookie } = await beginSyncConfirmation(request, config, fetcher);
        return syncResponse({ authorizationUrl }, 200, cookie);
      }
      case "GET /api/sync/callback":
        return await completeSyncConfirmation(request, config, fetcher);
      case "GET /api/sync/session": {
        const { accountId } = await requireSyncSession(request, config);
        return syncResponse({ accountId });
      }
      case "POST /api/sync/sign-out":
        return syncResponse({ signedOut: true }, 200, await revokeSyncSession(request, config));
      case "GET /api/sync/workspace": {
        const session = await requireSyncSession(request, config);
        return syncResponse(await readSyncWorkspace(config.db, session.accountId));
      }
      case "POST /api/sync/workspace": {
        requireSyncOrigin(request, config);
        const session = await requireSyncSession(request, config);
        const result = await writeSyncWorkspace(config.db, session, await syncBody(request));
        return syncResponse(result, result.accepted === null ? 409 : 200);
      }
      case "GET /api/sync/index": {
        const session = await requireSyncSession(request, config);
        return syncResponse(await readSyncIndex(config.db, session.accountId, url.searchParams.get("folder")));
      }
      case "POST /api/sync/index/reserve":
      case "POST /api/sync/index/complete": {
        requireSyncOrigin(request, config);
        const session = await requireSyncSession(request, config);
        const body = await syncBody(request);
        return syncResponse(await (url.pathname.endsWith("/reserve")
          ? reserveSyncIndex(config.db, session, body) : completeSyncIndex(config.db, session, body)));
      }
      default:
        return syncResponse({ error: "not-found" }, 404);
    }
  } catch (error) {
    if (error instanceof SyncAuthError) return syncResponse({ error: error.code }, error.status);
    return syncResponse({ error: "unavailable" }, 503);
  }
}

export function onRequest(context: { request: Request; env: SyncEnv }) {
  return handleSyncRequest(context.request, context.env);
}
