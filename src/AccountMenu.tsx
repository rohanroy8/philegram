import { For, Show, createSignal, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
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
import { LanguageSettings } from "./LanguageSettings";
import { t, uiLanguage } from "./i18n";
import { InterfaceSettings } from "./InterfaceSettings";
import type { FileSizeUnit, Preferences } from "./interface-preferences";
import { fileSize } from "./localized-inbox";
import type { TextKey } from "./locales/en";
import { ThemeSettings } from "./ThemeSettings";
import type { AppearanceSettings } from "./appearance";
import type { Folder, FolderAppearance } from "./inbox";
import type { PersonalFolder } from "./workspaces";

const settings = {
  inlineImages: "loadInlineImages",
  linkPreviews: "includeLinkPreviewsInMessagesISend",
  optimizePhotos: "reduceLargeJpegPhotosBeforeSending",
  enterSends: "pressEnterToSend",
} as const;

const privacyFields: Array<{ key: PrivacySettingKey; label: TextKey; allowNobody: boolean }> = [
  { key: "ShowPhoneNumber", label: "phoneNumber2", allowNobody: true },
  { key: "AllowFindingByPhoneNumber", label: "findByPhoneNumber", allowNobody: false },
  { key: "ShowStatus", label: "lastSeenOnline", allowNobody: true },
  { key: "ShowProfilePhoto", label: "profilePhotos", allowNobody: true },
  { key: "ShowBio", label: "bio", allowNobody: true },
  { key: "ShowLinkInForwardedMessages", label: "forwardedMessages", allowNobody: true },
  { key: "AllowCalls", label: "calls", allowNobody: true },
  { key: "AllowChatInvites", label: "groupsChannels", allowNobody: true },
];

const connectionLabels: Record<string, TextKey> = {
  Connected: "online", Connecting: "connecting", Offline: "offline", Syncing: "syncing",
};

const pageLabels = {
  "Menu": "menu",
  "Edit Profile": "editProfile",
  "Profile": "profile",
  "Settings": "settings",
  "Devices": "devices",
  "Data and Storage": "dataAndStorage",
  "Privacy and Security": "privacyAndSecurity",
  "Themes and Chats": "themesAndChats",
  "Interface": "interface",
  "Language": "language",
  "Chat Folders": "chatFolders",
  "Personal Folder Sync": "personalFolderSync",
  "General Settings": "generalSettings",
  "Notifications": "notifications",
  "Log Out": "logOut",
} satisfies Record<string, TextKey>;

export type AccountPage = "Menu" | "Profile" | "Settings";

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
  personalFolderSync: JSX.Element;
  close(): void;
  signOut(): void;
  busy: boolean;
}) {
  type Page = AccountPage | "Edit Profile" | "General Settings" | "Themes and Chats" | "Interface" | "Language" | "Chat Folders" | "Personal Folder Sync" | "Data and Storage" | "Notifications" | "Privacy and Security" | "Devices" | "Log Out";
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

  function change<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    const preferences = { ...props.preferences, [key]: value };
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
    if (!field("first")) return setFailure(t("enterYourFirstName"));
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
      {t(pageLabels[label])}
    </button>;
  }

  const otherDevices = () => (devices() ?? []).filter((d) => !d.is_current);

  return <aside class="account-panel" aria-labelledby="account-title" onKeyDown={(event) => {
    if (event.key === "Escape" && !saving()) { event.preventDefault(); navigate(); }
  }}>
    <header>
      <button class="account-action account-back" type="button" aria-label={t("back")} disabled={saving()}
        ref={(node) => { backButton = node; }} onClick={() => navigate()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>
      </button>
      <h2 id="account-title">{t(pageLabels[page()])}</h2>
      <Show when={page() === "Profile" || page() === "Settings"}>
        <button class="account-action" type="button" aria-label={t("editProfile")} title={t("editProfile")} onClick={() => navigate("Edit Profile")}>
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
            <small>{t(connectionLabels[props.connection] ?? "connecting")}</small>
          </div>
          <Show when={page() !== "Menu"}>
            <dl>
              <Show when={props.account.phone}><dt>{t("phone")}</dt><dd>+{props.account.phone}</dd></Show>
              <Show when={props.account.username}><dt>{t("username")}</dt><dd>@{props.account.username}</dd></Show>
              <Show when={bio()}><dt>{t("bio")}</dt><dd>{bio()}</dd></Show>
              <Show when={page() === "Profile"}><dt>{t("telegramId")}</dt><dd>{props.account.id}</dd></Show>
            </dl>
          </Show>
        </section>
        <nav class="account-group" aria-label={t("account")}>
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
            {row("Interface", "M4 7h16M4 12h16M4 17h16M8 5v4m8 1v4m-6 1v4")}
            {row("Language", "M3 5h12m-6-2v2m-4 3c1 4 4 7 8 9m0-12c-1 6-5 10-10 12m10 4 5-11 5 11m-8-4h6")}
            {row("Chat Folders", "M3 7h6l2 2h10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z")}
            {row("Personal Folder Sync", "M20 7v5h-5M4 17v-5h5M6 8a7 7 0 0 1 12-2l2 6M4 12l2 6a7 7 0 0 0 12-2")}
            {row("General Settings", "M4 5h16v12H9l-5 4zM8 9h8M8 13h5")}
            {row("Notifications", "M5 16V10a7 7 0 0 1 14 0v6l2 2H3zM10 21h4")}
            {row("Log Out", "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5")}
          </Show>
        </nav>
      </Show>
      <Show when={page() === "Edit Profile"}>
        <form class="account-group account-form" onSubmit={(event) => { event.preventDefault(); void save(event.currentTarget); }}>
          <label>{t("profilePhotoJpeg")}<input type="file" name="photo" accept="image/jpeg" /></label>
          <label>{t("firstName")}<input required name="first" maxlength="64" value={props.account.firstName ?? ""} /></label>
          <label>{t("lastName")}<input name="last" maxlength="64" value={props.account.lastName ?? ""} /></label>
          <label>{t("bio")}<textarea name="bio" disabled={bio() === undefined} value={bio() ?? ""} /></label>
          <label>{t("username")}<input name="username" autocomplete="off" value={props.account.editableUsername ?? ""} /></label>
          <p>{t("peopleCanFindYouByYourPublicUsernameClear")}</p>
          <button class="account-primary" type="submit" disabled={saving()}>{saving() ? t("saving") : t("save")}</button>
        </form>
      </Show>
      <Show when={page() === "General Settings"}>
        <section class="account-group">
          <h3 class="account-section-title">{t("messagingThisBrowser")}</h3>
          <For each={["enterSends", "linkPreviews"] as const}>
            {(key) => <label class="preference">
              {t(settings[key])}
              <input type="checkbox" role="switch" checked={props.preferences[key]}
                onChange={(event) => change(key, event.currentTarget.checked)} />
            </label>}
          </For>
          <Show when={storageError()}><p role="alert">{t("changesApplyToThisSessionOnly")}</p></Show>
        </section>
        <ArchiveSection client={props.client} />
      </Show>
      <Show when={page() === "Data and Storage"}>
        <section class="account-group">
          <h3 class="account-section-title">{t("mediaThisBrowser")}</h3>
          <For each={["inlineImages", "optimizePhotos"] as const}>
            {(key) => <label class="preference">
              {t(settings[key])}
              <input type="checkbox" role="switch" checked={props.preferences[key]}
                onChange={(event) => change(key, event.currentTarget.checked)} />
            </label>}
          </For>
          <p>{t("jpegPhotosOver1MbCanBeReducedTo")}</p>
          <Show when={storageError()}><p role="alert">{t("changesApplyToThisSessionOnly")}</p></Show>
        </section>
        <StorageSection client={props.client} unit={props.preferences.fileSizeUnit} />
      </Show>
      <Show when={page() === "Language"}><LanguageSettings /></Show>
      <Show when={page() === "Interface"}>
        <InterfaceSettings preferences={props.preferences} change={change} />
        <Show when={storageError()}><p role="alert">{t("changesApplyToThisSessionOnly")}</p></Show>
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
      <Show when={page() === "Personal Folder Sync"}>
        <div class="account-group">{props.personalFolderSync}</div>
      </Show>
      <Show when={page() === "Privacy and Security"}><Privacy client={props.client} /></Show>
      <Show when={page() === "Notifications"}>
        <Notification client={props.client} scope="PrivateChats" label={t("privateChats")} />
        <Notification client={props.client} scope="GroupChats" label={t("groups")} />
        <Notification client={props.client} scope="ChannelChats" label={t("channels")} />
        <section class="account-group">
          <p>{t("theseDefaultsSyncAcrossTelegramIndividualChatOverridesStill")}</p>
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
                  {t("terminateOtherSessionsCount", { count: uiLanguage().formatNumber(otherDevices().length) })}
                </button>
              }
            >
              <p>{t(otherDevices().length === 1 ? "signOutOneSession" : "signOutOtherSessions", { count: uiLanguage().formatNumber(otherDevices().length) })}</p>
              <button type="button" class="account-row danger" disabled={Boolean(terminatingId())}
                onClick={() => void terminateAllOther()}>
                {terminatingId() === "all" ? t("terminating") : t("confirmTerminateAll")}
              </button>
              <button type="button" class="account-row" disabled={Boolean(terminatingId())}
                onClick={() => setConfirmTerminateAll(false)}>
                {t("cancel")}
              </button>
            </Show>
          </section>
        </Show>
        <section class="account-group">
          <Show when={!devices() && !failure()}><p>{t("loadingDevices")}</p></Show>
          <For each={devices() ?? []}>{(device) => <div class="account-device account-device-row">
            <div>
              <strong>{device.device_model}</strong>
              <p>{device.application_name} {device.application_version}</p>
              <p>{[device.location, device.is_current ? t("thisDevice") : new Date(device.last_active_date * 1000).toLocaleString(uiLanguage().formatLocale())].filter(Boolean).join(" · ")}</p>
            </div>
            <Show when={!device.is_current}>
              <button type="button" class="account-chip danger" disabled={Boolean(terminatingId())}
                onClick={() => void terminateSession(device.id)}>
                {terminatingId() === device.id ? t("ending") : t("end")}
              </button>
            </Show>
          </div>}</For>
          <Show when={failure()}><button type="button" class="account-row" onClick={() => void loadDevices()}>{t("languageRetry")}</button></Show>
        </section>
      </Show>
      <Show when={page() === "Log Out"}>
        <section class="account-group">
          <p>{t("logOutOfTelegramOnThisDevice")}</p>
          <button class="account-row danger" type="button" disabled={props.busy} onClick={props.signOut}>{t("logOut")}</button>
          <button class="account-row" type="button" onClick={() => navigate()}>{t("cancel")}</button>
        </section>
      </Show>
      <Show when={bioError() && ["Profile", "Settings", "Edit Profile"].includes(page())}>
        <button type="button" class="account-row" onClick={() => void loadBio()}>{t("couldnTLoadBioRetry")}</button>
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
    <Show when={!state() && !failure()}><p>{t("loadingArchiveSettings")}</p></Show>
    <Show when={state()}>
      {(current) => <>
        <label class="preference">{t("archiveAndMuteNewChatsFromNonContacts")}
          <input type="checkbox" role="switch" disabled={pending()} checked={current().archiveAndMuteUnknown}
            onChange={(event) => void toggle("archiveAndMuteUnknown", event.currentTarget.checked)} />
        </label>
        <label class="preference">{t("keepUnmutedChatsArchived")}
          <input type="checkbox" role="switch" disabled={pending()} checked={current().keepUnmutedArchived}
            onChange={(event) => void toggle("keepUnmutedArchived", event.currentTarget.checked)} />
        </label>
        <label class="preference">{t("keepArchivedChatsFromFolders")}
          <input type="checkbox" role="switch" disabled={pending()} checked={current().keepFoldersArchived}
            onChange={(event) => void toggle("keepFoldersArchived", event.currentTarget.checked)} />
        </label>
      </>}
    </Show>
    <Show when={failure()}>
      <p role="alert">{failure()}</p>
      <button class="account-row" type="button" onClick={() => void load()}>{t("languageRetry")}</button>
    </Show>
  </section>;
}

function StorageSection(props: { client: Telegram; unit: FileSizeUnit }) {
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
    <h3 class="account-section-title">{t("localCache")}</h3>
    <Show when={!usage() && !failure()}><p>{t("checkingLocalStorage")}</p></Show>
    <Show when={usage()}>
      {(stats) => <>
        <div class="account-device">
          <strong>{t("cachedMedia")}</strong>
          <p>{t(stats().fileCount === 1 ? "sizeAcrossCountFile" : "sizeAcrossCountFiles", { size: fileSize(stats().filesSize, props.unit, true), count: uiLanguage().formatNumber(stats().fileCount) })}</p>
        </div>
        <div class="account-device">
          <strong>{t("localMessageDatabase")}</strong>
          <p>{fileSize(stats().databaseSize, props.unit, true)}</p>
        </div>
        <button type="button" class="account-row danger" disabled={busy()} onClick={() => void clearCache()}>
          {busy() ? t("clearingCache") : t("clearCachedMedia")}
        </button>
      </>}
    </Show>
    <Show when={failure()}>
      <p role="alert">{failure()}</p>
      <button class="account-row" type="button" onClick={() => void load()}>{t("languageRetry")}</button>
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
      <section class="account-group"><p>{t("loadingPrivacySettings")}</p></section>
    </Show>
    <Show when={state()}>
      {(current) => <>
        <section class="account-group">
          <h3 class="account-section-title">{t("security")}</h3>
          <div class="account-device">
            <strong>{t("twoStepVerification")}</strong>
            <p>{current().twoStep ? t("on") : t("off")}</p>
          </div>
          <label class="account-select">
            <span>{t("autoDeleteNewChats")}</span>
            <select disabled={busy()} value={String(current().autoDeleteSeconds)}
              onChange={(event) => void updateAutoDelete(Number(event.currentTarget.value))}>
              <option value="0">{t("off")}</option>
              <option value="86400">{t("label1Day")}</option>
              <option value="604800">{t("label1Week")}</option>
              <option value="2678400">{t("label1Month")}</option>
            </select>
          </label>
          <label class="account-select">
            <span>{t("deleteAccountIfAwayFor")}</span>
            <select disabled={busy()} value={String(current().accountTtlDays)}
              onChange={(event) => void updateAccountTtl(Number(event.currentTarget.value))}>
              <option value="30">{t("label1Month")}</option>
              <option value="90">{t("label3Months")}</option>
              <option value="180">{t("label6Months")}</option>
              <option value="365">{t("label1Year")}</option>
            </select>
          </label>
        </section>
        <section class="account-group">
          <h3 class="account-section-title">{t("privacy")}</h3>
          <For each={privacyFields}>
            {(field) => {
              const value = () => current().rules[field.key];
              return <label class="account-select">
                <span>{t(field.label)}</span>
                <select disabled={busy()} value={value()} onChange={(event) => {
                  const next = event.currentTarget.value as Exclude<PrivacyAudience, "Custom">;
                  if (next === "Everybody" || next === "My contacts" || next === "Nobody") {
                    void updateRule(field.key, next);
                  }
                }}>
                  <Show when={value() === "Custom"}><option value="Custom" disabled>{t("custom")}</option></Show>
                  <option value="Everybody">{t("everybody")}</option>
                  <option value="My contacts">{t("myContacts")}</option>
                  <Show when={field.allowNobody}><option value="Nobody">{t("nobody")}</option></Show>
                </select>
              </label>;
            }}
          </For>
          <p>{t("selectingAPresetReplacesCustomPerUserExceptionsManage")}</p>
        </section>
      </>}
    </Show>
    <Show when={failure()}>
      <section class="account-group">
        <p role="alert">{failure()}</p>
        <button class="account-row" type="button" onClick={() => void load()}>{t("languageRetry")}</button>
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
    <Show when={!detail() && !failure()}><p>{t("loading")}</p></Show>
    <Show when={detail()}>
      {(current) => <>
        <label class="preference">{t("notifications")}
          <input type="checkbox" role="switch" disabled={pending()} checked={current().enabled}
            onChange={(event) => void update({ enabled: event.currentTarget.checked })} />
        </label>
        <label class="preference">{t("showMessagePreview")}
          <input type="checkbox" role="switch" disabled={pending()} checked={current().showPreview}
            onChange={(event) => void update({ showPreview: event.currentTarget.checked })} />
        </label>
        <Show when={props.scope === "GroupChats"}>
          <label class="preference">{t("pinnedMessages")}
            <input type="checkbox" role="switch" disabled={pending()} checked={current().pinnedMessages}
              onChange={(event) => void update({ pinnedMessages: event.currentTarget.checked })} />
          </label>
          <label class="preference">{t("mentions")}
            <input type="checkbox" role="switch" disabled={pending()} checked={current().mentions}
              onChange={(event) => void update({ mentions: event.currentTarget.checked })} />
          </label>
        </Show>
      </>}
    </Show>
    <Show when={failure()}>
      <p role="alert">{failure()}</p>
      <button class="account-row" type="button" onClick={() => void load()}>{t("reload")} {props.label}</button>
    </Show>
  </section>;
}
