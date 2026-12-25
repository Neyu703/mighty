// The start animation against the production build. Run `pnpm build` first.
import { mkdirSync } from "node:fs";
import { chromium, devices } from "playwright";
import { preview } from "vite";

const server = await preview({ preview: { port: 4174 } });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
const check = (condition, what) => {
  console.log(`${condition ? "ok  " : "FAIL"} ${what}`);
  if (!condition) process.exitCode = 1;
};

async function device(options = {}) {
  const context = await browser.newContext({
    locale: "en-US",
    ...devices["iPhone 13"],
    defaultBrowserType: undefined,
    serviceWorkers: "block",
    ...options,
  });
  return { context, page: await context.newPage() };
}
const splash = (page) => page.locator("#splash");
const start = (page) => page.getByRole("button", { name: "Start empty workout" });
const appAssets = /assets\/index-.*\.js/;

{
  const { context, page } = await device();
  await page.goto(url);
  check(await splash(page).isVisible(), "plays on a cold start");
  await splash(page).waitFor({ state: "detached", timeout: 3000 });
  await start(page).click();
  await page.reload();
  check((await splash(page).count()) === 0, "stays away while a workout runs");
  await context.close();
}

{
  const { context, page } = await device();
  await page.goto(url, { waitUntil: "commit" });
  await splash(page).click();
  // Without the tap it would stay for the whole timeline
  await splash(page).waitFor({ state: "detached", timeout: 800 });
  check(true, "a tap skips it");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: /^Appearance/ }).click();
  await page.getByLabel("Start animation").click();
  await page.waitForTimeout(300);
  // Blocked app file, so nothing rewrites the preference before it is read
  await page.route(appAssets, () => {});
  await page.reload({ waitUntil: "commit" });
  await page.locator("#root").waitFor({ state: "attached" });
  await splash(page).waitFor({ state: "detached", timeout: 1000 });
  check(true, "can be turned off");
  await context.close();
}

{
  const { context, page } = await device({ reducedMotion: "reduce" });
  await page.goto(url);
  await splash(page).waitFor({ state: "detached", timeout: 1000 });
  check(true, "leaves at once with reduced motion");
  await context.close();
}

{
  const { context, page } = await device();
  await page.route(appAssets, (route) => route.abort());
  await page.goto(url);
  await page.getByRole("button", { name: "Reload" }).waitFor({ timeout: 5000 });
  check((await splash(page).count()) === 0, "does not cover a start failure");
  await context.close();
}

{
  // The app file never answers: the animation still gives way, before the start failure screen is due
  const { context, page } = await device();
  await page.route(appAssets, () => {});
  await page.goto(url, { waitUntil: "commit" });
  await splash(page).waitFor({ state: "detached", timeout: 6000 });
  check(true, "gives up on an app that does not load");
  await context.close();
}

// Frames for looking at
{
  mkdirSync("shots", { recursive: true });
  const { context, page } = await device();
  await page.route(appAssets, () => {});
  await page.goto(url, { waitUntil: "commit" });
  await splash(page).waitFor();
  for (const at of [80, 300, 480, 700, 800, 1100]) {
    await page.evaluate((time) => {
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = time;
      }
    }, at);
    await page.screenshot({ path: `shots/splash-${String(at).padStart(4, "0")}.png` });
  }
  await context.close();
}

await browser.close();
server.httpServer.close();
