import { isolateText } from "./i18n";
import type { TextKey } from "./locales/en";
import { t } from "./i18n";
import { For, Show, createSignal, onSettled } from "solid-js";
import type {
  Folder,
  FolderAppearance,
  FolderBadgeMode,
  FolderLabelMode,
  FolderPosition,
  RecommendedTelegramFolder,
  TelegramFolderDetails,
  TelegramFolderFlags,
} from "./inbox";
import { defaultTelegramFolderFlags, errorText, type Telegram } from "./telegram";
import type { PersonalFolder } from "./workspaces";

export const defaultFolderAppearance: FolderAppearance = {
  position: "left",
  labels: "always",
  badgeMode: "unread",
  archiveAsFolder: false,
};

function appearanceKey(accountId: string) {
  return `philegram.folderAppearance.${accountId}`;
}

export function readFolderAppearance(accountId?: string): FolderAppearance {
  const result: FolderAppearance = { ...defaultFolderAppearance };
  if (!accountId) return result;
  try {
    const raw = JSON.parse(localStorage.getItem(appearanceKey(accountId)) ?? "{}") as Partial<FolderAppearance>;
    if (raw.position === "left" || raw.position === "top") result.position = raw.position;
    if (raw.labels === "always" || raw.labels === "active" || raw.labels === "icons") result.labels = raw.labels;
    if (raw.badgeMode === "off" || raw.badgeMode === "unread" || raw.badgeMode === "unmuted" || raw.badgeMode === "total") {
      result.badgeMode = raw.badgeMode;
    }
    if (typeof raw.archiveAsFolder === "boolean") result.archiveAsFolder = raw.archiveAsFolder;
  } catch { /* Use defaults when storage is unavailable or invalid. */ }
  return result;
}

export function saveFolderAppearance(accountId: string, value: FolderAppearance): boolean {
  try {
    localStorage.setItem(appearanceKey(accountId), JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export interface PersonalFolderActions {
  create(name: string): Promise<boolean>;
  rename(id: string, name: string): Promise<boolean>;
  reorder(id: string, direction: -1 | 1): Promise<boolean>;
  remove(id: string): Promise<boolean>;
}

const flagLabels: Array<{ key: keyof TelegramFolderFlags; label: TextKey }> = [
  { key: "includeContacts", label: "contacts" },
  { key: "includeNonContacts", label: "nonContacts" },
  { key: "includeGroups", label: "groups" },
  { key: "includeChannels", label: "channels" },
  { key: "includeBots", label: "bots" },
  { key: "excludeMuted", label: "excludeMuted" },
  { key: "excludeRead", label: "excludeRead" },
  { key: "excludeArchived", label: "excludeArchived" },
];

export function FolderSettings(props: {
  client: Telegram;
  accountId: string;
  appearance: FolderAppearance;
  updateAppearance(next: FolderAppearance): void;
  telegramFolders: readonly Folder[];
  personalFolders: readonly PersonalFolder[];
  personalActions: PersonalFolderActions;
}) {
  const [storageError, setStorageError] = createSignal(false);
  const [tgBusy, setTgBusy] = createSignal(false);
  const [tgError, setTgError] = createSignal("");
  const [tgEditor, setTgEditor] = createSignal<
    | { kind: "create"; name: string; flags: TelegramFolderFlags }
    | { kind: "edit"; id: string; original: TelegramFolderDetails; name: string; flags: TelegramFolderFlags }
  >();
  const [tgRemoving, setTgRemoving] = createSignal<Folder>();
  const [recommended, setRecommended] = createSignal<RecommendedTelegramFolder[]>();
  const [recError, setRecError] = createSignal("");
  const [recBusy, setRecBusy] = createSignal("");

  const [personalBusy, setPersonalBusy] = createSignal(false);
  const [personalError, setPersonalError] = createSignal("");
  const [personalEditor, setPersonalEditor] = createSignal<
    { kind: "create"; name: string } | { kind: "rename"; id: string; name: string }
  >();
  const [personalRemoving, setPersonalRemoving] = createSignal<PersonalFolder>();

  let closed = false;

  async function loadRecommended() {
    setRecError("");
    try {
      const list = await props.client.recommendedTelegramFolders();
      if (!closed) setRecommended(list);
    } catch {
      if (!closed) setRecError(t("couldnTLoadThisSetting"));
    }
  }

  onSettled(() => {
    void loadRecommended();
    return () => { closed = true; };
  });

  function setAppearance<K extends keyof FolderAppearance>(key: K, value: FolderAppearance[K]) {
    const next = { ...props.appearance, [key]: value };
    props.updateAppearance(next);
    setStorageError(!saveFolderAppearance(props.accountId, next));
  }

  async function openTelegramEdit(folder: Folder) {
    if (tgBusy()) return;
    setTgBusy(true);
    setTgError("");
    setTgRemoving(undefined);
    try {
      const details = await props.client.folderDetails(folder.id);
      if (closed) return;
      setTgEditor({
        kind: "edit",
        id: folder.id,
        original: details,
        name: details.name,
        flags: { ...details.flags },
      });
    } catch (error) {
      if (!closed) setTgError(errorText(error));
    } finally {
      if (!closed) setTgBusy(false);
    }
  }

  async function submitTelegramEditor(event: SubmitEvent) {
    event.preventDefault();
    const editor = tgEditor();
    if (!editor || tgBusy()) return;
    const trimmed = editor.name.trim();
    if (!trimmed) {
      setTgError(t("enterAFolderName"));
      return;
    }
    setTgBusy(true);
    setTgError("");
    try {
      if (editor.kind === "create") {
        await props.client.createTelegramFolder({ name: trimmed, flags: editor.flags });
      } else {
        const flagPatch: Partial<TelegramFolderFlags> = {};
        for (const { key } of flagLabels) {
          if (editor.flags[key] !== editor.original.flags[key]) flagPatch[key] = editor.flags[key];
        }
        const namePatch = trimmed !== editor.original.name ? trimmed : undefined;
        if (namePatch !== undefined || Object.keys(flagPatch).length > 0) {
          await props.client.editTelegramFolder(editor.id, {
            name: namePatch,
            flags: Object.keys(flagPatch).length > 0 ? flagPatch : undefined,
          });
        }
      }
      if (!closed) setTgEditor(undefined);
    } catch (error) {
      if (!closed) setTgError(errorText(error) || t("couldnTSaveThisChange"));
    } finally {
      if (!closed) setTgBusy(false);
    }
  }

  async function reorderTelegram(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (tgBusy() || target < 0 || target >= props.telegramFolders.length) return;
    const ids = props.telegramFolders.map(({ id }) => id);
    const [moved] = ids.splice(index, 1);
    ids.splice(target, 0, moved);
    setTgBusy(true);
    setTgError("");
    try {
      await props.client.reorderTelegramFolders(ids);
    } catch (error) {
      if (!closed) setTgError(errorText(error) || t("couldnTSaveThisChange"));
    } finally {
      if (!closed) setTgBusy(false);
    }
  }

  async function confirmRemoveTelegram() {
    const target = tgRemoving();
    if (!target || tgBusy()) return;
    setTgBusy(true);
    setTgError("");
    try {
      await props.client.deleteTelegramFolder(target.id);
      if (!closed) setTgRemoving(undefined);
    } catch (error) {
      if (!closed) setTgError(errorText(error) || t("couldnTSaveThisChange"));
    } finally {
      if (!closed) setTgBusy(false);
    }
  }

  async function addRecommendation(item: RecommendedTelegramFolder) {
    if (recBusy()) return;
    setRecBusy(item.key);
    setRecError("");
    try {
      await props.client.addRecommendedTelegramFolder(item.key);
      if (!closed) await loadRecommended();
    } catch (error) {
      if (!closed) setRecError(errorText(error) || t("couldnTSaveThisChange"));
    } finally {
      if (!closed) setRecBusy("");
    }
  }

  async function submitPersonalEditor(event: SubmitEvent) {
    event.preventDefault();
    const editor = personalEditor();
    if (!editor || personalBusy()) return;
    const trimmed = editor.name.trim();
    if (!trimmed) {
      setPersonalError(t("enterAFolderName"));
      return;
    }
    setPersonalBusy(true);
    setPersonalError("");
    try {
      const ok = editor.kind === "create"
        ? await props.personalActions.create(trimmed)
        : await props.personalActions.rename(editor.id, trimmed);
      if (ok && !closed) setPersonalEditor(undefined);
      else if (!ok && !closed) setPersonalError(t("couldnTSaveThisChange"));
    } finally {
      if (!closed) setPersonalBusy(false);
    }
  }

  async function reorderPersonal(id: string, direction: -1 | 1) {
    if (personalBusy()) return;
    setPersonalBusy(true);
    setPersonalError("");
    try {
      const ok = await props.personalActions.reorder(id, direction);
      if (!ok && !closed) setPersonalError(t("couldnTSaveThisChange"));
    } finally {
      if (!closed) setPersonalBusy(false);
    }
  }

  async function confirmRemovePersonal() {
    const target = personalRemoving();
    if (!target || personalBusy()) return;
    setPersonalBusy(true);
    setPersonalError("");
    try {
      const ok = await props.personalActions.remove(target.id);
      if (ok && !closed) setPersonalRemoving(undefined);
      else if (!ok && !closed) setPersonalError(t("couldnTSaveThisChange"));
    } finally {
      if (!closed) setPersonalBusy(false);
    }
  }

  return <>
    <section class="account-group">
      <h3 class="account-section-title">{t("appearanceThisBrowser")}</h3>
      <label class="account-select">
        <span>{t("folderBarPosition")}</span>
        <select value={props.appearance.position}
          onChange={(event) => setAppearance("position", event.currentTarget.value as FolderPosition)}>
          <option value="left">{t("left")}</option>
          <option value="top">{t("top")}</option>
        </select>
      </label>
      <label class="account-select">
        <span>{t("folderLabels")}</span>
        <select value={props.appearance.labels}
          onChange={(event) => setAppearance("labels", event.currentTarget.value as FolderLabelMode)}>
          <option value="always">{t("alwaysShow")}</option>
          <option value="active">{t("activeFolderOnly")}</option>
          <option value="icons">{t("iconsOnly")}</option>
        </select>
      </label>
      <label class="account-select">
        <span>{t("badgeCounter")}</span>
        <select value={props.appearance.badgeMode}
          onChange={(event) => setAppearance("badgeMode", event.currentTarget.value as FolderBadgeMode)}>
          <option value="off">{t("off")}</option>
          <option value="unread">{t("unreadChats")}</option>
          <option value="unmuted">{t("unreadUnmutedChats")}</option>
          <option value="total">{t("allChats2")}</option>
        </select>
      </label>
      <label class="preference">
        <span>{t("archiveAsFolder")}</span>
        <input type="checkbox" role="switch" checked={props.appearance.archiveAsFolder}
          onChange={(event) => setAppearance("archiveAsFolder", event.currentTarget.checked)} />
      </label>
      <p>{t("showingArchiveInFolderNavigationOpensYourTelegramArchive")}</p>
      <Show when={storageError()}><p role="alert">{t("changesApplyToThisSessionOnly")}</p></Show>
    </section>

    <section class="account-group" aria-label={t("telegramFolders")}>
      <h3 class="account-section-title">{t("telegramFoldersChat")}</h3>
      <p>{t("syncedWithYourTelegramAccountDoesNotChangePhilegram")}</p>
      <div class="folder-settings-row">
        <strong>{t("allChats")}</strong>
        <span class="folder-settings-note">{t("builtIn")}</span>
      </div>
      <For each={props.telegramFolders}>
        {(folder, index) => <div class="folder-settings-item">
          <div class="folder-settings-row">
            <strong><bdi>{folder.name}</bdi></strong>
            <div class="folder-settings-actions">
              <button type="button" class="account-chip" disabled={tgBusy()}
                onClick={() => void openTelegramEdit(folder)}>{t("edit")}</button>
              <button type="button" class="account-chip" aria-label={t("moveNameUp", { name: isolateText(folder.name) })}
                disabled={tgBusy() || index() === 0}
                onClick={() => void reorderTelegram(index(), -1)}>{t("moveUp")}</button>
              <button type="button" class="account-chip" aria-label={t("moveNameDown", { name: isolateText(folder.name) })}
                disabled={tgBusy() || index() === props.telegramFolders.length - 1}
                onClick={() => void reorderTelegram(index(), 1)}>{t("moveDown")}</button>
              <button type="button" class="account-chip danger" disabled={tgBusy()}
                onClick={() => { setTgEditor(undefined); setTgRemoving(folder); setTgError(""); }}>{t("remove")}</button>
            </div>
          </div>
          <Show when={tgRemoving()?.id === folder.id}>
            <div class="folder-settings-confirm">
              <p>{t("removeNameConversationsWillRemainInYourAccount", { name: isolateText(folder.name) })}</p>
              <div class="folder-settings-actions">
                <button type="button" class="account-chip danger" disabled={tgBusy()}
                  onClick={() => void confirmRemoveTelegram()}>{t("removeFolder")}</button>
                <button type="button" class="account-chip" disabled={tgBusy()}
                  onClick={() => setTgRemoving(undefined)}>{t("keepFolder")}</button>
              </div>
            </div>
          </Show>
        </div>}
      </For>
      <Show when={tgEditor()}>
        {(editor) => <form class="folder-settings-form" onSubmit={(event) => void submitTelegramEditor(event)}>
          <label>
            <span>{editor().kind === "create" ? t("newTelegramFolderName") : t("telegramFolderName")}</span>
            <input type="text" maxlength="12" required disabled={tgBusy()} value={editor().name}
              onInput={(event) => setTgEditor({ ...editor(), name: event.currentTarget.value })} />
          </label>
          <Show when={editor().kind === "edit"}>
            <p>{t("existingPinnedIncludedAndExcludedChatsAndFolderIcons")}</p>
          </Show>
          <div class="folder-settings-flags">
            <For each={flagLabels}>
              {({ key, label }) => <label class="preference">
                <span>{t(label)}</span>
                <input type="checkbox" role="switch" disabled={tgBusy()} checked={editor().flags[key]}
                  onChange={(event) => setTgEditor({
                    ...editor(),
                    flags: { ...editor().flags, [key]: event.currentTarget.checked },
                  })} />
              </label>}
            </For>
          </div>
          <div class="folder-settings-actions">
            <button type="submit" class="account-primary" disabled={tgBusy()}>
              {tgBusy() ? t("saving") : editor().kind === "create" ? t("createFolder") : t("saveFolder")}
            </button>
            <button type="button" class="account-chip" disabled={tgBusy()}
              onClick={() => { setTgEditor(undefined); setTgError(""); }}>{t("cancel")}</button>
          </div>
        </form>}
      </Show>
      <Show when={!tgEditor()}>
        <button type="button" class="account-row" disabled={tgBusy()}
          onClick={() => {
            setTgRemoving(undefined);
            setTgError("");
            setTgEditor({ kind: "create", name: "", flags: { ...defaultTelegramFolderFlags } });
          }}>{t("createTelegramFolder")}</button>
      </Show>
      <Show when={tgError()}><p role="alert">{tgError()}</p></Show>
    </section>

    <Show when={(recommended() ?? []).length > 0 || recError()}>
      <section class="account-group" aria-label={t("recommendedTelegramFolders")}>
        <h3 class="account-section-title">{t("recommendedTelegramFolders")}</h3>
        <For each={recommended() ?? []}>
          {(item) => <div class="folder-settings-row">
            <div>
              <strong><bdi>{item.name}</bdi></strong>
              <Show when={item.isPersonalName}>
                <span class="folder-settings-tag">{t("personalTelegramFolder")}</span>
              </Show>
              <Show when={item.description}><p>{item.description}</p></Show>
            </div>
            <button type="button" class="account-chip" disabled={Boolean(recBusy())}
              onClick={() => void addRecommendation(item)}>
              {recBusy() === item.key ? t("adding") : t("add")}
            </button>
          </div>}
        </For>
        <Show when={recError()}>
          <p role="alert">{recError()}</p>
          <button type="button" class="account-row" onClick={() => void loadRecommended()}>{t("tryAgain")}</button>
        </Show>
      </section>
    </Show>

    <section class="account-group" aria-label={t("personalFolders")}>
      <h3 class="account-section-title">{t("personalFoldersPhilegram")}</h3>
      <p>{t("storedForPhilegramPersonalOnlyDoesNotChangeYour")}</p>
      <div class="folder-settings-row">
        <strong>{t("allChats")}</strong>
        <span class="folder-settings-note">{t("builtIn")}</span>
      </div>
      <For each={props.personalFolders}>
        {(folder, index) => <div class="folder-settings-item">
          <div class="folder-settings-row">
            <strong><bdi>{folder.name}</bdi></strong>
            <div class="folder-settings-actions">
              <button type="button" class="account-chip" disabled={personalBusy()}
                onClick={() => { setPersonalRemoving(undefined); setPersonalError(""); setPersonalEditor({ kind: "rename", id: folder.id, name: folder.name }); }}>
                {t("rename")}
              </button>
              <button type="button" class="account-chip" aria-label={t("moveNameUp", { name: isolateText(folder.name) })}
                disabled={personalBusy() || index() === 0}
                onClick={() => void reorderPersonal(folder.id, -1)}>{t("moveUp")}</button>
              <button type="button" class="account-chip" aria-label={t("moveNameDown", { name: isolateText(folder.name) })}
                disabled={personalBusy() || index() === props.personalFolders.length - 1}
                onClick={() => void reorderPersonal(folder.id, 1)}>{t("moveDown")}</button>
              <button type="button" class="account-chip danger" disabled={personalBusy()}
                onClick={() => { setPersonalEditor(undefined); setPersonalRemoving(folder); setPersonalError(""); }}>{t("remove")}</button>
            </div>
          </div>
          <Show when={personalRemoving()?.id === folder.id}>
            <div class="folder-settings-confirm">
              <p>{t("removeNameConversationsWillRemainInYourAccount", { name: isolateText(folder.name) })}</p>
              <div class="folder-settings-actions">
                <button type="button" class="account-chip danger" disabled={personalBusy()}
                  onClick={() => void confirmRemovePersonal()}>{t("removeFolder")}</button>
                <button type="button" class="account-chip" disabled={personalBusy()}
                  onClick={() => setPersonalRemoving(undefined)}>{t("keepFolder")}</button>
              </div>
            </div>
          </Show>
        </div>}
      </For>
      <Show when={personalEditor()}>
        {(editor) => <form class="folder-settings-form" onSubmit={(event) => void submitPersonalEditor(event)}>
          <label>
            <span>{editor().kind === "create" ? t("newPersonalFolderName") : t("personalFolderName")}</span>
            <input type="text" maxlength="80" required disabled={personalBusy()} value={editor().name}
              onInput={(event) => setPersonalEditor({ ...editor(), name: event.currentTarget.value })} />
          </label>
          <div class="folder-settings-actions">
            <button type="submit" class="account-primary" disabled={personalBusy()}>
              {personalBusy() ? t("saving") : editor().kind === "create" ? t("createFolder") : t("saveFolderName")}
            </button>
            <button type="button" class="account-chip" disabled={personalBusy()}
              onClick={() => { setPersonalEditor(undefined); setPersonalError(""); }}>{t("cancel")}</button>
          </div>
        </form>}
      </Show>
      <Show when={!personalEditor()}>
        <button type="button" class="account-row" disabled={personalBusy()}
          onClick={() => {
            setPersonalRemoving(undefined);
            setPersonalError("");
            setPersonalEditor({ kind: "create", name: "" });
          }}>{t("createFolder")}</button>
      </Show>
      <Show when={personalError()}><p role="alert">{personalError()}</p></Show>
    </section>
  </>;
}
