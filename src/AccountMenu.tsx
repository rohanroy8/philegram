import { For, Show, createSignal, onSettled } from "solid-js";
import { errorText, type NotificationScope, type Device, type Account, type Telegram } from "./telegram";
import { Avatar } from "./InlineImage";

const settings = {
  inlineImages: "Load inline images",
  linkPreviews: "Include link previews in messages I send",
  optimizePhotos: "Reduce large JPEG photos before sending",
  enterSends: "Press Enter to send",
};

export type Preferences = Record<keyof typeof settings, boolean>;
export type AccountPage = "Menu" | "Profile" | "Settings";

export function readPreferences(id?: string): Preferences {
  const defaults = { inlineImages: true, linkPreviews: true, optimizePhotos: false, enterSends: true };
  if (!id) return defaults;
  try {
    const saved = JSON.parse(localStorage.getItem(`philegram.preferences.${id}`) ?? "{}");
    for (const key of Object.keys(settings) as Array<keyof Preferences>) {
      if (typeof saved[key] === "boolean") defaults[key] = saved[key];
    }
  } catch { /* Use defaults when browser storage is unavailable. */ }
  return defaults;
}

export function AccountMenu(props: {
  client: Telegram;
  account: Account;
  page: AccountPage;
  connection: string;
  preferences: Preferences;
  update(preferences: Preferences): void;
  close(): void;
  signOut(): void;
  busy: boolean;
}) {
  type Page = AccountPage | "Edit Profile" | "General Settings" | "Data and Storage" | "Notifications" | "Privacy and Security" | "Devices" | "Log Out";
  const [stack, setStack] = createSignal<Page[]>([]);
  const page = () => stack().at(-1) ?? props.page;
  const [storageError, setStorageError] = createSignal(false);
  const [bio, setBio] = createSignal<string>();
  const [bioError, setBioError] = createSignal("");
  const [devices, setDevices] = createSignal<Device[]>();
  const [failure, setFailure] = createSignal("");
  const [saving, setSaving] = createSignal(false);
  let backButton: HTMLButtonElement | undefined;
  let scroll: HTMLDivElement | undefined;
  let closed = false;

  async function loadBio() {
    setBioError("");
    try { setBio(await props.client.getBio()); }
    catch (error) { setBioError(errorText(error)); }
  }

  async function loadDevices() {
    setFailure("");
    try { setDevices(await props.client.devices()); }
    catch (error) { setFailure(errorText(error)); }
  }

  onSettled(() => {
    const trigger = document.activeElement as HTMLElement | null;
    backButton?.focus();
    void loadBio();
    return () => {
      closed = true;
      trigger?.focus();
    };
  });

  function navigate(next?: Page) {
    if (!next && !stack().length) return props.close();
    setFailure("");
    setStack((pages) => next ? [...pages, next] : pages.slice(0, -1));
    if (scroll) scroll.scrollTop = 0;
    backButton?.focus();
    if (next === "Devices") void loadDevices();
  }

  function change(key: keyof Preferences, checked: boolean) {
    const preferences = { ...props.preferences, [key]: checked };
    props.update(preferences);
    try {
      localStorage.setItem(`philegram.preferences.${props.account.id}`, JSON.stringify(preferences));
      setStorageError(false);
    } catch { setStorageError(true); }
  }

  async function save(form: HTMLFormElement) {
    if (saving()) return;
    const data = new FormData(form);
    const field = (key: string) => String(data.get(key) ?? "").trim();
    const photo = data.get("photo") as File | null;
    if (!field("first")) return setFailure("Enter your first name.");
    setSaving(true);
    setFailure("");
    try {
      await props.client.saveProfile(props.account, {
        firstName: field("first"), lastName: field("last"), username: field("username").replace(/^@/, ""),
        bio: data.has("bio") && field("bio") !== bio() ? field("bio") : undefined,
        photo: photo?.size ? photo : undefined,
      });
      if (closed) return;
      if (data.has("bio")) setBio(field("bio"));
      setSaving(false);
      navigate();
    } catch (error) {
      setSaving(false);
      setFailure(errorText(error) + " Earlier changes may already be saved.");
    }
  }

  function row(label: Page, path: string) {
    return <button type="button" class="account-row" onClick={() => navigate(label)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
      {label}
    </button>;
  }

  return <aside class="account-panel" aria-labelledby="account-title" onKeyDown={(event) => {
    if (event.key === "Escape" && !saving()) { event.preventDefault(); navigate(); }
  }}>
    <header>
      <button class="account-action" type="button" aria-label="Back" disabled={saving()}
        ref={(node) => { backButton = node; }} onClick={() => navigate()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
      </button>
      <h2 id="account-title">{page() === "Menu" ? "Menu" : page()}</h2>
      <Show when={page() === "Profile" || page() === "Settings"}>
        <button class="account-action" type="button" aria-label="Edit Profile" title="Edit Profile" onClick={() => navigate("Edit Profile")}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4" /></svg>
        </button>
      </Show>
    </header>
    <div class="account-scroll" ref={(node) => { scroll = node; }}>
      <Show when={page() === "Menu" || page() === "Profile" || page() === "Settings"}>
        <section class="account-group">
          <div class="account-identity">
            <span class="avatar avatar--blue" aria-hidden="true">
              <Avatar client={props.client} photo={props.account} name={props.account.name} />
            </span>
            <strong>{props.account.name}</strong>
            <small>{props.connection === "Connected" ? "online" : props.connection}</small>
          </div>
          <Show when={page() !== "Menu"}>
            <dl>
              <Show when={props.account.phone}><dt>Phone</dt><dd>+{props.account.phone}</dd></Show>
              <Show when={props.account.username}><dt>Username</dt><dd>@{props.account.username}</dd></Show>
              <Show when={bio()}><dt>Bio</dt><dd>{bio()}</dd></Show>
              <Show when={page() === "Profile"}><dt>Telegram ID</dt><dd>{props.account.id}</dd></Show>
            </dl>
          </Show>
        </section>
        <nav class="account-group" aria-label="Account">
          <Show when={page() === "Menu"}>
            {row("Profile", "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 5 0 0 1 16 0v2z")}
          </Show>
          <Show when={page() !== "Settings"}>
            {row("Settings", "M4 6h4m4 0h8M4 12h10m4 0h2M4 18h3m4 0h9M12 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0")}
          </Show>
          <Show when={page() === "Settings"}>
            {row("General Settings", "M4 5h16v12H9l-5 4zM8 9h8M8 13h5")}
            {row("Notifications", "M5 16V10a7 7 0 0 1 14 0v6l2 2H3zM10 21h4")}
            {row("Privacy and Security", "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3")}
            {row("Data and Storage", "M12 3v9h9A9 9 0 1 1 12 3M15 3v6h6a8 8 0 0 0-6-6")}
            {row("Devices", "M3 5h17v12H3zM8 21h8m-4-4v4")}
            {row("Log Out", "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5")}
          </Show>
        </nav>
      </Show>
      <Show when={page() === "Edit Profile"}>
        <form class="account-group account-form" onSubmit={(event) => { event.preventDefault(); void save(event.currentTarget); }}>
          <label>Profile photo (JPEG)<input type="file" name="photo" accept="image/jpeg" /></label>
          <label>First name<input required name="first" maxlength="64" value={props.account.firstName ?? ""} /></label>
          <label>Last name<input name="last" maxlength="64" value={props.account.lastName ?? ""} /></label>
          <label>Bio<textarea name="bio" disabled={bio() === undefined} value={bio() ?? ""} /></label>
          <label>Username<input name="username" autocomplete="off" value={props.account.editableUsername ?? ""} /></label>
          <p>People can find you by your public username. Clear it to remove it.</p>
          <button class="account-primary" type="submit" disabled={saving()}>{saving() ? "Saving…" : "Save"}</button>
        </form>
      </Show>
      <Show when={page() === "General Settings" || page() === "Data and Storage"}>
        <section class="account-group">
          <For each={page() === "General Settings" ? ["enterSends", "linkPreviews"] as const : ["inlineImages", "optimizePhotos"] as const}>
            {(key) => <label class="preference">
              {settings[key]}
              <input type="checkbox" role="switch" checked={props.preferences[key]}
                onChange={(event) => change(key, event.currentTarget.checked)} />
            </label>}
          </For>
          <Show when={page() === "Data and Storage"}><p>JPEG photos over 1 MB can be reduced to 1920 px on the longest side. Send as a document to keep the original.</p></Show>
          <p>These preferences apply to this browser.</p>
          <Show when={storageError()}><p role="alert">Changes apply to this session only.</p></Show>
        </section>
      </Show>
      <Show when={page() === "Privacy and Security"}><Privacy client={props.client} /></Show>
      <Show when={page() === "Notifications"}>
        <section class="account-group">
          <Notification client={props.client} scope="PrivateChats" label="Private Chats" />
          <Notification client={props.client} scope="GroupChats" label="Groups" />
          <Notification client={props.client} scope="ChannelChats" label="Channels" />
          <p>These defaults sync across Telegram. Individual chat overrides still apply. Turning notifications on clears an existing timed mute.</p>
        </section>
      </Show>
      <Show when={page() === "Devices"}>
        <section class="account-group">
          <Show when={!devices() && !failure()}><p>Loading devices…</p></Show>
          <For each={devices() ?? []}>{(device) => <div class="account-device">
            <strong>{device.device_model}</strong>
            <p>{device.application_name} {device.application_version}</p>
            <p>{[device.location, device.is_current ? "This device" : new Date(device.last_active_date * 1000).toLocaleString()].filter(Boolean).join(" · ")}</p>
          </div>}</For>
          <Show when={failure()}><button type="button" class="account-row" onClick={() => void loadDevices()}>Retry</button></Show>
        </section>
      </Show>
      <Show when={page() === "Log Out"}>
        <section class="account-group">
          <p>Log out of Telegram on this device?</p>
          <button class="account-row danger" type="button" disabled={props.busy} onClick={props.signOut}>Log Out</button>
          <button class="account-row" type="button" onClick={() => navigate()}>Cancel</button>
        </section>
      </Show>
      <Show when={bioError() && ["Profile", "Settings", "Edit Profile"].includes(page())}>
        <button type="button" class="account-row" onClick={() => void loadBio()}>Couldn’t load bio. Retry</button>
      </Show>
      <Show when={failure()}><p role="alert">{failure()}</p></Show>
    </div>
  </aside>;
}

function Privacy(props: { client: Telegram }) {
  const [items, setItems] = createSignal<string[][]>();
  const [failure, setFailure] = createSignal("");
  async function load() {
    setFailure("");
    try { setItems(await props.client.privacyOverview()); }
    catch (error) { setFailure(errorText(error)); }
  }
  onSettled(() => { void load(); });
  return <section class="account-group">
    <Show when={!items() && !failure()}><p>Loading privacy settings…</p></Show>
    <For each={items() ?? []}>{([name, value]) => <div class="account-device">
      <strong>{name}</strong><p>{value}</p>
    </div>}</For>
    <Show when={items()}><p>Use the official Telegram app to change these settings or review custom exceptions.</p></Show>
    <Show when={failure()}><p role="alert">{failure()}</p>
      <button class="account-row" type="button" onClick={() => void load()}>Retry</button>
    </Show>
  </section>;
}

function Notification(props: { client: Telegram; scope: NotificationScope; label: string }) {
  const [enabled, setEnabled] = createSignal<boolean>();
  const [pending, setPending] = createSignal(true);
  const [failure, setFailure] = createSignal("");
  async function sync(value?: boolean) {
    setPending(true);
    setFailure("");
    try { setEnabled(await props.client.notifications(props.scope, value)); }
    catch (error) { setFailure(errorText(error)); }
    finally { setPending(false); }
  }
  onSettled(() => { void sync(); });
  return <>
    <label class="preference">{props.label}
      <input type="checkbox" role="switch" disabled={pending() || enabled() === undefined}
        checked={enabled() === true} onChange={(event) => {
          const next = event.currentTarget.checked;
          event.currentTarget.checked = enabled() === true;
          void sync(next);
        }} />
    </label>
    <Show when={failure()}><p role="alert">{failure()}</p>
      <button class="account-row" type="button" onClick={() => void sync()}>Reload {props.label}</button>
    </Show>
  </>;
}
