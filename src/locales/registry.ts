import type { LocalePack } from "../i18n";

const registrations = import.meta.glob<readonly LocalePack[]>(
  ["./pack-leading.ts", "./pack-expanded.ts"],
  { eager: true, import: "default" },
);

export const localePacks = Object.values(registrations).flat();
