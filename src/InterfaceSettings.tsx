import { For } from "solid-js";
import type { Preferences } from "./interface-preferences";

type Toggle = keyof Omit<Preferences, "fileSizeUnit">;
const controls: ReadonlyArray<{ key: Toggle; label: string }> = [
  { key: "chatPreviews", label: "Chat previews" },
  { key: "enterSends", label: "Press Enter to send" },
  { key: "reduceMotion", label: "Reduce motion" },
  { key: "systemFonts", label: "Use system fonts" },
  { key: "autoplayGifs", label: "Autoplay GIFs" },
  { key: "separateMedia", label: "Separate photo and video tabs" },
];

export function InterfaceSettings(props: {
  preferences: Preferences;
  change<K extends keyof Preferences>(key: K, value: Preferences[K]): void;
}) {
  return <section class="account-group">
    <h3 class="account-section-title">Interface (this browser)</h3>
    <For each={controls}>
      {({ key, label }) => <label class="preference">
        <span>{label}</span>
        <input type="checkbox" role="switch" checked={props.preferences[key]}
          onChange={(event) => props.change(key, event.currentTarget.checked)} />
      </label>}
    </For>
    <label class="account-select">
      <span>File size units</span>
      <select value={props.preferences.fileSizeUnit}
        onChange={(event) => props.change("fileSizeUnit", event.currentTarget.value === "decimal" ? "decimal" : "binary")}>
        <option value="binary">Binary (KiB, MiB, GiB)</option>
        <option value="decimal">Decimal (kB, MB, GB)</option>
      </select>
    </label>
  </section>;
}
