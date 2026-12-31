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
import { validateWallpaperFile } from "./theme-wallpaper";

const editableFields: Array<{ key: keyof ThemeTokens; label: string }> = [
  { key: "surface", label: "Surface" },
  { key: "rail", label: "Rail" },
  { key: "raised", label: "Raised panel" },
  { key: "accent", label: "Accent" },
  { key: "accentInk", label: "Accent button text" },
  { key: "accentText", label: "Link text" },
  { key: "ink", label: "Primary text" },
  { key: "muted", label: "Secondary text" },
  { key: "focus", label: "Focus outline" },
];

const nightModes: Array<{ id: NightMode; label: string; description: string }> = [
  { id: "disabled", label: "Disabled", description: "Always keep your selected color theme." },
  { id: "system", label: "System", description: "Switch to night theme based on your device appearance." },
  {
    id: "automatic",
    label: "Automatic",
    description: `Use the night theme from ${automaticNightStart} to ${automaticNightEnd} local time.`,
  },
  { id: "scheduled", label: "Scheduled", description: "Choose local start and end times (overnight supported)." },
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
  const [customErrors, setCustomErrors] = createSignal<string[]>([]);
  const [scheduleStartDraft, setScheduleStartDraft] = createSignal(props.appearance.scheduleStart);
  const [scheduleEndDraft, setScheduleEndDraft] = createSignal(props.appearance.scheduleEnd);
  const [scheduleError, setScheduleError] = createSignal("");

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
    setScheduleError("");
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
      setWallpaperError(error);
      return;
    }
    setWallpaperBusy(true);
    setWallpaperError("");
    try {
      await props.saveWallpaper(file);
    } catch (failure) {
      setWallpaperError(failure instanceof Error ? failure.message : "Couldn’t save this wallpaper.");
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
      setWallpaperError("Couldn’t remove this wallpaper.");
    } finally {
      setWallpaperBusy(false);
    }
  }

  return <>
    <section class="account-group">
      <h3 class="account-section-title">Chats Appearance (this browser)</h3>
      <label class="preference">
        <span>Bubbles in chats</span>
        <input type="checkbox" role="switch" checked={props.appearance.bubblesInChats}
          onChange={(event) => commit({ ...props.appearance, bubblesInChats: event.currentTarget.checked })} />
      </label>
      <label class="preference">
        <span>Bubbles in channels</span>
        <input type="checkbox" role="switch" checked={props.appearance.bubblesInChannels}
          onChange={(event) => commit({ ...props.appearance, bubblesInChannels: event.currentTarget.checked })} />
      </label>
      <label class="account-select">
        <span>Chat list style</span>
        <select value={props.appearance.chatListStyle}
          onChange={(event) => commit({ ...props.appearance, chatListStyle: event.currentTarget.value as ChatListStyle })}>
          <option value="two-lines">Two lines</option>
          <option value="three-lines">Three lines</option>
        </select>
      </label>
      <div class="theme-font-control">
        <label for="theme-message-font-size">
          <span>Message font size</span>
          <strong>{props.appearance.messageFontSize} px</strong>
        </label>
        <input id="theme-message-font-size" type="range" min={minMessageFontSize} max={maxMessageFontSize} step="1"
          value={props.appearance.messageFontSize}
          onInput={(event) => commit({ ...props.appearance, messageFontSize: clampFontSize(event.currentTarget.value) })} />
        <div class="theme-font-preview" style={{ "font-size": `${props.appearance.messageFontSize}px` }}>
          Messages appear at this size in every conversation.
        </div>
      </div>
      <div class="theme-wallpaper-control">
        <label class="account-row" for="theme-wallpaper-file">
          <span>{props.wallpaperUrl ? "Replace wallpaper" : "Wallpaper"}</span>
        </label>
        <input id="theme-wallpaper-file" type="file" accept="image/jpeg,image/png,image/webp" disabled={wallpaperBusy()}
          onChange={(event) => void onWallpaperPicked(event)} />
        <Show when={props.wallpaperUrl}>
          {(url) => <div class="theme-wallpaper-preview">
            <img src={url()} alt="Selected chat wallpaper preview" />
            <button type="button" class="account-chip danger" disabled={wallpaperBusy()}
              onClick={() => void onWallpaperRemoved()}>Remove wallpaper</button>
          </div>}
        </Show>
        <p>Stored locally for this account (JPEG, PNG, or WebP under 5 MB). Theme surfaces keep text legible.</p>
        <Show when={wallpaperError()}><p role="alert">{wallpaperError()}</p></Show>
      </div>
      <Show when={storageError()}><p role="alert">Changes apply to this session only.</p></Show>
    </section>

    <section class="account-group" aria-label="Color theme">
      <h3 class="account-section-title">Color Theme</h3>
      <fieldset class="theme-preset-list">
        <legend class="sr-only">Choose a color theme</legend>
        <For each={themePresets}>
          {(preset) => <label class="theme-preset-row">
            <input type="radio" name="philegram-theme-preset" value={preset.id}
              checked={props.appearance.preset === preset.id}
              onChange={() => commit({ ...props.appearance, preset: preset.id as SelectedThemeId })} />
            <span class="theme-swatch" aria-hidden="true"
              style={{ background: preset.tokens.surface, "border-color": preset.tokens.accent }}>
              <i style={{ background: preset.tokens.accent }} />
            </span>
            <span>{preset.label}</span>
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
            <span>Custom</span>
          </label>
        </Show>
      </fieldset>
      <Show when={!customDraft()} fallback={
        <form class="theme-custom-form" onSubmit={saveCustomTheme}>
          <p>Seeded from {themePresets.find((p) => p.id === customDraft()?.base)?.label ?? "Default"}.</p>
          <div class="theme-custom-preview" style={customPreviewVars()}>
            <strong style={{ color: customDraft()?.ink }}>Preview conversation</strong>
            <span style={{ color: customDraft()?.muted }}>Readable text and accent controls</span>
            <span class="theme-custom-pill" style={{ background: customDraft()?.accent, color: customDraft()?.accentInk }}>
              Primary action
            </span>
          </div>
          <div class="theme-color-grid">
            <For each={editableFields}>
              {({ key, label }) => <label>
                <span>{label}</span>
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
              <For each={customErrors()}>{(message) => <p>{message}</p>}</For>
            </div>
          </Show>
          <div class="folder-settings-actions">
            <button type="submit" class="account-primary">Save theme</button>
            <button type="button" class="account-chip" onClick={() => { setCustomDraft(undefined); setCustomErrors([]); }}>
              Cancel
            </button>
          </div>
        </form>
      }>
        <button type="button" class="account-row" onClick={startCustomTheme}>
          {props.appearance.customTheme ? "Edit custom theme" : "Create theme"}
        </button>
      </Show>
    </section>

    <section class="account-group" aria-label="Night mode">
      <h3 class="account-section-title">Night Mode</h3>
      <fieldset class="theme-preset-list">
        <legend class="sr-only">Choose night mode</legend>
        <For each={nightModes}>
          {(mode) => <label class="theme-night-row">
            <input type="radio" name="philegram-night-mode" value={mode.id}
              checked={props.appearance.nightMode === mode.id}
              onChange={() => {
                setScheduleError("");
                commit({ ...props.appearance, nightMode: mode.id });
              }} />
            <div>
              <strong>{mode.label}</strong>
              <p>{mode.description}</p>
            </div>
          </label>}
        </For>
      </fieldset>
      <Show when={props.appearance.nightMode !== "disabled"}>
        <label class="account-select">
          <span>Night theme</span>
          <select value={props.appearance.nightTheme}
            onChange={(event) => commit({ ...props.appearance, nightTheme: event.currentTarget.value as NightThemeId })}>
            <option value="night-black">Night Black</option>
            <option value="night-blue">Night Blue</option>
          </select>
        </label>
      </Show>
      <Show when={props.appearance.nightMode === "scheduled"}>
        <form class="theme-schedule-form" onSubmit={saveSchedule}>
          <div class="theme-schedule-inputs">
            <label>
              <span>Start time</span>
              <input type="time" required value={scheduleStartDraft()}
                onInput={(event) => setScheduleStartDraft(event.currentTarget.value)} />
            </label>
            <label>
              <span>End time</span>
              <input type="time" required value={scheduleEndDraft()}
                onInput={(event) => setScheduleEndDraft(event.currentTarget.value)} />
            </label>
          </div>
          <Show when={scheduleError()}><p role="alert">{scheduleError()}</p></Show>
          <button type="submit" class="account-primary">Save schedule</button>
        </form>
      </Show>
    </section>
  </>;
}
