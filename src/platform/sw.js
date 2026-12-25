// Template: the build fills in the cache name and the file list
const CACHE = "__CACHE__";
const FILES = __FILES__;

const ASSET = /assets\/[\w.-]+\.(?:js|css)/g;

/** True when a cache's page points at a script or style that the cache does not hold. */
async function incomplete(name) {
  const cache = await caches.open(name);
  const page = await cache.match("./", { ignoreVary: true });
  const assets = page ? ((await page.text()).match(ASSET) ?? []) : [];
  const found = await Promise.all(assets.map((asset) => cache.match(asset, { ignoreVary: true })));
  return !page || found.some((response) => !response);
}

const oldCaches = async () => (await caches.keys()).filter((key) => key.startsWith("app-") && key !== CACHE);

/** An earlier version left a page that cannot start, so it must not wait to be asked. */
const needsRepair = async () => (await Promise.all((await oldCaches()).map(incomplete))).some(Boolean);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // Past the HTTP cache: the server lets browsers keep a page for minutes, which may belong to an older build
      await cache.addAll(FILES.map((file) => new Request(file, { cache: "reload" })));
      if (await incomplete(CACHE)) {
        await caches.delete(CACHE);
        throw new Error("The page and its files do not belong together");
      }
      if (await needsRepair()) {
        await self.skipWaiting();
      }
    })(),
  );
});

// A new version waits until the app asks for it, so nothing changes in the middle of a workout
self.addEventListener("message", (event) => {
  if (event.data === "activate") {
    void self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const repair = await needsRepair();
      await Promise.all((await oldCaches()).map((key) => caches.delete(key)));
      await self.clients.claim();
      if (repair) {
        // Not awaited: the reload is only answered once activation has finished
        for (const client of await self.clients.matchAll({ type: "window" })) {
          void client.navigate(client.url).catch(() => undefined);
        }
      }
    })(),
  );
});

// Cache first: the build is immutable per version, and gyms have bad reception
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) {
    return;
  }
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
      if (cached) {
        return cached;
      }
      if (request.mode === "navigate") {
        return (await cache.match("./")) ?? fetch(request);
      }
      return fetch(request);
    })(),
  );
});
