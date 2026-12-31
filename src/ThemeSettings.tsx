import type { TextKey } from "./locales/en";
import { t, uiLanguage } from "./i18n";
import { For, Show, createMemo, createSignal } from "solid-js";
import {
  automaticNightEnd,
  automaticNightStart,
  clampFontSize,
  maxMessageFontSize,
  minMessageFontSize,
  presetTokens,
  saveAppearance,
  themePresets,
  validateNightSchedule,
  validateThemeTokens,
  type AppearanceSettings,
  type ChatListStyle,
  type CustomTheme,
  type NightMode,
  type NightThemeId,
  type SelectedThemeId,
  type ThemePresetId,
  type ThemeTokens,
} from "./appearance";
import { errorText } from "./telegram";
import { validateWallpaperFile } from "./theme-wallpaper";

const editableFields: Array<{ key: keyof ThemeTokens; label: TextKey }> = [
  { key: "surface", label: "surface" },
  { key: "rail", label: "rail" },
  { key: "raised", label: "raisedPanel" },
  { key: "accent", label: "accent" },
  { key: "accentInk", label: "accentButtonText" },
  { key: "accentText", label: "linkText" },
  { key: "ink", label: "primaryText" },
  { key: "muted", label: "secondaryText" },
  { key: "focus", label: "focusOutline" },
];

const nightModes: Array<{ id: NightMode; label: TextKey; description: TextKey }> = [
  { id: "disabled", label: "disabled", description: "alwaysKeepYourSelectedColorTheme" },
  { id: "system", label: "system", description: "switchToNightThemeBasedOnYourDeviceAppearance" },
  {
    id: "automatic",
    label: "automatic",
    description: "useTheNightThemeFromStartToEndLocal",
  },
  { id: "scheduled", label: "scheduled", description: "chooseLocalStartAndEndTimesOvernightSupported" },
];

export function ThemeSettings(props: {
  accountId: string;
  appearance: AppearanceSettings;
  updateAppearance(next: AppearanceSettings): void;
  wallpaperUrl?: string;
  saveWallpaper(file: File): Promise<void>;
  removeWallpaper(): Promise<void>;
}) {
  const [storageError, setStorageError] = createSignal(false);
  const [wallpaperError, setWallpaperError] = createSignal("");
  const [wallpaperBusy, setWallpaperBusy] = createSignal(false);
  const [customDraft, setCustomDraft] = createSignal<CustomTheme>();
  const [customErrors, setCustomErrors] = createSignal<TextKey[]>([]);
  const [scheduleStartDraft, setScheduleStartDraft] = createSignal(props.appearance.scheduleStart);
  const [scheduleEndDraft, setScheduleEndDraft] = createSignal(props.appearance.scheduleEnd);
  const [scheduleError, setScheduleError] = createSignal<TextKey>();

  const customPreviewVars = createMemo(() => {
    const draft = customDraft();
    if (!draft) return undefined;
    return {
      background: draft.surface,
      color: draft.ink,
      "border-color": draft.line,
    };
  });

  function commit(next: AppearanceSettings) {
    props.updateAppearance(next);
    setStorageError(!saveAppearance(props.accountId, next));
  }

  function startCustomTheme() {
    const base: ThemePresetId = props.appearance.preset === "custom"
      ? (props.appearance.customTheme?.base ?? "default")
      : props.appearance.preset;
    const seed = props.appearance.preset === "custom" && props.appearance.customTheme
      ? props.appearance.customTheme
      : presetTokens(base);
    setCustomErrors([]);
    setCustomDraft({ ...seed, base });
  }

  function saveCustomTheme(event: SubmitEvent) {
    event.preventDefault();
    const draft = customDraft();
    if (!draft) return;
    const errors = validateThemeTokens(draft);
    if (errors.length) {
      setCustomErrors(errors);
      return;
    }
    setCustomErrors([]);
    commit({ ...props.appearance, preset: "custom", customTheme: { ...draft } });
    setCustomDraft(undefined);
  }

  function saveSchedule(event: SubmitEvent) {
    event.preventDefault();
    const error = validateNightSchedule(scheduleStartDraft(), scheduleEndDraft());
    if (error) {
      setScheduleError(error);
      return;
    }
    setScheduleError(undefined);
    commit({
      ...props.appearance,
      nightMode: "scheduled",
      scheduleStart: scheduleStartDraft(),
      scheduleEnd: scheduleEndDraft(),
    });
  }

  async function onWallpaperPicked(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file || wallpaperBusy()) return;
    const error = validateWallpaperFile(file);
    if (error) {
      setWallpaperError(t(error));
      return;
    }
    setWallpaperBusy(true);
    setWallpaperError("");
    try {
      await props.saveWallpaper(file);
    } catch (failure) {
      setWallpaperError(errorText(failure));
    } finally {
      setWallpaperBusy(false);
    }
  }

  async function onWallpaperRemoved() {
    if (wallpaperBusy()) return;
    setWallpaperBusy(true);
    setWallpaperError("");
    try {
      await props.removeWallpaper();
    } catch {
      setWallpaperError(t("couldnTRemoveThisWallpaper"));
    } finally {
      setWallpaperBusy(false);
    }
  }

  return <>
    <section class="account-group">
      <h3 class="account-section-title">{t("chatsAppearanceThisBrowser")}</h3>
      <label class="preference">
        <span>{t("bubblesInChats")}</span>
        <input type="checkbox" role="switch" checked={props.appearance.bubblesInChats}
          onChange={(event) => commit({ ...props.appearance, bubblesInChats: event.currentTarget.checked })} />
      </label>
      <label class="preference">
        <span>{t("bubblesInChannels")}</span>
        <input type="checkbox" role="switch" checked={props.appearance.bubblesInChannels}
          onChange={(event) => commit({ ...props.appearance, bubblesInChannels: event.currentTarget.checked })} />
      </label>
      <label class="account-select">
        <span>{t("chatListStyle")}</span>
        <select value={props.appearance.chatListStyle}
          onChange={(event) => commit({ ...props.appearance, chatListStyle: event.currentTarget.value as ChatListStyle })}>
          <option value="two-lines">{t("twoLines")}</option>
          <option value="three-lines">{t("threeLines")}</option>
        </select>
      </label>
      <div class="theme-font-control">
        <label for="theme-message-font-size">
          <span>{t("messageFontSize")}</span>
          <strong>{props.appearance.messageFontSize} {t("px")}</strong>
        </label>
        <input id="theme-message-font-size" type="range" min={minMessageFontSize} max={maxMessageFontSize} step="1"
          value={props.appearance.messageFontSize}
          onInput={(event) => commit({ ...props.appearance, messageFontSize: clampFontSize(event.currentTarget.value) })} />
        <div class="theme-font-preview" style={{ "font-size": `${props.appearance.messageFontSize}px` }}>
          {t("messagesAppearAtThisSizeInEveryConversation")}
        </div>
      </div>
      <div class="theme-wallpaper-control">
        <label class="account-row" for="theme-wallpaper-file">
          <span>{props.wallpaperUrl ? t("replaceWallpaper") : t("wallpaper")}</span>
        </label>
        <input id="theme-wallpaper-file" type="file" accept="image/jpeg,image/png,image/webp" disabled={wallpaperBusy()}
          onChange={(event) => void onWallpaperPicked(event)} />
        <Show when={props.wallpaperUrl}>
          {(url) => <div class="theme-wallpaper-preview">
            <img src={url()} alt={t("selectedChatWallpaperPreview")} />
            <button type="button" class="account-chip danger" disabled={wallpaperBusy()}
              onClick={() => void onWallpaperRemoved()}>{t("removeWallpaper")}</button>
          </div>}
        </Show>
        <p>{t("storedLocallyForThisAccountJpegPngOrWebp")}</p>
        <Show when={wallpaperError()}><p role="alert">{wallpaperError()}</p></Show>
      </div>
      <Show when={storageError()}><p role="alert">{t("changesApplyToThisSessionOnly")}</p></Show>
    </section>

    <section class="account-group" aria-label={t("colorTheme")}>
      <h3 class="account-section-title">{t("colorTheme2")}</h3>
      <fieldset class="theme-preset-list">
        <legend class="sr-only">{t("chooseAColorTheme")}</legend>
        <For each={themePresets}>
          {(preset) => <label class="theme-preset-row">
            <input type="radio" name="philegram-theme-preset" value={preset.id}
              checked={props.appearance.preset === preset.id}
              onChange={() => commit({ ...props.appearance, preset: preset.id as SelectedThemeId })} />
            <span class="theme-swatch" aria-hidden="true"
              style={{ background: preset.tokens.surface, "border-color": preset.tokens.accent }}>
              <i style={{ background: preset.tokens.accent }} />
            </span>
            <span>{t(preset.label)}</span>
          </label>}
        </For>
        <Show when={props.appearance.customTheme}>
          <label class="theme-preset-row">
            <input type="radio" name="philegram-theme-preset" value="custom"
              checked={props.appearance.preset === "custom"}
              onChange={() => commit({ ...props.appearance, preset: "custom" })} />
            <span class="theme-swatch" aria-hidden="true"
              style={{ background: props.appearance.customTheme!.surface, "border-color": props.appearance.customTheme!.accent }}>
              <i style={{ background: props.appearance.customTheme!.accent }} />
            </span>
            <span>{t("custom")}</span>
          </label>
        </Show>
      </fieldset>
      <Show when={!customDraft()} fallback={
        <form class="theme-custom-form" onSubmit={saveCustomTheme}>
          <p>{t("basedOnTheme", { theme: t(themePresets.find((p) => p.id === customDraft()?.base)?.label ?? "default") })}</p>
          <div class="theme-custom-preview" style={customPreviewVars()}>
            <strong style={{ color: customDraft()?.ink }}>{t("previewConversation")}</strong>
            <span style={{ color: customDraft()?.muted }}>{t("readableTextAndAccentControls")}</span>
            <span class="theme-custom-pill" style={{ background: customDraft()?.accent, color: customDraft()?.accentInk }}>
              {t("primaryAction")}
            </span>
          </div>
          <div class="theme-color-grid">
            <For each={editableFields}>
              {({ key, label }) => <label>
                <span>{t(label)}</span>
                <input type="color" value={customDraft()?.[key] ?? "#000000"}
                  onInput={(event) => {
                    const current = customDraft();
                    if (!current) return;
                    const updated = { ...current, [key]: event.currentTarget.value.toLowerCase() };
                    setCustomDraft(updated);
                    setCustomErrors(validateThemeTokens(updated));
                  }} />
              </label>}
            </For>
          </div>
          <Show when={customErrors().length > 0}>
            <div role="alert" class="theme-errors">
              <For each={customErrors()}>{(message) => <p>{t(message)}</p>}</For>
            </div>
          </Show>
          <div class="folder-settings-actions">
            <button type="submit" class="account-primary">{t("saveTheme")}</button>
            <button type="button" class="account-chip" onClick={() => { setCustomDraft(undefined); setCustomErrors([]); }}>
              {t("cancel")}
            </button>
          </div>
        </form>
      }>
        <button type="button" class="account-row" onClick={startCustomTheme}>
          {props.appearance.customTheme ? t("editCustomTheme") : t("createTheme")}
        </button>
      </Show>
    </section>

    <section class="account-group" aria-label={t("nightMode")}>
      <h3 class="account-section-title">{t("nightMode2")}</h3>
      <fieldset class="theme-preset-list">
        <legend class="sr-only">{t("chooseNightMode")}</legend>
        <For each={nightModes}>
          {(mode) => <label class="theme-night-row">
            <input type="radio" name="philegram-night-mode" value={mode.id}
              checked={props.appearance.nightMode === mode.id}
              onChange={() => {
                setScheduleError(undefined);
                commit({ ...props.appearance, nightMode: mode.id });
              }} />
            <div>
              <strong>{t(mode.label)}</strong>
              <p>{t(mode.description, { start: automaticNightStart, end: automaticNightEnd })}</p>
            </div>
          </label>}
        </For>
      </fieldset>
      <Show when={props.appearance.nightMode !== "disabled"}>
        <label class="account-select">
          <span>{t("nightTheme")}</span>
          <select value={props.appearance.nightTheme}
            onChange={(event) => commit({ ...props.appearance, nightTheme: event.currentTarget.value as NightThemeId })}>
            <option value="night-black">{t("nightBlack")}</option>
            <option value="night-blue">{t("nightBlue")}</option>
          </select>
        </label>
      </Show>
      <Show when={props.appearance.nightMode === "scheduled"}>
        <form class="theme-schedule-form" onSubmit={saveSchedule}>
          <div class="theme-schedule-inputs">
            <label>
              <span>{t("startTime")}</span>
              <input type="time" required value={scheduleStartDraft()}
                onInput={(event) => setScheduleStartDraft(event.currentTarget.value)} />
            </label>
            <label>
              <span>{t("endTime")}</span>
              <input type="time" required value={scheduleEndDraft()}
                onInput={(event) => setScheduleEndDraft(event.currentTarget.value)} />
            </label>
          </div>
          <Show when={scheduleError()}><p role="alert">{t(scheduleError()!)}</p></Show>
          <button type="submit" class="account-primary">{t("saveSchedule")}</button>
        </form>
      </Show>
    </section>
  </>;
}
