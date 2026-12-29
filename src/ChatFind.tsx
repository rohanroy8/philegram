import { For, Show, createSignal, onSettled } from "solid-js";
import type { Attachment, FileKind, Message } from "./inbox";
import { chatTime } from "./inbox";
import { errorText, type Telegram } from "./telegram";

export const fileKinds: FileKind[] = ["Documents", "Photos", "Videos", "Audio"];

export function fileSize(size: number) {
  if (!size) return "Size unavailable";
  const units = ["B", "KB", "MB", "GB"];
  const power = Math.min(units.length - 1, Math.floor(Math.log(size) / Math.log(1024)));
  return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(size / 1024 ** power)} ${units[power]}`;
}

export function ChatFind(props: {
  chatId: string;
  mode: "Search" | "Files";
  client: Telegram;
  downloading: ReadonlySet<number>;
  open(id: string): void;
  download(file: Attachment): void;
  close(): void;
}) {
  const [query, setQuery] = createSignal("");
  const [kind, setKind] = createSignal<FileKind>();
  const [rows, setRows] = createSignal<Message[]>([]);
  const [loaded, setLoaded] = createSignal(false);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal("");
  const [more, setMore] = createSignal(false);
  let request = 0;
  let cursors = new Map<FileKind | undefined, number>();
  let failed = new Set<FileKind | undefined>();
  let appliedQuery = "";
  let searchInput: HTMLInputElement | undefined;

  onSettled(() => {
    searchInput?.focus();
    if (props.mode === "Files") void run();
    return () => { request += 1; };
  });

  async function run(action: "replace" | "more" | "retry" = "replace", selected = kind()) {
    const generation = ++request;
    const term = action === "replace" ? query().trim() : appliedQuery;
    const filters = props.mode === "Search" ? [undefined] : selected ? [selected] : fileKinds;
    if (action === "replace") {
      setRows([]);
      setLoaded(false);
      cursors = new Map(filters.map((filter) => [filter, 0]));
      appliedQuery = term;
      setMore(false);
    }
    const pages = [...cursors].filter(([filter]) => action !== "retry" || failed.has(filter));
    failed = new Set();
    setError("");
    if (props.mode === "Search" && !term) {
      setLoaded(false);
      setBusy(false);
      return;
    }
    setBusy(true);
    const failures = new Set<string>();
    await Promise.all(pages.map(async ([filter, cursor]) => {
      try {
        const page = await props.client.searchMessages(props.chatId, term, filter, cursor);
        if (generation !== request) return;
        if (page.cursor && page.cursor !== cursor) cursors.set(filter, page.cursor);
        else cursors.delete(filter);
        setRows((current) => {
          const found = new Map(current.map((row) => [row.id, row]));
          for (const row of page.items) found.set(row.id, row);
          return [...found.values()].sort((a, b) => b.timestamp - a.timestamp || Number(b.id) - Number(a.id));
        });
      } catch (cause) {
        if (generation !== request) return;
        failed.add(filter);
        failures.add(errorText(cause));
        setError([...failures].join(" "));
      }
    }));
    if (generation !== request) return;
    setMore(cursors.size > 0);
    setLoaded(true);
    setBusy(false);
  }

  return <section class="chat-find" aria-label={`${props.mode} in this chat`}>
    <form class="find-controls" onSubmit={(event) => { event.preventDefault(); void run(); }}>
      <input ref={(element) => { searchInput = element; }} type="search" value={query()}
        onInput={(event) => setQuery(event.currentTarget.value)}
        placeholder={props.mode === "Files" ? "Search files" : "Search this conversation"}
        aria-label={props.mode === "Files" ? "Search files" : "Search this conversation"} />
      <button class="pane-button" type="submit">Find</button>
      <button class="text-action" type="button" onClick={props.close}>Close</button>
      <Show when={props.mode === "Files"}>
        <label class="file-filter">Type
          <select value={kind() ?? ""} onChange={(event) => {
            const selected = event.currentTarget.value as FileKind || undefined;
            setKind(selected);
            void run("replace", selected);
          }}>
            <option value="">All files</option>
            <For each={fileKinds}>{(type) => <option value={type}>{type}</option>}</For>
          </select>
        </label>
      </Show>
    </form>
    <div class="find-results">
      <ul class="file-list">
        <For each={rows()} keyed={(row) => row.id}>
          {(row) => <li class="file-result">
            <div>
              <strong class={{ "result-snippet": !row().attachment }}>{row().attachment?.name || row().text}</strong>
              <small>{[chatTime(row().timestamp), row().sender,
                row().attachment ? fileSize(row().attachment!.size) : ""].filter(Boolean).join(" · ")}</small>
              <Show when={row().attachment && row().text}>
                <p class="result-snippet result-caption">{row().text}</p>
              </Show>
            </div>
            <div class="result-actions">
              <Show when={!row().protected && row().attachment}>
                {(file) => <button class="text-action" type="button" disabled={props.downloading.has(file().id)}
                  onClick={() => props.download(file())}>
                  {props.downloading.has(file().id) ? "Downloading…" : "Download"}
                </button>}
              </Show>
              <button class="text-action" type="button" onClick={() => props.open(row().id)}>Go to message</button>
            </div>
          </li>}
        </For>
      </ul>
      <Show when={busy()}><p class="list-empty" role="status">Searching…</p></Show>
      <Show when={error()}><p class="list-empty error-text" role="alert">{error()}</p></Show>
      <Show when={loaded() && !rows().length && !busy() && !error()}>
        <p class="list-empty">No results found.</p>
      </Show>
      <Show when={error()}>
        <button class="text-action list-action" type="button" disabled={busy()} onClick={() => { void run("retry"); }}>
          Retry results
        </button>
      </Show>
      <Show when={more() && !error()}>
        <button class="text-action list-action" type="button" disabled={busy()} onClick={() => { void run("more"); }}>
          Load more results
        </button>
      </Show>
    </div>
  </section>;
}
