import type { LocalePack } from "../i18n";

export default [
  { id: "de", label: "Deutsch", direction: "ltr", load: () => import("./de") },
  { id: "ja", label: "日本語", direction: "ltr", load: () => import("./ja") },
  { id: "pcm", label: "Naijá", direction: "ltr", formatFallback: "en-NG", load: () => import("./pcm") },
  { id: "arz", label: "العربي المصري", direction: "rtl", formatFallback: "ar-EG", load: () => import("./arz") },
  { id: "mr", label: "मराठी", direction: "ltr", load: () => import("./mr") },
  { id: "vi", label: "Tiếng Việt", direction: "ltr", load: () => import("./vi") },
  { id: "te", label: "తెలుగు", direction: "ltr", load: () => import("./te") },
  { id: "sw", label: "Kiswahili", direction: "ltr", load: () => import("./sw") },
  { id: "ha-Latn", label: "Hausa", direction: "ltr", load: () => import("./ha-Latn") },
] satisfies readonly LocalePack[];
