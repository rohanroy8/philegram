import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Chat } from "../src/inbox";
import { chatDestination, hydratePersonalChats, moveWorkspaceChat, personalChatIds, personalWorkspaceKey,
  PersonalWorkspaceRepository, readPersonalChats, workspaceFor, workspaceStorageKey } from "../src/workspaces";

function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

describe("workspace assignments", () => {
  it("defaults to Chat and persists reversible moves by account", () => {
    const store = storage();
    assert.equal(workspaceFor(readPersonalChats(store, "21"), "-101"), "Chat");
    assert.equal(workspaceFor(moveWorkspaceChat(store, "21", "-101", "Personal"), "-101"), "Personal");
    assert.equal(workspaceFor(readPersonalChats(store, "21"), "-101"), "Personal");
    assert.equal(workspaceFor(readPersonalChats(store, "22"), "-101"), "Chat");
    moveWorkspaceChat(store, "22", "-101", "Personal");
    moveWorkspaceChat(store, "21", "-101", "Chat");
    assert.equal(workspaceFor(readPersonalChats(store, "21"), "-101"), "Chat");
    assert.equal(workspaceFor(readPersonalChats(store, "22"), "-101"), "Personal");
  });

  it("keeps other assignments when updating and rejects unusable IDs", () => {
    const store = storage();
    moveWorkspaceChat(store, "21", "15", "Personal");
    moveWorkspaceChat(store, "21", "-101", "Personal");
    moveWorkspaceChat(store, "21", "15", "Personal");
    assert.throws(() => moveWorkspaceChat(store, "21", "0", "Personal"), /Invalid chat ID/);
    assert.deepEqual([...readPersonalChats(store, "21")], ["15", "-101"]);
  });

  it("rejects corrupt and unavailable storage without overwriting assignments", () => {
    const store = storage();
    const key = workspaceStorageKey("21");
    store.setItem(key, '["15", null]');
    assert.throws(() => readPersonalChats(store, "21"), /Invalid workspace assignments/);
    assert.throws(() => moveWorkspaceChat(store, "21", "15", "Chat"), /Invalid workspace assignments/);
    assert.equal(store.getItem(key), '["15", null]');
    assert.throws(() => readPersonalChats({ ...store, getItem() { throw new Error("Blocked"); } }, "21"), /Blocked/);
  });

  it("leaves committed and visible membership intact when a move fails to save", () => {
    const store = storage();
    const visible = moveWorkspaceChat(store, "21", "15", "Personal");
    const readOnly = { ...store, setItem() { throw new Error("Quota exceeded"); } };
    assert.throws(() => moveWorkspaceChat(readOnly, "21", "15", "Chat"), /Quota exceeded/);
    assert.equal(workspaceFor(visible, "15"), "Personal");
    assert.equal(workspaceFor(readPersonalChats(store, "21"), "15"), "Personal");
  });
});

describe("Personal folders", () => {
  it("creates a destination and keeps the original Telegram summaries and membership", async () => {
    const data = storage();
    const telegramFolders = [{ id: "1", name: "Work" }];
    const row: Chat = { id: "-101", title: "Project", kind: "Group", unread: 1,
      writable: true, preview: "Latest message", timestamp: 10 };
    let lookups = 0;
    const telegram = {
      async chat(id: string) {
        assert.equal(id, row.id);
        lookups += 1;
        return row;
      },
    };
    const repo = new PersonalWorkspaceRepository(data, "21");
    const { value: folder, state } = await repo.create("  Recipes  ", row.id);
    assert.equal(folder.name, "Recipes");
    assert.equal(folder.kind, "personal");
    assert.deepEqual(chatDestination(state, row.id), { kind: "personal-folder", folderId: folder.id });
    const reloaded = await new PersonalWorkspaceRepository(data, "21").load();
    const ids = personalChatIds(reloaded, folder.id);
    assert.deepEqual(ids, [row.id]);
    assert.deepEqual(await hydratePersonalChats(ids, telegram, () => true), { chats: [row], unavailable: [] });
    assert.equal(lookups, 1);
    assert.deepEqual(telegramFolders, [{ id: "1", name: "Work" }]);
    assert.equal(data.getItem(workspaceStorageKey("21")), null);
    assert.deepEqual((await new PersonalWorkspaceRepository(data, "22").load()).assignments, {});
    await repo.move(row.id, { kind: "chat" });
    assert.deepEqual(chatDestination(await repo.load(), row.id), { kind: "chat" });
    assert.deepEqual(personalChatIds(await repo.load()), []);
  });

  it("imports unknown legacy chats without guessing their folder and remembers bound legacy folders", async () => {
    const data = storage();
    data.setItem(workspaceStorageKey("21"), '["-101","15","-101"]');
    const repo = new PersonalWorkspaceRepository(data, "21");
    const knownFolders = [{ id: "7", name: "Work" }];
    const first = await repo.load(knownFolders);
    assert.deepEqual(first.folders, [{ kind: "personal", id: "personal-legacy-7", name: "Work", legacyTelegramFolderId: "7" }]);
    assert.deepEqual(personalChatIds(first).sort(), ["-101", "15"]);
    assert.deepEqual(personalChatIds(first, first.folders[0].id), []);
    assert.deepEqual(await repo.load(knownFolders), first);
    await repo.remove(first.folders[0].id);
    assert.deepEqual((await repo.load(knownFolders)).folders, []);
    assert.equal(data.getItem(workspaceStorageKey("21")), '["-101","15","-101"]');
  });

  it("keeps duplicate names separate, supports reordering, and returns removed assignments to All Chats", async () => {
    const repo = new PersonalWorkspaceRepository(storage(), "21");
    const [first, second] = await Promise.all([repo.create("Work"), repo.create("Work")]);
    assert.notEqual(first.value.id, second.value.id);
    const chatId = "-101";
    await repo.move(chatId, { kind: "personal-folder", folderId: first.value.id });
    await repo.move(chatId, { kind: "personal-folder", folderId: second.value.id });
    await repo.rename(second.value.id, " Renamed ");
    await repo.reorder(second.value.id, -1);
    const before = await repo.load();
    assert.deepEqual(before.folders.map(({ name }) => name), ["Renamed", "Work"]);
    assert.deepEqual(personalChatIds(before, first.value.id), []);
    assert.deepEqual(personalChatIds(before, second.value.id), [chatId]);
    await repo.remove(second.value.id);
    const after = await repo.load();
    assert.deepEqual(chatDestination(after, chatId), { kind: "personal-all" });
    assert.deepEqual(personalChatIds(after), [chatId]);
    await assert.rejects(repo.move(chatId, { kind: "personal-folder", folderId: second.value.id }), /no longer available/);
    assert.deepEqual(await repo.load(), after);
  });

  it("preserves the old record on quota errors and corrupt Personal state", async () => {
    const data = storage();
    const repo = new PersonalWorkspaceRepository(data, "21");
    const first = await repo.create("Work", "-101");
    const denied = new PersonalWorkspaceRepository({ ...data, setItem() { throw new Error("Quota exceeded"); } }, "21");
    await assert.rejects(denied.create("New folder", "-101"), /Quota exceeded/);
    assert.deepEqual(await repo.load(), first.state);
    data.setItem(personalWorkspaceKey("21"), '{"version":2}');
    await assert.rejects(repo.load(), /Invalid Personal folders/);
    assert.equal(data.getItem(personalWorkspaceKey("21")), '{"version":2}');
  });

  it("retains unavailable chat IDs and discards hydration from an old selection", async () => {
    const data = storage();
    const repo = new PersonalWorkspaceRepository(data, "21");
    await repo.create("Work", "-101");
    const gateway = { async chat(): Promise<Chat> { throw new Error("Offline"); } };
    const selection = personalChatIds(await repo.load());
    assert.deepEqual(await hydratePersonalChats(selection, gateway, () => true), { chats: [], unavailable: ["-101"] });
    assert.deepEqual(personalChatIds(await repo.load()), ["-101"]);
    let isCurrent = true;
    const staleGateway = { async chat(): Promise<Chat> {
      isCurrent = false;
      throw new Error("Offline");
    } };
    assert.deepEqual(await hydratePersonalChats(selection, staleGateway, () => isCurrent), { chats: [], unavailable: [] });
  });
});
