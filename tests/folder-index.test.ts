import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import type { Chat, Message, MessageLink } from "../src/inbox";
import { FolderIndex, originalTarget, originalUrl } from "../src/folder-index";
import { Telegram } from "../src/telegram";
import { PersonalWorkspaceRepository } from "../src/workspaces";

class MemoryStorage {
  private map = new Map<string, string>();
  failAll = false;

  getItem(key: string): string | null {
    if (this.failAll) throw new Error("Storage unavailable");
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string): void {
    if (this.failAll) throw new Error("Quota exceeded");
    this.map.set(key, String(value));
  }
  removeItem(key: string): void {
    if (this.failAll) throw new Error("Storage unavailable");
    this.map.delete(key);
  }
  clear(): void {
    this.map.clear();
  }
  keys(): string[] {
    if (this.failAll) throw new Error("Storage unavailable");
    return [...this.map.keys()];
  }
}

function installGlobals(storage: MemoryStorage) {
  const proxy = new Proxy(storage, {
    ownKeys(target) {
      return target.keys();
    },
    getOwnPropertyDescriptor(target, prop) {
      if (typeof prop === "string" && !target.failAll && target.getItem(prop) !== null) {
        return { enumerable: true, configurable: true, value: target.getItem(prop) };
      }
      return Reflect.getOwnPropertyDescriptor(target, prop);
    },
  });
  Object.defineProperty(globalThis, "localStorage", { value: proxy, configurable: true, writable: true });
  Object.defineProperty(globalThis, "window", {
    value: { location: { href: "https://philegram.test/app" } },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "navigator", {
    value: {},
    configurable: true,
    writable: true,
  });
}

function createFakeTelegram() {
  let nextId = 100;
  const pinned = new Map<string, Message>();
  const messages = new Map<string, Map<string, Message>>();
  const found = new Map<string, string>();
  const unavailable = new Set<string>();
  const created: string[] = [];
  function historyFor(channel: string) {
    if (!messages.has(channel)) messages.set(channel, new Map());
    return messages.get(channel)!;
  }
  const sent: Array<{ channel: string; text: string; links: MessageLink[] }> = [];
  const edited: Array<{ channel: string; id: string; text: string; links: MessageLink[] }> = [];

  const client = {
    async indexChannelNamed(_title: string, matches: (description: string) => boolean) {
      const results = [...found].filter(([, description]) => matches(description));
      if (results.length > 1) throw new Error("More than one index matches this folder.");
      return results[0]?.[0];
    },
    async indexChannel(_title: string, description: string) {
      const channel = String(-100999 - created.length);
      found.set(channel, description);
      created.push(channel);
      return channel;
    },
    async ensurePrivateIndexChannel(id: string, matches?: (description: string) => boolean) {
      if (unavailable.has(id)) throw new Error("Channel unavailable");
      if (matches && !matches(found.get(id) ?? "")) throw new Error("Wrong folder");
    },
    async pinnedMessage(channel: string) { return pinned.get(channel); },
    async message(channel: string, id: string) {
      const message = historyFor(channel).get(id);
      if (!message) throw { code: 404, message: "Not found" };
      return message;
    },
    async history(channel: string) {
      return [...historyFor(channel).values()];
    },
    async sendIndexText(channel: string, text: string, links: MessageLink[]) {
      const msg: Message = { id: String(++nextId), text, links, timestamp: Date.now(), outgoing: true };
      historyFor(channel).set(msg.id, msg);
      sent.push({ channel, text, links });
      return msg;
    },
    async editIndexText(channel: string, id: string, text: string, links: MessageLink[]) {
      const msg: Message = { id, text, links, timestamp: Date.now(), outgoing: true };
      historyFor(channel).set(id, msg);
      if (pinned.get(channel)?.id === id) pinned.set(channel, msg);
      edited.push({ channel, id, text, links });
    },
    async pinIndex(channel: string, id: string) {
      pinned.set(channel, historyFor(channel).get(id)!);
    },
    async textLimit() { return 4096; },
    async messageLink(chatId: string, messageId: string) {
      return `https://t.me/c/${chatId.replace(/^-100/, "")}/${messageId}`;
    },
  };

  return {
    client: client as unknown as Telegram,
    sent,
    edited,
    found,
    unavailable,
    created,
    getPinned: (channel = "-100999") => pinned.get(channel),
  };
}

const sampleChat: Chat = {
  id: "-100555",
  title: "Design Notes",
  kind: "Channel",
  preview: "",
  timestamp: 1_700_000_000_000,
  unread: 0,
  writable: true,
};

describe("originalTarget & originalUrl", () => {
  let storage: MemoryStorage;
  beforeEach(() => {
    storage = new MemoryStorage();
    installGlobals(storage);
  });

  it("builds and parses valid message hashes", () => {
    const url = originalUrl("-100123456789", "42");
    assert.equal(url, "https://philegram.test/app#message/-100123456789/42");
    assert.deepEqual(originalTarget("#message/-100123456789/42"), {
      chat: "-100123456789",
      message: "42",
    });
  });

  it("rejects malformed or zero-ID hashes", () => {
    assert.equal(originalTarget(""), undefined);
    assert.equal(originalTarget("#other/1/2"), undefined);
    assert.equal(originalTarget("#message/0/42"), undefined);
    assert.equal(originalTarget("#message/10/0"), undefined);
    assert.equal(originalTarget("#message/abc/42"), undefined);
    assert.equal(originalTarget("#message/999999999999999999999/1"), undefined);
  });
});

describe("FolderIndex", () => {
  let storage: MemoryStorage;
  beforeEach(() => {
    storage = new MemoryStorage();
    installGlobals(storage);
  });

  it("keeps a migrated pinned index and captures a delayed send independently of navigation", async () => {
    const fake = createFakeTelegram();
    const folder = { id: "personal-legacy-7", name: "Renamed folder", legacyTelegramFolderId: "7" };
    const legacy = "-100900";
    fake.found.set(legacy, "Philegram index for Telegram folder 7");
    const archive = await fake.client.sendIndexText(legacy, "Philegram index · Section\n\nPrevious post", []);
    const root = await fake.client.sendIndexText(legacy, "Philegram index\nPrevious sections", [
      { offset: 16, length: 17, url: originalUrl(legacy, archive.id) },
    ]);
    await fake.client.pinIndex(legacy, root.id);
    storage.setItem("philegram.index.user1.folder.7", legacy);
    const index = new FolderIndex(fake.client, "user1", () => {});
    assert.equal(await index.lookup(folder), legacy);
    assert.equal(index.folderForChannel(legacy), "7");

    let finish!: (message: Message) => void;
    const delayed = new Promise<Message>((resolve) => { finish = resolve; });
    const confirmed = index.captureSend(folder, legacy, sampleChat);
    const receipt = delayed.then(confirmed);
    const other = await index.setup({ id: "personal-other", name: "Other folder" });
    const message = { id: "42", text: "Delayed receipt", timestamp: 1000, outgoing: true };
    finish(message);
    await receipt;
    confirmed(message);
    await new Promise((resolve) => setTimeout(resolve, 0));

    assert.equal(fake.edited.length, 1);
    assert.equal(fake.edited[0].channel, legacy);
    assert.equal(fake.edited[0].id, root.id);
    assert.ok(fake.getPinned(legacy)?.links?.some((link) => link.url === originalUrl(legacy, archive.id)));
    assert.equal(fake.getPinned(other)?.text, "Philegram index");
  });

  it("does not enqueue a delayed confirmation after its account stops", async () => {
    const fake = createFakeTelegram();
    const outgoingIndex = new FolderIndex(fake.client, "user1", () => {});
    const confirmed = outgoingIndex.captureSend({ id: "7", name: "Work" }, "-100999", sampleChat);
    outgoingIndex.stop();
    const incomingIndex = new FolderIndex(fake.client, "user2", () => {});

    confirmed({ id: "42", text: "Previous account", timestamp: 1000, outgoing: true });
    await incomingIndex.drain();

    assert.equal(storage.keys().length, 0);
    assert.equal(fake.edited.length, 0);
  });

  it("sets up a folder index channel and persists its mapping", async () => {
    const fake = createFakeTelegram();
    const index = new FolderIndex(fake.client, "user1", () => {});
    assert.equal(index.channel("7"), undefined);

    const channel = await index.setup({ id: "7", name: "Work" });
    assert.equal(channel, "-100999");
    assert.equal(index.channel("7"), "-100999");
    assert.equal(fake.getPinned()?.text, "Philegram index");
  });

  it("discovers a compatible pinned index without creating or repinning it", async () => {
    const { client, sent, created, found, getPinned } = createFakeTelegram();
    found.set("-10077", "Philegram index for Telegram folder 7");
    const pinned = await client.sendIndexText("-10077", "Philegram index\n\nExisting post", []);
    await client.pinIndex("-10077", pinned.id);
    const index = new FolderIndex(client, "user1", () => {});
    assert.equal(await index.lookup({ id: "7", name: "Renamed folder" }), "-10077");
    assert.equal(index.channel("7"), "-10077");
    assert.equal(getPinned("-10077")?.id, pinned.id);
    assert.equal(sent.length, 1);
    assert.deepEqual(created, []);
  });

  it("does not create for nonmatching saved indexes or an ambiguous discovery", async () => {
    const { client, found, created } = createFakeTelegram();
    const index = new FolderIndex(client, "user1", () => {});
    const folder = { id: "7", name: "Work" };
    found.set("-10077", "Philegram index for Telegram folder 8");
    storage.setItem("philegram.index.user1.folder.7", "-10077");
    await assert.rejects(index.setup(folder, "retry"), /Wrong folder/);
    storage.removeItem("philegram.index.user1.folder.7");
    found.set("-10077", "Philegram index for Telegram folder 7");
    found.set("-10078", "Philegram index for Telegram folder 7");
    await assert.rejects(index.setup(folder), /More than one/);
    assert.deepEqual(created, []);
  });

  it("serializes concurrent creation when Web Locks are unavailable", async () => {
    const { client, created } = createFakeTelegram();
    const folder = { id: "7", name: "Work" };
    const first = new FolderIndex(client, "user1", () => {});
    const second = new FolderIndex(client, "user1", () => {});
    assert.deepEqual(await Promise.all([first.setup(folder), second.setup(folder)]), ["-100999", "-100999"]);
    assert.deepEqual(created, ["-100999"]);
  });

  it("preserves an original channel's queued updates through a rename and removal", async () => {
    const fake = createFakeTelegram();
    const repository = new PersonalWorkspaceRepository(storage, "user1");
    const first = (await repository.create("Reading")).value;
    const second = (await repository.create("Reading")).value;
    const index = new FolderIndex(fake.client, "user1", () => {});
    const destination = (await index.setup(first))!;
    const other = (await index.setup(second))!;
    assert.notEqual(destination, other);
    assert.notEqual(fake.found.get(destination), fake.found.get(other));
    assert.match(fake.found.get(destination) ?? "", /^Philegram index for Personal folder personal-/);
    assert.match(fake.found.get(other) ?? "", /^Philegram index for Personal folder personal-/);
    fake.unavailable.add(destination);
    const confirmed = index.captureSend(first, destination, sampleChat);
    confirmed({ id: "82", text: "Retain the original destination", timestamp: 1000, outgoing: true });
    await new Promise((resolve) => setTimeout(resolve, 0));

    const renamed = (await repository.rename(first.id, "Different title")).state.folders[0];
    fake.unavailable.delete(destination);
    assert.equal(await index.lookup(renamed), destination);
    await repository.remove(first.id);
    assert.ok(index.channels().has(destination));
    await index.drain();
    assert.equal(fake.edited.length, 1);
    assert.equal(fake.edited[0].channel, destination);
    assert.equal(fake.getPinned(other)?.text, "Philegram index");
  });

  it("finds renamed channels across the Telegram lists and rejects ambiguous or public matches", async () => {
    const members = new Map([[81, false], [82, false]]);
    const marker = "Philegram index for Personal folder personal-stable";
    const descriptions = new Map([[81, marker], [82, "Unrelated channel"]]);
    const loaded = new Set<string>();
    const closed = { "@type": "error", code: 404, message: "No more chats." };
    type Client = ConstructorParameters<typeof Telegram>[0];
    class FakeClient implements InstanceType<Client> {
      constructor(private readonly options: ConstructorParameters<Client>[0]) {
        options.onUpdate({ "@type": "updateAuthorizationState", authorization_state: { "@type": "authorizationStateReady" } });
      }
      async send(query: Parameters<InstanceType<Client>["send"]>[0]) {
        switch (query["@type"]) {
          case "getMe": return { "@type": "user", id: 21, first_name: "Test", last_name: "" };
          case "loadChats": {
            const list = query.chat_list as { "@type": string };
            if (loaded.has(list["@type"])) return closed;
            loaded.add(list["@type"]);
            if (list["@type"] === "chatListArchive") {
              for (const id of descriptions.keys()) this.options.onUpdate({
                "@type": "updateNewChat",
                chat: { "@type": "chat", id: -10000 - id, title: "Unrelated title", unread_count: 0,
                  positions: [{ list, order: "1" }], type: { "@type": "chatTypeSupergroup", is_channel: true, supergroup_id: id } },
              });
            }
            return { "@type": "ok" };
          }
          case "searchChatsOnServer": return { "@type": "chats", chat_ids: [] };
          case "getSupergroup": {
            const id = Number(query.supergroup_id);
            return { "@type": "supergroup", id, status: { "@type": "chatMemberStatusCreator" },
              usernames: { active_usernames: members.get(id) ? ["public"] : [] } };
          }
          case "getSupergroupFullInfo": return { "@type": "supergroupFullInfo", description: descriptions.get(Number(query.supergroup_id)) };
          default: return { "@type": "ok" };
        }
      }
    }
    let ready!: () => void;
    const signedIn = new Promise<void>((resolve) => { ready = resolve; });
    const noop = () => {};
    const client = new Telegram(FakeClient, { apiId: 1, apiHash: "" }, {
      auth: (step) => { if (step === "ready") ready(); },
      account: noop, folders: noop, chats: noop, connection: noop, message: noop, error: noop,
    });
    try {
      await signedIn;
      const matches = (description: string) => description === marker;
      assert.equal(await client.indexChannelNamed("Original title", matches), "-10081");
      assert.deepEqual(loaded, new Set(["chatListMain", "chatListArchive"]));
      descriptions.set(82, marker);
      await assert.rejects(client.indexChannelNamed("Original title", matches), /More than one/);
      descriptions.set(82, "Unrelated channel");
      members.set(81, true);
      await assert.rejects(client.indexChannelNamed("Original title", matches), /Make the index channel private/);
    } finally {
      client.close();
    }
  });

  it("rediscovers a created channel when its original creation response was lost", async () => {
    const { client, created } = createFakeTelegram();
    const folder = { id: "7", name: "Work" };
    const create = client.indexChannel;
    client.indexChannel = async (title, description) => {
      await create(title, description);
      throw new Error("Connection lost");
    };
    const first = new FolderIndex(client, "user1", () => {});
    await assert.rejects(first.setup(folder), /Connection lost/);
    assert.equal(first.channel("7"), undefined);
    const fresh = new FolderIndex(client, "user1", () => {});
    assert.equal(await fresh.setup(folder, "retry"), "-100999");
    assert.deepEqual(created, ["-100999"]);
  });

  it("resumes a partially initialized replacement after reload without rerouting queued work", async () => {
    const { client, unavailable, created, getPinned } = createFakeTelegram();
    const folder = { id: "7", name: "Work" };
    const first = new FolderIndex(client, "user1", () => {});
    const old = (await first.setup(folder))!;
    unavailable.add(old);
    const pendingKey = `philegram.index.user1.pending.${old}.${sampleChat.id}.42`;
    first.enqueue(old, sampleChat, { id: "42", text: "Still queued", timestamp: 1000, outgoing: true }, folder.id);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const pinIndex = client.pinIndex;
    client.pinIndex = async () => { throw new Error("Pin failed"); };
    await assert.rejects(first.setup(folder, { replace: old }), /Pin failed/);
    assert.equal(first.channel(folder.id), old);
    assert.equal(created.length, 2);
    const fresh = new FolderIndex(client, "user1", () => {});
    assert.ok(fresh.channels().has(created[1]));
    client.pinIndex = pinIndex;
    const replacement = (await fresh.setup(folder, "retry"))!;
    assert.equal(replacement, created[1]);
    assert.equal(created.length, 2);
    assert.equal(fresh.channel(folder.id), replacement);
    assert.ok(fresh.channels().has(old));
    await fresh.drain();
    assert.ok(storage.getItem(pendingKey));
    assert.equal(getPinned(replacement)?.text, "Philegram index");
    unavailable.delete(old);
    await fresh.drain();
    assert.equal(storage.getItem(pendingKey), null);
    assert.match(getPinned(old)?.text ?? "", /Still queued/);
  });

  it("skips destination channel messages, protected messages, and stopped indexers", async () => {
    const fake = createFakeTelegram();
    const statuses: Array<[number, string]> = [];
    const index = new FolderIndex(fake.client, "user1", (pending, err) => statuses.push([pending, err]));

    index.enqueue("-100555", sampleChat, { id: "1", text: "self", timestamp: 1000, outgoing: true });
    index.enqueue("-100999", sampleChat, { id: "2", text: "secret", timestamp: 1000, outgoing: true, protected: true });
    index.stop();
    index.enqueue("-100999", sampleChat, { id: "3", text: "after stop", timestamp: 1000, outgoing: true });

    assert.equal(statuses.length, 0);
    assert.equal(fake.edited.length, 0);
  });

  it("drains queued jobs and ignores corrupted localStorage entries", async () => {
    const fake = createFakeTelegram();
    storage.setItem("philegram.index.user1.pending.bad", "{not-valid-json");

    const statuses: Array<[number, string]> = [];
    const index = new FolderIndex(fake.client, "user1", (pending, err) => statuses.push([pending, err]));
    index.enqueue("-100999", sampleChat, {
      id: "42",
      text: "Release checklist ready",
      timestamp: Date.UTC(2026, 0, 5),
      outgoing: true,
    });

    await new Promise((resolve) => setTimeout(resolve, 25));

    assert.equal(storage.getItem("philegram.index.user1.pending.bad"), null);
    assert.equal(fake.edited.length, 1);
    assert.match(fake.edited[0].text, /Design Notes · 2026-01-05/);
    assert.match(fake.edited[0].text, /Release checklist ready/);
    assert.deepEqual(statuses.at(-1), [0, ""]);
  });

  it("continues working in memory when localStorage throws", async () => {
    const fake = createFakeTelegram();
    storage.failAll = true;

    const statuses: Array<[number, string]> = [];
    const index = new FolderIndex(fake.client, "user1", (pending, err) => statuses.push([pending, err]));

    assert.equal(index.channel("7"), undefined);
    index.enqueue("-100999", sampleChat, {
      id: "55",
      text: "Private browsing post",
      timestamp: Date.UTC(2026, 0, 6),
      outgoing: true,
    });

    await new Promise((resolve) => setTimeout(resolve, 25));

    assert.equal(fake.edited.length, 1);
    assert.match(fake.edited[0].text, /Private browsing post/);
    assert.deepEqual(statuses.at(-1), [0, ""]);
  });

  it("rolls over to an archive section after 12 entries", async () => {
    const fake = createFakeTelegram();
    const index = new FolderIndex(fake.client, "user1", () => {});

    for (let i = 1; i <= 13; i++) {
      index.enqueue("-100999", sampleChat, {
        id: String(i),
        text: `Item ${i}`,
        timestamp: Date.UTC(2026, 0, 1) + i * 1000,
        outgoing: true,
      });
      await new Promise((resolve) => setTimeout(resolve, 10));
    }

    const pinned = fake.getPinned();
    assert.ok(pinned);
    assert.match(pinned.text, /^Philegram index\nPrevious sections\n\n/);
    const previous = pinned.links?.find((link) => pinned.text.slice(link.offset, link.offset + link.length) === "Previous sections");
    assert.ok(previous);
    assert.equal(originalTarget(new URL(previous.url).hash)?.chat, "-100999");
    assert.match(pinned.text, /Item 13/);
    assert.ok(fake.sent.some((m) => m.text.startsWith("Philegram index · Section")));
  });
});
