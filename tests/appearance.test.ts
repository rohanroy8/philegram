import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  appearanceCssVars,
  clampFontSize,
  contrastRatio,
  defaultAppearance,
  isNightModeActive,
  isNightTime,
  nextNightBoundaryMs,
  normalizeAppearance,
  presetTokens,
  readAppearance,
  resolveActiveTheme,
  saveAppearance,
  themePresets,
  validateNightSchedule,
  validateThemeTokens,
} from "../src/appearance";
import { maxWallpaperBytes, validateWallpaperFile } from "../src/theme-wallpaper";

describe("Theme appearance and night modes", () => {
  it("persists and normalizes appearance settings with safe defaults per account", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); },
    };

    assert.deepEqual(readAppearance("acct-1", storage), defaultAppearance);
    const updated = { ...defaultAppearance, messageFontSize: 18, chatListStyle: "three-lines" as const, bubblesInChannels: false };
    assert.equal(saveAppearance("acct-1", updated, storage), true);
    assert.equal(readAppearance("acct-1", storage).messageFontSize, 18);
    assert.equal(readAppearance("acct-1", storage).chatListStyle, "three-lines");
    assert.equal(readAppearance("acct-1", storage).bubblesInChannels, false);
    assert.equal(readAppearance("acct-2", storage).messageFontSize, 14);

    assert.equal(clampFontSize(4), 12);
    assert.equal(clampFontSize(99), 22);
    assert.equal(normalizeAppearance({ messageFontSize: "bad", preset: "missing" }).preset, "default");
    assert.equal(appearanceCssVars(presetTokens("default"), updated)["--message-font-size"], "18px");
  });

  it("ensures every built-in preset meets contrast requirements and rejects unreadable custom themes", () => {
    assert.equal(themePresets.length, 9);
    for (const preset of themePresets) {
      assert.deepEqual(validateThemeTokens(preset.tokens), [], `${preset.id} failed contrast`);
      assert.ok(contrastRatio(preset.tokens.ink, preset.tokens.surface) >= 4.5);
    }

    const unreadable = { ...presetTokens("default"), ink: "#20242b" };
    assert.ok(validateThemeTokens(unreadable).length > 0);
    const invalidHex = { ...presetTokens("default"), accent: "blue" };
    assert.ok(validateThemeTokens(invalidHex).length > 0);

    // Invalid custom theme in storage falls back cleanly to default preset.
    const normalized = normalizeAppearance({ preset: "custom", customTheme: { ...unreadable, base: "default" } });
    assert.equal(normalized.preset, "default");
    assert.equal(normalized.customTheme, undefined);
  });

  it("validates local wallpaper image type and size limits", () => {
    assert.equal(validateWallpaperFile({ type: "image/jpeg", size: 1024 }), undefined);
    assert.equal(validateWallpaperFile({ type: "image/png", size: maxWallpaperBytes }), undefined);
    assert.ok(validateWallpaperFile({ type: "image/svg+xml", size: 512 }));
    assert.ok(validateWallpaperFile({ type: "image/webp", size: maxWallpaperBytes + 1 }));
    assert.ok(validateWallpaperFile({ type: "image/png", size: 0 }));
  });

  it("resolves Disabled, System, Automatic and Scheduled night modes accurately", () => {
    const day = new Date(2026, 0, 1, 14, 0, 0);
    const night = new Date(2026, 0, 1, 23, 30, 0);
    const earlyMorning = new Date(2026, 0, 2, 6, 59, 0);
    const morningBoundary = new Date(2026, 0, 2, 7, 0, 0);

    const disabled = { ...defaultAppearance, preset: "green" as const, nightMode: "disabled" as const };
    assert.deepEqual(resolveActiveTheme(disabled, { systemPrefersDark: true, now: night }), presetTokens("green"));

    const system = { ...defaultAppearance, preset: "blue" as const, nightMode: "system" as const, nightTheme: "night-blue" as const };
    assert.deepEqual(resolveActiveTheme(system, { systemPrefersDark: true, now: day }), presetTokens("night-blue"));
    assert.deepEqual(resolveActiveTheme(system, { systemPrefersDark: false, now: day }), presetTokens("blue"));

    const automatic = { ...defaultAppearance, preset: "red" as const, nightMode: "automatic" as const, nightTheme: "night-black" as const };
    assert.equal(isNightModeActive(automatic, { systemPrefersDark: false, now: day }), false);
    assert.equal(isNightModeActive(automatic, { systemPrefersDark: false, now: night }), true);
    assert.equal(isNightModeActive(automatic, { systemPrefersDark: false, now: earlyMorning }), true);
    assert.equal(isNightModeActive(automatic, { systemPrefersDark: false, now: morningBoundary }), false);

    assert.ok(validateNightSchedule("22:00", "22:00"));
    assert.ok(validateNightSchedule("25:00", "07:00"));
    assert.equal(isNightTime(1350, "22:00", "06:00"), true);
    assert.equal(isNightTime(60, "01:00", "05:00"), true);
    assert.equal(isNightTime(300, "01:00", "05:00"), false);

    const nextMs = nextNightBoundaryMs(automatic, earlyMorning);
    assert.equal(nextMs, 60_000);
  });
});
