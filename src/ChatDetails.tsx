import { For, Show, createSignal, onSettled } from "solid-js";
import { fileSize } from "./ChatFind";
import { InlineImage } from "./InlineImage";
import type { Message } from "./inbox";
import type { Telegram } from "./telegram";
import type { Workspace } from "./workspaces";

export function ChatDetails(props: {
  inlineImages: boolean;
  chatId: string;
  client: Telegram;
  inactive: boolean;
  moveDestination?: Workspace;
  movePending: boolean;
  moveFailed: boolean;
  move(): void;
  close(): void;
  files(): void;
  open(message: string): void;
}) {
  const [media, setMedia] = createSignal<Message[]>([]);
  const [documents, setDocuments] = createSignal<Message[]>([]);
  const [links, setLinks] = createSignal<Message[]>([]);
  const [loading, setLoading] = createSignal(true);
  const [failed, setFailed] = createSignal(false);
  let disposed = false;

  onSettled(() => {
    void load();
    return () => { disposed = true; };
  });

  async function load() {
    setLoading(true);
    setFailed(false);
    const [photos, files, urls] = await Promise.allSettled([
      props.client.searchMessages(props.chatId, "", "Media", 0, 4),
      props.client.searchMessages(props.chatId, "", "Documents", 0, 3),
      props.client.searchMessages(props.chatId, "", "Links", 0, 4),
    ]);
    if (disposed) return;
    if (photos.status === "fulfilled") setMedia(photos.value.items.filter((post) => post.attachment));
    if (files.status === "fulfilled") setDocuments(files.value.items.filter((post) => post.attachment));
    if (urls.status === "fulfilled") setLinks(urls.value.items.filter((post) => post.links?.length));
    setFailed([photos, files, urls].some((page) => page.status === "rejected"));
    setLoading(false);
  }

  return <aside class="chat-details" aria-labelledby="chat-details-title" inert={props.inactive}
    onKeyDown={(event) => { if (event.key === "Escape") props.close(); }}>
    <header class="details-heading">
      <h2 id="chat-details-title">Chat details</h2>
      <button id="close-chat-details" class="icon-button" type="button" aria-label="Close chat details" onClick={props.close}>
        <span class="icon icon--close" aria-hidden="true" />
      </button>
    </header>
    <div class="details-scroll">
      <Show when={props.moveDestination}>
        {(destination) => <div class="workspace-move">
          <button type="button" aria-disabled={props.movePending ? "true" : "false"} onClick={props.move}>Move to {destination()}</button>
          <Show when={props.moveFailed}>
            <p class="error-text" role="alert">Couldn’t move this chat. Try again.</p>
          </Show>
        </div>}
      </Show>
      <section class="details-section">
        <div class="details-section-heading">
          <h3>Photos and videos</h3>
        </div>
        <Show when={media().length} fallback={<Show when={!loading() && !failed()}><p>No photos or videos yet.</p></Show>}>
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
                  <span><strong>{file().name}</strong><small>{fileSize(file().size)}</small></span>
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
