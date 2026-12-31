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

const flagLabels: Array<{ key: keyof TelegramFolderFlags; label: string }> = [
  { key: "includeContacts", label: "Contacts" },
  { key: "includeNonContacts", label: "Non-contacts" },
  { key: "includeGroups", label: "Groups" },
  { key: "includeChannels", label: "Channels" },
  { key: "includeBots", label: "Bots" },
  { key: "excludeMuted", label: "Exclude muted" },
  { key: "excludeRead", label: "Exclude read" },
  { key: "excludeArchived", label: "Exclude archived" },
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
      if (!closed) setRecError("Couldn’t load this setting.");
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
      setTgError("Enter a folder name.");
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
      if (!closed) setTgError(errorText(error) || "Couldn’t save this change.");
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
      if (!closed) setTgError(errorText(error) || "Couldn’t save this change.");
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
      if (!closed) setTgError(errorText(error) || "Couldn’t save this change.");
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
      if (!closed) setRecError(errorText(error) || "Couldn’t save this change.");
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
      setPersonalError("Enter a folder name.");
      return;
    }
    setPersonalBusy(true);
    setPersonalError("");
    try {
      const ok = editor.kind === "create"
        ? await props.personalActions.create(trimmed)
        : await props.personalActions.rename(editor.id, trimmed);
      if (ok && !closed) setPersonalEditor(undefined);
      else if (!ok && !closed) setPersonalError("Couldn’t save this change.");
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
      if (!ok && !closed) setPersonalError("Couldn’t save this change.");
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
      else if (!ok && !closed) setPersonalError("Couldn’t save this change.");
    } finally {
      if (!closed) setPersonalBusy(false);
    }
  }

  return <>
    <section class="account-group">
      <h3 class="account-section-title">Appearance (this browser)</h3>
      <label class="account-select">
        <span>Folder bar position</span>
        <select value={props.appearance.position}
          onChange={(event) => setAppearance("position", event.currentTarget.value as FolderPosition)}>
          <option value="left">Left</option>
          <option value="top">Top</option>
        </select>
      </label>
      <label class="account-select">
        <span>Folder labels</span>
        <select value={props.appearance.labels}
          onChange={(event) => setAppearance("labels", event.currentTarget.value as FolderLabelMode)}>
          <option value="always">Always show</option>
          <option value="active">Active folder only</option>
          <option value="icons">Icons only</option>
        </select>
      </label>
      <label class="account-select">
        <span>Badge counter</span>
        <select value={props.appearance.badgeMode}
          onChange={(event) => setAppearance("badgeMode", event.currentTarget.value as FolderBadgeMode)}>
          <option value="off">Off</option>
          <option value="unread">Unread chats</option>
          <option value="unmuted">Unread unmuted chats</option>
          <option value="total">All chats</option>
        </select>
      </label>
      <label class="preference">
        <span>Archive as Folder</span>
        <input type="checkbox" role="switch" checked={props.appearance.archiveAsFolder}
          onChange={(event) => setAppearance("archiveAsFolder", event.currentTarget.checked)} />
      </label>
      <p>Showing Archive in folder navigation opens your Telegram archive list without moving any chats.</p>
      <Show when={storageError()}><p role="alert">Changes apply to this session only.</p></Show>
    </section>

    <section class="account-group" aria-label="Telegram folders">
      <h3 class="account-section-title">Telegram folders (Chat)</h3>
      <p>Synced with your Telegram account. Does not change Philegram Personal folders.</p>
      <div class="folder-settings-row">
        <strong>All Chats</strong>
        <span class="folder-settings-note">Built in</span>
      </div>
      <For each={props.telegramFolders}>
        {(folder, index) => <div class="folder-settings-item">
          <div class="folder-settings-row">
            <strong>{folder.name}</strong>
            <div class="folder-settings-actions">
              <button type="button" class="account-chip" disabled={tgBusy()}
                onClick={() => void openTelegramEdit(folder)}>Edit</button>
              <button type="button" class="account-chip" aria-label={`Move ${folder.name} up`}
                disabled={tgBusy() || index() === 0}
                onClick={() => void reorderTelegram(index(), -1)}>Move up</button>
              <button type="button" class="account-chip" aria-label={`Move ${folder.name} down`}
                disabled={tgBusy() || index() === props.telegramFolders.length - 1}
                onClick={() => void reorderTelegram(index(), 1)}>Move down</button>
              <button type="button" class="account-chip danger" disabled={tgBusy()}
                onClick={() => { setTgEditor(undefined); setTgRemoving(folder); setTgError(""); }}>Remove</button>
            </div>
          </div>
          <Show when={tgRemoving()?.id === folder.id}>
            <div class="folder-settings-confirm">
              <p>Remove {folder.name}? Conversations will remain in your account.</p>
              <div class="folder-settings-actions">
                <button type="button" class="account-chip danger" disabled={tgBusy()}
                  onClick={() => void confirmRemoveTelegram()}>Remove folder</button>
                <button type="button" class="account-chip" disabled={tgBusy()}
                  onClick={() => setTgRemoving(undefined)}>Keep folder</button>
              </div>
            </div>
          </Show>
        </div>}
      </For>
      <Show when={tgEditor()}>
        {(editor) => <form class="folder-settings-form" onSubmit={(event) => void submitTelegramEditor(event)}>
          <label>
            <span>{editor().kind === "create" ? "New Telegram folder name" : "Telegram folder name"}</span>
            <input type="text" maxlength="12" required disabled={tgBusy()} value={editor().name}
              onInput={(event) => setTgEditor({ ...editor(), name: event.currentTarget.value })} />
          </label>
          <Show when={editor().kind === "edit"}>
            <p>Existing pinned, included, and excluded chats and folder icons are preserved.</p>
          </Show>
          <div class="folder-settings-flags">
            <For each={flagLabels}>
              {({ key, label }) => <label class="preference">
                <span>{label}</span>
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
              {tgBusy() ? "Saving…" : editor().kind === "create" ? "Create folder" : "Save folder"}
            </button>
            <button type="button" class="account-chip" disabled={tgBusy()}
              onClick={() => { setTgEditor(undefined); setTgError(""); }}>Cancel</button>
          </div>
        </form>}
      </Show>
      <Show when={!tgEditor()}>
        <button type="button" class="account-row" disabled={tgBusy()}
          onClick={() => {
            setTgRemoving(undefined);
            setTgError("");
            setTgEditor({ kind: "create", name: "", flags: { ...defaultTelegramFolderFlags } });
          }}>Create Telegram folder</button>
      </Show>
      <Show when={tgError()}><p role="alert">{tgError()}</p></Show>
    </section>

    <Show when={(recommended() ?? []).length > 0 || recError()}>
      <section class="account-group" aria-label="Recommended Telegram folders">
        <h3 class="account-section-title">Recommended Telegram folders</h3>
        <For each={recommended() ?? []}>
          {(item) => <div class="folder-settings-row">
            <div>
              <strong>{item.name}</strong>
              <Show when={item.isPersonalName}>
                <span class="folder-settings-tag">Personal · Telegram folder</span>
              </Show>
              <Show when={item.description}><p>{item.description}</p></Show>
            </div>
            <button type="button" class="account-chip" disabled={Boolean(recBusy())}
              onClick={() => void addRecommendation(item)}>
              {recBusy() === item.key ? "Adding…" : "Add"}
            </button>
          </div>}
        </For>
        <Show when={recError()}>
          <p role="alert">{recError()}</p>
          <button type="button" class="account-row" onClick={() => void loadRecommended()}>Try again</button>
        </Show>
      </section>
    </Show>

    <section class="account-group" aria-label="Personal folders">
      <h3 class="account-section-title">Personal folders (Philegram)</h3>
      <p>Stored for Philegram Personal only. Does not change your Telegram folders.</p>
      <div class="folder-settings-row">
        <strong>All Chats</strong>
        <span class="folder-settings-note">Built in</span>
      </div>
      <For each={props.personalFolders}>
        {(folder, index) => <div class="folder-settings-item">
          <div class="folder-settings-row">
            <strong>{folder.name}</strong>
            <div class="folder-settings-actions">
              <button type="button" class="account-chip" disabled={personalBusy()}
                onClick={() => { setPersonalRemoving(undefined); setPersonalError(""); setPersonalEditor({ kind: "rename", id: folder.id, name: folder.name }); }}>
                Rename
              </button>
              <button type="button" class="account-chip" aria-label={`Move ${folder.name} up`}
                disabled={personalBusy() || index() === 0}
                onClick={() => void reorderPersonal(folder.id, -1)}>Move up</button>
              <button type="button" class="account-chip" aria-label={`Move ${folder.name} down`}
                disabled={personalBusy() || index() === props.personalFolders.length - 1}
                onClick={() => void reorderPersonal(folder.id, 1)}>Move down</button>
              <button type="button" class="account-chip danger" disabled={personalBusy()}
                onClick={() => { setPersonalEditor(undefined); setPersonalRemoving(folder); setPersonalError(""); }}>Remove</button>
            </div>
          </div>
          <Show when={personalRemoving()?.id === folder.id}>
            <div class="folder-settings-confirm">
              <p>Remove {folder.name}? Conversations will remain in your account.</p>
              <div class="folder-settings-actions">
                <button type="button" class="account-chip danger" disabled={personalBusy()}
                  onClick={() => void confirmRemovePersonal()}>Remove folder</button>
                <button type="button" class="account-chip" disabled={personalBusy()}
                  onClick={() => setPersonalRemoving(undefined)}>Keep folder</button>
              </div>
            </div>
          </Show>
        </div>}
      </For>
      <Show when={personalEditor()}>
        {(editor) => <form class="folder-settings-form" onSubmit={(event) => void submitPersonalEditor(event)}>
          <label>
            <span>{editor().kind === "create" ? "New Personal folder name" : "Personal folder name"}</span>
            <input type="text" maxlength="80" required disabled={personalBusy()} value={editor().name}
              onInput={(event) => setPersonalEditor({ ...editor(), name: event.currentTarget.value })} />
          </label>
          <div class="folder-settings-actions">
            <button type="submit" class="account-primary" disabled={personalBusy()}>
              {personalBusy() ? "Saving…" : editor().kind === "create" ? "Create folder" : "Save folder name"}
            </button>
            <button type="button" class="account-chip" disabled={personalBusy()}
              onClick={() => { setPersonalEditor(undefined); setPersonalError(""); }}>Cancel</button>
          </div>
        </form>}
      </Show>
      <Show when={!personalEditor()}>
        <button type="button" class="account-row" disabled={personalBusy()}
          onClick={() => {
            setPersonalRemoving(undefined);
            setPersonalError("");
            setPersonalEditor({ kind: "create", name: "" });
          }}>Create folder</button>
      </Show>
      <Show when={personalError()}><p role="alert">{personalError()}</p></Show>
    </section>
  </>;
}
