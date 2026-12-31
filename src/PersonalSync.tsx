import { isolateText, t } from "./i18n";
import { createSignal, For, Show } from "solid-js";
import type { FolderDestination } from "./workspaces";
import type { SyncConflict, SyncView } from "./workspace-sync";

const messages = {
  local: "foldersAreSavedOnThisDevice",
  confirm: "confirmWithTelegramToResumeSyncingFolders",
  waiting: "waitingToSyncYourChangesAreSavedHere",
  syncing: "syncingFolders",
  synced: "foldersAreSynced",
  error: "couldnTSyncFolders",
  mismatch: "thisTelegramAccountDoesnTMatchTheOneSigned",
} as const;

function ConflictChoice(props: {
  conflict: SyncConflict;
  chatName: (id: string) => string;
  destinationName: (destination: FolderDestination) => string;
  resolve: (id: string, choice: "device" | "synced") => Promise<void>;
}) {
  const [choice, setChoice] = createSignal<"device" | "synced">();
  const [saving, setSaving] = createSignal(false);
  const [failed, setFailed] = createSignal(false);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    const selected = choice();
    if (!selected || saving()) return;
    setSaving(true);
    setFailed(false);
    try {
      await props.resolve(props.conflict.chatId, selected);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form class="personal-sync-conflict" onSubmit={save}>
      <fieldset disabled={saving()}>
        <legend>{t("chooseADestinationForChat", { chat: isolateText(props.chatName(props.conflict.chatId)) })}</legend>
        <label>
          <input type="radio" name="destination" checked={choice() === "device"} onChange={() => setChoice("device")} />
          <span>{t("thisDevice")} <strong><bdi>{props.destinationName(props.conflict.device)}</bdi></strong></span>
        </label>
        <label>
          <input type="radio" name="destination" checked={choice() === "synced"} onChange={() => setChoice("synced")} />
          <span>{t("synced")} <strong><bdi>{props.destinationName(props.conflict.synced)}</bdi></strong></span>
        </label>
        <button type="submit" class="text-action" disabled={!choice()}>{t("saveDestination")}</button>
        <Show when={failed()}><p class="error-text" role="alert">{t("couldnTSaveThisChange")}</p></Show>
      </fieldset>
    </form>
  );
}

export function PersonalSync(props: {
  view: SyncView;
  chatName: (id: string) => string;
  destinationName: (destination: FolderDestination) => string;
  confirm: () => void;
  retry: () => void;
  resolve: (id: string, choice: "device" | "synced") => Promise<void>;
}) {
  const [offered, setOffered] = createSignal(false);
  return (
    <section class="personal-sync" aria-label={t("personalFolderSync")}>
      <div class="personal-folder-controls">
        <p role="status">{t(messages[props.view.status])}</p>
        <Show when={props.view.status === "local"}>
          <button class="text-action" type="button" onClick={() => offered() ? props.confirm() : setOffered(true)}>
            {offered() ? t("confirmWithTelegram") : t("enableSync")}
          </button>
        </Show>
        <Show when={props.view.status === "mismatch" || props.view.status === "confirm"}>
          <button class="text-action" type="button" onClick={props.confirm}>
            {props.view.status === "mismatch" ? t("confirmAgain") : t("confirmWithTelegram")}
          </button>
        </Show>
        <Show when={props.view.status === "error" || props.view.status === "waiting"}>
          <button class="text-action" type="button" onClick={props.retry}>{t("retrySync")}</button>
        </Show>
      </div>
      <Show when={props.view.conflicts.length > 0}>
        <div class="personal-sync-conflicts">
          <For each={props.view.conflicts} keyed={(conflict) => conflict.chatId}>
            {(conflict) => <ConflictChoice conflict={conflict()} chatName={props.chatName}
              destinationName={props.destinationName} resolve={props.resolve} />}
          </For>
        </div>
      </Show>
    </section>
  );
}
