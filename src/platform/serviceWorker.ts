import { useEffect, useState } from "react";

/**
 * Registers the offline cache and reports a waiting update.
 * @returns a function that activates the update, or null; the app never reloads on its own
 */
export function useUpdate(): (() => void) | null {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || import.meta.env.DEV) {
      return undefined;
    }
    // An installed app is resumed for days without loading anew, so look for updates on every return
    const look = () => {
      if (document.visibilityState === "visible") {
        void navigator.serviceWorker.getRegistration().then((registration) => registration?.update());
      }
    };
    document.addEventListener("visibilitychange", look);
    void navigator.serviceWorker.register("sw.js").then((registration) => {
      const check = () => {
        // Without a controller this is the first install, not an update
        if (registration.waiting && navigator.serviceWorker.controller) {
          setWaiting(registration.waiting);
        }
      };
      check();
      registration.addEventListener("updatefound", () => {
        registration.installing?.addEventListener("statechange", check);
      });
    });
    return () => document.removeEventListener("visibilitychange", look);
  }, []);
  if (!waiting) {
    return null;
  }
  return () => {
    navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
    waiting.postMessage("activate");
  };
}
