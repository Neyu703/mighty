// Updating from the previously released build, behind a server that caches like GitHub Pages does.
// Usage: node tests/update.mjs <previous dist> <new dist>
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { chromium, devices } from "playwright";

const [previous, next] = process.argv.slice(2);
const TYPES = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".html": "text/html",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};
let root = previous;
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname.replace(/^\/mighty\//, "") || "index.html";
  try {
    const body = await readFile(join(root, path));
    const type = TYPES[extname(path)] ?? "application/octet-stream";
    response.writeHead(200, { "content-type": type, "cache-control": "max-age=600" }).end(body);
  } catch {
    response.writeHead(404).end("not found");
  }
}).listen(0);
// A free port, so that checks in two worktrees do not collide
const url = `http://localhost:${server.address().port}/mighty/`;
const browser = await chromium.launch();
const check = (condition, what) => {
  console.log(`${condition ? "ok  " : "FAIL"} ${what}`);
  if (!condition) process.exitCode = 1;
};

async function device() {
  root = previous;
  const context = await browser.newContext({ locale: "en-US", ...devices["iPhone 13"], defaultBrowserType: undefined });
  let page = await context.newPage();
  const open = async () => {
    await page.close();
    page = await context.newPage();
    await page.goto(url);
    await page.waitForTimeout(1500);
    return page;
  };
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.getByRole("button", { name: "Start empty workout" }).click();
  await page.waitForTimeout(500);
  return { context, open, page: () => page };
}
const workoutThere = (page) => page.getByRole("button", { name: "Finish", exact: true }).isVisible();
const forgetHttpCache = async (context, page) => (await context.newCDPSession(page)).send("Network.clearBrowserCache");

// A normal update: the new version takes over after the app was closed, and still starts once the HTTP cache is gone
{
  const { context, open, page } = await device();
  root = next;
  await page().evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await page().waitForTimeout(1500);
  await open();
  await forgetHttpCache(context, page());
  const after = await open();
  check(await workoutThere(after), "update from the previous version keeps the running workout");
  check(
    await after.evaluate(async () => {
      const cache = await caches.open((await caches.keys())[0]);
      const html = await (await cache.match("./")).text();
      const script = html.match(/assets\/index-[\w-]+\.js/)[0];
      return Boolean(await cache.match(script)) && document.scripts[document.scripts.length - 1] !== undefined;
    }),
    "the offline page matches the cached files",
  );
  await context.close();
}

// A phone that is already black: its cached page points at files that are gone
{
  const { context, open, page } = await device();
  await page().evaluate(async () => {
    const cache = await caches.open((await caches.keys())[0]);
    const html = await (await cache.match("./")).text();
    const broken = html.replace(/assets\/index-[\w-]+\.js/, "assets/index-gone.js");
    await cache.put("./", new Response(broken, { headers: { "content-type": "text/html" } }));
  });
  await forgetHttpCache(context, page());
  const black = await open();
  check(!(await workoutThere(black)), "the broken page does not start");
  root = next;
  const reopened = await open();
  await reopened.waitForTimeout(3000);
  check(await workoutThere(reopened), "opening the app once repairs it, with the data kept");
  await context.close();
}

// Scripts that do not load: an explanation with a backup instead of a black screen
{
  root = next;
  const context = await browser.newContext({ locale: "en-US", serviceWorkers: "block" });
  const page = await context.newPage();
  await page.route(/assets\/index-.*\.js/, (route) => route.abort());
  await page.goto(url);
  await page.getByRole("button", { name: "Reload" }).waitFor({ timeout: 10000 });
  check(await page.getByRole("button", { name: "Save backup" }).isVisible(), "start failure is explained");
  await page.unroute(/assets\/index-.*\.js/);
  await page.getByRole("button", { name: "Reload" }).click();
  await page.getByRole("button", { name: "Start empty workout" }).waitFor();
  await page.route(/assets\/index-.*\.js/, (route) => route.abort());
  await page.reload();
  const [file] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Save backup" }).click(),
  ]);
  const backup = JSON.parse(await readFile(await file.path(), "utf8"));
  check(backup.app === "gym-tracker" && Array.isArray(backup.workouts), "backup works without the app");
  await context.close();
}

await browser.close();
server.close();
