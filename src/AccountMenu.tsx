import { For, Show, createSignal, onSettled } from "solid-js";
import {
  errorText,
  type Account,
  type ArchiveSettings,
  type Device,
  type NotificationDetail,
  type NotificationScope,
  type PrivacyAudience,
  type PrivacySettingKey,
  type PrivacyState,
  type StorageUsage,
  type Telegram,
} from "./telegram";
import { Avatar } from "./InlineImage";
import { FolderSettings, type PersonalFolderActions } from "./FolderSettings";
import { ThemeSettings } from "./ThemeSettings";
import type { AppearanceSettings } from "./appearance";
import type { Folder, FolderAppearance } from "./inbox";
import type { PersonalFolder } from "./workspaces";

const settings = {
  inlineImages: "Load inline images",
  linkPreviews: "Include link previews in messages I send",
  optimizePhotos: "Reduce large JPEG photos before sending",
  enterSends: "Press Enter to send",
};

const privacyFields: Array<{ key: PrivacySettingKey; label: string; allowNobody: boolean }> = [
  { key: "ShowPhoneNumber", label: "Phone Number", allowNobody: true },
  { key: "AllowFindingByPhoneNumber", label: "Find by Phone Number", allowNobody: false },
  { key: "ShowStatus", label: "Last Seen & Online", allowNobody: true },
  { key: "ShowProfilePhoto", label: "Profile Photos", allowNobody: true },
  { key: "ShowBio", label: "Bio", allowNobody: true },
  { key: "ShowLinkInForwardedMessages", label: "Forwarded Messages", allowNobody: true },
  { key: "AllowCalls", label: "Calls", allowNobody: true },
  { key: "AllowChatInvites", label: "Groups & Channels", allowNobody: true },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[index]}`;
}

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
  folderAppearance: FolderAppearance;
  updateFolderAppearance(next: FolderAppearance): void;
  appearance: AppearanceSettings;
  updateAppearance(next: AppearanceSettings): void;
  wallpaperUrl?: string;
  saveWallpaper(file: File): Promise<void>;
  removeWallpaper(): Promise<void>;
  telegramFolders: readonly Folder[];
  personalFolders: readonly PersonalFolder[];
  personalFolderActions: PersonalFolderActions;
  close(): void;
  signOut(): void;
  busy: boolean;
}) {
  type Page = AccountPage | "Edit Profile" | "General Settings" | "Themes and Chats" | "Chat Folders" | "Data and Storage" | "Notifications" | "Privacy and Security" | "Devices" | "Log Out";
  const [stack, setStack] = createSignal<Page[]>([]);
  const page = () => stack().at(-1) ?? props.page;
  const [storageError, setStorageError] = createSignal(false);
  const [bio, setBio] = createSignal<string>();
  const [bioError, setBioError] = createSignal("");
  const [devices, setDevices] = createSignal<Device[]>();
  const [terminatingId, setTerminatingId] = createSignal("");
  const [confirmTerminateAll, setConfirmTerminateAll] = createSignal(false);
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
    setConfirmTerminateAll(false);
    try { setDevices(await props.client.devices()); }
    catch (error) { setFailure(errorText(error)); }
  }

  async function terminateSession(id: string) {
    if (terminatingId()) return;
    setTerminatingId(id);
    setFailure("");
    try {
      await props.client.terminateDevice(id);
      if (closed) return;
      setDevices((list) => list?.filter((d) => d.id !== id));
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setTerminatingId("");
    }
  }

  async function terminateAllOther() {
    if (terminatingId()) return;
    setTerminatingId("all");
    setFailure("");
    try {
      await props.client.terminateOtherDevices();
      if (closed) return;
      setConfirmTerminateAll(false);
      setDevices((list) => list?.filter((d) => d.is_current));
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setTerminatingId("");
    }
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
    setConfirmTerminateAll(false);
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

  const otherDevices = () => (devices() ?? []).filter((d) => !d.is_current);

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
            {row("Devices", "M3 5h17v12H3zM8 21h8m-4-4v4")}
            {row("Data and Storage", "M12 3v9h9A9 9 0 1 1 12 3M15 3v6h6a8 8 0 0 0-6-6")}
            {row("Privacy and Security", "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3")}
            {row("Themes and Chats", "M12 3a9 9 0 0 0 0 18h1.5a2 2 0 0 0 0-4H12a2 2 0 0 1 0-4h6a3 3 0 0 0 3-3 7 7 0 0 0-9-7z")}
            {row("Chat Folders", "M3 7h6l2 2h10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z")}
            {row("General Settings", "M4 5h16v12H9l-5 4zM8 9h8M8 13h5")}
            {row("Notifications", "M5 16V10a7 7 0 0 1 14 0v6l2 2H3zM10 21h4")}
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
      <Show when={page() === "General Settings"}>
        <section class="account-group">
          <h3 class="account-section-title">Messaging (this browser)</h3>
          <For each={["enterSends", "linkPreviews"] as const}>
            {(key) => <label class="preference">
              {settings[key]}
              <input type="checkbox" role="switch" checked={props.preferences[key]}
                onChange={(event) => change(key, event.currentTarget.checked)} />
            </label>}
          </For>
          <Show when={storageError()}><p role="alert">Changes apply to this session only.</p></Show>
        </section>
        <ArchiveSection client={props.client} />
      </Show>
      <Show when={page() === "Data and Storage"}>
        <section class="account-group">
          <h3 class="account-section-title">Media (this browser)</h3>
          <For each={["inlineImages", "optimizePhotos"] as const}>
            {(key) => <label class="preference">
              {settings[key]}
              <input type="checkbox" role="switch" checked={props.preferences[key]}
                onChange={(event) => change(key, event.currentTarget.checked)} />
            </label>}
          </For>
          <p>JPEG photos over 1 MB can be reduced to 1920 px on the longest side. Send as a document to keep the original.</p>
          <Show when={storageError()}><p role="alert">Changes apply to this session only.</p></Show>
        </section>
        <StorageSection client={props.client} />
      </Show>
      <Show when={page() === "Themes and Chats"}>
        <ThemeSettings
          accountId={props.account.id}
          appearance={props.appearance}
          updateAppearance={props.updateAppearance}
          wallpaperUrl={props.wallpaperUrl}
          saveWallpaper={props.saveWallpaper}
          removeWallpaper={props.removeWallpaper}
        />
      </Show>
      <Show when={page() === "Chat Folders"}>
        <FolderSettings
          client={props.client}
          accountId={props.account.id}
          appearance={props.folderAppearance}
          updateAppearance={props.updateFolderAppearance}
          telegramFolders={props.telegramFolders}
          personalFolders={props.personalFolders}
          personalActions={props.personalFolderActions}
        />
      </Show>
      <Show when={page() === "Privacy and Security"}><Privacy client={props.client} /></Show>
      <Show when={page() === "Notifications"}>
        <Notification client={props.client} scope="PrivateChats" label="Private Chats" />
        <Notification client={props.client} scope="GroupChats" label="Groups" />
        <Notification client={props.client} scope="ChannelChats" label="Channels" />
        <section class="account-group">
          <p>These defaults sync across Telegram. Individual chat overrides still apply. Turning notifications on clears an existing timed mute.</p>
        </section>
      </Show>
      <Show when={page() === "Devices"}>
        <Show when={otherDevices().length > 0}>
          <section class="account-group">
            <Show
              when={confirmTerminateAll()}
              fallback={
                <button type="button" class="account-row danger" disabled={Boolean(terminatingId())}
                  onClick={() => setConfirmTerminateAll(true)}>
                  Terminate all other sessions ({otherDevices().length})
                </button>
              }
            >
              <p>Sign out all {otherDevices().length} other active sessions?</p>
              <button type="button" class="account-row danger" disabled={Boolean(terminatingId())}
                onClick={() => void terminateAllOther()}>
                {terminatingId() === "all" ? "Terminating…" : "Confirm terminate all"}
              </button>
              <button type="button" class="account-row" disabled={Boolean(terminatingId())}
                onClick={() => setConfirmTerminateAll(false)}>
                Cancel
              </button>
            </Show>
          </section>
        </Show>
        <section class="account-group">
          <Show when={!devices() && !failure()}><p>Loading devices…</p></Show>
          <For each={devices() ?? []}>{(device) => <div class="account-device account-device-row">
            <div>
              <strong>{device.device_model}</strong>
              <p>{device.application_name} {device.application_version}</p>
              <p>{[device.location, device.is_current ? "This device" : new Date(device.last_active_date * 1000).toLocaleString()].filter(Boolean).join(" · ")}</p>
            </div>
            <Show when={!device.is_current}>
              <button type="button" class="account-chip danger" disabled={Boolean(terminatingId())}
                onClick={() => void terminateSession(device.id)}>
                {terminatingId() === device.id ? "Ending…" : "End"}
              </button>
            </Show>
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

function ArchiveSection(props: { client: Telegram }) {
  const [state, setState] = createSignal<ArchiveSettings>();
  const [pending, setPending] = createSignal(true);
  const [failure, setFailure] = createSignal("");

  async function load() {
    setPending(true);
    setFailure("");
    try { setState(await props.client.archiveSettings()); }
    catch (error) { setFailure(errorText(error)); }
    finally { setPending(false); }
  }

  async function toggle(key: keyof ArchiveSettings, checked: boolean) {
    const current = state();
    if (!current || pending()) return;
    const next = { ...current, [key]: checked };
    setPending(true);
    setFailure("");
    try {
      await props.client.setArchiveSettings(next);
      setState(next);
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setPending(false);
    }
  }

  onSettled(() => { void load(); });

  return <section class="account-group">
    <h3 class="account-section-title">Archive & Chat List (synced)</h3>
    <Show when={!state() && !failure()}><p>Loading archive settings…</p></Show>
    <Show when={state()}>
      {(current) => <>
        <label class="preference">Archive and mute new chats from non-contacts
          <input type="checkbox" role="switch" disabled={pending()} checked={current().archiveAndMuteUnknown}
            onChange={(event) => void toggle("archiveAndMuteUnknown", event.currentTarget.checked)} />
        </label>
        <label class="preference">Keep unmuted chats archived
          <input type="checkbox" role="switch" disabled={pending()} checked={current().keepUnmutedArchived}
            onChange={(event) => void toggle("keepUnmutedArchived", event.currentTarget.checked)} />
        </label>
        <label class="preference">Keep archived chats from folders
          <input type="checkbox" role="switch" disabled={pending()} checked={current().keepFoldersArchived}
            onChange={(event) => void toggle("keepFoldersArchived", event.currentTarget.checked)} />
        </label>
      </>}
    </Show>
    <Show when={failure()}>
      <p role="alert">{failure()}</p>
      <button class="account-row" type="button" onClick={() => void load()}>Retry</button>
    </Show>
  </section>;
}

function StorageSection(props: { client: Telegram }) {
  const [usage, setUsage] = createSignal<StorageUsage>();
  const [busy, setBusy] = createSignal(true);
  const [failure, setFailure] = createSignal("");

  async function load() {
    setBusy(true);
    setFailure("");
    try { setUsage(await props.client.storageUsage()); }
    catch (error) { setFailure(errorText(error)); }
    finally { setBusy(false); }
  }

  async function clearCache() {
    if (busy()) return;
    setBusy(true);
    setFailure("");
    try { setUsage(await props.client.clearStorageCache()); }
    catch (error) { setFailure(errorText(error)); }
    finally { setBusy(false); }
  }

  onSettled(() => { void load(); });

  return <section class="account-group">
    <h3 class="account-section-title">Local Cache</h3>
    <Show when={!usage() && !failure()}><p>Checking local storage…</p></Show>
    <Show when={usage()}>
      {(stats) => <>
        <div class="account-device">
          <strong>Cached media</strong>
          <p>{formatBytes(stats().filesSize)} across {stats().fileCount} {stats().fileCount === 1 ? "file" : "files"}</p>
        </div>
        <div class="account-device">
          <strong>Local message database</strong>
          <p>{formatBytes(stats().databaseSize)}</p>
        </div>
        <button type="button" class="account-row danger" disabled={busy()} onClick={() => void clearCache()}>
          {busy() ? "Clearing cache…" : "Clear cached media"}
        </button>
      </>}
    </Show>
    <Show when={failure()}>
      <p role="alert">{failure()}</p>
      <button class="account-row" type="button" onClick={() => void load()}>Retry</button>
    </Show>
  </section>;
}

function Privacy(props: { client: Telegram }) {
  const [state, setState] = createSignal<PrivacyState>();
  const [busy, setBusy] = createSignal(true);
  const [failure, setFailure] = createSignal("");

  async function load() {
    setBusy(true);
    setFailure("");
    try { setState(await props.client.privacyState()); }
    catch (error) { setFailure(errorText(error)); }
    finally { setBusy(false); }
  }

  async function updateRule(key: PrivacySettingKey, value: Exclude<PrivacyAudience, "Custom">) {
    if (busy()) return;
    setBusy(true);
    setFailure("");
    try {
      await props.client.setPrivacyRule(key, value);
      setState((prev) => prev ? { ...prev, rules: { ...prev.rules, [key]: value } } : prev);
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function updateAutoDelete(seconds: number) {
    if (busy()) return;
    setBusy(true);
    setFailure("");
    try {
      await props.client.setDefaultAutoDelete(seconds);
      setState((prev) => prev ? { ...prev, autoDeleteSeconds: seconds } : prev);
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function updateAccountTtl(days: number) {
    if (busy()) return;
    setBusy(true);
    setFailure("");
    try {
      await props.client.setAccountTtl(days);
      setState((prev) => prev ? { ...prev, accountTtlDays: days } : prev);
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  onSettled(() => { void load(); });

  return <>
    <Show when={!state() && !failure()}>
      <section class="account-group"><p>Loading privacy settings…</p></section>
    </Show>
    <Show when={state()}>
      {(current) => <>
        <section class="account-group">
          <h3 class="account-section-title">Security</h3>
          <div class="account-device">
            <strong>Two-Step Verification</strong>
            <p>{current().twoStep ? "On" : "Off"}</p>
          </div>
          <label class="account-select">
            <span>Auto-delete new chats</span>
            <select disabled={busy()} value={String(current().autoDeleteSeconds)}
              onChange={(event) => void updateAutoDelete(Number(event.currentTarget.value))}>
              <option value="0">Off</option>
              <option value="86400">1 day</option>
              <option value="604800">1 week</option>
              <option value="2678400">1 month</option>
            </select>
          </label>
          <label class="account-select">
            <span>Delete account if away for</span>
            <select disabled={busy()} value={String(current().accountTtlDays)}
              onChange={(event) => void updateAccountTtl(Number(event.currentTarget.value))}>
              <option value="30">1 month</option>
              <option value="90">3 months</option>
              <option value="180">6 months</option>
              <option value="365">1 year</option>
            </select>
          </label>
        </section>
        <section class="account-group">
          <h3 class="account-section-title">Privacy</h3>
          <For each={privacyFields}>
            {(field) => {
              const value = () => current().rules[field.key];
              return <label class="account-select">
                <span>{field.label}</span>
                <select disabled={busy()} value={value()} onChange={(event) => {
                  const next = event.currentTarget.value as Exclude<PrivacyAudience, "Custom">;
                  if (next === "Everybody" || next === "My contacts" || next === "Nobody") {
                    void updateRule(field.key, next);
                  }
                }}>
                  <Show when={value() === "Custom"}><option value="Custom" disabled>Custom</option></Show>
                  <option value="Everybody">Everybody</option>
                  <option value="My contacts">My contacts</option>
                  <Show when={field.allowNobody}><option value="Nobody">Nobody</option></Show>
                </select>
              </label>;
            }}
          </For>
          <p>Selecting a preset replaces custom per-user exceptions. Manage Two-Step Verification passwords in an official Telegram app.</p>
        </section>
      </>}
    </Show>
    <Show when={failure()}>
      <section class="account-group">
        <p role="alert">{failure()}</p>
        <button class="account-row" type="button" onClick={() => void load()}>Retry</button>
      </section>
    </Show>
  </>;
}

function Notification(props: { client: Telegram; scope: NotificationScope; label: string }) {
  const [detail, setDetail] = createSignal<NotificationDetail>();
  const [pending, setPending] = createSignal(true);
  const [failure, setFailure] = createSignal("");

  async function load() {
    setPending(true);
    setFailure("");
    try { setDetail(await props.client.notificationDetail(props.scope)); }
    catch (error) { setFailure(errorText(error)); }
    finally { setPending(false); }
  }

  async function update(patch: Partial<NotificationDetail>) {
    if (pending()) return;
    setPending(true);
    setFailure("");
    try { setDetail(await props.client.setNotificationDetail(props.scope, patch)); }
    catch (error) { setFailure(errorText(error)); }
    finally { setPending(false); }
  }

  onSettled(() => { void load(); });

  return <section class="account-group">
    <h3 class="account-section-title">{props.label}</h3>
    <Show when={!detail() && !failure()}><p>Loading…</p></Show>
    <Show when={detail()}>
      {(current) => <>
        <label class="preference">Notifications
          <input type="checkbox" role="switch" disabled={pending()} checked={current().enabled}
            onChange={(event) => void update({ enabled: event.currentTarget.checked })} />
        </label>
        <label class="preference">Show message preview
          <input type="checkbox" role="switch" disabled={pending()} checked={current().showPreview}
            onChange={(event) => void update({ showPreview: event.currentTarget.checked })} />
        </label>
        <Show when={props.scope === "GroupChats"}>
          <label class="preference">Pinned messages
            <input type="checkbox" role="switch" disabled={pending()} checked={current().pinnedMessages}
              onChange={(event) => void update({ pinnedMessages: event.currentTarget.checked })} />
          </label>
          <label class="preference">Mentions
            <input type="checkbox" role="switch" disabled={pending()} checked={current().mentions}
              onChange={(event) => void update({ mentions: event.currentTarget.checked })} />
          </label>
        </Show>
      </>}
    </Show>
    <Show when={failure()}>
      <p role="alert">{failure()}</p>
      <button class="account-row" type="button" onClick={() => void load()}>Reload {props.label}</button>
    </Show>
  </section>;
}
