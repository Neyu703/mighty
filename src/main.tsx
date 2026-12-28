import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { DB_NAME } from "./config/app";
import { resolveLanguage } from "./core/language";
import { openDatabase } from "./db/database";
import { connectDatabase } from "./db/persist";
import { de } from "./i18n/de";
import { en } from "./i18n/en";
import { createAppStore } from "./store";
import { watchHover } from "./shared/ui/hover";
import { watchInputKind } from "./shared/ui/inputKind";
import { uiSlice } from "./store/slices";
import { App } from "./ui/App";
import "./styles/global.scss";

watchInputKind();
watchHover();
const store = createAppStore();
const root = createRoot(document.getElementById("root")!);
const messages = () => (resolveLanguage(store.getState().settings.language, navigator.language) === "de" ? de : en);

openDatabase(DB_NAME)
  .then(async (database) => {
    await connectDatabase(store, database, () =>
      store.dispatch(uiSlice.actions.uiChanged({ toast: { kind: "message", text: messages().app.saveError } })),
    );
    // Asks the browser not to evict the data when storage runs low
    void navigator.storage?.persist?.();
    store.dispatch(uiSlice.actions.uiChanged({ tab: store.getState().settings.startTab }));
    if (store.getState().editor.past) {
      store.dispatch(uiSlice.actions.uiChanged({ editor: "past" }));
    } else if (store.getState().editor.workout) {
      store.dispatch(uiSlice.actions.uiChanged({ editor: "workout" }));
    } else if (store.getState().editor.template) {
      store.dispatch(uiSlice.actions.uiChanged({ editor: "template" }));
    }
    root.render(
      <StrictMode>
        <Provider store={store}>
          <App />
        </Provider>
      </StrictMode>,
    );
  })
  .catch(() => {
    const text = resolveLanguage("auto", navigator.language) === "de" ? de.app : en.app;
    root.render(
      <main className="page">
        <p role="alert">{text.loadError}</p>
        <button type="button" className="button button--primary" onClick={() => location.reload()}>
          {text.retry}
        </button>
      </main>,
    );
  });
