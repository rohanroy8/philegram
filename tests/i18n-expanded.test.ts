import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createLanguage, verifyCatalog } from "../src/i18n";
import expandedPack from "../src/locales/pack-expanded";

describe("Expanded language pack", () => {
  it("loads complete catalogs with matching placeholders and no duplicate tags", async () => {
    assert.deepEqual(expandedPack.map(({ id }) => id),
      ["de", "ja", "pcm", "arz", "mr", "vi", "te", "sw", "ha-Latn"]);
    const registry = new Set<string>();
    for (const pack of expandedPack) {
      assert.equal(registry.has(pack.id), false, pack.id);
      registry.add(pack.id);
      assert.equal(verifyCatalog((await pack.load()).default), true, pack.id);
    }
  });

  it("renders German and Japanese with intact substitutions and left-to-right direction", async () => {
    const language = createLanguage(expandedPack);
    assert.equal(await language.select("de"), true);
    assert.equal(language.active().direction, "ltr");
    assert.equal(language.t("settings"), "Einstellungen");
    assert.equal(language.t("movedTo", { destination: "Arbeitsnotizen" }), "Nach Arbeitsnotizen verschoben.");
    assert.equal(await language.select("ja"), true);
    assert.equal(language.active().direction, "ltr");
    assert.equal(language.t("settings"), "設定");
    assert.equal(language.t("openImageName", { name: "Design" }), "画像を開く：Design");
  });
  it("keeps Egyptian Arabic and Nigerian Pidgin distinct with appropriate formatting", async () => {
    const language = createLanguage(expandedPack);
    assert.equal(await language.select("pcm"), true);
    assert.equal(language.active().direction, "ltr");
    assert.equal(language.t("syncingFolders"), "Folders dey sync…");
    const pidgin = language.active().catalog;
    assert.equal(await language.select("arz"), true);
    assert.equal(language.active().direction, "rtl");
    const [formatter] = Intl.DateTimeFormat.supportedLocalesOf(["arz", "ar-EG"]);
    assert.equal(language.formatLocale(), formatter);
    assert.equal(language.t("languageDescription"), "اختار لغة Philegram.");
    assert.notDeepEqual(language.active().catalog, pidgin);
    assert.equal(await language.select("mr"), true);
    assert.equal(language.t("settings"), "सेटिंग्ज");
  });
  it("loads Vietnamese, Telugu, Swahili, and Latin-script Hausa with their own labels", async () => {
    const language = createLanguage(expandedPack);
    for (const [tag, settings] of [
      ["vi", "Cài đặt"], ["te", "సెట్టింగ్‌లు"], ["sw", "Mipangilio"], ["ha-Latn", "Saituna"],
    ]) {
      assert.equal(await language.select(tag), true);
      assert.equal(language.active().direction, "ltr");
      assert.equal(language.t("settings"), settings);
    }
  });
});
