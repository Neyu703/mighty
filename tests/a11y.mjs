// Starts, logs and finishes a workout on the production build the way a screen reader finds it: by roles and
// names. Every step is checked with axe, plus what axe cannot see: focus, announcements and 44 px hit areas.
// Then walk.mjs opens every other screen with made-up data and measures the layout.
// Run `pnpm build` first.
import { createRequire } from "node:module";
import { chromium, devices } from "playwright";
import { preview } from "vite";
import { walkEverything } from "./walk.mjs";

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

function check(passed, what) {
  console.log(`${passed ? "ok  " : "FAIL"} ${what}`);
  if (!passed) process.exitCode = 1;
}

/** Waits until a live region reads this text. */
async function announced(text) {
  const region = page.getByRole("status").filter({ hasText: text });
  const found = await region
    .first()
    .waitFor({ state: "attached", timeout: 5000 })
    .then(
      () => true,
      () => false,
    );
  check(found, `announces "${text}"`);
}

async function focused(locator, what) {
  await page.waitForTimeout(300);
  check(await locator.evaluate((element) => element === document.activeElement), `focus ${what}`);
}

/** Every control of the open dialog takes a 44 px finger, also where a neighbour reaches over it. */
async function hitAreas(where) {
  const small = await page.evaluate(() => {
    const top = [...document.querySelectorAll("dialog[open]")].at(-1);
    return [...top.querySelectorAll("button, input, textarea")]
      .filter((element) => !element.disabled && !element.closest("[inert]") && element.checkVisibility())
      .filter((element) => {
        element.scrollIntoView({ block: "center", behavior: "instant" });
        const box = element.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        // One pixel inside the 22 from the middle: the hit test rounds a point on the edge into the neighbour
        return [
          [-21, 0],
          [21, 0],
          [0, -21],
          [0, 21],
        ].some(([dx, dy]) => !element.contains(document.elementFromPoint(x + dx, y + dy)));
      })
      .map((element) => element.getAttribute("aria-label") ?? element.textContent);
  });
  check(small.length === 0, `hit areas: ${where}${small.length ? ` (too small: ${small.join(", ")})` : ""}`);
}

/** Waits until this many workouts are stored and none is running, so that a reload finds the same. */
const saved = (count) =>
  page.waitForFunction(
    async (expected) => {
      const result = (request) => new Promise((resolve) => (request.onsuccess = () => resolve(request.result)));
      const [{ name }] = await indexedDB.databases();
      const database = await result(indexedDB.open(name));
      const transaction = database.transaction(["workouts", "keyValue"]);
      const [workouts, editor] = await Promise.all([
        result(transaction.objectStore("workouts").count()),
        result(transaction.objectStore("keyValue").get("editor")),
      ]);
      database.close();
      return workouts === expected && !editor?.workout;
    },
    count,
    { polling: 100 },
  );

// Lets a pause and a countdown end without waiting for them
await page.clock.install();
await page.goto(server.resolvedUrls.local[0]);
await scan("start screen");
const addExercise = async (name) => {
  await button("Add exercises").click();
  await page.getByRole("button", { name }).first().click();
  await button("Add 1").click();
};
const cell = (name) => page.getByRole("button", { name }).first();
const logSet = async (weight, reps) => {
  await cell(/^kg, Set 1/).click();
  for (const key of weight) await button(key).click();
  await button("Next").click();
  await button(reps).click();
  await button("Next").click();
};

await button("Start empty workout").click();
check(await page.getByRole("dialog", { name: "Workout" }).isVisible(), "running workout has a name that holds still");
await scan("empty workout");
await button("Add exercises").click();
await scan("exercise picker");
await page
  .getByRole("button", { name: /^Bench Press \(Barbell\)/ })
  .first()
  .click();
await button("Add 1").click();
await focused(button("Add exercises"), "returns after adding an exercise");
await scan("workout with an exercise");
await hitAreas("workout");
await button("Exercise options").click();
await page
  .getByRole("dialog", { name: /^Bench Press/ })
  .getByRole("button", { name: "Done" })
  .click();
await focused(button("Exercise options"), "returns from the exercise menu");

const pad = page.getByRole("group", { name: "Number pad" });
await cell(/^kg, Set 1/).click();
await focused(pad, "moves to the number pad");
await announced("kg, Set 1: –");
await scan("keypad");
for (const key of ["6", "0"]) await button(key).click();
await announced("kg, Set 1: 60");
await button("Next").click();
await announced("Reps, Set 1");
await button("8").click();
await button("Next").click();
await focused(cell(/^Reps, Set 1/), "returns to the value after the pad closed");
await announced("Rest 2:00 started");
await scan("set logged, rest running");
await hitAreas("rest running");
await page.clock.fastForward(121_000);
await announced("Rest over");

await addExercise(/^Plank/);
await cell(/^Time, Set 1/).click();
await button("5").click();
await button("Hide number pad").click();
await hitAreas("stopwatch offered");
await button("Count down 0:05").click();
await focused(button("Stop"), "stays on the stopwatch");
await page.clock.fastForward(6000);
await announced("Time is up");

await button("Finish").click();
await page.getByRole("dialog", { name: "Finish workout?" }).getByRole("button", { name: "Finish" }).click();
await scan("summary");
await saved(1);

// Heavier than the first time
await page.reload();
await button("Start empty workout").click();
await addExercise(/^Bench Press \(Barbell\)/);
await logSet(["7", "0"], "8");
await announced("New record");
await announced("Rest 2:00 started");
await button("Finish").click();
await saved(2);

// A fresh start leaves the summary and whatever it offers behind
await page.reload();
await page.getByRole("button", { name: "History", exact: true }).click();
await scan("history");
await page.locator(".historyCard__open").first().click();
await scan("finished workout");
await hitAreas("finished workout");
await page.locator(".compare summary").click();
await scan("comparison opened");
await button("Workout options").click();
await scan("workout menu");
await page.reload();
await page.getByRole("button", { name: "Settings", exact: true }).click();
await scan("settings");
for (const name of ["Rest timer", "Appearance", "Apple Health", "Backup and data"]) {
  await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await scan(`settings: ${name}`);
  await button("Back").click();
  await page.waitForTimeout(400);
}
await context.close();

await walkEverything(browser, server.resolvedUrls.local[0]);

await browser.close();
await server.close();
