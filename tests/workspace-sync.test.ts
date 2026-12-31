import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { handleSyncRequest } from "../functions/api/sync/[[route]]";
import type { SyncEnv } from "../server/sync-auth";
import { PersonalWorkspaceRepository, emptyPersonalWorkspace } from "../src/workspaces";
import type { FolderDestination, PersonalWorkspace } from "../src/workspaces";
import { createWorkspaceJournal, WorkspaceSync, WorkspaceSyncError, WorkspaceSyncTransport } from "../src/workspace-sync";
import type { SyncView, WorkspaceJournal, WorkspaceJournalStore } from "../src/workspace-sync";
import { localD1 } from "./fixtures/local-d1";

const origin = "https://preview.philegram.example";
const storage = { getItem: () => null, setItem: () => {} };

class TestJournal implements WorkspaceJournalStore {
  constructor(public record = createWorkspaceJournal(emptyPersonalWorkspace())) {}

  async transact<T>(change: (record: WorkspaceJournal) => T): Promise<T> {
    const candidate = structuredClone(this.record);
    const result = change(candidate);
    this.record = structuredClone(candidate);
    return result;
  }
}

function testFolder(name: string) {
  return { id: `personal-${crypto.randomUUID()}`, name, kind: "personal" } as const;
}

function testWorkspace(folder = testFolder("Reading"), assignments: Record<string, FolderDestination> = {}): PersonalWorkspace {
  return { ...emptyPersonalWorkspace(), folders: [folder], assignments };
}

function errorCode(code: string) {
  return (error: unknown) => error instanceof WorkspaceSyncError && error.code === code;
}

describe("Personal workspace sync with local D1", () => {
  let fixture: Awaited<ReturnType<typeof localD1>>;
  let env: SyncEnv;

  before(async () => {
    fixture = await localD1(["migrations/0001_sync.sql", "migrations/0002_folder_sync.sql"]);
    env = { SYNC_DB: fixture.db, SYNC_ORIGIN: origin,
      TELEGRAM_LOGIN_CLIENT_ID: "preview-only", TELEGRAM_LOGIN_CLIENT_SECRET: "preview-only" };
  });

  after(async () => {
    await fixture?.dispose();
  });

  async function session(accountId: string) {
    const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    await fixture.db.prepare("INSERT INTO sync_auth_sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)")
      .bind(Buffer.from(digest).toString("hex"), accountId, Date.now() + 60_000).run();
    return `__Host-philegram-sync=${token}`;
  }

  function client(accountId: string, initialCookie: string) {
    let cookie = initialCookie;
    let dropWriteResponse = false;
    const fetcher: typeof fetch = async (input, options) => {
      const url = new URL(String(input), origin);
      const headers = new Headers(options?.headers);
      headers.set("Cookie", cookie);
      if (options?.method === "POST") headers.set("Origin", origin);
      const result = await handleSyncRequest(new Request(url, { ...options, headers }), env);
      assert.equal(result.headers.get("cache-control"), "no-store");
      if (dropWriteResponse && url.pathname === "/api/sync/workspace" && options?.method === "POST") {
        dropWriteResponse = false;
        assert.equal(result.status, 200);
        throw new TypeError("The network response was lost after commit.");
      }
      return result;
    };
    return {
      transport: new WorkspaceSyncTransport(accountId, fetcher),
      replaceCookie(value: string) { cookie = value; },
      loseNextWrite() { dropWriteResponse = true; },
    };
  }

  function device(transport: WorkspaceSyncTransport, journal = new TestJournal()) {
    let online = true;
    let view: SyncView = { status: "local", conflicts: [] };
    const sync = new WorkspaceSync(transport, journal, (published) => { view = published; }, () => online);
    const repository = new PersonalWorkspaceRepository(storage, transport.account, undefined, sync);
    return { journal, repository, sync, get view() { return view; }, goOffline: () => { online = false; } };
  }

  it("round-trips a named folder between two devices and isolates an unrelated account", async () => {
    const first = device(client("1001", await session("1001")).transport);
    const second = device(client("1001", await session("1001")).transport);
    const unrelated = device(client("1002", await session("1002")).transport);
    await first.sync.discover();
    const { value } = await first.repository.create("Reading", "11");
    await first.sync.sync();
    await second.sync.discover();
    await unrelated.sync.discover();
    assert.deepEqual(second.journal.record.state.folders, [value]);
    assert.deepEqual(second.journal.record.state.assignments["11"], { kind: "personal-folder", folderId: value.id });
    assert.equal(second.view.status, "synced");
    assert.deepEqual(unrelated.journal.record.state, emptyPersonalWorkspace());
  });

  it("rejects stale tabs after a shared cookie changes, including index and sign-out operations", async () => {
    const first = await session("1011");
    const second = await session("1012");
    const stale = client("1011", first);
    await stale.transport.session();
    stale.replaceCookie(second);
    const folder = testFolder("Stale");
    const operation = crypto.randomUUID();
    for (const request of [
      () => stale.transport.session(),
      () => stale.transport.snapshot(),
      () => stale.transport.push(operation, { revision: 0, state: testWorkspace(folder) }),
      () => stale.transport.reserve(folder.id, operation, null),
      () => stale.transport.complete(folder.id, operation, "-10011"),
      () => stale.transport.index(folder.id),
      () => stale.transport.signOut(),
    ]) await assert.rejects(request, errorCode("account-mismatch"));
    const independent = client("1012", second).transport;
    await independent.session();
    assert.equal((await independent.snapshot()).revision, 0);
    assert.equal((await client("1011", first).transport.snapshot()).revision, 0);
  });

  it("merges populated pre-sync profiles, retains competing explicit Chat, and resolves only the chosen destination", async () => {
    const read = testFolder("Reading");
    const learn = testFolder("Reading");
    const firstJournal = new TestJournal(createWorkspaceJournal(testWorkspace(read, {
      "-101": { kind: "personal-folder", folderId: read.id },
      "-102": { kind: "personal-all" },
    })));
    const secondJournal = new TestJournal(createWorkspaceJournal(testWorkspace(learn, {
      "-101": { kind: "chat" },
      "-103": { kind: "personal-folder", folderId: learn.id },
    })));
    const first = device(client("1021", await session("1021")).transport, firstJournal);
    const second = device(client("1021", await session("1021")).transport, secondJournal);
    await first.sync.sync();
    await second.sync.sync();
    assert.equal(secondJournal.record.pending.length, 0);
    assert.deepEqual(second.view.conflicts, [{
      chatId: "-101", device: { kind: "chat" }, synced: { kind: "personal-folder", folderId: read.id },
    }]);
    assert.equal(secondJournal.record.state.folders.length, 2);
    assert.equal(secondJournal.record.state.assignments["-102"]?.kind, "personal-all");
    assert.deepEqual(secondJournal.record.state.assignments["-103"], { kind: "personal-folder", folderId: learn.id });
    const reloaded = device(second.sync.transport, new TestJournal(structuredClone(secondJournal.record)));
    await reloaded.sync.sync();
    assert.equal(reloaded.view.conflicts.length, 1);
    await reloaded.sync.resolve("-101", "device");
    await first.sync.sync();
    assert.equal(reloaded.view.conflicts.length, 0);
    assert.equal(first.journal.record.state.assignments["-101"].kind, "chat");
    assert.equal(first.journal.record.state.assignments["-102"].kind, "personal-all");
  });

  it("imports pre-existing local snapshots with empty outboxes using stable idempotent IDs", async () => {
    const read = testFolder("Reading");
    const notes = testFolder("Notes");
    const seeded = (state: PersonalWorkspace) => new TestJournal({
      base: { revision: 0, state: emptyPersonalWorkspace() },
      state,
      pending: [],
      conflicts: [],
      enabled: false,
    });
    const firstJournal = seeded(testWorkspace(read, {
      "-201": { kind: "personal-folder", folderId: read.id },
      "-202": { kind: "personal-all" },
    }));
    const secondJournal = seeded(testWorkspace(notes, {
      "-201": { kind: "chat" },
      "-203": { kind: "personal-folder", folderId: notes.id },
    }));
    const firstConnection = client("1081", await session("1081"));
    const first = device(firstConnection.transport, firstJournal);
    const second = device(client("1081", await session("1081")).transport, secondJournal);

    firstConnection.loseNextWrite();
    await first.sync.sync();
    assert.equal(first.view.status, "error");
    assert.equal(firstJournal.record.pending.length, 1);
    const importId = firstJournal.record.pending[0]!.id;
    await first.sync.sync();
    assert.equal(firstJournal.record.pending.length, 0);
    assert.equal((await firstConnection.transport.snapshot()).revision, 1);

    await second.sync.sync();
    assert.equal(secondJournal.record.pending.length, 0);
    assert.deepEqual(second.view.conflicts, [{
      chatId: "-201", device: { kind: "chat" }, synced: { kind: "personal-folder", folderId: read.id },
    }]);
    assert.equal(secondJournal.record.state.folders.length, 2);
    assert.equal(secondJournal.record.state.assignments["-202"]?.kind, "personal-all");
    assert.deepEqual(secondJournal.record.state.assignments["-203"], { kind: "personal-folder", folderId: notes.id });
    assert.match(importId, /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/);

    // Re-seeding the identical empty-outbox snapshot produces the same stable import ID and stays idempotent.
    const repeat = device(firstConnection.transport, seeded(testWorkspace(read, {
      "-201": { kind: "personal-folder", folderId: read.id },
      "-202": { kind: "personal-all" },
    })));
    await repeat.sync.sync();
    assert.equal((await firstConnection.transport.snapshot()).revision, 2);
    assert.equal(repeat.view.conflicts.length, 0);
  });

  it("preserves offline edits across reload and acknowledges a lost write response exactly once", async () => {
    const connection = client("1031", await session("1031"));
    const original = device(connection.transport);
    await original.sync.sync();
    original.goOffline();
    const { value } = await original.repository.create("Offline");
    await original.sync.sync();
    assert.equal(original.view.status, "waiting");
    assert.equal(original.journal.record.pending.length, 1);
    original.sync.stop();
    const reloaded = device(connection.transport, new TestJournal(structuredClone(original.journal.record)));
    connection.loseNextWrite();
    await reloaded.sync.sync();
    assert.equal(reloaded.view.status, "error");
    assert.equal(reloaded.journal.record.pending.length, 1);
    assert.equal((await connection.transport.snapshot()).revision, 1);
    await reloaded.sync.sync();
    assert.equal(reloaded.journal.record.pending.length, 0);
    assert.deepEqual(reloaded.journal.record.state.folders, [value]);
    assert.equal((await connection.transport.snapshot()).revision, 1);
  });

  it("does not acknowledge rejected revisions and accepts retries without overwriting the current snapshot", async () => {
    const transport = client("1041", await session("1041")).transport;
    const operation = crypto.randomUUID();
    const first = await transport.push(operation, { revision: 0, state: testWorkspace() });
    assert.equal(first.accepted, 1);
    const stale = crypto.randomUUID();
    const rejected = await transport.push(stale, { revision: 0, state: emptyPersonalWorkspace() });
    assert.equal(rejected.accepted, null);
    assert.deepEqual(rejected.state, first.state);
    const replay = await transport.push(operation, { revision: 1, state: emptyPersonalWorkspace() });
    assert.equal(replay.accepted, 1);
    assert.equal(replay.revision, 1);
    const retry = await transport.push(stale, { revision: 1, state: emptyPersonalWorkspace() });
    assert.equal(retry.accepted, 2);
    assert.deepEqual(retry.state, emptyPersonalWorkspace());
  });

  it("serializes simultaneous retries of a single operation and keeps unsent edits after session expiry", async () => {
    const cookie = await session("1061");
    const connection = client("1061", cookie);
    const transport = connection.transport;
    const operation = crypto.randomUUID();
    const initial = testWorkspace();
    const results = await Promise.all([
      transport.push(operation, { revision: 0, state: initial }),
      transport.push(operation, { revision: 0, state: initial }),
    ]);
    assert.deepEqual(results.map((result) => result.accepted), [1, 1]);
    assert.equal((await transport.snapshot()).revision, 1);

    const profile = device(transport);
    await profile.sync.sync();
    await fixture.db.prepare("UPDATE sync_auth_sessions SET expires_at = 0 WHERE account_id = ?").bind("1061").run();
    await profile.repository.create("Keep after expiry");
    await profile.sync.sync();
    assert.equal(profile.view.status, "confirm");
    assert.equal(profile.journal.record.pending.length, 1);
    connection.replaceCookie(await session("1061"));
    await profile.sync.sync();
    assert.equal(profile.journal.record.pending.length, 0);
    const snapshot = await transport.snapshot();
    assert.ok(snapshot.state.folders.some(({ name }) => name === "Keep after expiry"));
    assert.equal(snapshot.revision, 2);
  });

  it("keeps a chat reachable when another device removes its offline move destination", async () => {
    const first = device(client("1071", await session("1071")).transport);
    const second = device(client("1071", await session("1071")).transport);
    const { value } = await first.repository.create("Soon removed");
    await first.sync.sync();
    await second.sync.sync();
    second.goOffline();
    await second.repository.move("104", { kind: "personal-folder", folderId: value.id });
    await second.sync.sync();
    await first.repository.remove(value.id);
    await first.sync.sync();

    const reloaded = device(second.sync.transport, new TestJournal(structuredClone(second.journal.record)));
    await reloaded.sync.sync();
    const snapshot = await first.sync.transport.snapshot();
    assert.deepEqual(snapshot.state.folders, []);
    assert.deepEqual(snapshot.state.assignments["104"], { kind: "personal-all" });
    assert.equal(reloaded.view.conflicts.length, 0);
  });

  it("allows only one live index reservation and requires recovery after an expired claim", async () => {
    const first = client("1051", await session("1051")).transport;
    const second = client("1051", await session("1051")).transport;
    const folder = testFolder("Archive");
    await first.push(crypto.randomUUID(), { revision: 0, state: testWorkspace(folder) });
    const firstId = crypto.randomUUID();
    const secondId = crypto.randomUUID();
    assert.deepEqual(await first.reserve(folder.id, firstId, null), { kind: "reserved", recoverOnly: false });
    assert.deepEqual(await second.reserve(folder.id, secondId, null), { kind: "busy" });
    await fixture.db.prepare("UPDATE sync_folder_indexes SET expires_at = 0 WHERE account_id = ? AND folder_id = ?")
      .bind("1051", folder.id).run();
    assert.deepEqual(await second.reserve(folder.id, secondId, null), { kind: "reserved", recoverOnly: true });
    await assert.rejects(() => first.complete(folder.id, firstId, "-10011"), errorCode("index-reservation-changed"));
    await second.complete(folder.id, secondId, "-10011");
    assert.equal(await first.index(folder.id), "-10011");
    assert.deepEqual(await first.reserve(folder.id, firstId, null), { kind: "existing", channel: "-10011" });
  });
});
