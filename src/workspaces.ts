export const workspaces = ["Chat", "Personal"] as const;
export type Workspace = typeof workspaces[number];

type WorkspaceStorage = Pick<Storage, "getItem" | "setItem">;

export function workspaceStorageKey(accountId: string) {
  return `philegram.workspace.${accountId}`;
}

function isChatId(value: unknown): value is string {
  return typeof value === "string" && /^-?[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));
}

export function readPersonalChats(storage: WorkspaceStorage, accountId: string): ReadonlySet<string> {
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
