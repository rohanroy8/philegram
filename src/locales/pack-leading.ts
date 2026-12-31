import type { LocalePack } from "../i18n";

export default [
  { id: "zh-Hans", label: "简体中文", direction: "ltr", load: () => import("./zh-Hans") },
] satisfies readonly LocalePack[];
