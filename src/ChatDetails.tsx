import { For, Show, createEffect, createSignal, onSettled } from "solid-js";
import { fileSize } from "./inbox";
import type { FileSizeUnit } from "./interface-preferences";
import { InlineImage } from "./InlineImage";
import type { Message } from "./inbox";
import type { Telegram } from "./telegram";
import type { FolderDestination, PersonalFolder } from "./workspaces";

export function PersonalFolderNameForm(props: {
  value?: string;
  action: string;
  busy: boolean;
  error?: string;
  submit(name: string): void;
  cancel(): void;
}) {
  let field: HTMLInputElement | undefined;
  onSettled(() => { field?.focus(); });
  return <form class="personal-folder-form" onSubmit={(event) => {
    event.preventDefault();
    if (!props.busy && field) props.submit(field.value);
  }}>
    <label>Folder name
      <input ref={(input) => { field = input; }} name="folder-name" type="text" defaultValue={props.value ?? ""}
        maxlength={80} required disabled={props.busy} />
    </label>
    <Show when={props.error}><p class="error-text" role="alert">{props.error}</p></Show>
    <div class="personal-folder-controls">
      <button class="text-action" type="submit" disabled={props.busy}>{props.action}</button>
      <button class="text-action" type="button" disabled={props.busy} onClick={props.cancel}>Discard folder name</button>
    </div>
  </form>;
}

export function ChatDetails(props: {
  inlineImages: boolean;
  separateMedia: boolean;
  unit: FileSizeUnit;
  chatId: string;
  client: Telegram;
  inactive: boolean;
  moveDestination?: FolderDestination;
  personalFolders: readonly PersonalFolder[];
  movePending: boolean;
  moveFailed: boolean;
  createFolderError: string;
  clearFolderError(): void;
  move(destination: FolderDestination): Promise<boolean>;
  createFolder(name: string): Promise<boolean>;
  close(): void;
  search(): void;
  files(): void;
  open(message: string): void;
}) {
  const [media, setMedia] = createSignal<Message[]>([]);
  const [mediaType, setMediaType] = createSignal<"Photos" | "Videos">("Photos");
  const [mediaLoading, setMediaLoading] = createSignal(true);
  const [mediaFailed, setMediaFailed] = createSignal(false);
  let mediaRequest = 0;
  const [documents, setDocuments] = createSignal<Message[]>([]);
  const [links, setLinks] = createSignal<Message[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [failed, setFailed] = createSignal(false);
  const [creating, setCreating] = createSignal(false);
  let moveMenu: HTMLDetailsElement | undefined;
  let moveTrigger: HTMLElement | undefined;
  let createTrigger: HTMLButtonElement | undefined;
  let disposed = false;

  function closeMoveMenu() {
    setCreating(false);
    if (moveMenu) moveMenu.open = false;
  }

  function move(destination: FolderDestination) {
    if (props.movePending) return;
    void props.move(destination).then((saved) => {
      if (saved && !disposed) closeMoveMenu();
    });
  }

  onSettled(() => {
    void load();
    return () => { disposed = true; };
  });
  createEffect(() => props.separateMedia ? mediaType() : "Media", (type) => { void loadMedia(type); });

  async function loadMedia(type: "Media" | "Photos" | "Videos") {
    const request = ++mediaRequest;
    setMedia([]);
    setMediaLoading(true);
    setMediaFailed(false);
    try {
      const page = await props.client.searchMessages(props.chatId, "", type, 0, 4);
      if (!disposed && request === mediaRequest) {
        setMedia(page.items.filter((post) => post.attachment &&
          (type === "Media" || post.attachment.kind === type)));
      }
    } catch {
      if (!disposed && request === mediaRequest) setMediaFailed(true);
    } finally {
      if (!disposed && request === mediaRequest) setMediaLoading(false);
    }
  }

  async function load() {
    setLoading(true);
    setFailed(false);
    const [files, urls] = await Promise.allSettled([
      props.client.searchMessages(props.chatId, "", "Documents", 0, 3),
      props.client.searchMessages(props.chatId, "", "Links", 0, 4),
    ]);
    if (disposed) return;
    if (files.status === "fulfilled") setDocuments(files.value.items.filter((post) => post.attachment));
    if (urls.status === "fulfilled") setLinks(urls.value.items.filter((post) => post.links?.length));
    setFailed([files, urls].some((page) => page.status === "rejected"));
    setLoading(false);
  }

  return <aside class="chat-details" aria-labelledby="chat-details-title" inert={props.inactive}
    onKeyDown={(event) => {
      if (event.key !== "Escape" || props.movePending) return;
      if (moveMenu?.open) {
        event.preventDefault();
        closeMoveMenu();
        moveTrigger?.focus();
      } else props.close();
    }}>
    <header class="details-heading">
      <h2 id="chat-details-title">Chat details</h2>
      <button id="close-chat-details" class="icon-button" type="button" aria-label="Close chat details" onClick={props.close}>
        <span class="icon icon--close" aria-hidden="true" />
      </button>
    </header>
    <div class="details-scroll">
      <div class="details-actions" role="group" aria-label="Chat actions">
        <button class="pane-button" type="button" onClick={props.search}>
          <span class="icon icon--search" aria-hidden="true" />Search chat
        </button>
        <button class="pane-button" type="button" onClick={props.files}>
          <span class="icon icon--file" aria-hidden="true" />Browse files
        </button>
      </div>
      <Show when={props.moveDestination}>
        {(destination) => <div class="workspace-move">
          <details class="chat-move-destinations" ref={(element) => { moveMenu = element; }}
            onToggle={(event) => {
              if (!event.currentTarget.open && !props.movePending) setCreating(false);
            }}>
            <summary ref={(element) => { moveTrigger = element; }}>Move to folder…</summary>
            <div aria-label="Move destination" role="group">
              <For each={props.personalFolders} keyed={(folder) => folder.id}>
                {(folder) => {
                  const selected = () => {
                    const target = destination();
                    return target.kind === "personal-folder" && target.folderId === folder().id;
                  };
                  return <button type="button" aria-current={selected() ? "true" : undefined}
                    disabled={selected() || props.movePending}
                    onClick={() => move({ kind: "personal-folder", folderId: folder().id })}>
                    {folder().name}{selected() ? " (current folder)" : ""}
                  </button>;
                }}
              </For>
              <Show when={destination().kind !== "chat"}>
                <button type="button" disabled={props.movePending} onClick={() => move({ kind: "chat" })}>Move to Chat</button>
              </Show>
              <button ref={(element) => { createTrigger = element; }} type="button" disabled={props.movePending}
                onClick={() => {
                  props.clearFolderError();
                  setCreating(true);
                }}>Create folder…</button>
            </div>
            <Show when={creating()}>
              <PersonalFolderNameForm action="Create folder and move chat" busy={props.movePending}
                error={props.createFolderError}
                submit={(name) => {
                  void props.createFolder(name).then((saved) => { if (saved && !disposed) closeMoveMenu(); });
                }}
                cancel={() => {
                  setCreating(false);
                  props.clearFolderError();
                  createTrigger?.focus();
                }} />
            </Show>
          </details>
          <Show when={props.moveFailed}>
            <p class="error-text" role="alert">Couldn’t move this chat. Try again.</p>
          </Show>
        </div>}
      </Show>
      <section class="details-section">
        <div class="details-section-heading">
          <h3>Photos and videos</h3>
        </div>
        <Show when={props.separateMedia}>
          <div class="details-media-switch" role="group" aria-label="Media type">
            <For each={["Photos", "Videos"] as const}>
              {(type) => <button class="pane-button" type="button" aria-pressed={mediaType() === type ? "true" : "false"}
                onClick={() => setMediaType(type)}>{type}</button>}
            </For>
          </div>
        </Show>
        <Show when={mediaLoading()}><p role="status">Loading media…</p></Show>
        <Show when={mediaFailed()}>
          <p role="alert">Media could not load.</p>
          <button class="text-action" type="button" onClick={() => void loadMedia(props.separateMedia ? mediaType() : "Media")}>
            Retry media
          </button>
        </Show>
        <Show when={media().length} fallback={
          <Show when={!mediaLoading() && !mediaFailed()}><p>No media here yet.</p></Show>
        }>
          <ul class="details-media">
            <For each={media()} keyed={(post) => post.id}>
              {(post) => <li><button type="button" class="details-tile" onClick={() => props.open(post().id)}
                aria-label={post().attachment?.name} title={post().attachment?.name}>
                <Show when={props.inlineImages && post().attachment?.image} keyed
                  fallback={<span class="icon icon--photo" aria-hidden="true" />}>
                  {(image) => <InlineImage client={props.client} image={image} alt="" />}
                </Show>
                <Show when={post().attachment?.kind === "Videos"}>
                  <span class="tile-video" aria-hidden="true">Video</span>
                </Show>
              </button></li>}
            </For>
          </ul>
        </Show>
      </section>
      <section class="details-section">
        <div class="details-section-heading">
          <h3>Shared files</h3>
          <button class="text-action" type="button" onClick={props.files}>See all</button>
        </div>
        <Show when={documents().length} fallback={<Show when={!loading() && !failed()}><p>No documents yet.</p></Show>}>
          <ul class="details-list">
            <For each={documents()} keyed={(post) => post.id}>
              {(post) => <Show when={post().attachment}>
                {(file) => <li><button class="details-item" type="button" onClick={() => props.open(post().id)}>
                  <span class="details-icon"><span class="icon icon--file" aria-hidden="true" /></span>
                  <span><strong>{file().name}</strong><small>{fileSize(file().size, props.unit)}</small></span>
                </button></li>}
              </Show>}
            </For>
          </ul>
        </Show>
      </section>
      <section class="details-section">
        <div class="details-section-heading"><h3>Shared links</h3></div>
        <Show when={links().length} fallback={<Show when={!loading() && !failed()}><p>No links yet.</p></Show>}>
          <ul class="details-list">
            <For each={links()} keyed={(post) => post.id}>
              {(post) => <Show when={post().links?.[0]}>
                {(link) => <li><button class="details-item" type="button" onClick={() => props.open(post().id)}>
                  <span class="details-icon"><span class="icon icon--link" aria-hidden="true" /></span>
                  <span>
                    <strong>{post().text.slice(link().offset, link().offset + link().length)}</strong>
                    <small>{link().url.replace(/^https?:\/\//i, "").split("/", 1)[0]}</small>
                  </span>
                </button></li>}
              </Show>}
            </For>
          </ul>
        </Show>
      </section>
      <Show when={loading()}><p class="list-empty" role="status">Loading shared items…</p></Show>
      <Show when={failed()}>
        <p class="list-empty error-text" role="alert">Some shared items could not load.</p>
        <button class="text-action" type="button" onClick={() => { void load(); }}>Retry shared items</button>
      </Show>
    </div>
  </aside>;
}
