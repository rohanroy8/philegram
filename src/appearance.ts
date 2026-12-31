export type ThemePresetId =
  | "default"
  | "blue"
  | "red"
  | "orange"
  | "green"
  | "pink"
  | "cyan"
  | "night-blue"
  | "night-black";

export type SelectedThemeId = ThemePresetId | "custom";
export type NightThemeId = "night-blue" | "night-black";
export type NightMode = "disabled" | "system" | "automatic" | "scheduled";
export type ChatListStyle = "two-lines" | "three-lines";

export interface ThemeTokens {
  ink: string;
  muted: string;
  surface: string;
  rail: string;
  raised: string;
  line: string;
  accent: string;
  accentText: string;
  accentInk: string;
  focus: string;
}

export interface CustomTheme extends ThemeTokens {
  base: ThemePresetId;
}

export interface AppearanceSettings {
  version: 1;
  bubblesInChats: boolean;
  bubblesInChannels: boolean;
  chatListStyle: ChatListStyle;
  messageFontSize: number;
  preset: SelectedThemeId;
  customTheme?: CustomTheme;
  nightMode: NightMode;
  nightTheme: NightThemeId;
  scheduleStart: string;
  scheduleEnd: string;
}

export const automaticNightStart = "22:00";
export const automaticNightEnd = "07:00";
export const minMessageFontSize = 12;
export const maxMessageFontSize = 22;

export const themePresets: Array<{ id: ThemePresetId; label: string; tokens: ThemeTokens }> = [
  {
    id: "default",
    label: "Default",
    tokens: {
      ink: "#f7f8fc",
      muted: "#adb5c3",
      surface: "#20242b",
      rail: "#131313",
      raised: "#2e333d",
      line: "#353b46",
      accent: "#6b8afd",
      accentText: "#aabaff",
      accentInk: "#0e1937",
      focus: "#aabaff",
    },
  },
  {
    id: "blue",
    label: "Blue",
    tokens: {
      ink: "#f4f8ff",
      muted: "#a9b8cf",
      surface: "#1a2330",
      rail: "#101620",
      raised: "#243144",
      line: "#304159",
      accent: "#5ba6ff",
      accentText: "#9bcaff",
      accentInk: "#081c36",
      focus: "#9bcaff",
    },
  },
  {
    id: "red",
    label: "Red",
    tokens: {
      ink: "#fff5f5",
      muted: "#ccb0b3",
      surface: "#271e20",
      rail: "#171112",
      raised: "#36282b",
      line: "#4a363a",
      accent: "#f26b6b",
      accentText: "#ffaaaa",
      accentInk: "#2e0808",
      focus: "#ffaaaa",
    },
  },
  {
    id: "orange",
    label: "Orange",
    tokens: {
      ink: "#fff8f1",
      muted: "#cab7a4",
      surface: "#26211c",
      rail: "#16120f",
      raised: "#352d26",
      line: "#493d33",
      accent: "#f29a4b",
      accentText: "#ffc896",
      accentInk: "#2c1603",
      focus: "#ffc896",
    },
  },
  {
    id: "green",
    label: "Green",
    tokens: {
      ink: "#f3fbf6",
      muted: "#a8c2b3",
      surface: "#1a241f",
      rail: "#101714",
      raised: "#25342c",
      line: "#32463c",
      accent: "#57c287",
      accentText: "#9ce3bc",
      accentInk: "#072615",
      focus: "#9ce3bc",
    },
  },
  {
    id: "pink",
    label: "Pink",
    tokens: {
      ink: "#fff5fa",
      muted: "#cab0be",
      surface: "#261d23",
      rail: "#171115",
      raised: "#352730",
      line: "#493642",
      accent: "#ee75ad",
      accentText: "#ffb1d5",
      accentInk: "#30071a",
      focus: "#ffb1d5",
    },
  },
  {
    id: "cyan",
    label: "Cyan",
    tokens: {
      ink: "#f2fbfc",
      muted: "#a4c0c4",
      surface: "#182427",
      rail: "#0f1719",
      raised: "#223338",
      line: "#2f464c",
      accent: "#4cc4d4",
      accentText: "#9be4ee",
      accentInk: "#042327",
      focus: "#9be4ee",
    },
  },
  {
    id: "night-blue",
    label: "Night Blue",
    tokens: {
      ink: "#f2f6ff",
      muted: "#a2b0c9",
      surface: "#121926",
      rail: "#0b1019",
      raised: "#1c2638",
      line: "#28364f",
      accent: "#6c98ff",
      accentText: "#adc7ff",
      accentInk: "#091838",
      focus: "#adc7ff",
    },
  },
  {
    id: "night-black",
    label: "Night Black",
    tokens: {
      ink: "#f5f6fa",
      muted: "#a8b0bd",
      surface: "#0d0f12",
      rail: "#050608",
      raised: "#181b21",
      line: "#262b34",
      accent: "#7895ff",
      accentText: "#b3c3ff",
      accentInk: "#0c1736",
      focus: "#b3c3ff",
    },
  },
];

const presetMap = new Map(themePresets.map((preset) => [preset.id, preset.tokens]));

export function presetTokens(id: ThemePresetId): ThemeTokens {
  return { ...(presetMap.get(id) ?? themePresets[0]!.tokens) };
}

export const defaultAppearance: AppearanceSettings = {
  version: 1,
  bubblesInChats: true,
  bubblesInChannels: true,
  chatListStyle: "two-lines",
  messageFontSize: 14,
  preset: "default",
  nightMode: "disabled",
  nightTheme: "night-black",
  scheduleStart: automaticNightStart,
  scheduleEnd: automaticNightEnd,
};

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
}

function relativeLuminance(hex: string): number {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  const [light, dark] = a >= b ? [a, b] : [b, a];
  return (light + 0.05) / (dark + 0.05);
}

const tokenKeys: Array<keyof ThemeTokens> = [
  "ink", "muted", "surface", "rail", "raised", "line", "accent", "accentText", "accentInk", "focus",
];

export function validateThemeTokens(tokens: Partial<ThemeTokens>): string[] {
  const errors: string[] = [];
  for (const key of tokenKeys) {
    if (!isHexColor(tokens[key])) {
      errors.push(`Use a 6-digit hex color for ${key}.`);
    }
  }
  if (errors.length) return errors;
  const full = tokens as ThemeTokens;
  const backgrounds = [full.surface, full.raised, full.rail];
  if (backgrounds.some((background) => contrastRatio(full.ink, background) < 4.5)) {
    errors.push("Primary text contrast on panels must be at least 4.5:1.");
  }
  if (backgrounds.some((background) => contrastRatio(full.muted, background) < 4.5)) {
    errors.push("Secondary text contrast on panels must be at least 4.5:1.");
  }
  if (contrastRatio(full.accentInk, full.accent) < 4.5) {
    errors.push("Button text contrast against the accent must be at least 4.5:1.");
  }
  if (backgrounds.some((background) => contrastRatio(full.accentText, background) < 4.5)) {
    errors.push("Link contrast on panels must be at least 4.5:1.");
  }
  if (backgrounds.some((background) => contrastRatio(full.focus, background) < 3)) {
    errors.push("Focus outline contrast on panels must be at least 3:1.");
  }
  return errors;
}

export function isValidScheduleTime(value: unknown): value is string {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function parseMinutes(hhmm: string): number {
  const [hours, minutes] = hhmm.split(":").map(Number);
  return hours * 60 + minutes;
}

export function validateNightSchedule(start: string, end: string): string | undefined {
  if (!isValidScheduleTime(start) || !isValidScheduleTime(end)) {
    return "Enter valid start and end times.";
  }
  if (start === end) {
    return "Start and end times must be different.";
  }
  return undefined;
}

export function isNightTime(nowMinutes: number, start: string, end: string): boolean {
  if (validateNightSchedule(start, end)) return false;
  const from = parseMinutes(start);
  const to = parseMinutes(end);
  if (from < to) return nowMinutes >= from && nowMinutes < to;
  return nowMinutes >= from || nowMinutes < to;
}

export function isNightModeActive(
  settings: AppearanceSettings,
  context: { systemPrefersDark: boolean; now: Date },
): boolean {
  if (settings.nightMode === "disabled") return false;
  if (settings.nightMode === "system") return context.systemPrefersDark;
  const nowMinutes = context.now.getHours() * 60 + context.now.getMinutes();
  if (settings.nightMode === "automatic") {
    return isNightTime(nowMinutes, automaticNightStart, automaticNightEnd);
  }
  return isNightTime(nowMinutes, settings.scheduleStart, settings.scheduleEnd);
}

export function resolveActiveTheme(
  settings: AppearanceSettings,
  context: { systemPrefersDark: boolean; now: Date },
): ThemeTokens {
  if (isNightModeActive(settings, context)) {
    return presetTokens(settings.nightTheme);
  }
  if (settings.preset === "custom" && settings.customTheme && validateThemeTokens(settings.customTheme).length === 0) {
    return settings.customTheme;
  }
  return presetTokens(settings.preset === "custom" ? "default" : settings.preset);
}

export function nextNightBoundaryMs(settings: AppearanceSettings, now: Date): number | undefined {
  if (settings.nightMode !== "automatic" && settings.nightMode !== "scheduled") return undefined;
  const start = settings.nightMode === "automatic" ? automaticNightStart : settings.scheduleStart;
  const end = settings.nightMode === "automatic" ? automaticNightEnd : settings.scheduleEnd;
  if (validateNightSchedule(start, end)) return undefined;
  const nowMs = now.getTime();
  const candidates = [start, end].flatMap((hhmm) => {
    const [hour, minute] = hhmm.split(":").map(Number);
    const today = new Date(now);
    today.setHours(hour, minute, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return [today.getTime() - nowMs, tomorrow.getTime() - nowMs];
  }).filter((delta) => delta > 0);
  return candidates.length ? Math.min(...candidates) : undefined;
}

export function clampFontSize(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return defaultAppearance.messageFontSize;
  return Math.max(minMessageFontSize, Math.min(maxMessageFontSize, Math.round(num)));
}

export function appearanceCssVars(tokens: ThemeTokens, settings: AppearanceSettings): Record<string, string> {
  return {
    "color-scheme": relativeLuminance(tokens.ink) > relativeLuminance(tokens.surface) ? "dark" : "light",
    "--ink": tokens.ink,
    "--muted": tokens.muted,
    "--surface": tokens.surface,
    "--rail": tokens.rail,
    "--raised": tokens.raised,
    "--line": tokens.line,
    "--accent": tokens.accent,
    "--accent-text": tokens.accentText,
    "--accent-ink": tokens.accentInk,
    "--focus": tokens.focus,
    "--message-font-size": `${clampFontSize(settings.messageFontSize)}px`,
  };
}

function appearanceStorageKey(accountId: string) {
  return `philegram.appearance.${accountId}`;
}

function isPresetId(value: unknown): value is ThemePresetId {
  return typeof value === "string" && presetMap.has(value as ThemePresetId);
}

export function normalizeAppearance(raw: unknown): AppearanceSettings {
  const result: AppearanceSettings = { ...defaultAppearance };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result;
  const data = raw as Partial<AppearanceSettings>;
  if (typeof data.bubblesInChats === "boolean") result.bubblesInChats = data.bubblesInChats;
  if (typeof data.bubblesInChannels === "boolean") result.bubblesInChannels = data.bubblesInChannels;
  if (data.chatListStyle === "two-lines" || data.chatListStyle === "three-lines") {
    result.chatListStyle = data.chatListStyle;
  }
  if (data.messageFontSize !== undefined) result.messageFontSize = clampFontSize(data.messageFontSize);
  if (data.customTheme && typeof data.customTheme === "object" && validateThemeTokens(data.customTheme).length === 0) {
    result.customTheme = {
      base: isPresetId(data.customTheme.base) ? data.customTheme.base : "default",
      ink: data.customTheme.ink,
      muted: data.customTheme.muted,
      surface: data.customTheme.surface,
      rail: data.customTheme.rail,
      raised: data.customTheme.raised,
      line: data.customTheme.line,
      accent: data.customTheme.accent,
      accentText: data.customTheme.accentText,
      accentInk: data.customTheme.accentInk,
      focus: data.customTheme.focus,
    };
  }
  if (isPresetId(data.preset)) result.preset = data.preset;
  else if (data.preset === "custom" && result.customTheme) result.preset = "custom";
  if (data.nightMode === "disabled" || data.nightMode === "system" ||
    data.nightMode === "automatic" || data.nightMode === "scheduled") {
    result.nightMode = data.nightMode;
  }
  if (data.nightTheme === "night-blue" || data.nightTheme === "night-black") {
    result.nightTheme = data.nightTheme;
  }
  if (isValidScheduleTime(data.scheduleStart) && isValidScheduleTime(data.scheduleEnd) &&
    data.scheduleStart !== data.scheduleEnd) {
    result.scheduleStart = data.scheduleStart;
    result.scheduleEnd = data.scheduleEnd;
  }
  return result;
}

export function readAppearance(accountId?: string, storage?: Pick<Storage, "getItem">): AppearanceSettings {
  if (!accountId) return { ...defaultAppearance };
  const target = storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  if (!target) return { ...defaultAppearance };
  try {
    const raw = target.getItem(appearanceStorageKey(accountId));
    if (!raw) return { ...defaultAppearance };
    return normalizeAppearance(JSON.parse(raw));
  } catch {
    return { ...defaultAppearance };
  }
}

export function saveAppearance(
  accountId: string,
  settings: AppearanceSettings,
  storage?: Pick<Storage, "setItem">,
): boolean {
  const target = storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
  if (!target) return false;
  try {
    target.setItem(appearanceStorageKey(accountId), JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
