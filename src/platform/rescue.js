// Inlined into the page, so it still works when the app's own files do not load or the app crashes
(() => {
  const german = /^de\b/i.test(navigator.language);
  const text = german
    ? {
        title: "Die App konnte nicht starten",
        safe: "Deine Daten sind noch auf dem Gerät.",
        reload: "Neu laden",
        backup: "Backup sichern",
        failed: "Backup nicht möglich",
      }
    : {
        title: "The app could not start",
        safe: "Your data is still on this device.",
        reload: "Reload",
        backup: "Save backup",
        failed: "Backup failed",
      };
  const errors = [];
  const root = () => document.getElementById("root");
  let panel = null;

  const read = (request) =>
    new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

  async function backup() {
    const open = indexedDB.open("%DB_NAME%");
    // Never create or upgrade the database from here
    open.onupgradeneeded = () => open.transaction.abort();
    const db = await read(open);
    // A database from before body values has no store for them
    const stores = ["workouts", "templates", "exercises", "body", "programmes", "keyValue"].filter((name) =>
      db.objectStoreNames.contains(name),
    );
    const transaction = db.transaction(stores);
    const all = (name) => (stores.includes(name) ? read(transaction.objectStore(name).getAll()) : []);
    const [workouts, templates, customExercises, body, programmes, settings] = await Promise.all([
      all("workouts"),
      all("templates"),
      all("exercises"),
      all("body"),
      all("programmes"),
      read(transaction.objectStore("keyValue").get("settings")),
    ]);
    db.close();
    const data = {
      app: "gym-tracker",
      version: 3,
      exportedAt: Date.now(),
      workouts,
      templates,
      customExercises,
      body,
      programmes,
      settings: settings ?? {},
    };
    const file = new File([JSON.stringify(data)], "%APP_NAME%-backup.json", { type: "application/json" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
  }

  async function reload() {
    // Only with a connection: without one the cached files are all there is
    if (navigator.onLine) {
      for (const registration of (await navigator.serviceWorker?.getRegistrations()) ?? []) {
        await registration.unregister();
      }
      for (const key of (await globalThis.caches?.keys()) ?? []) {
        await caches.delete(key);
      }
    }
    location.reload();
  }

  function element(tag, content, style) {
    const node = document.createElement(tag);
    node.textContent = content;
    node.style.cssText = style;
    return node;
  }

  function show() {
    if (panel || !root() || root().childElementCount > 0) {
      return;
    }
    panel = element(
      "main",
      "",
      "position:fixed;inset:0;z-index:99;overflow:auto;display:flex;flex-direction:column;gap:16px;justify-content:center;padding:24px;background:#22272d;color:#f5f7fa;font:17px/1.4 system-ui,sans-serif",
    );
    panel.setAttribute("role", "alert");
    const button = "min-height:48px;border:0;border-radius:12px;font:600 17px system-ui,sans-serif;";
    const again = element("button", text.reload, button + "background:#5aaaf7;color:#000");
    const save = element("button", text.backup, button + "background:#3a424b;color:#f5f7fa");
    again.onclick = () => void reload().catch(() => location.reload());
    save.onclick = () =>
      void backup().catch((error) => {
        save.textContent = `${text.failed}: ${error?.name ?? error}`;
      });
    panel.append(
      element("h1", text.title, "margin:0;font-size:22px"),
      element("p", text.safe, "margin:0"),
      again,
      save,
      element(
        "pre",
        errors.slice(0, 3).join("\n"),
        "margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;opacity:.6",
      ),
    );
    document.body.append(panel);
  }

  const failed = (reason) => {
    errors.push(String(reason));
    setTimeout(show, 500);
  };
  // Capture phase, because a script or style that fails to load does not bubble
  addEventListener(
    "error",
    (event) => {
      const source = event.target?.src || event.target?.href;
      failed(source ? `Not loaded: ${source}` : event.message);
    },
    true,
  );
  addEventListener("unhandledrejection", (event) => failed(event.reason));
  setTimeout(show, 8000);
  new MutationObserver(() => {
    if (panel && root()?.childElementCount > 0) {
      panel.remove();
      panel = null;
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
