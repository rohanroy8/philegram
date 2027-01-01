import { For, Show, createSignal, onCleanup, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Chat, Message } from "./inbox";
import { isolateText, t } from "./i18n";
import { fileKindLabel } from "./localized-inbox";
import type { TextKey } from "./locales/en";
import { errorText, type Telegram } from "./telegram";

export type ChatAction = {
  label: TextKey;
  run: () => void;
  danger?: boolean;
};

export type ChatMenuAnchor = { x: number; y: number; trigger: HTMLButtonElement };

export function ChatActionMenu(props: {
  chat: Chat;
  anchor: ChatMenuAnchor;
  actions: readonly ChatAction[];
  close: () => void;
}) {
  let menu!: HTMLDivElement;
  onSettled(() => {
    const { x, y } = props.anchor;
    menu.showPopover();
    const { width, height } = menu.getBoundingClientRect();
    menu.style.left = Math.max(8, Math.min(x, window.innerWidth - width - 8)) + "px";
    menu.style.top = Math.max(8, Math.min(y, window.innerHeight - height - 8)) + "px";
    menu.querySelector("button")?.focus({ preventScroll: true });
    const dismiss = (event: Event) => {
      if (!menu.contains(event.target as Node)) props.close();
    };
    window.addEventListener("resize", props.close);
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("scroll", dismiss, true);
    return () => {
      window.removeEventListener("resize", props.close);
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("scroll", dismiss, true);
      if (menu.matches(":popover-open")) menu.hidePopover();
    };
  });
  function closeFromMenu() {
    props.anchor.trigger.focus({ preventScroll: true });
    props.close();
  }
  function keyboard(event: KeyboardEvent) {
    if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      closeFromMenu();
      return;
    }
    const items = [...menu.querySelectorAll("button")];
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const last = items.length - 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? last :
      event.key === "ArrowDown" ? (current + 1) % items.length :
      event.key === "ArrowUp" ? (current + last) % items.length : -1;
    if (next < 0) return;
    event.preventDefault();
    items[next]?.focus();
  }

  return <div ref={(node) => { menu = node; }} class="chat-action-menu" popover="manual" role="menu"
    aria-label={t("showChatActions", { name: isolateText(props.chat.title) })} onKeyDown={keyboard}>
    <For each={props.actions}>
      {(action) => <button type="button" role="menuitem" class={{ "chat-action-danger": action.danger }}
        onClick={() => {
          const run = action.run;
          closeFromMenu();
          run();
        }}>{t(action.label)}</button>}
    </For>
  </div>;
}

export function ChatActionDialog(props: {
  title: string;
  close: () => void;
  busy?: boolean;
  children: JSX.Element;
}) {
  let dialog!: HTMLDialogElement;
  onSettled(() => {
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  });
  return <dialog ref={(node) => { dialog = node; }} class="chat-action-dialog" aria-label={props.title}
    onCancel={(event) => {
      event.preventDefault();
      if (!props.busy) props.close();
    }}>
    <header>
      <h2 dir="auto">{props.title}</h2>
      <button type="button" class="text-action" disabled={props.busy} onClick={props.close}>{t("close")}</button>
    </header>
    {props.children}
  </dialog>;
}

export function ChatPreview(props: { chat: Chat; client: Telegram; close: () => void; open: () => void }) {
  const [messages, setMessages] = createSignal<readonly Message[]>();
  const [error, setError] = createSignal("");
  onSettled(() => {
    let current = true;
    void props.client.history(props.chat.id).then((items) => {
      if (current) setMessages(items.slice(-8));
    }).catch((failure: unknown) => { if (current) setError(errorText(failure)); });
    return () => { current = false; };
  });

  return <ChatActionDialog title={props.chat.title} close={props.close}>
    <Show when={error()}><p class="error-text" role="alert">{error()}</p></Show>
    <Show when={!messages() && !error()}><p role="status">{t("loading")}</p></Show>
    <Show when={messages()?.length === 0}><p>{t("noMessagesYet")}</p></Show>
    <ol class="chat-action-preview">
      <For each={messages()}>{(message) => <li dir="auto">
        <Show when={message.sender}><strong>{message.sender}</strong></Show>
        <p>{message.text || (message.attachment ? fileKindLabel(message.attachment.kind) : "")}</p>
      </li>}</For>
    </ol>
    <button type="button" class="chat-action-primary" onClick={props.open}>{t("openChatAction")}</button>
  </ChatActionDialog>;
}

type Contact = { id: number; name: string };

export function CreateConversation(props: {
  client: Telegram;
  close: () => void;
  created: (id: string, missedMembers?: number) => void;
}) {
  const [kind, setKind] = createSignal<"group" | "channel">();
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal("");
  const [contactError, setContactError] = createSignal("");
  const [contacts, setContacts] = createSignal<readonly Contact[]>();
  const [members, setMembers] = createSignal<readonly Contact[]>([]);
  let searchTimer: ReturnType<typeof setTimeout> | undefined;
  let revision = 0;
  let disposed = false;
  onCleanup(() => {
    disposed = true;
    clearTimeout(searchTimer);
    revision += 1;
  });

  function find(query: string, delay = 180) {
    const request = ++revision;
    clearTimeout(searchTimer);
    setContactError("");
    setContacts(undefined);
    searchTimer = setTimeout(() => {
      void props.client.searchContacts(query.trim()).then((found) => {
        if (request === revision) setContacts(found);
      }).catch((failure: unknown) => {
        if (request === revision) setContactError(errorText(failure));
      });
    }, delay);
  }
  function toggleMember(contact: Contact) {
    setMembers((current) => current.some(({ id }) => id === contact.id)
      ? current.filter(({ id }) => id !== contact.id) : [...current, contact]);
  }

  async function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault();
    if (busy()) return;
    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    if (!title) return;
    const description = String(data.get("description") ?? "").trim();
    setBusy(true);
    setError("");
    try {
      const created = kind() === "channel"
        ? { id: await props.client.createChannel(title, description), missedMembers: 0 }
        : await props.client.createGroup(title, members().map(({ id }) => id));
      if (!disposed) props.created(created.id, created.missedMembers);
    } catch (failure) {
      if (!disposed) setError(errorText(failure));
    } finally {
      if (!disposed) setBusy(false);
    }
  }

  return <ChatActionDialog title={t(kind() === "group" ? "newGroup" : kind() === "channel" ? "newChannel" : "createConversation")}
    close={props.close} busy={busy()}>
    <Show when={kind()} fallback={
      <div class="chat-action-choices">
        <button type="button" onClick={() => { setKind("group"); find("", 0); }}>{t("newGroup")}</button>
        <button type="button" onClick={() => setKind("channel")}>{t("newChannel")}</button>
      </div>
    }>
      <form class="chat-create-form" onSubmit={(event) => { void submit(event); }}>
        <label>{t(kind() === "group" ? "groupName" : "channelName")}
          <input name="title" required maxlength="128" disabled={busy()} onInput={(event) => {
            event.currentTarget.setCustomValidity(event.currentTarget.value.trim() ? "" : t(kind() === "group" ? "groupName" : "channelName"));
          }} ref={(input) => { queueMicrotask(() => input.focus()); }} />
        </label>
        <Show when={kind() === "channel"}>
          <label>{t("channelDescription")}<textarea name="description" maxlength="255" disabled={busy()} /></label>
          <p>{t("channelPrivateOnCreation")}</p>
        </Show>
        <Show when={kind() === "group"}>
          <fieldset disabled={busy()}>
            <legend>{t("groupMembers")}</legend>
            <label>{t("findContacts")}<input type="search" onInput={(event) => find(event.currentTarget.value)} /></label>
            <Show when={members().length}>
              <div class="chat-action-members">
                <For each={members()}>{(member) => <label>
                  <input type="checkbox" checked onChange={() => toggleMember(member)} /><bdi>{member.name}</bdi>
                </label>}</For>
              </div>
            </Show>
            <Show when={contactError()}><p class="error-text" role="alert">{contactError()}</p></Show>
            <Show when={!contacts() && !contactError()}><p role="status">{t("loading")}</p></Show>
            <Show when={contacts()?.length === 0}><p>{t("noContactsFound")}</p></Show>
            <div class="chat-action-members">
              <For each={contacts()?.filter(({ id }) => !members().some((member) => member.id === id))}>
                {(contact) => <label>
                  <input type="checkbox" onChange={() => toggleMember(contact)} /><bdi>{contact.name}</bdi>
                </label>}
              </For>
            </div>
          </fieldset>
        </Show>
        <Show when={error()}><p class="error-text" role="alert">{error()}</p></Show>
        <button type="submit" class="chat-action-primary" disabled={busy()}>{t(kind() === "group" ? "newGroup" : "newChannel")}</button>
      </form>
    </Show>
  </ChatActionDialog>;
}
