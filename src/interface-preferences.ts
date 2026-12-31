export type FileSizeUnit = "binary" | "decimal";

const defaults = {
  inlineImages: true,
  linkPreviews: true,
  optimizePhotos: false,
  enterSends: true,
  chatPreviews: true,
  reduceMotion: false,
  systemFonts: false,
  separateMedia: false,
  autoplayGifs: true,
};

export type Preferences = typeof defaults & { fileSizeUnit: FileSizeUnit };

export function readPreferences(id?: string, storage?: Pick<Storage, "getItem">): Preferences {
  const preferences: Preferences = { ...defaults, fileSizeUnit: "binary" };
  if (!id) return preferences;
  try {
    const raw = (storage ?? localStorage).getItem(`philegram.preferences.${id}`);
    const saved: Partial<Preferences> | null = raw ? JSON.parse(raw) : null;
    if (saved) {
      for (const key of Object.keys(defaults) as Array<keyof typeof defaults>) {
        if (typeof saved[key] === "boolean") preferences[key] = saved[key];
      }
      if (saved.fileSizeUnit === "decimal") preferences.fileSizeUnit = saved.fileSizeUnit;
    }
  } catch { /* Storage may be unavailable. */ }
  return preferences;
}

export function shouldSendOnEnter(
  enabled: boolean,
  event: Pick<KeyboardEvent, "key" | "shiftKey" | "isComposing" | "keyCode">,
): boolean {
  // Some browsers report the final IME key with keyCode 229 after composition ends.
  return enabled && event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229;
}
