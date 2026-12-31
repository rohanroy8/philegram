import { emptyPersonalWorkspace, isChatId, isPersonalFolderId, isPersonalWorkspace } from "../src/workspaces";
import type { PersonalWorkspace } from "../src/workspaces";
import { SyncAuthError } from "./sync-auth";
import type { SyncDatabase } from "./sync-auth";

type SyncSession = { accountId: string; tokenHash: string };
type WorkspaceRow = { revision: number; workspace: string };
type IndexRow = { channel_id: string | null; reservation: string | null; recovering: number };
const requestLimit = 400_000;
const leaseDuration = 2 * 60 * 1000;

function invalid(): never {
  throw new SyncAuthError("invalid-workspace-data", 400);
}

export async function syncBody(request: Request): Promise<Record<string, unknown>> {
  if (request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() !== "application/json") invalid();
  if (!request.body || Number(request.headers.get("content-length")) > requestLimit) invalid();
  const stream = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let raw = "";
  try {
    while (true) {
      const { value, done } = await stream.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > requestLimit) {
        await stream.cancel();
        invalid();
      }
      raw += decoder.decode(value, { stream: true });
    }
    const body: unknown = JSON.parse(raw + decoder.decode());
    if (!body || typeof body !== "object" || Array.isArray(body)) invalid();
    return body as Record<string, unknown>;
  } catch {
    return invalid();
  } finally {
    stream.releaseLock();
  }
}

function operationId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value);
}

function indexFolder(value: unknown): string {
  if (!isPersonalFolderId(value) || value.length > 60) invalid();
  return value;
}

function indexChannel(value: unknown): string {
  if (!isChatId(value) || !value.startsWith("-")) invalid();
  return value;
}

function cleanWorkspace(value: unknown): PersonalWorkspace {
  if (!isPersonalWorkspace(value) || value.folders.length > 256 ||
    Object.keys(value.assignments).length > 4000 || value.importedLegacyFolderIds.length > 256) invalid();
  const imported = new Set(value.importedLegacyFolderIds);
  if (imported.size !== value.importedLegacyFolderIds.length || [...imported].some((id) => id.startsWith("-"))) invalid();
  return {
    version: 1,
    folders: value.folders.map(({ id, name, legacyTelegramFolderId }) => {
      if (id.length > 60 || (legacyTelegramFolderId !== undefined &&
        (id !== `personal-legacy-${legacyTelegramFolderId}` || !imported.has(legacyTelegramFolderId)))) invalid();
      return { id, kind: "personal", name, legacyTelegramFolderId };
    }),
    assignments: Object.fromEntries(Object.entries(value.assignments).map(([id, destination]) =>
      [id, destination.kind === "personal-folder" ? { kind: destination.kind, folderId: destination.folderId } :
        { kind: destination.kind }])),
    importedLegacyFolderIds: value.importedLegacyFolderIds,
  };
}

export async function readSyncWorkspace(db: SyncDatabase, account: string) {
  const row = await db.prepare("SELECT revision, workspace FROM sync_workspaces WHERE account_id = ?")
    .bind(account).first<WorkspaceRow>();
  const state: PersonalWorkspace = row ? JSON.parse(row.workspace) as PersonalWorkspace : emptyPersonalWorkspace();
  return { revision: row?.revision ?? 0, state };
}

export async function writeSyncWorkspace(db: SyncDatabase, session: SyncSession, body: Record<string, unknown>) {
  const { operation, revision, state } = body;
  if (!operationId(operation) || typeof revision !== "number" || !Number.isSafeInteger(revision) ||
    revision < 0 || revision >= Number.MAX_SAFE_INTEGER) invalid();
  const stateJson = JSON.stringify(cleanWorkspace(state));
  const { accountId } = session;
  const now = Date.now();
  await db.batch([
    db.prepare(`INSERT INTO sync_workspaces (account_id, revision, workspace, last_operation)
      SELECT ?, ? + 1, ?, ?
      WHERE ((? = 0) OR EXISTS (SELECT 1 FROM sync_workspaces WHERE account_id = ? AND revision = ?))
        AND NOT EXISTS (SELECT 1 FROM sync_workspace_operations WHERE account_id = ? AND operation_id = ?)
        AND EXISTS (SELECT 1 FROM sync_auth_sessions WHERE token_hash = ? AND account_id = ? AND expires_at > ?)
      ON CONFLICT (account_id) DO UPDATE SET revision = excluded.revision,
        workspace = excluded.workspace, last_operation = excluded.last_operation
      WHERE sync_workspaces.revision = ?`)
      .bind(accountId, revision, stateJson, operation, revision, accountId, revision,
        accountId, operation, session.tokenHash, accountId, now, revision),
    db.prepare(`INSERT OR IGNORE INTO sync_workspace_operations (account_id, operation_id, revision)
      SELECT account_id, last_operation, revision FROM sync_workspaces
      WHERE account_id = ? AND last_operation = ? AND revision = ? + 1 AND changes() = 1`)
      .bind(accountId, operation, revision),
  ]);
  const receipt = await db.prepare("SELECT revision FROM sync_workspace_operations WHERE account_id = ? AND operation_id = ?")
    .bind(accountId, operation).first<{ revision: number }>();
  const snapshot = await readSyncWorkspace(db, accountId);
  return { ...snapshot, accepted: receipt?.revision ?? null };
}

export async function readSyncIndex(db: SyncDatabase, account: string, value: unknown) {
  const row = await db.prepare("SELECT channel_id FROM sync_folder_indexes WHERE account_id = ? AND folder_id = ?")
    .bind(account, indexFolder(value)).first<{ channel_id: string | null }>();
  return { channel: row?.channel_id ?? null };
}

const authenticated = `EXISTS
  (SELECT 1 FROM sync_auth_sessions WHERE token_hash = ? AND account_id = ? AND expires_at > ?)`;
const folderExists = `EXISTS (
  SELECT 1 FROM sync_workspaces, json_each(workspace, '$.folders')
  WHERE account_id = ? AND json_extract(json_each.value, '$.id') = ?
)`;

export async function reserveSyncIndex(db: SyncDatabase, session: SyncSession, body: Record<string, unknown>) {
  const { operation } = body;
  const folder = indexFolder(body.folder);
  const previous = body.previous === null ? null : indexChannel(body.previous);
  if (!operationId(operation)) invalid();
  const now = Date.now();
  const { accountId } = session;
  const row = await db.prepare(`INSERT INTO sync_folder_indexes (account_id, folder_id, reservation, expires_at)
    SELECT ?, ?, ?, ? WHERE ${authenticated} AND ${folderExists}
    ON CONFLICT (account_id, folder_id) DO UPDATE SET
      recovering = CASE WHEN reservation IS NOT NULL AND reservation <> excluded.reservation THEN 1 ELSE recovering END,
      reservation = excluded.reservation, expires_at = excluded.expires_at
    WHERE (reservation IS NULL OR reservation = excluded.reservation OR expires_at <= ?)
      AND channel_id IS ?
    RETURNING channel_id, reservation, recovering`)
    .bind(accountId, folder, operation, now + leaseDuration, session.tokenHash, accountId, now,
      accountId, folder, now, previous).first<IndexRow>();
  if (row) return { kind: "reserved", recoverOnly: row.recovering === 1 };
  const { channel } = await readSyncIndex(db, accountId, folder);
  return channel !== previous ? { kind: "existing", channel } : { kind: "busy" };
}

export async function completeSyncIndex(db: SyncDatabase, session: SyncSession, body: Record<string, unknown>) {
  const { operation } = body;
  const folder = indexFolder(body.folder);
  const channel = indexChannel(body.channel);
  if (!operationId(operation)) invalid();
  const now = Date.now();
  const { accountId } = session;
  const row = await db.prepare(`UPDATE OR IGNORE sync_folder_indexes
    SET channel_id = ?, reservation = NULL, expires_at = NULL, recovering = 0
    WHERE account_id = ? AND folder_id = ? AND reservation = ?
      AND (channel_id IS NULL OR channel_id <> ?) AND ${authenticated} AND ${folderExists}
    RETURNING channel_id`)
    .bind(channel, accountId, folder, operation, channel, session.tokenHash, accountId, now, accountId, folder)
    .first<{ channel_id: string }>();
  if (row) return { channel: row.channel_id };
  const saved = await readSyncIndex(db, accountId, folder);
  if (saved.channel === channel) return saved;
  throw new SyncAuthError("index-reservation-changed", 409);
}
