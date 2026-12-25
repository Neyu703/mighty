// Temporary: why does the first load not finish in WebKit?
import { devices, webkit } from "playwright";
import { preview } from "vite";

const server = await preview({ preview: { port: 4190, host: "127.0.0.1" } });
const url = "http://127.0.0.1:4190/";
console.log("curl-like", (await fetch(url)).status);
const browser = await webkit.launch();
for (const [name, options] of [
  ["blank page", null],
  ["iphone, workers blocked", { ...devices["iPhone 14 Plus"], serviceWorkers: "block" }],
  ["iphone, workers allowed", { ...devices["iPhone 14 Plus"] }],
  ["desktop", {}],
]) {
  const context = await browser.newContext(options ?? {});
  const page = await context.newPage();
  const log = [];
  page.on("request", (r) => log.push(`> ${r.url().slice(0, 80)}`));
  page.on("requestfinished", (r) => log.push(`< ${r.url().slice(0, 80)}`));
  page.on("requestfailed", (r) => log.push(`x ${r.url().slice(0, 80)} ${r.failure()?.errorText}`));
  page.on("console", (m) => log.push(`console ${m.text().slice(0, 200)}`));
  page.on("pageerror", (e) => log.push(`pageerror ${e.message.slice(0, 200)}`));
  try {
    await page.goto(options ? url : "about:blank", { waitUntil: "commit", timeout: 15000 });
    await page.waitForTimeout(8000);
    const state = await Promise.race([
      page.evaluate(() => `${document.readyState} ${document.body?.innerText.slice(0, 120)}`),
      new Promise((done) => setTimeout(() => done("main thread busy"), 5000)),
    ]);
    console.log("ok", name, state);
  } catch (error) {
    console.log("FAIL", name, error.message.split("\n")[0]);
  }
  console.log(log.join("\n"));
  context.close().catch(() => undefined);
}
process.exit(0);
