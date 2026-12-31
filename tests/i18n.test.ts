import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createLanguage, isolateText, verifyCatalog, type LocalePack } from "../src/i18n";
import { english, type Catalog } from "../src/locales/en";
import leadingPack from "../src/locales/pack-leading";

const arabic = {
  ...english,
  language: "اللغة",
  countUnread: "{count} غير مقروء",
  chooseADestinationForChat: "اختر وجهة للمحادثة {chat}.",
};
const rtl: LocalePack = {
  id: "ar", label: "العربية", direction: "rtl", load: async () => ({ default: arabic }),
};

describe("Language catalog loading", () => {
  it("requires every English key and the same placeholders", () => {
    assert.equal(verifyCatalog(english), true);
    assert.equal(verifyCatalog({ language: "Language" }), false);
    assert.equal(verifyCatalog({ ...english, countUnread: "Unread" }), false);
    assert.equal(verifyCatalog({ ...english, countUnread: "{added} unread" }), false);
    assert.equal(verifyCatalog({ ...english, unexpected: "text" }), false);
  });

  it("loads every registered leading catalog and checks representative translated text", async () => {
    const language = createLanguage(leadingPack);
    assert.deepEqual(leadingPack.map(({ id }) => id),
      ["zh-Hans", "hi", "es", "ar", "fr", "bn", "pt-BR", "id", "ur", "ru"]);
    for (const pack of leadingPack) {
      assert.equal(await language.select(pack.id), true, pack.id);
      assert.equal(language.active().direction, pack.direction);
    }
    assert.equal(await language.select("zh-Hans"), true);
    assert.equal(language.t("language"), "语言");
    assert.equal(language.t("chooseADestinationForChat", { chat: "Design" }), "为Design选择移动目标。");
    assert.equal(await language.select("es"), true);
    assert.equal(language.t("language"), "Idioma");
    assert.equal(language.t("movedTo", { destination: "Design" }), "Movido a Design.");
    assert.equal(await language.select("ar"), true);
    assert.equal(language.active().direction, "rtl");
    assert.equal(language.t("language"), "اللغة");
    assert.equal(await language.select("fr"), true);
    assert.equal(language.active().direction, "ltr");
    assert.equal(language.t("settings"), "Paramètres");
    assert.equal(await language.select("hi"), true);
    assert.equal(language.t("language"), "भाषा");
    assert.equal(await language.select("bn"), true);
    assert.equal(language.t("language"), "ভাষা");
    assert.equal(await language.select("pt-BR"), true);
    assert.equal(language.t("settings"), "Configurações");
    assert.equal(await language.select("id"), true);
    assert.equal(language.t("settings"), "Pengaturan");
    assert.equal(await language.select("ur"), true);
    assert.equal(language.active().direction, "rtl");
    assert.equal(language.t("settings"), "ترتیبات");
    assert.equal(await language.select("ru"), true);
    assert.equal(language.t("settings"), "Настройки");
  });

  it("commits locale and direction together and scopes persistence by account", async () => {
    const data = new Map<string, string>();
    const documentElement = { lang: "en", dir: "ltr" };
    const language = createLanguage([rtl], {
      documentElement,
      storage: {
        getItem: (key) => data.get(key) ?? null,
        setItem: (key, value) => { data.set(key, value); },
      },
    });
    await language.scope("alice");
    assert.equal(await language.select("ar"), true);
    assert.deepEqual(documentElement, { lang: "ar", dir: "rtl" });
    assert.equal(language.t("language"), "اللغة");
    assert.equal(language.t("chooseADestinationForChat", { chat: isolateText("Design & Notes") }),
      "اختر وجهة للمحادثة \u2068Design & Notes\u2069.");
    assert.equal(language.t("countUnread", { count: language.formatNumber(2) }),
      `${new Intl.NumberFormat("ar").format(2)} غير مقروء`);
    await language.scope("bob");
    assert.deepEqual(documentElement, { lang: "en", dir: "ltr" });
    await language.scope("alice");
    assert.equal(language.active().id, "ar");
  });

  it("reports failures, supports retry, and ignores an outdated request after switching accounts", async () => {
    let resolve!: (pack: { default: Catalog }) => void;
    const language = createLanguage([
      { ...rtl, load: () => new Promise((done) => { resolve = done; }) },
      { ...rtl, id: "fa", load: async () => ({ default: { ...arabic, language: "" } }) },
    ]);
    await language.scope("alice");
    assert.equal(await language.select("fa"), false);
    assert.equal(language.failed(), "fa");
    assert.equal(language.t("language"), "Language");

    const outdated = language.select("ar");
    await language.scope("bob");
    resolve({ default: arabic });
    assert.equal(await outdated, false);
    assert.equal(language.active().id, "en");

    const retry = language.select("ar");
    resolve({ default: arabic });
    assert.equal(await retry, true);
    assert.equal(language.failed(), undefined);
  });
});
