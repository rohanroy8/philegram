import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import type { Chat, Message, MessageLink } from "../src/inbox";
import { FolderIndex, originalTarget, originalUrl } from "../src/folder-index";
import type { Telegram } from "../src/telegram";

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
  let pinned: Message | undefined;
  const messages = new Map<string, Message>();
  const sent: Array<{ channel: string; text: string; links: MessageLink[] }> = [];
  const edited: Array<{ channel: string; id: string; text: string; links: MessageLink[] }> = [];

  const client = {
    async indexChannelNamed() { return undefined; },
    async indexChannel() { return "-100999"; },
    async ensurePrivateIndexChannel() {},
    async pinnedMessage() { return pinned; },
    async message(_channel: string, id: string) {
      const found = messages.get(id);
      if (!found) throw { code: 404, message: "Not found" };
      return found;
    },
    async history() {
      return [...messages.values()];
    },
    async sendIndexText(channel: string, text: string, links: MessageLink[]) {
      const msg: Message = { id: String(++nextId), text, links, timestamp: Date.now(), outgoing: true };
      messages.set(msg.id, msg);
      sent.push({ channel, text, links });
      return msg;
    },
    async editIndexText(channel: string, id: string, text: string, links: MessageLink[]) {
      const msg: Message = { id, text, links, timestamp: Date.now(), outgoing: true };
      messages.set(id, msg);
      if (pinned?.id === id) pinned = msg;
      edited.push({ channel, id, text, links });
    },
    async pinIndex(_channel: string, id: string) {
      pinned = messages.get(id);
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
    getPinned: () => pinned,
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

  it("sets up a folder index channel and persists its mapping", async () => {
    const fake = createFakeTelegram();
    const index = new FolderIndex(fake.client, "user1", () => {});
    assert.equal(index.channel("7"), undefined);

    const channel = await index.setup({ id: "7", name: "Work" });
    assert.equal(channel, "-100999");
    assert.equal(index.channel("7"), "-100999");
    assert.equal(fake.getPinned()?.text, "Philegram index");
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
    assert.match(pinned.text, /Item 13/);
    assert.ok(fake.sent.some((m) => m.text.startsWith("Philegram index · Section")));
  });
});
