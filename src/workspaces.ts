import type { Chat, Folder } from "./inbox";

export const workspaces = ["Chat", "Personal"] as const;
export type Workspace = typeof workspaces[number];

type WorkspaceStorage = Pick<Storage, "getItem" | "setItem">;

export function workspaceStorageKey(accountId: string) {
  return `philegram.workspace.${accountId}`;
}

export function isChatId(value: unknown): value is string {
  return typeof value === "string" && /^-?[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

export function readPersonalChats(storage: Pick<Storage, "getItem">, accountId: string): ReadonlySet<string> {
  const record = storage.getItem(workspaceStorageKey(accountId));
  if (record === null) return new Set();
  const ids: unknown = JSON.parse(record);
  if (!Array.isArray(ids) || !ids.every(isChatId)) throw new Error("Invalid workspace assignments.");
  return new Set(ids);
}

export function workspaceFor(personalChats: ReadonlySet<string>, chatId: string): Workspace {
  return personalChats.has(chatId) ? "Personal" : "Chat";
}

export function moveWorkspaceChat(storage: WorkspaceStorage, accountId: string, chatId: string,
  destination: Workspace): ReadonlySet<string> {
  if (!isChatId(chatId)) throw new Error("Invalid chat ID.");
  const personalChats = new Set(readPersonalChats(storage, accountId));
  if (destination === "Personal") personalChats.add(chatId);
  else personalChats.delete(chatId);
  storage.setItem(workspaceStorageKey(accountId), JSON.stringify([...personalChats]));
  return personalChats;
}

export interface PersonalFolder extends Folder {
  kind: "personal";
  legacyTelegramFolderId?: string;
}

export interface TelegramFolder extends Folder {
  kind: "telegram";
}

export type FolderDestination =
  | { kind: "chat" }
  | { kind: "personal-all" }
  | { kind: "personal-folder"; folderId: string };

export interface PersonalWorkspace {
  version: 1;
  folders: PersonalFolder[];
  assignments: Record<string, FolderDestination>;
  importedLegacyFolderIds: string[];
}

type WorkspaceLock = <T>(key: string, action: () => T) => Promise<T>;

export function personalWorkspaceKey(accountId: string) {
  return `philegram.personal.${accountId}`;
}

function cleanFolderName(value: string) {
  const name = value.trim();
  if (!name || name.length > 80) throw new Error("Enter a folder name between 1 and 80 characters.");
  return name;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isPersonalFolderId(value: unknown): value is string {
  return typeof value === "string" && /^personal-(?:[a-f0-9-]{36}|legacy-[1-9]\d*)$/.test(value);
}

function isPersonalFolder(value: unknown): value is PersonalFolder {
  return isRecord(value) && value.kind === "personal" && typeof value.id === "string" &&
    isPersonalFolderId(value.id) && typeof value.name === "string" && value.name.length <= 80 &&
    Boolean(value.name.trim()) && (value.legacyTelegramFolderId === undefined || isChatId(value.legacyTelegramFolderId));
}

function isDestination(value: unknown, folders: readonly PersonalFolder[]): value is FolderDestination {
  return isRecord(value) && (value.kind === "chat" || value.kind === "personal-all" ||
    (value.kind === "personal-folder" && folders.some(({ id }) => id === value.folderId)));
}

export function emptyPersonalWorkspace(): PersonalWorkspace {
  return { version: 1, folders: [], assignments: {}, importedLegacyFolderIds: [] };
}

export function isPersonalWorkspace(record: unknown): record is PersonalWorkspace {
  if (!isRecord(record) || record.version !== 1 || !Array.isArray(record.folders) ||
    !record.folders.every(isPersonalFolder) || !Array.isArray(record.importedLegacyFolderIds) ||
    !record.importedLegacyFolderIds.every(isChatId) || !isRecord(record.assignments)) return false;
  const folders = new Set(record.folders.map(({ id }) => id));
  return folders.size === record.folders.length && Object.entries(record.assignments).every(([id, value]) =>
    isChatId(id) && isRecord(value) && (value.kind === "chat" || value.kind === "personal-all" ||
      (value.kind === "personal-folder" && typeof value.folderId === "string" && folders.has(value.folderId))));
}

export function readWorkspace(storage: Pick<Storage, "getItem">, accountId: string): PersonalWorkspace {
  const raw = storage.getItem(personalWorkspaceKey(accountId));
  if (raw === null) {
    const assignments: PersonalWorkspace["assignments"] = {};
    for (const id of readPersonalChats(storage, accountId)) assignments[id] = { kind: "personal-all" };
    return { version: 1, folders: [], assignments, importedLegacyFolderIds: [] };
  }
  const record: unknown = JSON.parse(raw);
  if (isPersonalWorkspace(record)) return record;
  throw new Error("Invalid Personal folders.");
}

export function chatDestination(state: PersonalWorkspace, chatId: string): FolderDestination {
  return state.assignments[chatId] ?? { kind: "chat" };
}

export function personalChatIds(state: PersonalWorkspace, folderId?: string) {
  return Object.entries(state.assignments).filter(([, destination]) => folderId
    ? destination.kind === "personal-folder" && destination.folderId === folderId
    : destination.kind !== "chat").map(([id]) => id);
}

export class PersonalWorkspaceRepository {
  constructor(private readonly storage: WorkspaceStorage, readonly accountId: string,
    private readonly lock?: WorkspaceLock,
    private readonly transactions?: WorkspaceTransactions) {}

  private async update<T>(change: (state: PersonalWorkspace) => T) {
    if (this.transactions) return this.transactions.updateWorkspace(change);
    const key = personalWorkspaceKey(this.accountId);
    const operation = () => {
      const state = readWorkspace(this.storage, this.accountId);
      const value = change(state);
      const serialized = JSON.stringify(state);
      if (this.storage.getItem(key) !== serialized) this.storage.setItem(key, serialized);
      return { state, value };
    };
    return this.lock ? this.lock(key, operation) : operation();
  }

  async load(legacyFolders: readonly Folder[] = []) {
    const { state } = await this.update((state) => {
      for (const legacy of legacyFolders) {
        if (!/^[1-9]\d*$/.test(legacy.id) || state.importedLegacyFolderIds.includes(legacy.id)) continue;
        state.folders.push({
          id: `personal-legacy-${legacy.id}`, name: legacy.name.trim() || "Saved folder",
          kind: "personal", legacyTelegramFolderId: legacy.id,
        });
        state.importedLegacyFolderIds.push(legacy.id);
      }
    });
    return state;
  }

  create(name: string, chatId?: string) {
    return this.update((state) => {
      const folder: PersonalFolder = { id: `personal-${crypto.randomUUID()}`, name: cleanFolderName(name), kind: "personal" };
      if (chatId !== undefined) {
        if (!isChatId(chatId)) throw new Error("Invalid chat ID.");
        state.assignments[chatId] = { kind: "personal-folder", folderId: folder.id };
      }
      state.folders.push(folder);
      return folder;
    });
  }

  move(chatId: string, destination: FolderDestination) {
    return this.update((state) => {
      if (!isChatId(chatId)) throw new Error("Invalid chat ID.");
      if (!isDestination(destination, state.folders)) throw new Error("This folder is no longer available.");
      state.assignments[chatId] = destination;
    });
  }

  rename(id: string, name: string) {
    return this.update((state) => {
      const folder = state.folders.find((item) => item.id === id);
      if (!folder) throw new Error("This folder is no longer available.");
      folder.name = cleanFolderName(name);
    });
  }

  reorder(id: string, direction: -1 | 1) {
    return this.update((state) => {
      const from = state.folders.findIndex((folder) => folder.id === id);
      if (from === -1) throw new Error("This folder is no longer available.");
      const to = from + direction;
      if (to < 0 || to >= state.folders.length) return;
      [state.folders[from], state.folders[to]] = [state.folders[to], state.folders[from]];
    });
  }

  remove(id: string) {
    return this.update((state) => {
      state.folders = state.folders.filter((folder) => folder.id !== id);
      for (const chatId of personalChatIds(state, id)) state.assignments[chatId] = { kind: "personal-all" };
    });
  }
}

export interface WorkspaceTransactions {
  updateWorkspace<T>(change: (state: PersonalWorkspace) => T): Promise<{ state: PersonalWorkspace; value: T }>;
}

export async function hydratePersonalChats(ids: readonly string[], client: { chat(id: string): Promise<Chat> },
  isCurrent: () => boolean) {
  const chats: Chat[] = [];
  const unavailable: string[] = [];
  for (let offset = 0; offset < ids.length && isCurrent(); offset += 5) {
    const batch = ids.slice(offset, offset + 5);
    const results = await Promise.allSettled(batch.map((id) => client.chat(id)));
    if (!isCurrent()) break;
    results.forEach((result, i) => {
      if (result.status === "fulfilled" && result.value.id === batch[i]) chats.push(result.value);
      else unavailable.push(batch[i]);
    });
  }
  return { chats, unavailable };
}
