// Starts, logs and finishes a workout on the production build and checks every step with axe.
// Run `pnpm build` first.
import { createRequire } from "node:module";
import { chromium, devices } from "playwright";
import { preview } from "vite";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const server = await preview({ preview: { port: 4175 } });
const browser = await chromium.launch();
const context = await browser.newContext({
  locale: "en-US",
  ...devices["iPhone 13"],
  defaultBrowserType: undefined,
  serviceWorkers: "block",
  // Contrast is measured on what is painted, so nothing may still be fading in
  reducedMotion: "reduce",
});
const page = await context.newPage();
const button = (name) => page.getByRole("button", { name, exact: true }).last();

async function scan(where) {
  await page.waitForTimeout(500);
  await page.addScriptTag({ path: axe });
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
    });
    return result.violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`);
  });
  console.log(`${violations.length ? "FAIL" : "ok  "} ${where}`);
  for (const violation of violations) console.log(`     ${violation}`);
  if (violations.length) process.exitCode = 1;
}

await page.goto(server.resolvedUrls.local[0]);
await scan("start screen");
await button("Start empty workout").click();
await scan("empty workout");
await button("Add exercises").click();
await scan("exercise picker");
await page
  .getByRole("button", { name: /^Bench Press \(Barbell\)/ })
  .first()
  .click();
await button("Add 1").click();
await scan("workout with an exercise");
await page
  .getByLabel(/^kg, Set 1/)
  .first()
  .click();
await scan("keypad");
for (const key of ["6", "0"]) await button(key).click();
await button("Next").click();
await button("8").click();
await button("Next").click();
await scan("set logged, rest running");
// Every set is ticked, so there is no question in between
await button("Finish").click();
await scan("summary");
// A fresh start leaves the summary and whatever it offers behind
await page.reload();
await page.getByRole("button", { name: "Settings", exact: true }).click();
await scan("settings");
for (const name of ["Rest timer", "Appearance", "Apple Health", "Backup and data"]) {
  await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await scan(`settings: ${name}`);
  await button("Back").click();
  await page.waitForTimeout(400);
}

await browser.close();
await server.close();
