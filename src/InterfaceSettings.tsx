import type { TextKey } from "./locales/en";
import { t } from "./i18n";
import { For } from "solid-js";
import type { Preferences } from "./interface-preferences";

type Toggle = keyof Omit<Preferences, "fileSizeUnit">;
const controls: ReadonlyArray<{ key: Toggle; label: TextKey }> = [
  { key: "chatPreviews", label: "chatPreviews" },
  { key: "enterSends", label: "pressEnterToSend" },
  { key: "reduceMotion", label: "reduceMotion" },
  { key: "systemFonts", label: "useSystemFonts" },
  { key: "autoplayGifs", label: "autoplayGifs" },
  { key: "separateMedia", label: "separatePhotoAndVideoTabs" },
];

export function InterfaceSettings(props: {
  preferences: Preferences;
  change<K extends keyof Preferences>(key: K, value: Preferences[K]): void;
}) {
  return <section class="account-group">
    <h3 class="account-section-title">{t("interfaceThisBrowser")}</h3>
    <For each={controls}>
      {({ key, label }) => <label class="preference">
        <span>{t(label)}</span>
        <input type="checkbox" role="switch" checked={props.preferences[key]}
          onChange={(event) => props.change(key, event.currentTarget.checked)} />
      </label>}
    </For>
    <label class="account-select">
      <span>{t("fileSizeUnits")}</span>
      <select value={props.preferences.fileSizeUnit}
        onChange={(event) => props.change("fileSizeUnit", event.currentTarget.value === "decimal" ? "decimal" : "binary")}>
        <option value="binary">{t("binaryKibMibGib")}</option>
        <option value="decimal">{t("decimalKbMbGb")}</option>
      </select>
    </label>
  </section>;
}
