import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { moveWorkspaceChat, readPersonalChats, workspaceFor, workspaceStorageKey } from "../src/workspaces";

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
