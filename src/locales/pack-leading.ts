import type { LocalePack } from "../i18n";

export default [
  { id: "zh-Hans", label: "简体中文", direction: "ltr", load: () => import("./zh-Hans") },
  { id: "hi", label: "हिन्दी", direction: "ltr", load: () => import("./hi") },
  { id: "es", label: "Español", direction: "ltr", load: () => import("./es") },
  { id: "ar", label: "العربية", direction: "rtl", load: () => import("./ar") },
  { id: "fr", label: "Français", direction: "ltr", load: () => import("./fr") },
  { id: "bn", label: "বাংলা", direction: "ltr", load: () => import("./bn") },
  { id: "pt-BR", label: "Português (Brasil)", direction: "ltr", load: () => import("./pt-BR") },
  { id: "id", label: "Bahasa Indonesia", direction: "ltr", load: () => import("./id") },
  { id: "ur", label: "اردو", direction: "rtl", load: () => import("./ur") },
  { id: "ru", label: "Русский", direction: "ltr", load: () => import("./ru") },
] satisfies readonly LocalePack[];
