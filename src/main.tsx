import { Errored } from "solid-js";
import { render } from "@solidjs/web";
import { configureLanguage, t } from "./i18n";
import { localePacks } from "./locales/registry";
import { App } from "./App";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing app root.");
configureLanguage(localePacks);
render(
  () => (
    <Errored
      fallback={(err, reset) => (
        <main class="signin" role="alert">
          <h1>{t("somethingWentWrong")}</h1>
          <p class="error-text">
            {err() instanceof Error ? (err() as Error).message : t("anUnexpectedErrorOccurred")}
          </p>
          <div class="sign-in-actions">
            <button class="send-button" type="button" onClick={reset}>
              {t("tryAgain")}
            </button>
            <button class="text-action" type="button" onClick={() => window.location.reload()}>
              {t("reloadPage")}
            </button>
          </div>
        </main>
      )}
    >
      <App />
    </Errored>
  ),
  root,
);
