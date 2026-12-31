import type { Chat, Folder, Message, MessageLink } from "./inbox";
import { errorText, type Telegram } from "./telegram";
import type { PersonalFolder } from "./workspaces";

type IndexFolder = Folder & Pick<PersonalFolder, "legacyTelegramFolderId">;

interface IndexJob {
  destination: string;
  folderId?: string;
  chatId: string;
  messageId: string;
  source: string;
  summary: string;
  timestamp: number;
  original: string;
}

interface IndexSetup {
  description: string;
  previous?: string;
  channel?: string;
}

export interface IndexCoordination {
  index(folder: string): Promise<string | null>;
  reserve(folder: string, token: string, previous: string | null): Promise<
    { kind: "reserved"; recoverOnly: boolean } | { kind: "existing"; channel: string | null } | { kind: "busy" }>;
  complete(folder: string, token: string, channel: string): Promise<void>;
}

const indexTitle = "Philegram index";
const pageSize = 12;
const prefix = "philegram.index.";

function readStorage(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

function writeStorage(key: string, value: string): boolean {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}

function removeStorage(key: string) {
  try { localStorage.removeItem(key); } catch { /* Ignore storage errors. */ }
}

function storageKeys(): string[] {
  try { return Object.keys(localStorage); } catch { return []; }
}

export function originalUrl(chat: string, message: string) {
  const url = new URL(window.location.href);
  url.hash = `message/${chat}/${message}`;
  return url.href;
}

export function originalTarget(hash: string) {
  const match = /^#message\/(-?\d+)\/(\d+)$/.exec(hash);
  if (match && match.slice(1).every((value) => Number.isSafeInteger(Number(value)) && Number(value) !== 0)) {
    return { chat: match[1], message: match[2] };
  }
}

function linkedText(title: string, previous: string | undefined, text: string, links: MessageLink[]) {
  const intro = previous ? `${title}\nPrevious sections` : title;
  const content = text ? `${intro}\n\n${text}` : intro;
  return { text: content, links: [
    ...(previous ? [{ offset: title.length + 1, length: "Previous sections".length, url: previous }] : []),
    ...links.map((link) => ({ ...link, offset: link.offset + intro.length + 2 })),
  ] };
}

function parts(message: Message) {
  const breakAt = message.text.indexOf("\n\n");
  const offset = breakAt === -1 ? message.text.length : breakAt + 2;
  const links = message.links ?? [];
  return {
    text: message.text.slice(offset),
    previous: links.find((link) => message.text.slice(link.offset, link.offset + link.length) === "Previous sections")?.url,
    links: links.filter((link) => link.offset >= offset).map((link) => ({ ...link, offset: link.offset - offset })),
  };
}

const localLocks = new Map<string, Promise<unknown>>();

function destinationLock<T>(key: string, action: () => Promise<T>) {
  if (navigator.locks) return navigator.locks.request(key, action);
  const previous = localLocks.get(key) ?? Promise.resolve();
  const next = previous.then(action, action);
  localLocks.set(key, next);
  return next.finally(() => { if (localLocks.get(key) === next) localLocks.delete(key); });
}

function isIndexRoot(message: Message) {
  return message.outgoing && message.text.split("\n", 1)[0] === indexTitle;
}

export function isIndexPost(message: Message) {
  return isIndexRoot(message) || (message.outgoing && message.text.split("\n", 1)[0] === `${indexTitle} · Section`);
}

export function emptyIndex(message: Message) {
  return isIndexRoot(message) && message.text === indexTitle;
}

function indexFolderId(folder: IndexFolder) {
  return folder.legacyTelegramFolderId ?? folder.id;
}

function indexDescription(folder: string) {
  return folder.startsWith("personal-") ? `Philegram index for Personal folder ${folder}` :
    `Philegram index for Telegram folder ${folder}`;
}

function folderBinding(folder: string) {
  const marker = indexDescription(folder);
  const legacy = `Philegram index for Telegram folder ${folder}`;
  return (value: string) => [marker, legacy].some((description) =>
    value === description || value.startsWith(`${description}\nSetup `));
}

function saveSetup(key: string, value: string) {
  if (!writeStorage(key, value)) throw new Error("Couldn’t save this index in the browser. Check storage and retry.");
}

export class FolderIndex {
  private draining = false;
  private queuedDuringDrain = false;
  private stopped = false;
  private readonly unsaved = new Map<string, IndexJob>();
  private readonly recognized = new Set<string>();

  constructor(private readonly client: Telegram, private readonly account: string,
    private readonly status: (pending: number, error: string) => void,
    private readonly coordination?: () => IndexCoordination | undefined) {}

  stop() { this.stopped = true; }

  private get folderPrefix() { return `${prefix}${this.account}.folder.`; }

  channel(folder: string) {
    return readStorage(`${this.folderPrefix}${folder}`) ?? undefined;
  }

  channels() {
    const channels = new Set(this.recognized);
    for (const key of storageKeys()) {
      if (!key.startsWith(this.folderPrefix)) continue;
      let value = readStorage(key);
      if (value && key.endsWith(".setup")) {
        try { value = (JSON.parse(value) as IndexSetup).channel ?? null; } catch { continue; }
      }
      if (value && /^-?\d+$/.test(value)) channels.add(value);
    }
    return channels;
  }

  folderForChannel(channel: string) {
    for (const key of storageKeys()) {
      if (key.startsWith(this.folderPrefix) && readStorage(key) === channel) {
        return key.slice(this.folderPrefix.length).split(".", 1)[0];
      }
    }
  }

  private assertActive() {
    if (this.stopped) throw new Error("The Telegram session changed.");
  }

  private readSetup(key: string): IndexSetup | undefined {
    const raw = localStorage.getItem(`${key}.setup`);
    return raw ? JSON.parse(raw) as IndexSetup : undefined;
  }

  setupPending(folder: IndexFolder) {
    return Boolean(readStorage(`${this.folderPrefix}${indexFolderId(folder)}.setup`));
  }

  async lookup(folder: IndexFolder) {
    const id = indexFolderId(folder);
    const key = `${this.folderPrefix}${id}`;
    return destinationLock(key, async () => {
      this.assertActive();
      const saved = localStorage.getItem(key);
      const attempt = this.readSetup(key);
      if (attempt && (!attempt.channel || saved !== attempt.channel)) {
        throw new Error("Index setup is unfinished. Retry to continue.");
      }
      const coordinator = this.coordination?.();
      const shared = await coordinator?.index(folder.id).catch(() => null);
      this.assertActive();
      const channel = shared ?? saved ?? await this.client.indexChannelNamed(`${folder.name} · Index`, folderBinding(id));
      this.assertActive();
      if (!channel) return;
      this.recognized.add(channel);
      await this.client.ensurePrivateIndexChannel(channel, folderBinding(id));
      const pinned = await this.client.pinnedMessage(channel);
      this.assertActive();
      if (saved && channel !== saved) saveSetup(`${key}.previous.${saved}`, saved);
      if (channel !== saved) saveSetup(key, channel);
      if (!pinned || !isIndexRoot(pinned)) throw new Error("The pinned index needs to be restored.");
      return channel;
    });
  }

  async setup(folder: IndexFolder, action: "create" | "retry" | { replace: string } = "create") {
    const id = indexFolderId(folder);
    const key = `${this.folderPrefix}${id}`;
    return destinationLock(key, async () => {
      this.assertActive();
      const saved = localStorage.getItem(key) ?? undefined;
      let attempt = this.readSetup(key);
      if (attempt?.channel && attempt.channel === saved) {
        removeStorage(`${key}.setup`);
        attempt = undefined;
      }
      const previous = typeof action === "object" ? action.replace : undefined;
      if (previous && previous !== saved) throw new Error("The folder index changed. Check the current index and retry.");
      if (attempt?.previous && attempt.previous !== saved) throw new Error("The folder index changed while setup was pending.");

      const title = `${folder.name} · Index`;
      let channel = attempt?.channel;
      if (attempt && !channel) {
        const description = attempt.description;
        channel = await this.client.indexChannelNamed(title, (value) => value === description);
        if (!channel) throw new Error("The pending channel could not be found yet. Retry index setup.");
      }
      if (!attempt && !previous) {
        channel = saved ?? await this.client.indexChannelNamed(title, folderBinding(id));
        if (!channel && action === "retry") return;
      }
      this.assertActive();
      const coordinator = this.coordination?.();
      const reservationKey = `${key}.reservation`;
      let reservation: string | undefined;
      if (coordinator) {
        reservation = readStorage(reservationKey) ?? crypto.randomUUID();
        saveSetup(reservationKey, reservation);
        const claim = await coordinator.reserve(folder.id, reservation, (attempt?.previous ?? previous) || null);
        this.assertActive();
        if (claim.kind === "busy") throw new Error("Another device is preparing this folder’s index. Retry in a moment.");
        if (claim.kind === "existing") {
          if (!claim.channel) throw new Error("The folder index changed. Retry to check for the index.");
          const shared = claim.channel;
          this.recognized.add(shared);
          await destinationLock(`${prefix}channel.${shared}`, () => this.root(shared, folderBinding(id)));
          this.assertActive();
          if (saved && saved !== shared) saveSetup(`${key}.previous.${saved}`, saved);
          if (attempt?.channel && attempt.channel !== shared) saveSetup(`${key}.previous.${attempt.channel}`, attempt.channel);
          saveSetup(key, shared);
          removeStorage(`${key}.setup`);
          removeStorage(reservationKey);
          return shared;
        }
        if (claim.recoverOnly && (!channel || channel === previous)) {
          if (previous) throw new Error("Check the replacement channels in Telegram, then retry the unfinished setup from its original device.");
          channel = await this.client.indexChannelNamed(title, folderBinding(id));
          if (!channel) throw new Error("Check the index channels in Telegram, then retry to recover the unfinished setup.");
        }
      }
      this.assertActive();
      if (!channel) {
        attempt = { description: `${indexDescription(id)}\nSetup ${crypto.randomUUID()}`, previous };
        saveSetup(`${key}.setup`, JSON.stringify(attempt));
        try {
          channel = await this.client.indexChannel(title, attempt.description);
        } catch (error) {
          const code = (error as { code?: number } | undefined)?.code;
          if (code === 400 || code === 403 || code === 429) removeStorage(`${key}.setup`);
          throw error;
        }
      }
      this.assertActive();
      this.recognized.add(channel);
      if (attempt) saveSetup(`${key}.setup`, JSON.stringify({ ...attempt, channel }));
      const description = attempt?.description;
      await destinationLock(`${prefix}channel.${channel}`, () => this.root(channel,
        description ? (value) => value === description : folderBinding(id)));
      this.assertActive();
      if (coordinator && reservation) await coordinator.complete(folder.id, reservation, channel);
      this.assertActive();
      if (attempt?.previous) saveSetup(`${key}.previous.${attempt.previous}`, attempt.previous);
      if (attempt || !saved) saveSetup(key, channel);
      if (attempt) {
        removeStorage(`${key}.setup`);
      }
      if (reservation) removeStorage(reservationKey);
      return channel;
    });
  }

  channelForFolder(folder: IndexFolder) {
    return this.channel(indexFolderId(folder));
  }

  captureSend(folder: IndexFolder, destination: string, chat: Chat) {
    const id = indexFolderId(folder);
    let confirmed = false;
    return (message: Message) => {
      if (confirmed) return;
      confirmed = true;
      this.enqueue(destination, chat, message, id);
    };
  }

  enqueue(destination: string, chat: Chat, message: Message, folderId?: string) {
    if (this.stopped || chat.id === destination || message.protected) return;
    const job = { destination, folderId, chatId: chat.id, messageId: message.id, source: chat.title,
      summary: message.attachment ? [message.attachment.name, message.text].filter(Boolean).join("\n") : message.text,
      original: originalUrl(chat.id, message.id), timestamp: message.timestamp };
    const key = `${this.queuePrefix}${destination}.${chat.id}.${message.id}`;
    if (!writeStorage(key, JSON.stringify(job))) this.unsaved.set(key, job);
    if (this.draining) this.queuedDuringDrain = true;
    void this.drain();
  }

  private get queuePrefix() { return `${prefix}${this.account}.pending.`; }

  private jobs() {
    const jobs = new Map(this.unsaved);
    for (const key of storageKeys()) {
      if (!key.startsWith(this.queuePrefix)) continue;
      const value = readStorage(key);
      if (!value) continue;
      try {
        jobs.set(key, JSON.parse(value) as IndexJob);
      } catch {
        removeStorage(key);
      }
    }
    return [...jobs].sort(([, a], [, b]) => a.timestamp - b.timestamp || Number(a.messageId) - Number(b.messageId));
  }

  async drain() {
    if (this.draining || this.stopped) return;
    this.draining = true;
    try {
      const jobs = this.jobs();
      this.status(jobs.length, "");
      const blocked = new Set<string>();
      let failure = "";
      for (const [key, job] of jobs) {
        if (this.stopped) return;
        if (blocked.has(job.destination)) continue;
        try {
          await destinationLock(`${prefix}channel.${job.destination}`, async () => {
            if (this.stopped || (!readStorage(key) && !this.unsaved.has(key))) return;
            await this.append(job);
            removeStorage(key);
            this.unsaved.delete(key);
          });
        } catch (error) {
          failure = errorText(error);
          blocked.add(job.destination);
        }
      }
      if (!this.stopped) this.status(this.jobs().length, failure);
    } catch (error) {
      if (!this.stopped) this.status(this.unsaved.size, errorText(error));
    } finally {
      this.draining = false;
      if (this.queuedDuringDrain) {
        this.queuedDuringDrain = false;
        void this.drain();
      }
    }
  }

  private async root(channel: string, matchesDescription?: (value: string) => boolean): Promise<Message> {
    this.assertActive();
    await this.client.ensurePrivateIndexChannel(channel, matchesDescription);
    this.assertActive();
    const key = `${prefix}${this.account}.root.${channel}`;
    const saved = readStorage(key);
    let root = await this.client.pinnedMessage(channel);
    this.assertActive();
    if (root && isIndexRoot(root)) return root;
    if (saved) {
      try {
        const candidate = await this.client.message(channel, saved);
        if (isIndexRoot(candidate)) root = candidate;
      } catch (error) {
        if (![400, 404].includes(Number((error as { code?: number })?.code))) throw error;
      }
    }
    if (!root || !isIndexRoot(root)) {
      const recent = await this.client.history(channel);
      this.assertActive();
      root = recent.find(isIndexRoot) ?? await this.client.sendIndexText(channel, indexTitle, []);
    }
    this.assertActive();
    writeStorage(key, root.id);
    await this.client.pinIndex(channel, root.id);
    return root;
  }

  private async append(job: IndexJob) {
    const [textLimit, native, recent] = await Promise.all([
      this.client.textLimit(),
      this.client.messageLink(job.chatId, job.messageId),
      this.client.history(job.destination),
    ]);
    const root = await this.root(job.destination, job.folderId ? folderBinding(job.folderId) : undefined);
    this.assertActive();
    const limit = textLimit - 300;
    const existing = parts(root);
    const date = new Date(job.timestamp).toISOString().slice(0, 10);
    const source = Array.from(job.source.replace(/\s+/g, " ")).slice(0, 100).join("");
    const summary = Array.from(job.summary.replace(/\n{3,}/g, "\n\n").trim()).slice(0, 340).join("");
    const entry = `${source} · ${date}\n${summary || "Post"}\nOpen original`;
    const entryLinks = [{ offset: entry.length - "Open original".length, length: "Open original".length, url: job.original }];
    if (native) entryLinks.push({ offset: entry.length + 3, length: "Telegram".length, url: native });
    const entryText = native ? `${entry} · Telegram` : entry;
    if ([root, ...recent].some((message) => message.links?.some((link) => link.url === job.original))) return;

    const combinedText = existing.text ? `${existing.text}\n\n${entryText}` : entryText;
    const offset = combinedText.length - entryText.length;
    const combinedLinks = [...existing.links, ...entryLinks.map((link) => ({ ...link, offset: offset + link.offset }))];
    const combined = linkedText(indexTitle, existing.previous, combinedText, combinedLinks);
    if (existing.links.filter((link) => existing.text.slice(link.offset, link.offset + link.length) === "Open original").length < pageSize &&
        combined.text.length <= limit) {
      await this.client.editIndexText(job.destination, root.id, combined.text, combined.links);
      return;
    }

    const archive = linkedText(`${indexTitle} · Section`, existing.previous, existing.text, existing.links);
    const page = recent.find((message) => message.outgoing && message.text === archive.text &&
      archive.links.every((link) => message.links?.some((candidate) => candidate.offset === link.offset && candidate.url === link.url))) ??
      await this.client.sendIndexText(job.destination, archive.text, archive.links);
    const parent = originalUrl(job.destination, page.id);
    const next = linkedText(indexTitle, parent, entryText, entryLinks);
    this.assertActive();
    await this.client.editIndexText(job.destination, root.id, next.text, next.links);
  }
}
