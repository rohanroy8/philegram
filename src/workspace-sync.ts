import { emptyPersonalWorkspace, isChatId, isPersonalWorkspace, readWorkspace } from "./workspaces";
import type { FolderDestination, PersonalWorkspace, WorkspaceTransactions } from "./workspaces";

type Snapshot = { revision: number; state: PersonalWorkspace };
type Receipt = Snapshot & { accepted: number | null };
type SyncStatus = "local" | "confirm" | "waiting" | "syncing" | "synced" | "error" | "mismatch";

export type SyncConflict = { chatId: string; device: FolderDestination; synced: FolderDestination };
export type SyncView = { status: SyncStatus; conflicts: readonly SyncConflict[] };

type WorkspacePatch = {
  folders: Array<{ folder: PersonalWorkspace["folders"][number]; created: boolean }>;
  removed: string[];
  order?: string[];
  imported: string[];
  assignments: Array<{ chatId: string; before?: FolderDestination; after: FolderDestination }>;
};
type Attempt = Snapshot & { conflicts: SyncConflict[] };
type PendingOperation = { id: string; patch: WorkspacePatch; resolved?: string; attempt?: Attempt };

export type WorkspaceJournal = {
  state: PersonalWorkspace;
  base: Snapshot;
  pending: PendingOperation[];
  conflicts: SyncConflict[];
  enabled: boolean;
};

export interface WorkspaceJournalStore {
  transact<T>(change: (record: WorkspaceJournal) => T): Promise<T>;
}

function sameDestination(a?: FolderDestination, b?: FolderDestination) {
  if (a?.kind !== b?.kind) return false;
  return a?.kind !== "personal-folder" || (b?.kind === "personal-folder" && a.folderId === b.folderId);
}

function patchWorkspace(before: PersonalWorkspace, after: PersonalWorkspace): WorkspacePatch {
  const oldFolders = new Map(before.folders.map((row) => [row.id, row]));
  const newIds = new Set(after.folders.map(({ id }) => id));
  const order = before.folders.map(({ id }) => id).join(",") === after.folders.map(({ id }) => id).join(",")
    ? undefined : [...newIds];
  return {
    folders: after.folders.flatMap((folder) => {
      const prior = oldFolders.get(folder.id);
      return !prior || prior.name !== folder.name ? [{ folder: { ...folder }, created: !prior }] : [];
    }),
    removed: before.folders.filter(({ id }) => !newIds.has(id)).map(({ id }) => id),
    order,
    imported: after.importedLegacyFolderIds.filter((id) => !before.importedLegacyFolderIds.includes(id)),
    assignments: Object.entries(after.assignments).flatMap(([chatId, destination]) =>
      sameDestination(destination, before.assignments[chatId]) ? [] :
        [{ chatId, before: before.assignments[chatId], after: { ...destination } }]),
  };
}

function hasChanges(patch: WorkspacePatch) {
  return Boolean(patch.folders.length || patch.removed.length || patch.order || patch.imported.length || patch.assignments.length);
}

async function stableImportId(account: string, patch: WorkspacePatch) {
  const payload = new TextEncoder().encode(`philegram-import:${account}:${JSON.stringify(patch)}`);
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", payload));
  const hex = Array.from(hash.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function createWorkspaceJournal(state: PersonalWorkspace): WorkspaceJournal {
  const base = { revision: 0, state: emptyPersonalWorkspace() };
  const patch = patchWorkspace(base.state, state);
  return {
    base, state, conflicts: [], enabled: false,
    pending: hasChanges(patch) ? [{ id: crypto.randomUUID(), patch }] : [],
  };
}

export class IndexedWorkspaceJournal implements WorkspaceJournalStore {
  private connection?: Promise<IDBDatabase>;
  private channel?: BroadcastChannel;

  constructor(private readonly account: string, private readonly legacy: Pick<Storage, "getItem">) {}

  transact<T>(change: (record: WorkspaceJournal) => T): Promise<T> {
    return this.database().then((db) => new Promise<T>((resolve, reject) => {
      const transaction = db.transaction("accounts", "readwrite", { durability: "strict" });
      const accounts = transaction.objectStore("accounts");
      const request = accounts.get(this.account);
      let result: T;
      let failure: unknown;
      let changed = false;
      request.onsuccess = () => {
        try {
          const stored = request.result as WorkspaceJournal | undefined;
          const record = stored ?? createWorkspaceJournal(readWorkspace(this.legacy, this.account));
          const original = stored ? JSON.stringify(stored) : "";
          result = change(record);
          changed = JSON.stringify(record) !== original;
          if (changed) accounts.put(record, this.account);
        } catch (error) {
          failure = error;
          transaction.abort();
        }
      };
      transaction.oncomplete = () => {
        if (changed) this.channel?.postMessage("updated");
        resolve(result);
      };
      transaction.onabort = () => reject(failure ?? transaction.error ?? new Error("Couldn’t save folders on this device."));
    }));
  }

  close() {
    this.channel?.close();
    this.channel = undefined;
    void this.connection?.then((db) => db.close(), () => {});
    this.connection = undefined;
  }

  onChange(refresh: () => void) {
    if (typeof BroadcastChannel === "undefined") return;
    this.channel = new BroadcastChannel(`philegram-personal.${this.account}`);
    this.channel.onmessage = refresh;
  }

  private database() {
    if (!this.connection) this.connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("philegram-personal-workspaces", 1);
      request.onupgradeneeded = () => { request.result.createObjectStore("accounts"); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch((error) => {
      this.connection = undefined;
      throw error;
    });
    return this.connection;
  }
}

function existingDestination(destination: FolderDestination, folders: { has(id: string): boolean }): FolderDestination {
  return destination.kind === "personal-folder" && !folders.has(destination.folderId)
    ? { kind: "personal-all" } : destination;
}

function applyPatch(state: PersonalWorkspace, patch: WorkspacePatch, resolved?: string, local = false) {
  const folders = new Map(state.folders.map((folder) => [folder.id, folder]));
  for (const id of patch.removed) folders.delete(id);
  for (const { folder, created } of patch.folders) {
    if (created ? !folders.has(folder.id) : folders.has(folder.id)) folders.set(folder.id, folder);
  }
  const order = new Set([...(patch.order ?? []), ...folders.keys()]);
  const result: PersonalWorkspace = {
    version: 1,
    folders: [...order].flatMap((id) => {
      const item = folders.get(id);
      return item ? [item] : [];
    }),
    importedLegacyFolderIds: [...new Set([...state.importedLegacyFolderIds, ...patch.imported])],
    assignments: {},
  };
  for (const [id, destination] of Object.entries(state.assignments)) {
    result.assignments[id] = existingDestination(destination, folders);
  }
  const conflicts: SyncConflict[] = [];
  for (const { chatId, before, after } of patch.assignments) {
    const next = existingDestination(after, folders);
    const current = result.assignments[chatId];
    const expected = before && existingDestination(before, folders);
    if (local || resolved === chatId || !current || sameDestination(current, expected) || sameDestination(current, next)) {
      result.assignments[chatId] = next;
    } else {
      conflicts.push({ chatId, device: next, synced: current });
    }
  }
  return { state: result, conflicts };
}

function refreshJournal(record: WorkspaceJournal) {
  let state = record.base.state;
  for (const operation of record.pending) {
    state = applyPatch(state, operation.patch, operation.resolved, true).state;
  }
  const folders = new Set(state.folders.map(({ id }) => id));
  record.conflicts = record.conflicts.flatMap(({ chatId, device, synced }) => {
    if (record.pending.some(({ resolved }) => resolved === chatId)) return [];
    const current = state.assignments[chatId] ?? synced;
    const next = existingDestination(device, folders);
    return sameDestination(current, next) ? [] : [{ chatId, device: next, synced: current }];
  });
  record.state = state;
}

export class WorkspaceSyncError extends Error {
  constructor(readonly code: string) { super(code); }
}

type IndexReservation =
  | { kind: "reserved"; recoverOnly: boolean }
  | { kind: "existing"; channel: string | null }
  | { kind: "busy" };

export class WorkspaceSyncTransport {
  constructor(readonly account: string, private readonly fetcher: typeof fetch = (...args) => fetch(...args)) {}

  private async request(path: string, signal?: AbortSignal, body?: object): Promise<unknown> {
    const response = await this.fetcher("/api/sync/" + path, {
      method: body ? "POST" : "GET", credentials: "same-origin", cache: "no-store", signal,
      headers: body ? { "X-Philegram-Account": this.account, "Content-Type": "application/json" } :
        { "X-Philegram-Account": this.account },
      body: body ? JSON.stringify(body) : undefined,
    });
    const content = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok && !(response.status === 409 && path === "workspace" && content.accepted === null)) {
      throw new WorkspaceSyncError(typeof content.error === "string" ? content.error : "unavailable");
    }
    return content;
  }

  async session(signal?: AbortSignal) {
    const data = await this.request("session", signal) as { accountId?: unknown };
    if (data.accountId !== this.account) throw new WorkspaceSyncError("account-mismatch");
  }

  async start(signal?: AbortSignal) {
    const data = await this.request("start", signal, {}) as { authorizationUrl?: string };
    if (!data.authorizationUrl || new URL(data.authorizationUrl).origin !== "https://oauth.telegram.org") {
      throw new WorkspaceSyncError("unavailable");
    }
    return data.authorizationUrl;
  }

  async signOut(signal?: AbortSignal) {
    await this.request("sign-out", signal, {});
  }

  async snapshot(signal?: AbortSignal) {
    return validatedSnapshot(await this.request("workspace", signal));
  }

  async push(operation: string, attempt: Snapshot, signal?: AbortSignal): Promise<Receipt> {
    const raw = await this.request("workspace", signal, { operation, ...attempt }) as Receipt;
    const snapshot = validatedSnapshot(raw);
    if (raw.accepted !== null && (!Number.isSafeInteger(raw.accepted) || raw.accepted <= 0 || raw.accepted > snapshot.revision)) {
      throw new WorkspaceSyncError("invalid-response");
    }
    return { ...snapshot, accepted: raw.accepted };
  }

  async index(folder: string, signal?: AbortSignal) {
    const result = await this.request("index?folder=" + encodeURIComponent(folder), signal) as { channel?: unknown };
    if (result.channel !== null && !isChatId(result.channel)) throw new WorkspaceSyncError("invalid-response");
    return result.channel;
  }

  async reserve(folder: string, operation: string, previous: string | null, signal?: AbortSignal): Promise<IndexReservation> {
    const result = await this.request("index/reserve", signal, { folder, operation, previous }) as IndexReservation;
    if (result.kind === "busy" || (result.kind === "reserved" && typeof result.recoverOnly === "boolean") ||
      (result.kind === "existing" && (result.channel === null || isChatId(result.channel)))) return result;
    throw new WorkspaceSyncError("invalid-response");
  }

  async complete(folder: string, operation: string, channel: string, signal?: AbortSignal) {
    const result = await this.request("index/complete", signal, { folder, operation, channel }) as { channel?: unknown };
    if (result.channel !== channel) throw new WorkspaceSyncError("invalid-response");
  }
}

function validatedSnapshot(value: unknown): Snapshot {
  const snapshot = value as Partial<Snapshot> | null;
  if (!snapshot || typeof snapshot.revision !== "number" || !Number.isSafeInteger(snapshot.revision) ||
    snapshot.revision < 0 || !isPersonalWorkspace(snapshot.state)) throw new WorkspaceSyncError("invalid-response");
  return { revision: snapshot.revision, state: snapshot.state };
}

export class WorkspaceSync implements WorkspaceTransactions {
  private readonly controller = new AbortController();
  private status: SyncStatus = "local";
  private confirmed = false;
  private activeRun?: Promise<void>;
  private runAgain = false;
  private publishedFingerprint = "";

  constructor(readonly transport: WorkspaceSyncTransport, private readonly journal: WorkspaceJournalStore,
    private readonly publish: (view: SyncView, state?: PersonalWorkspace) => void,
    private readonly canConnect: () => boolean) {}

  get active() { return !this.controller.signal.aborted; }
  get verified() { return this.active && this.confirmed; }
  get signal() { return this.controller.signal; }

  stop() { this.controller.abort(); }

  async confirm() {
    if (!this.active) return;
    this.setStatus("syncing");
    try {
      return await this.transport.start(this.controller.signal);
    } catch (error) {
      this.setStatus(this.errorStatus(error));
    }
  }

  async signOut() {
    await this.transport.signOut(AbortSignal.timeout(2500));
    this.confirmed = false;
  }

  async updateWorkspace<T>(change: (state: PersonalWorkspace) => T) {
    const result = await this.journal.transact((record) => {
      if (!this.active) throw new WorkspaceSyncError("inactive");
      const before = structuredClone(record.state);
      const value = change(record.state);
      const patch = patchWorkspace(before, record.state);
      if (hasChanges(patch)) record.pending.push({ id: crypto.randomUUID(), patch });
      return { state: record.state, value, pending: hasChanges(patch) };
    });
    if (result.pending) void this.sync();
    return result;
  }

  async resolve(chatId: string, choice: "device" | "synced") {
    const record = await this.journal.transact((record) => {
      if (!this.active) throw new WorkspaceSyncError("inactive");
      const conflict = record.conflicts.find((conflict) => conflict.chatId === chatId);
      if (!conflict) return record;
      const selected = choice === "device" ? conflict.device : conflict.synced;
      record.conflicts = record.conflicts.filter((item) => item.chatId !== chatId);
      record.state.assignments[chatId] = selected;
      record.pending.push({
        id: crypto.randomUUID(), resolved: chatId,
        patch: {
          folders: [], removed: [], imported: [],
          assignments: [{ chatId, before: conflict.synced, after: selected }],
        },
      });
      return record;
    });
    this.publishRecord(record, true);
    return this.sync();
  }

  async discover(result?: string) {
    if (result === "account-mismatch") return this.updateStatusFromJournal("mismatch", true);
    if (result === "confirmation-failed" || result === "cancelled") {
      return this.updateStatusFromJournal(result === "cancelled" ? "local" : "error", true);
    }
    await this.sync();
  }

  async refreshLocal() {
    if (!this.active) return;
    const record = await this.journal.transact((record) => record);
    this.publishRecord(record, true);
  }

  sync() {
    if (this.activeRun) {
      this.runAgain = true;
      return this.activeRun;
    }
    this.activeRun = this.reconcile().catch((error) => {
      this.setStatus(this.errorStatus(error));
    }).finally(() => {
      this.activeRun = undefined;
      if (this.runAgain && this.active) {
        this.runAgain = false;
        void this.sync();
      }
    });
    return this.activeRun;
  }

  private async reconcile() {
    if (!this.active) return;
    const signal = this.controller.signal;
    if (!this.canConnect()) {
      await this.updateStatusFromJournal("waiting");
      return;
    }
    try {
      await this.transport.session(signal);
    } catch (error) {
      if (!this.active) return;
      this.confirmed = false;
      const code = error instanceof WorkspaceSyncError ? error.code : "";
      const record = await this.journal.transact((record) => record);
      this.setStatus(code === "confirmation-required" ? (record.enabled ? "confirm" : "local") :
        code === "account-mismatch" ? "mismatch" : code === "unavailable" && !record.enabled ? "local" : "error");
      this.publishRecord(record, true);
      return;
    }
    if (!this.active) return;
    this.confirmed = true;
    const initialPatch = await this.journal.transact((record) => {
      if (!this.active) throw new WorkspaceSyncError("inactive");
      record.enabled = true;
      if (record.base.revision !== 0 || record.pending.length > 0) return undefined;
      const patch = patchWorkspace(emptyPersonalWorkspace(), record.state);
      return hasChanges(patch) ? patch : undefined;
    });
    if (initialPatch) {
      const importId = await stableImportId(this.transport.account, initialPatch);
      await this.journal.transact((record) => {
        if (!this.active) throw new WorkspaceSyncError("inactive");
        if (record.base.revision !== 0 || record.pending.length > 0) return;
        const patch = patchWorkspace(emptyPersonalWorkspace(), record.state);
        if (hasChanges(patch)) record.pending.push({ id: importId, patch });
      });
    }
    let snapshot = await this.transport.snapshot(signal);
    for (let index = 0; index < 32 && this.active; index += 1) {
      const { operation, record } = await this.journal.transact((record) => {
        if (!this.active) throw new WorkspaceSyncError("inactive");
        if (snapshot.revision > record.base.revision) record.base = snapshot;
        const operation = record.pending[0];
        if (!operation) {
          refreshJournal(record);
          return { record };
        }
        if (!operation.attempt) {
          const { state, conflicts } = applyPatch(record.base.state, operation.patch, operation.resolved);
          operation.attempt = { revision: record.base.revision, state, conflicts };
        }
        return { operation, record };
      });
      if (!operation?.attempt) {
        this.setStatus("synced");
        this.publishRecord(record, true);
        return;
      }
      this.setStatus("syncing");
      const attempt = operation.attempt;
      const receipt = await this.transport.push(operation.id, { revision: attempt.revision, state: attempt.state }, signal);
      snapshot = { revision: receipt.revision, state: receipt.state };
      const updated = await this.journal.transact((record) => {
        if (!this.active) throw new WorkspaceSyncError("inactive");
        if (snapshot.revision > record.base.revision) record.base = snapshot;
        const current = record.pending[0];
        if (current?.id !== operation.id || current.attempt?.revision !== attempt.revision) return record;
        if (receipt.accepted === null) {
          current.attempt = undefined;
        } else {
          record.pending.shift();
          const added = new Set(attempt.conflicts.map(({ chatId }) => chatId));
          record.conflicts = [...record.conflicts.filter(({ chatId }) => !added.has(chatId)), ...attempt.conflicts];
        }
        refreshJournal(record);
        return record;
      });
      this.publishRecord(updated, true);
    }
    if (this.active) this.setStatus("waiting");
  }

  private async updateStatusFromJournal(whenEnabled: SyncStatus, force = false) {
    const record = await this.journal.transact((record) => record);
    this.setStatus(force || record.enabled ? whenEnabled : "local");
    this.publishRecord(record, true);
  }

  private errorStatus(error: unknown): SyncStatus {
    if (error instanceof WorkspaceSyncError && error.code === "account-mismatch") return "mismatch";
    if (error instanceof WorkspaceSyncError && error.code === "confirmation-required") return "confirm";
    return this.canConnect() ? "error" : "waiting";
  }

  private setStatus(status: SyncStatus) {
    if (!this.active) return;
    this.status = status;
    if (status === "mismatch" || status === "confirm") this.confirmed = false;
    this.publish({ status, conflicts: this.conflicts });
  }

  private conflicts: readonly SyncConflict[] = [];

  private publishRecord(record: WorkspaceJournal, includeState = false) {
    if (!this.active) return;
    const fingerprint = includeState ? JSON.stringify(record.state) : "";
    const state = fingerprint && fingerprint !== this.publishedFingerprint ? record.state : undefined;
    if (fingerprint) this.publishedFingerprint = fingerprint;
    this.conflicts = record.conflicts;
    this.publish({ status: this.status, conflicts: this.conflicts }, state);
  }
}
