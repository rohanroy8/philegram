import { For, Show } from "solid-js";
import { t, uiLanguage } from "./i18n";

export function LanguageSettings() {
  const language = uiLanguage();
  return <section class="account-group">
    <label class="account-select">
      <span>{t("languageDescription")}</span>
      <select value={language.active().id} onChange={(event) => {
        const selected = event.currentTarget.value;
        event.currentTarget.value = language.active().id;
        void language.select(selected);
      }}>
        <For each={language.packs}>
          {(pack) => <option value={pack.id} lang={pack.id} dir={pack.direction}>{pack.label}</option>}
        </For>
      </select>
    </label>
    <Show when={language.loading()}><p role="status">{t("languageLoading")}</p></Show>
    <Show when={language.failed()}>
      {(id) => <>
        <p role="alert">{t("languageLoadError")}</p>
        <button class="text-action" type="button" onClick={() => { void language.select(id()); }}>
          {t("languageRetry")}
        </button>
      </>}
    </Show>
  </section>;
}
