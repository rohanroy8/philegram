import { createSignal } from "solid-js";
import { english, type Catalog, type TextKey } from "./locales/en";

type Direction = "ltr" | "rtl";
export interface LocalePack {
  id: string;
  label: string;
  direction: Direction;
  formatFallback?: string;
  load(): Promise<{ default: Catalog }>;
}

const fallback: LocalePack = {
  id: "en",
  label: "English",
  direction: "ltr",
  load: async () => ({ default: english }),
};

function parameters(value: string): string {
  return [...new Set([...value.matchAll(/\{([a-z][a-z0-9]*)\}/gi)].map((match) => match[1]))].sort().join(",");
}

export function verifyCatalog(candidate: unknown): candidate is Catalog {
  if (!candidate || typeof candidate !== "object") return false;
  const values = candidate as Record<string, unknown>;
  return Object.keys(values).length === Object.keys(english).length &&
    Object.entries(english).every(([key, value]) => typeof values[key] === "string" &&
      values[key].trim().length > 0 && parameters(values[key]) === parameters(value));
}

export function createLanguage(
  packs: readonly LocalePack[],
  options: {
    storage?: Pick<Storage, "getItem" | "setItem">;
    documentElement?: Pick<HTMLElement, "lang" | "dir">;
  } = {},
) {
  const registry = new Map(packs.map((pack) => [pack.id, pack]));
  registry.set(fallback.id, fallback);
  const [active, setActive] = createSignal({ ...fallback, catalog: english as Catalog, formattingId: "en" });
  const [loading, setLoading] = createSignal(false);
  const [failed, setFailed] = createSignal<string>();
  let account: string | undefined;
  let revision = 0;

  function publish(pack: LocalePack, catalog: Catalog) {
    if (options.documentElement) {
      options.documentElement.lang = pack.id;
      options.documentElement.dir = pack.direction;
    }
    const formattingId = Intl.DateTimeFormat.supportedLocalesOf([pack.id, pack.formatFallback ?? "en"])[0] ?? "en";
    setActive({ ...pack, catalog, formattingId });
  }

  function storageKey(id: string) {
    return `philegram.locale.${id}`;
  }

  async function select(id: string): Promise<boolean> {
    const request = ++revision;
    const pack = registry.get(id);
    setFailed(undefined);
    setLoading(Boolean(pack));
    try {
      if (!pack) throw new Error("Missing language pack");
      const catalog = pack.id === fallback.id ? english : (await pack.load()).default;
      if (request !== revision) return false;
      if (!verifyCatalog(catalog)) throw new Error("Incomplete language pack");
      publish(pack, catalog);
      if (account) {
        try { options.storage?.setItem(storageKey(account), id); } catch { /* Keep the selected language for this session. */ }
      }
      return true;
    } catch {
      if (request === revision) setFailed(id);
      return false;
    } finally {
      if (request === revision) setLoading(false);
    }
  }

  function scope(id?: string): Promise<boolean> {
    if (id === account) return Promise.resolve(true);
    ++revision;
    account = id;
    publish(fallback, english);
    let saved: string | null | undefined;
    try { saved = id ? options.storage?.getItem(storageKey(id)) : undefined; } catch { /* Use English. */ }
    return select(saved || fallback.id);
  }

  return {
    packs: [fallback, ...packs.filter((pack) => pack.id !== fallback.id)],
    active, loading, failed, select, scope,
    formatLocale: () => active().formattingId,
    t(key: TextKey, values: Readonly<Record<string, string | number>> = {}): string {
      return active().catalog[key].replace(/\{([a-z][a-z0-9]*)\}/gi, (token, name: string) =>
        Object.hasOwn(values, name) ? String(values[name]) : token);
    },
    formatNumber(value: number, options?: Intl.NumberFormatOptions) {
      return new Intl.NumberFormat(active().formattingId, options).format(value);
    },
  };
}

let language = createLanguage([]);

export function configureLanguage(packs: readonly LocalePack[]) {
  let storage: Storage | undefined;
  try { storage = window.localStorage; } catch { /* Storage may be unavailable. */ }
  language = createLanguage(packs, { storage, documentElement: document.documentElement });
}

export function uiLanguage() {
  return language;
}

export function t(key: TextKey, values?: Readonly<Record<string, string | number>>) {
  return language.t(key, values);
}

export function isolateText(value: string): string {
  return "\u2068" + value + "\u2069";
}
