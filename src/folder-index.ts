import type { Chat, Folder, Message, MessageLink } from "./inbox";
import { errorText, type Telegram } from "./telegram";

interface IndexJob {
  destination: string;
  chatId: string;
  messageId: string;
  source: string;
  summary: string;
  timestamp: number;
  original: string;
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

function destinationLock<T>(key: string, action: () => Promise<T>) {
  return navigator.locks ? navigator.locks.request(key, action) : action();
}

function isIndexRoot(message: Message) {
  return message.outgoing && message.text.split("\n", 1)[0] === indexTitle;
}

export class FolderIndex {
  private draining = false;
  private stopped = false;
  private readonly unsaved = new Map<string, IndexJob>();

  constructor(private readonly client: Telegram, private readonly account: string,
    private readonly status: (pending: number, error: string) => void) {}

  stop() { this.stopped = true; }

  channel(folder: string) {
    return readStorage(`${prefix}${this.account}.folder.${folder}`) ?? undefined;
  }

  async setup(folder: Folder) {
    const key = `${prefix}${this.account}.folder.${folder.id}`;
    return destinationLock(key, async () => {
      const title = `${folder.name} · Index`;
      const description = `Philegram index for Telegram folder ${folder.id}`;
      const channel = this.channel(folder.id) ?? await this.client.indexChannelNamed(title, description) ??
        await this.client.indexChannel(title, description);
      writeStorage(key, channel);
      await destinationLock(`${prefix}channel.${channel}`, () => this.root(channel));
      return channel;
    });
  }

  enqueue(destination: string, chat: Chat, message: Message) {
    if (this.stopped || chat.id === destination || message.protected) return;
    const job = { destination, chatId: chat.id, messageId: message.id, source: chat.title,
      summary: message.attachment ? [message.attachment.name, message.text].filter(Boolean).join("\n") : message.text,
      original: originalUrl(chat.id, message.id), timestamp: message.timestamp };
    const key = `${this.queuePrefix}${destination}.${chat.id}.${message.id}`;
    if (!writeStorage(key, JSON.stringify(job))) this.unsaved.set(key, job);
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
    }
  }

  private async root(channel: string): Promise<Message> {
    await this.client.ensurePrivateIndexChannel(channel);
    const key = `${prefix}${this.account}.root.${channel}`;
    const saved = readStorage(key);
    let root = await this.client.pinnedMessage(channel);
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
      root = recent.find(isIndexRoot) ?? await this.client.sendIndexText(channel, indexTitle, []);
    }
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
    const root = await this.root(job.destination);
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
    const parent = await this.client.messageLink(job.destination, page.id) ?? originalUrl(job.destination, page.id);
    const next = linkedText(indexTitle, parent, entryText, entryLinks);
    await this.client.editIndexText(job.destination, root.id, next.text, next.links);
  }
}
