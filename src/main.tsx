import { Errored } from "solid-js";
import { render } from "@solidjs/web";
import { App } from "./App";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing app root.");
render(
  () => (
    <Errored
      fallback={(err, reset) => (
        <main class="signin" role="alert">
          <h1>Something went wrong</h1>
          <p class="error-text">
            {err() instanceof Error ? (err() as Error).message : "An unexpected error occurred."}
          </p>
          <div class="sign-in-actions">
            <button class="send-button" type="button" onClick={reset}>
              Try again
            </button>
            <button class="text-action" type="button" onClick={() => window.location.reload()}>
              Reload page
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
