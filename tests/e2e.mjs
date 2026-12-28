// Full flow against the production build: import, workout, restart, offline, history, backup.
// Run `pnpm build` first, then `pnpm e2e`; the fixture is invented data.
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, devices } from "playwright";
import { preview } from "vite";

const csv = process.argv[2] ?? fileURLToPath(new URL("./fixtures/strong.csv", import.meta.url));
mkdirSync("shots", { recursive: true });
const server = await preview({ preview: { port: 4173 } });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const context = await browser.newContext({
  locale: "en-US",
  ...devices["iPhone 13"],
  defaultBrowserType: undefined,
  acceptDownloads: true,
});
const errors = [];
let offline = false;
// Chromium reports every failed request; offline that is expected for an animation nobody has watched yet
const expected = (message) => offline && message.location().url.includes("/motion-1/");
const watch = (opened) => {
  opened.on("pageerror", (error) => errors.push(String(error)));
  opened.on("console", (message) => message.type() === "error" && !expected(message) && errors.push(message.text()));
  return opened;
};
let page = watch(await context.newPage());
const shot = (name) => page.screenshot({ path: `shots/${name}.png` });
const button = (name) => page.getByRole("button", { name, exact: true }).last();
const check = (condition, what) => {
  console.log(`${condition ? "ok  " : "FAIL"} ${what}`);
  if (!condition) process.exitCode = 1;
};
const step = () => page.waitForTimeout(350);

await page.goto(url);
await page.evaluate(() => navigator.serviceWorker.ready);
await shot("01-start-empty");

await page.locator('input[type="file"]').setInputFiles(csv);
await shot("00-import-preview");
check(await page.getByText("10 new workouts").isVisible(), "preview before importing");
await button("Import").click();
// Said once the import is stored
await page.getByRole("status").filter({ hasText: "Imported 10 workouts" }).first().waitFor();
check(true, "Strong import");

await button("Workout").click();
const backups = () => page.getByRole("button", { name: "Save backup" }).count();
const reminder = page.getByRole("region", { name: "Back up your data" });
check((await backups()) === 1 && !(await reminder.isVisible()), "the install card offers the only backup");
await page.locator("aside.card").getByRole("button", { name: "Close" }).click();
await step();
check((await backups()) === 1 && (await reminder.isVisible()), "with the card closed the reminder is back");
await button("Start empty workout").click();
await button("Add exercises").click();
await page
  .getByRole("button", { name: /^Bench Press \(Barbell\)/ })
  .first()
  .click();
await page
  .getByRole("button", { name: /^Lat Pulldown \(Cable\)/ })
  .first()
  .click();
await shot("02-picker");
await button("Add 2").click();
await step();
// One tap logs the previous values
const ticks = page.getByRole("button", { name: "Tick off set" });
await ticks.nth(0).click();
await ticks.nth(0).click();
await step();
const weight = page.getByLabel("kg, Set 2").first();
check((await weight.textContent()) === "70", "previous weight filled with one tap");
check(await page.getByRole("timer").first().isVisible(), "rest timer runs");
// The same page a moment after the pause: only the clock is moved, the end itself is not awaited
await page.evaluate(() => {
  const now = Date.now;
  Date.now = () => now() + 150_000;
  globalThis.realNow = now;
});
await page.waitForTimeout(400);
check(/^\+0:[23]\d$/.test(await page.getByRole("timer").first().textContent()), "the rest counts on after its end");
await page.evaluate(() => (Date.now = globalThis.realNow));
check(/^1 set\b/.test(await page.locator(".sheet__title small").last().textContent()), "running totals");
await weight.click();
check((await button("decimal point").textContent()) === ".", "the English pad shows a point");
for (const key of ["7", "2", "decimal point", "5"]) await button(key).click();
await button("Next").click();
await button("6").click();
await shot("03-keypad");
await button("Next").click();
await step();
check((await page.getByRole("button", { name: "Untick set" }).count()) === 2, "Next on the last field keeps it ticked");
await shot("03-workout");

await page.reload();
await step();
check((await page.getByLabel("kg, Set 2").first().textContent()) === "72.5", "running workout survives a restart");
check((await page.getByRole("button", { name: "Untick set" }).count()) === 2, "ticks survive a restart");

const clocks = async () => [
  await page.locator(".workoutClock").textContent(),
  await page.getByRole("timer").first().textContent(),
];
await page.getByRole("button", { name: /, Pause workout$/ }).click();
check(await page.getByText("Paused", { exact: true }).isVisible(), "a paused workout says so");
const stood = await clocks();
await page.waitForTimeout(1500);
check(String(await clocks()) === String(stood), "workout clock and rest stand still");
await shot("03-paused");
await page.reload();
await step();
check(String(await clocks()) === String(stood), "a pause survives a restart");
await button("Resume").click();
await page.waitForTimeout(300);
const seconds = (clock) => clock.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
const [clock, left] = (await clocks()).map(seconds);
check(clock - seconds(stood[0]) <= 1 && seconds(stood[1]) - left <= 1, "both go on where they stood");
await page.getByRole("button", { name: /, Pause workout$/ }).click();
await page.getByRole("button", { name: "Tick off set" }).first().click();
check(!(await page.getByText("Paused", { exact: true }).isVisible()), "ticking off a set resumes the workout");
await page.getByRole("button", { name: "Untick set" }).last().click();

offline = true;
await context.setOffline(true);
await page.reload();
await step();
check(await button("Finish").isVisible(), "app starts offline");
await button("Finish").click();
await shot("04-finish");
await button("Finish").click();
await step();
await shot("05-workout-detail");
check(await page.getByText("Workout complete").isVisible(), "summary after finishing");
await button("Done").click();
await step();
check(await button("Do it again").isVisible(), "finished workout shown");
await page.getByRole("button", { name: "Bench Press (Barbell)" }).last().click();
await shot("06-exercise-history");
await page.getByRole("radio", { name: "Guide" }).click();
await page.waitForTimeout(2500);
check((await page.locator(".model__stage canvas").count()) === 1, "muscle model renders offline");
check(await page.getByText("Animation not available").isVisible(), "an animation never watched says so offline");
await shot("06-exercise");
await button("Back").click();
await button("Back").click();
await shot("07-history");
// The sheet itself never scrolls, only its body does: nothing in it may be laid out against the dialog
const cards = page.locator(".historyCard__open");
for (let index = 0; index < (await cards.count()); index++) {
  await cards.nth(index).click();
  await step();
  if ((await page.locator(".changeNote .visuallyHidden").count()) > 0) break;
  await button("Back").click();
  await step();
}
const fullSize = page.viewportSize();
await page.setViewportSize({ width: fullSize.width, height: 420 });
check((await page.locator(".changeNote .visuallyHidden").count()) > 0, "a workout with a change to check");
await page.locator("details.compare summary").click();
await step();
await page
  .locator("dialog[open] .sheet__body > :last-child")
  .evaluate((node) => node.scrollIntoView({ block: "start" }));
await step();
const sheet = await page.locator("dialog.sheet[open]").evaluate((dialog) => {
  const inside = (node) => {
    const box = node.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight;
  };
  return {
    scrolled: dialog.scrollTop,
    extra: dialog.scrollHeight - dialog.clientHeight,
    against: [...dialog.querySelectorAll(".sheet__body *")].filter(
      (node) => getComputedStyle(node).position === "absolute" && node.offsetParent === dialog,
    ).length,
    framed: inside(dialog.querySelector(".sheet__bar")) && inside(dialog.querySelector(".sheet__footer button")),
  };
});
check(sheet.scrolled === 0 && sheet.extra === 0, "only the body of a sheet scrolls");
check(sheet.against === 0, "nothing in the sheet body is laid out against the dialog");
check(sheet.framed, "header and repeat button stay on screen");
await page.setViewportSize(fullSize);
await button("Back").click();
await step();
await page.locator(".historyCard__open").first().click();
await step();
check((await button("Do it again").boundingBox()).y < page.viewportSize().height, "repeat in reach without scrolling");
await button("Workout options").click();
check(await button("Save as template").isVisible(), "workout actions are in the menu");
await button("Done").click();
await button("Do it again").click();
await step();
check(await button("Finish").isVisible(), "workout repeated");
check((await page.getByLabel("kg, Set 2").first().textContent()) === "72.5", "repeated with the same weights");
await button("Discard workout").click();
await button("Discard workout").click();
await step();
await page.locator(".historyCard__repeat").first().click();
await step();
check(await button("Finish").isVisible(), "repeated straight from the list");
check((await button("Workout options").count()) === 0, "repeating from the list does not open the details");
await button("Discard workout").click();
await button("Discard workout").click();
await step();
await button("Exercises").click();
await shot("08-exercises");
await button("Settings").click();
await shot("09-settings");
await page.getByRole("button", { name: /^Backup and data/ }).click();
const [download] = await Promise.all([page.waitForEvent("download").catch(() => null), button("Save backup").click()]);
if (download) {
  const backup = JSON.parse(readFileSync(await download.path(), "utf8"));
  check(backup.workouts.length === 11, "backup contains all workouts");
} else {
  check(false, "backup download");
}
await button("Back").click();
offline = false;
await context.setOffline(false);

const openGuide = async () => {
  await button("Exercises").click();
  const search = page.locator("main input[type=search]");
  const hits = page.locator("main ul.list button.row");
  await search.fill("rdl");
  check(/^Romanian Deadlift/.test(await hits.first().textContent()), "short forms are understood");
  await search.fill("benhc pres");
  check(/^Bench Press \(Barbell\)/.test(await hits.first().textContent()), "typos are forgiven");
  await search.fill("Bench Press (Barbell)");
  await page
    .getByRole("button", { name: /^Bench Press \(Barbell\)/ })
    .first()
    .click();
  await page.getByRole("radio", { name: "Guide" }).click();
};
const plays = () =>
  button("Pause")
    .and(page.locator(":enabled"))
    .waitFor({ timeout: 10_000 })
    .then(
      () => true,
      () => false,
    );
await openGuide();
check(await plays(), "the animation of an exercise plays");
await button("Pause").click();
const stage = page.locator(".motion__stage");
await stage.scrollIntoViewIfNeeded();
const picture = async () => (await stage.screenshot()).toString("base64");
const area = await stage.boundingBox();
const middle = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
const doubleTap = async () => {
  await page.touchscreen.tap(middle.x, middle.y);
  await page.touchscreen.tap(middle.x, middle.y);
  await step();
};
const whole = await picture();
await doubleTap();
check((await picture()) !== whole, "a double tap zooms into the animation");
await doubleTap();
check((await picture()) === whole, "a second double tap shows the whole figure again");
const touch = await context.newCDPSession(page);
const scrolled = () => page.evaluate(() => document.scrollingElement.scrollTop + visualViewport.scale);
const place = await scrolled();
const pinch = async (start, end) => {
  const fingers = (apart) => [-1, 1].map((side, id) => ({ x: middle.x, y: middle.y + side * apart, id }));
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(start) });
  for (let i = 1; i <= 8; i++) {
    const touchPoints = fingers(start + ((end - start) * i) / 8);
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints });
  }
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await step();
};
await pinch(30, 100);
check((await picture()) !== whole && (await scrolled()) === place, "two fingers zoom the figure, not the page");
await shot("06-exercise-zoomed");
await pinch(130, 20);
check((await picture()) === whole, "zoomed out it is back in place");
await button("Back").click();
await context.setOffline(true);
await page.reload();
await openGuide();
check(await plays(), "a watched animation plays offline");
await button("Back").click();
await context.setOffline(false);

await button("Workout").click();
await button("New template").click();
await page.getByLabel("Template name").fill("Push");
await button("Add exercises").click();
await page
  .getByRole("button", { name: /^Overhead Press \(Barbell\)/ })
  .first()
  .click();
await page
  .getByRole("button", { name: /^Plank/ })
  .first()
  .click();
await button("Add 2").click();
await page.getByRole("button", { name: "Exercise options", exact: true }).first().click();
await button("Substitutes if it is taken").click();
const pick = (name) => page.getByRole("dialog").last().getByRole("button", { name }).first();
await pick(/^Overhead Press \(Dumbbell\)/).click();
await pick(/^Shoulder Press \(Machine\)/).click();
await shot("10-substitutes");
await button("Save").click();
await step();
check(
  await page.getByText("If taken: Overhead Press (Dumbbell), Shoulder Press (Machine)").isVisible(),
  "a template names substitutes in the order they were picked",
);
await shot("10-template");
await button("Save").click();
await step();
check(await page.getByRole("button", { name: /^Push/ }).first().isVisible(), "template saved");
await shot("11-start-dark");
await button("Template options: Push").click();
await button("Move to folder").click();
await page.getByLabel("New folder").fill("Gym");
await button("Save").click();
await step();
check(await button("Gym (1)").isVisible(), "template moved into a folder");
await button("Folder options: Gym").click();
await page.getByLabel("Folder name").fill("Studio");
await button("Save").click();
await step();
check(await button("Studio (1)").isVisible(), "folder renamed");
await button("Folder options: Studio").click();
await button("Remove folder, keep templates").click();
await step();
check((await button("Studio (1)").count()) === 0, "folder removed, template kept");
await page.getByRole("button", { name: /^Push/ }).first().click();
await button("Start").click();
await step();
await shot("12-workout-dark");
await button("Taken? Do Overhead Press (Dumbbell)").click();
await step();
check(await button("Overhead Press (Dumbbell)").isVisible(), "one tap swaps the first substitute in");
await shot("12-substitute");
await button("Taken? Do Shoulder Press (Machine)").click();
await step();
await button("Back to Overhead Press (Barbell)").click();
await step();
check(
  (await button("Taken? Do Overhead Press (Dumbbell)").isVisible()) &&
    (await button("Overhead Press (Barbell)").isVisible()),
  "further taps come back to the planned exercise",
);
await page.setViewportSize({ width: 320, height: 640 });
await step();
const overflow = await page.evaluate(
  () => document.querySelector(".sheet__body").scrollWidth - document.querySelector(".sheet__body").clientWidth,
);
check(overflow <= 0, "no sideways scrolling at 320 px");
await shot("13-workout-320");

await page.setViewportSize({ width: 390, height: 664 });
// Second round with history: suggestion, weight step, replace and undo, one-tap start
await button("Discard workout").click();
await button("Discard workout").click();
await button("Workout").click();
await button("Start empty workout").click();
await button("Add exercises").click();
await page
  .getByRole("button", { name: /^Lat Pulldown \(Cable\)/ })
  .first()
  .click();
await button("Add 1").click();
await step();
check(await page.getByText(/^Next: /).isVisible(), "progression suggestion shown");
await button("Use").click();
await page.getByLabel("kg, Set 2").first().click();
await button("2.5 more").click();
await shot("14-suggestion");
const second = await page.getByLabel("kg, Set 3").textContent();
check(
  second === (await page.getByLabel("kg, Set 2").textContent()) && second !== "",
  "weight step carries to later sets",
);
await button("Hide number pad").click();
await page.locator(".button--add").last().click();
await page.locator(".sets__mark").last().click();
await page.getByRole("radio", { name: "Back-off" }).click();
await step();
const backOff = page.locator(".sets__row").last().locator("button.cell").first();
const lighter = Number(await backOff.textContent());
check(lighter > 0 && lighter < Number(second), "a back-off set takes a share of the top set");
await page.getByLabel("kg, Set 2").first().click();
for (let press = 0; press < 4; press++) await button("2.5 more").click();
check(Number(await backOff.textContent()) > lighter, "a back-off set follows the top set");
await button("Hide number pad").click();
await shot("14-back-off");
await page.locator(".sets__mark").last().click();
await button("Delete set").click();
await step();
await button("Exercise options").click();
await button("Targets and timers").click();
await button("Weights there are: Any").click();
const list = page.getByRole("textbox", { name: /^Weights: / });
await list.fill("5, 11.3, nonsense");
check(await page.getByText("Not understood: nonsense").isVisible(), "a list says what it does not understand");
await list.fill("5, 11.3, 18.1, 300, 301.7");
await shot("14-weights");
await button("Save").click();
await step();
check(await button("Weights there are: 5 weights").isVisible(), "the weights of a machine are saved");
await button("Done").click();
await page.getByLabel("kg, Set 2").first().click();
await button("5").click();
await button("6.3 more").click();
check(
  (await page.getByLabel("kg, Set 2").first().textContent()) === "11.3",
  "the step goes to the next weight there is",
);
await button("6.8 more").click();
await button("281.9 more").click();
await button("1.7 more").click();
check(await button("0 more").isDisabled(), "the step ends with the list");
await button("Hide number pad").click();
await button("Tick off set").count();
await page.getByRole("button", { name: "Tick off set" }).first().click();
await page.waitForTimeout(600);
await shot("16-resting");
await button("Exercise options").click();
await button("Remove exercise").click();
// As late as a person would: an undo within the 180 ms of folding away at times leaves the card untouchable
await step();
await button("Undo").click();
check(await page.getByLabel("kg, Set 2").isVisible(), "removed exercise restored");
await button("Exercise options").click();
await button("Replace exercise").click();
await page
  .getByRole("button", { name: /^Seated Row \(Cable\)/ })
  .first()
  .click();
check(await page.getByRole("button", { name: "Seated Row (Cable)" }).isVisible(), "exercise replaced");
await button("Minimise").click();
await shot("15-resume");

await button("Settings").click();
await page.getByRole("button", { name: /^Rest timer/ }).click();
await button("Default rest: 2:00").click();
const wheel = (name) => page.getByRole("spinbutton", { name, exact: true });
const wheelsAt = async () => [
  await wheel("Minutes").getAttribute("aria-valuetext"),
  await wheel("Seconds").getAttribute("aria-valuetext"),
];
await step();
check((await wheelsAt()).join() === "2 min,0 s", "the wheels open at the current value");
await button("3:00").click();
await step();
check((await wheelsAt()).join() === "3 min,0 s", "a quick choice moves the wheels");
await wheel("Minutes").press("ArrowUp");
await step();
await wheel("Seconds").press("End");
await page.locator('[aria-label="Seconds"][aria-valuetext="59 s"]').waitFor({ timeout: 5000 });
await step();
check((await wheelsAt()).join() === "2 min,59 s", "the arrow and End keys turn the wheels");
await wheel("Minutes").hover();
// The browser divides by the pixel ratio of the screen; a notch arrives as 100 in the page
await page.mouse.wheel(0, 100 * (await page.evaluate(() => devicePixelRatio)));
await page.locator('[aria-label="Minutes"][aria-valuetext="3 min"]').waitFor({ timeout: 5000 });
await step();
check((await wheelsAt()).join() === "3 min,59 s", "one notch of the mouse wheel moves one number");
await page.keyboard.press("Escape");
await step();
check(await button("Default rest: 2:00").isVisible(), "a cancelled duration changes nothing");
await button("Default rest: 2:00").click();
await step();
await button("1:30").click();
await step();
await button("Done").click();
await step();
check(await button("Default rest: 1:30").isVisible(), "the picked duration is saved");
// "Done" in the same moment as the turn, before the wheel has reported anything
const turnAndDone = (turn) =>
  page.evaluate((how) => {
    const dialog = [...document.querySelectorAll("dialog[open]")].at(-1);
    const [minutes, seconds] = dialog.querySelectorAll('[role="spinbutton"]');
    if (how === "jump") {
      minutes.scrollTop += 2 * 36;
    } else {
      seconds.scrollBy({ top: 5 * 36, behavior: "smooth" });
    }
    [...dialog.querySelectorAll("button")].find((item) => item.textContent === "Done").click();
  }, turn);
await button("Default rest: 1:30").click();
await step();
await turnAndDone("jump");
await page.waitForTimeout(1500);
check(await button("Default rest: 3:30").isVisible(), "Done right after a turn saves the turned value");
await button("Default rest: 3:30").click();
await step();
await turnAndDone("glide");
await page.waitForTimeout(1500);
check(await button("Default rest: 3:35").isVisible(), "Done while a wheel still glides saves where it stops");
await button("Default rest: 3:35").click();
await step();
await button("1:30").click();
await step();
await button("Done").click();
await step();
await button("Back").click();
await step();
await page.getByRole("button", { name: /^Appearance/ }).click();
await page.getByRole("button", { name: /^Colours and themes/ }).click();
await step();
await shot("18-themes");
await button("Paper").click();
await step();
check(await page.evaluate(() => document.documentElement.dataset.theme === "light"), "theme applied at once");
await shot("19-theme-paper");
await button("Back").click();
await step();
await button("Back").click();
await step();
await shot("20-settings-light");
await page.reload();
await step();
check(await page.evaluate(() => document.documentElement.dataset.theme === "light"), "theme survives a restart");

await page.reload();
await step();
await button("Minimise").click();
await button("Workout").click();
// A template on every day of the week, today's session moved to tomorrow and back
await button("Workout").click();
await button("Set up").click();
for (const day of ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]) {
  await page.getByRole("button", { name: new RegExp(`^${day}`) }).click();
  await page.locator("dialog[open] .chip").first().click();
  await button("Done").click();
}
await button("Save").click();
await step();
const week = page.getByRole("region", { name: "Week plan" });
const due = week.getByRole("button", { name: /^Today: / });
check((await due.count()) === 1, "the start page offers what is planned today");
await week.getByRole("button", { name: /^Move / }).click();
await page.locator("dialog[open]").last().getByRole("button").first().click();
await step();
check((await due.count()) === 0, "a moved session is no longer due today");
await page.reload();
await step();
await button("Minimise").click();
await button("History").click();
await page.getByRole("radio", { name: "Calendar" }).click();
// On the last day of a month, tomorrow is on the next page
const movedDay = page.getByRole("button", { name: /planned: .*, moved$/ });
if ((await movedDay.count()) === 0) await button("Next month").click();
await movedDay.click();
await button("Move").click();
await button("Do today (as planned)").click();
await step();
await button("Sick, injured or travelling").click();
await page.getByRole("radio", { name: "Injured" }).click();
await button("Save").click();
await step();
await page.getByRole("button", { name: /, Injured$/ }).click();
await shot("21-time-off");
await page.getByRole("button", { name: /^Injured/ }).click();
await button("Delete").click();
await step();
check((await page.getByRole("button", { name: /, Injured$/ }).count()) === 0, "time off is marked and can be deleted");
await page.getByRole("radio", { name: "Year" }).click();
await shot("21-year");
const months = page.locator(".yearGrid__month:enabled");
const opened = (await months.first().getAttribute("aria-label")).split(",")[0];
await months.first().focus();
await page.keyboard.press("Enter");
await step();
check(
  (await page.evaluate(() => document.activeElement.textContent)).startsWith(opened),
  "a month of the year opens by keyboard and takes the focus",
);
await button("Workout").click();
check((await due.count()) === 1, "back on its day it is due again");

await button("New programme").click();
await button("Generate a plan").click();
await step();
await shot("22-generator");
await button("Create").click();
await step();
check(await button("Start programme").isVisible(), "generated plan is added as a programme");
await button("New programme").click();
await page.getByRole("button", { name: /^Full body \d/ }).click();
await button("Start programme").click();
await step();
await shot("23-programme");
check(await button("Train Full body A").isVisible(), "programme shows the next session");
await button("Train Full body A").click();
await step();
check(await button("Finish").isVisible(), "programme session starts");

// A value a result lacks is entered on the spot: a lift without any body weight
const fresh = await browser.newContext({ locale: "en-US", ...devices["iPhone 13"], defaultBrowserType: undefined });
page = watch(await fresh.newPage());
await page.goto(url);
await page.locator('input[type="file"]').setInputFiles(csv);
await button("Import").click();
await button("Workout").click();
const openRecords = async () => {
  await button("Start empty workout").click();
  await button("Add exercises").click();
  await page
    .getByRole("button", { name: /^Bench Press \(Barbell\)/ })
    .first()
    .click();
  await button("Add 1").click();
  await page.getByRole("button", { name: "Bench Press (Barbell)" }).last().click();
  await page.getByRole("radio", { name: "Records" }).click();
  await step();
};
const closeRecords = async () => {
  await button("Back").click();
  await step();
  await button("Discard workout").click();
  await button("Discard workout").click();
  await step();
};
const openBody = async () => {
  await button("History").click();
  await page.getByRole("radio", { name: "Body", exact: true }).click();
  await step();
};
const enterBodyWeight = async (unit, typed) => {
  await button("Enter body weight").click();
  await page.getByRole("textbox", { name: new RegExp(`^Body weight \\(${unit}\\)`) }).fill(typed);
};
const level = page.locator(".strength__headline");

await openRecords();
await shot("24-strength-missing");
await enterBodyWeight("kg", "0");
check(await button("Save").isDisabled(), "a body weight of 0 cannot be saved");
await button("Cancel").click();
await step();
check((await level.count()) === 0, "cancelling enters nothing");
await enterBodyWeight("kg", "80");
await shot("25-strength-dialog");
await button("Save").click();
await step();
check(/^(Stronger than|Below)/.test(await level.textContent()), "the strength level appears");
check(await level.evaluate((node) => node === document.activeElement), "focus moves to the strength level");
check(await page.getByText("at 80 kg body weight").isVisible(), "compared with the entered weight");
await shot("26-strength-level");
await closeRecords();
await openBody();
check((await page.locator(".row__value", { hasText: "80 kg" }).count()) === 1, "the entry is under Body");

// The same in pounds
await page.locator("ul.list button.row").first().click();
await button("Delete").click();
await button("Tap again to delete").click();
await step();
await button("Settings").click();
await page.getByRole("button", { name: /^Workout.*kg/ }).click();
await page.getByRole("radio", { name: "lb", exact: true }).click();
await step();
await button("Back").click();
await step();
await button("Workout").click();
await openRecords();
await enterBodyWeight("lb", "176");
await button("Save").click();
await step();
check(await page.getByText("at 176 lb body weight").isVisible(), "the body weight can be entered in pounds");
await closeRecords();
await openBody();
check((await page.locator(".row__value", { hasText: "176 lb" }).count()) === 1, "the entry in pounds is under Body");

// The calculators ask for exactly what their results lack; a body weight is logged, nothing about the person is set
await openBody();
await button("Calculators").click();
const tab = (name) => page.locator("dialog[open]").last().getByRole("radio", { name, exact: true }).click();
const field = (label) =>
  page
    .locator("dialog[open]")
    .last()
    .getByRole("textbox", { name: new RegExp(`^${label}`) });
const rowsNamed = (label) => page.getByRole("button", { name: new RegExp(`^${label}`) });
const fill = async (label, typed) => {
  await field(label).fill(typed);
  await field(label).press("Enter");
  await step();
};
const focusedText = () => page.evaluate(() => document.activeElement.textContent);

await tab("Plan");
await step();
check((await field("Height \\(cm\\)").count()) === 1, "the plan asks for the height");
check((await field("Year of birth").count()) === 1, "the plan asks for the year of birth");
check((await rowsNamed("Body weight").count()) === 0, "the plan does not ask for the weight it has");
await shot("27-plan-missing");
check(
  (await field("Height \\(cm\\)").getAttribute("inputmode")) === "numeric",
  "whole numbers get the plain number pad",
);
await field("Height \\(cm\\)").fill("1");
check((await field("Height \\(cm\\)").count()) === 1, "the row stays while its value is typed");
await field("Height \\(cm\\)").press("Escape");
await step();
check((await field("Height \\(cm\\)").inputValue()) === "", "cancelling keeps the value missing");
await fill("Height \\(cm\\)", "18");
check(await page.getByText("Allowed: 100 to 250").isVisible(), "a height of 18 names the allowed range");
check(
  (await field("Height \\(cm\\)").getAttribute("aria-invalid")) === "true" &&
    (await field("Height \\(cm\\)").inputValue()) === "18",
  "the rejected height stays in its marked field, not saved",
);
await shot("27b-plan-range");
await field("Height \\(cm\\)").press("Escape");
await step();
check((await field("Height \\(cm\\)").inputValue()) === "", "the rejected height is taken back");

await tab("Training");
await fill("Year of birth", "1990");
check(/^Maximum \d+ bpm$/.test(await focusedText()), "the heart rate zones appear and take the focus");

await tab("Energy");
await step();
check((await field("Year of birth").count()) === 0, "energy does not ask for the year it has");
await fill("Height \\(cm\\)", "180");
check((await focusedText()) === "Per day", "the energy need appears and takes the focus");

await tab("Plan");
await step();
check(await page.getByText("Set a goal weight to see your plan.").isVisible(), "only the goal is missing");
await fill("Goal weight", "165");
check(await page.getByText("Your plan").first().isVisible(), "the plan appears with the goal");

await tab("Body");
await step();
await rowsNamed("Waist \\(cm\\)").click();
await field("Waist \\(cm\\)").fill("0");
check(await button("Save").isDisabled(), "a waist of 0 cannot be saved");
await button("Cancel").click();
await step();
await rowsNamed("Waist \\(cm\\)").click();
check((await field("Waist \\(cm\\)").getAttribute("inputmode")) === "decimal", "measurements get a decimal sign");
await field("Waist \\(cm\\)").fill("85,55,1x");
check((await field("Waist \\(cm\\)").inputValue()) === "85,55", "one sign, digits only");
await field("Waist \\(cm\\)").fill("85");
await button("Save").click();
await step();
check((await rowsNamed("Waist \\(cm\\)").count()) === 0, "the entered waist is no longer asked for");
check((await focusedText()) === "Weight", "focus stays at the results");
await shot("28-calculators-filled");

await tab("Plan");
await step();
await fill("Goal weight", "72,5");
check((await field("Goal weight").inputValue()) === "72.5", "a comma is read and shown as the point of the language");
await fill("Goal weight", "");
check((await field("Goal weight").inputValue()) === "72.5", "an emptied field without a no-value keeps its value");
await tab("Training");
await step();
await fill("Resting heart rate", "60");
await button("Resting heart rate: Not set").click();
await step();
check((await field("Resting heart rate").inputValue()) === "", "a value is removed with its button");

// Feet and inches: what is stored stays centimetres, so switching back shows what was typed before
await page.goto(url);
const lengthUnit = async (name) => {
  await button("Settings").click();
  await page.getByRole("button", { name: /^Workout.*(kg|lb)/ }).click();
  await page.getByRole("radio", { name, exact: true }).click();
  await step();
  await button("Back").click();
  await step();
};
const aboutYou = async () => {
  await page.getByRole("button", { name: /^About you/ }).click();
  await step();
};
await lengthUnit("ft, in");
await aboutYou();
check(
  (await field("Height, feet").inputValue()) === "5" && (await field("Height, inches").inputValue()) === "11",
  "180 cm read as 5 ft 11 in",
);
await field("Height, feet").fill("9");
await field("Height, inches").focus();
check((await page.getByRole("alert").count()) === 0, "the feet alone are not judged yet");
await field("Height, inches").press("Enter");
await step();
check(await page.getByText("Allowed: 3 ft 4 in to 8 ft 2 in").isVisible(), "the range is named in feet and inches");
await field("Height, feet").fill("6");
await field("Height, inches").fill("1");
await field("Height, inches").press("Enter");
await step();
await shot("29-height-feet");
await button("Back").click();
await step();
await lengthUnit("cm");
await aboutYou();
check((await field("Height \\(cm\\)").inputValue()) === "185", "6 ft 1 in is stored as 185 cm");
await button("Back").click();
await step();
const openWaist = async () => {
  await openBody();
  await page.getByRole("radio", { name: "Waist", exact: true }).click();
  await step();
};
await lengthUnit("ft, in");
await openWaist();
check((await page.locator(".row__value", { hasText: "33.5 in" }).count()) === 1, "85 cm of waist read as 33.5 in");
await page.locator("ul.list button.row").first().click();
await button("Save").click();
await step();
await shot("30-body-inches");
await lengthUnit("cm");
await openWaist();
check((await page.locator(".row__value", { hasText: "85 cm" }).count()) === 1, "saved untouched, still 85 cm");

// Focus rings: none after a tap, there again with the first key of a keyboard
await page.goto(url);
const ring = () =>
  page.evaluate(() => {
    const { outlineStyle, outlineOffset } = getComputedStyle(document.activeElement);
    return outlineStyle === "none" ? "none" : outlineOffset;
  });
const onDialog = () => page.evaluate(() => document.activeElement.tagName === "DIALOG");
await button("Settings").click();
const appearance = page.getByRole("button", { name: /^Appearance/ });
await appearance.tap();
await step();
check(await onDialog(), "an opened page takes the focus itself");
await button("Back").tap();
await step();
check((await ring()) === "none", "no ring after going back by tap");
await appearance.press("Enter");
await step();
check((await onDialog()) && (await ring()) === "none", "the page opened by keyboard has no ring of its own");
await page.keyboard.press("Tab");
check((await ring()) === "-6px", "Tab reaches the back button, with a ring around the icon");
await page.keyboard.press("Enter");
await step();
check((await ring()) === "2px", "focus returns to the opener, ringed for the keyboard");

// Hover looks: for a mouse and a pen in the air, never left behind by a finger
const pointer = await context.newCDPSession(page);
const over = async (pointerType) => {
  const box = await appearance.boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await pointer.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1, pointerType });
  await pointer.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at, pointerType });
  await step();
  return appearance.evaluate((row) => getComputedStyle(row).backgroundColor !== "rgba(0, 0, 0, 0)");
};
check(await over("mouse"), "a mouse lights up the row under it");
// Asked at once: the browser keeps repeating where the mouse of this test rests, which no phone has
const afterTouch = await page.evaluate(() => {
  document.body.dispatchEvent(new PointerEvent("pointerover", { pointerType: "touch", bubbles: true }));
  return document.documentElement.hasAttribute("data-hover");
});
check(!afterTouch, "a finger leaves nothing hovered");
await appearance.tap();
await button("Back").tap();
await step();
check(await over("pen"), "a pen in the air lights up the row under it");

check(errors.length === 0, `no page errors ${errors.join(" | ")}`);
await browser.close();
await server.close();
