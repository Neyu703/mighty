// Opens every screen, sheet and menu of the production build and measures what a look at the phone would find:
// sideways scrolling, cut-off text, numbers broken over two lines, values off the middle of their field, broken values, headings without a
// gap, small hit areas and what axe reports. Buttons are found by walking the page, not by name, so that a new settings page
// or sheet is covered without touching this file.
// Each place is measured at normal and 200 % text and checked for contrast in the dark and the light theme.
// Run `pnpm build` first. WALK_SHOTS=<folder> keeps a picture of each, WALK_ONLY=<sections> walks only those,
// WALK_SHARD=<index>/<total> every total-th section, so that CI can spread them over several machines.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { chromium, devices } from "playwright";
import { preview } from "vite";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const shots = process.env.WALK_SHOTS;

// The order decides what shares a shard: of four, the first takes history and body, the two short ones
const SECTIONS = ["history", "settings", "exercises", "start", "body", "typefaces"];

/** Language and units change what is written, so each is walked; the empty app only once. */
const VARIANTS = [
  { name: "en", locale: "en-US", data: { unit: "kg", lengthUnit: "cm" } },
  { name: "de lb", locale: "de-DE", data: { unit: "lb", lengthUnit: "in" } },
  { name: "de empty", locale: "de-DE" },
];

/** Far above what either takes, so that a page that hangs is a finding and not a job that never ends. */
const SETTLE_LIMIT = 10_000;
const WALK_LIMIT = 240_000;

const DAY = 864e5;
const LIFTS = [
  ["bench-press-barbell", 60, 8],
  ["squat-barbell", 80, 5],
  ["lat-pulldown-cable", 50, 10],
  ["plank", null, null],
];

/** A backup with made-up training, long enough for every chart and list to have something to show. */
function madeUp(settings) {
  const now = Date.now();
  const sets = (id, kg, reps, seconds) =>
    [1, 2, 3].map((set) => ({
      id: `${id}-${set}`,
      type: set === 1 ? "warmup" : "normal",
      weight: kg,
      reps,
      distance: null,
      seconds,
      rpe: set === 3 ? 8 : null,
      side: null,
      notes: set === 3 ? "A note that is long enough to need a second line on a narrow phone" : "",
      done: true,
    }));
  const exercises = (id, step) =>
    LIFTS.map(([exerciseId, kg, reps]) => ({
      id: `${id}-${exerciseId}`,
      exerciseId,
      notes: "",
      supersetId: null,
      restSeconds: null,
      sets: sets(`${id}-${exerciseId}`, kg && kg + step, reps, kg ? null : 60 + step),
    }));
  const workouts = Array.from({ length: 40 }, (_, index) => {
    const startedAt = now - (40 - index) * 3 * DAY;
    return {
      id: `w${index}`,
      templateId: "t1",
      name: ["Push day", "Leg day", "Pull day with a rather long name"][index % 3],
      startedAt,
      endedAt: startedAt + 52 * 60_000,
      notes: "",
      exercises: exercises(`w${index}`, Math.floor(index / 5) * 2.5),
    };
  });
  Object.assign(workouts.at(-1), { aside: true });
  // Local dates, next to a planned day and on one with a workout
  const day = (offset) => new Date(now + offset * DAY).toLocaleDateString("sv-SE");
  const away = ["sick", "injured", "travel"].map((reason, index) => ({
    id: reason,
    reason,
    from: day(index * 2 - 5),
    to: day(index * 2 - 5),
  }));
  const template = (id, name) => ({ id, name, notes: "", exercises: exercises(id, 0) });
  const body = ["weight", "waist"].flatMap((kind) =>
    Array.from({ length: 8 }, (_, index) => ({
      id: `${kind}${index}`,
      kind,
      time: now - (8 - index) * 14 * DAY,
      value: (kind === "weight" ? 84 : 90) - index * 0.7,
    })),
  );
  return JSON.stringify({
    app: "gym-tracker",
    version: 1,
    exportedAt: now,
    workouts,
    templates: [template("t1", "Push day"), template("t2", "Pull day with a rather long name")],
    programmes: [
      {
        id: "p",
        name: "Strength block",
        weeks: 6,
        step: 2.5,
        sessions: ["t1", "t2"],
        startedAt: now - 7 * DAY,
        paused: false,
        skipped: 0,
      },
    ],
    customExercises: [],
    body,
    settings: {
      ...settings,
      sex: "male",
      birthYear: 1990,
      heightCm: 180,
      restingHeartRate: 60,
      goalKg: 75,
      goals: { "bench-press-barbell": { value: 100 } },
      trendLines: true,
      away,
      // Something every day, whichever day the walk runs on; two days have more than one
      weekPlan: {
        days: [["t1"], ["t2", "t1"], ["t2"], ["t1"], ["t2", "t1"], ["t2"], ["t1"]],
        since: "2026-01-01",
        moves: [],
      },
    },
  });
}

/** Waits until nothing on the page is still moving, and says what still is when that takes too long. */
const unrest = (page) =>
  page.evaluate(async (limit) => {
    const moving = () =>
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.effect?.getComputedTiming().endTime !== Infinity && animation.playState !== "finished",
        );
    const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
    let frames = 0;
    // With reduced motion every change is still a transition of 0.01 ms, inherited colours and sizes too: each
    // level of the page starts its own a frame after the one above. So two frames in a row have to be still, which
    // also lets a change of the colour scheme reach the app
    const rest = async () => {
      for (let still = 0; still < 2 && frames < 100; still += 1, frames += 1) {
        await frame();
        const now = moving();
        if (now.length > 0) still = -1;
        await Promise.all(now.map((animation) => animation.finished.catch(() => undefined)));
      }
    };
    const late = new Promise((resolve) => setTimeout(() => resolve(true), limit));
    if (!(await Promise.race([rest(), late]))) return null;
    const names = moving().map((animation) => {
      const { target, pseudoElement } = animation.effect ?? {};
      const what = animation.transitionProperty ?? animation.animationName ?? "animation";
      const node = `${target?.tagName.toLowerCase()}.${target?.getAttribute("class")}${pseudoElement ?? ""}`;
      return `${what} of ${node} ${animation.playState}${animation.pending ? " pending" : ""}`;
    });
    return `${document.visibilityState}, ${frames} frames, ${names.slice(0, 5).join("; ") || "no animation"}`;
  }, SETTLE_LIMIT);

/** Waits until nothing on the page is still moving; what never comes to rest is a finding. */
async function settled(page) {
  if (!(await unrest(page))) return;
  // Now and then Chromium stops giving a page frames, with nothing on it moving. A picture makes it draw again
  await page.screenshot();
  const stuck = await unrest(page);
  if (stuck) throw new Error(`does not come to rest: ${stuck}`);
}

/** Runs in the page: the faults of the open dialog, or of the page without one. */
function measure() {
  const root = [...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body;
  const faults = [];
  const label = (node) =>
    `${String(node.className?.baseVal ?? node.className).split(" ")[0] || node.tagName.toLowerCase()} "${(node.getAttribute("aria-label") ?? node.textContent ?? "").trim().slice(0, 40)}"`;
  const shown = (node) =>
    node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
    !node.closest("[inert], svg, .visuallyHidden, .wheels");
  const wide = [document.documentElement, ...root.querySelectorAll("main, .sheet__body")];
  // A phone widens the page to what is in it, so that nothing on it looks too wide: the screen tells
  if (innerWidth > screen.width + 1 || wide.some((node) => node.scrollWidth > node.clientWidth + 1)) {
    faults.push("scrolls sideways");
  }
  for (const node of root.querySelectorAll("*")) {
    if (!shown(node)) continue;
    const style = getComputedStyle(node);
    const box = node.getBoundingClientRect();
    const hidesX = style.overflowX === "hidden" || style.overflowX === "clip";
    const ownText = [...node.childNodes].some((child) => child.nodeType === 3 && child.textContent.trim());
    if (hidesX && ownText && node.clientWidth > 1 && node.scrollWidth > node.clientWidth + 1) {
      faults.push(`cut off: ${label(node)}`);
    }
    let scroller = node.parentElement;
    while (scroller && !["auto", "scroll"].includes(getComputedStyle(scroller).overflowX)) {
      scroller = scroller.parentElement;
    }
    if (ownText && !scroller && (box.right > innerWidth + 1 || box.left < -1)) {
      faults.push(`past the edge: ${label(node)}`);
    }
    for (const child of node.childNodes) {
      if (child.nodeType !== 3) continue;
      for (const { 0: number, index } of child.textContent.matchAll(/\d+(?:[.,]\d+)?/g)) {
        const range = document.createRange();
        range.setStart(child, index);
        range.setEnd(child, index + number.length);
        if (range.getClientRects().length > 1)
          faults.push(
            `broken number ${number} in ${node.clientWidth} px at ${getComputedStyle(node).fontSize}: ${label(node)}`,
          );
      }
    }
    // One value alone in a control sits in its middle
    if (node.matches(".button, .chip, .pickerButton, [role=radio], .tabBar button") && node.children.length === 0) {
      const range = document.createRange();
      range.selectNodeContents(node);
      const text = range.getBoundingClientRect();
      const off = Math.round(text.left + text.width / 2 - (box.left + box.width / 2));
      if (text.width && Math.abs(off) > 2) faults.push(`off the middle by ${off} px: ${label(node)}`);
    }
    if (ownText && /\b(NaN|undefined|Infinity)\b/.test(node.textContent)) {
      faults.push(`broken value: ${label(node)}`);
    }
    if (node.matches(".numberInput__field") && style.textAlign !== "center") {
      faults.push(`not centred: ${label(node)}`);
    }
    if (node.matches("h2, h3, h4, .listTitle, .group__head")) {
      let before = node.previousElementSibling;
      while (before && (!before.checkVisibility() || before.getBoundingClientRect().height === 0)) {
        before = before.previousElementSibling;
      }
      const above = before?.getBoundingClientRect();
      const stacked = above && above.left < box.right && above.right > box.left && above.top < box.top - 1;
      if (stacked && box.top - above.bottom < 4) {
        faults.push(`heading without a gap: ${label(node)}`);
      }
    }
  }
  // 44 px for a finger, also where a neighbour reaches over the control
  for (const node of root.querySelectorAll("button, input, select, textarea, summary, a.button")) {
    if (!shown(node) || node.disabled || node.type === "file" || node.closest(".sheet__edge")) continue;
    node.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
    const box = node.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const own = node.closest("label") ?? node;
    // One pixel inside the 22 from the middle: the hit test rounds a point on the edge into the neighbour
    const hit = [
      [-21, 0],
      [21, 0],
      [0, -21],
      [0, 21],
    ]
      .map(([dx, dy]) => document.elementFromPoint(x + dx, y + dy))
      .find((other) => !own.contains(other));
    if (hit !== undefined) {
      const size = `${Math.round(box.width)}x${Math.round(box.height)}`;
      faults.push(`hit area ${size}: ${label(node)} under ${hit ? label(hit) : "nothing"}`);
    }
  }
  return faults;
}

/** Runs in the page: what a message over the number pad takes away from what is being typed. */
function padFaults() {
  const root = [...document.querySelectorAll("dialog[open]")].at(-1);
  const faults = [];
  if (root.querySelector(".keypad").getBoundingClientRect().bottom > innerHeight + 1) {
    faults.push("number pad leaves the screen");
  }
  const cell = root.querySelector(".cell--active");
  cell.scrollIntoView({ block: "nearest", behavior: "instant" });
  const box = cell.getBoundingClientRect();
  const seen = [box.top + 2, box.bottom - 2].every((y) =>
    cell.contains(document.elementFromPoint(box.left + box.width / 2, y)),
  );
  if (!seen) faults.push("the edited set cannot be seen");
  const message = root.querySelector(".toast").getBoundingClientRect();
  if (message.top < 0 || message.bottom > innerHeight) faults.push("the message leaves the screen");
  return faults;
}

async function walk(browser, url, { name, locale, data }, section, report) {
  const context = await browser.newContext({
    ...devices["iPhone 13"],
    defaultBrowserType: undefined,
    deviceScaleFactor: 1,
    locale,
    colorScheme: "dark",
    serviceWorkers: "block",
    permissions: ["clipboard-read", "clipboard-write"],
    // Contrast is measured on what is painted, so nothing may still be fading in
    reducedMotion: "reduce",
  });
  await context.addInitScript(() => localStorage.setItem("welcomeDone", "1"));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (error) => {
    // Blocked service workers leave the registration without one
    if (!error.message.includes("reading 'waiting'")) report(name, "page error", error.message);
  });
  const session = await context.newCDPSession(page);
  await session.send("Page.enable");
  /** The text size of the browser, as someone who reads large would set it. */
  const textSize = (standard) => session.send("Page.setFontSizes", { fontSizes: { standard, fixed: 13 } });

  let count = 0;
  /** Where the walk is, for one that hangs. */
  let place = section;
  const dialogs = () => page.locator("dialog[open]");
  const top = () => dialogs().last();
  const nav = () => page.locator(".tabBar button");

  async function contrast(where, theme, runOnly) {
    if (!(await page.evaluate(() => "axe" in window))) await page.addScriptTag({ path: axe });
    const violations = await page.evaluate(async (only) => {
      const result = await window.axe.run(document, { runOnly: only });
      return result.violations.map(
        ({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`,
      );
    }, runOnly);
    for (const violation of violations) report(`${name} ${theme}`, where, violation);
  }

  async function picture(where, size) {
    if (!shots) return;
    count += 1;
    const file = `${name} ${section} ${String(count).padStart(3, "0")} ${size} ${where}`;
    await page.screenshot({ path: `${shots}/${file.replace(/[^a-z0-9]+/gi, "-").slice(0, 100)}.png` });
  }

  async function look(where) {
    await settled(page);
    await picture(where, "100");
    for (const fault of await page.evaluate(measure)) report(name, where, fault);
    await contrast(where, "dark", ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]);
    await page.emulateMedia({ colorScheme: "light" });
    await settled(page);
    if (!(await page.evaluate(() => document.documentElement.dataset.theme === "light"))) {
      report(`${name} light`, where, "the page is not light");
    }
    await picture(where, "light");
    await contrast(where, "light", { type: "rule", values: ["color-contrast"] });
    await page.emulateMedia({ colorScheme: "dark" });
    await textSize(32);
    await settled(page);
    await picture(where, "200");
    for (const fault of await page.evaluate(measure)) report(`${name} 200 %`, where, fault);
    await textSize(16);
    await settled(page);
  }

  /** Closes sheets until only `depth` of them are left. */
  async function escape(depth) {
    for (let tries = 0; tries < 3 && (await dialogs().count()) > depth; tries += 1) {
      const open = await dialogs().count();
      await page.keyboard.press("Escape");
      await page
        .waitForFunction((before) => document.querySelectorAll("dialog[open]").length < before, open, { timeout: 800 })
        .catch(() => undefined);
    }
  }

  const home = async (tab) => {
    await page.goto(url);
    await page.locator(".tabBar").waitFor();
    // A running workout or an open exercise comes back after a reload
    await escape(0);
    await nav().nth(tab).click();
    await settled(page);
  };

  /** The default theme is dark whatever the phone prefers, so the one that follows the phone is chosen. */
  async function followPhone() {
    await home(3);
    await page
      .locator(".settings__menu button.row")
      .filter({ hasText: /^(Appearance|Aussehen)/ })
      .click();
    await top().locator(".sheet__body button.row").first().click();
    const system = top().locator(".sheet__body ul.list button.row").last();
    await system.click();
    await top().locator(".sheet__body ul.list button.row[aria-pressed=true]").last().waitFor();
    await settled(page);
  }

  const failed = (where, error) => report(name, where, `not reached: ${error.message.split("\n")[0]}`);

  /** One place of the walk; a place that cannot be reached is a finding too. */
  async function step(where, action) {
    place = where;
    try {
      await action();
      await look(where);
    } catch (error) {
      failed(where, error);
    }
  }

  /**
   * Presses every button under `root` and measures what opens. Buttons that look alike, such as the rows
   * of a long list, are tried `alike` times.
   */
  async function open(where, prepare, root, alike = 1) {
    place = where;
    try {
      await prepare();
      const buttons = () =>
        page.locator(root).last().locator("button:not([role=radio], [role=switch], .sheet__edge button):visible");
      const lookAlikes = () =>
        buttons().evaluateAll((all) => all.map((button) => `${button.className} in ${button.parentElement.className}`));
      const kinds = await lookAlikes();
      const depth = await dialogs().count();
      // Reloading is what takes time, so only when the place no longer looks as before
      const unchanged = async () => (await dialogs().count()) === depth && String(await lookAlikes()) === String(kinds);
      let fresh = true;
      for (const [index, kind] of kinds.entries()) {
        if (kinds.slice(0, index).filter((other) => other === kind).length >= alike) continue;
        if (!fresh) await prepare();
        const button = buttons().nth(index);
        const text = await button
          .evaluate((node) => (node.getAttribute("aria-label") ?? node.textContent).trim().slice(0, 30), null, {
            timeout: 500,
          })
          .catch(() => null);
        // A button that something covers, or that left with the one before it, is met elsewhere
        const pressed =
          text !== null &&
          (await button.click({ timeout: 700 }).then(
            () => true,
            () => false,
          ));
        if (pressed) {
          place = `${where} › ${text}`;
          await settled(page);
          if ((await dialogs().count()) > depth) {
            await look(`${where} › ${text}`);
            await escape(depth);
          }
        }
        fresh = await unchanged();
      }
    } catch (error) {
      failed(where, error);
    }
  }

  const view = async (index) => {
    await home(1);
    await page.locator("main .segmented [role=radio]").nth(index).click();
  };

  const sections = {
    // The typefaces of the settings differ in width, which large text shows first
    async typefaces() {
      const faces = ["system", "rounded", "serif", "mono"];
      const show = async (face) => {
        await home(0);
        await page.evaluate((chosen) => (document.documentElement.dataset.typeface = chosen), face);
      };
      for (const face of faces) await step(`start in ${face}`, () => show(face));
      // The month and the totals: two-digit days and the longest numbers
      for (const face of data ? faces : []) {
        for (const [name, index] of [
          ["calendar", 1],
          ["statistics", 2],
        ]) {
          await step(`${name} in ${face}`, async () => {
            await view(index);
            await page.evaluate((chosen) => (document.documentElement.dataset.typeface = chosen), face);
          });
        }
      }
      // The offer of a backup only shows once the one to install the app is closed
      await show("system");
      await page.locator("main .card__actions .button--quiet").click();
      if (data) {
        for (const face of faces) {
          await step(`start with the backup offer in ${face}`, async () => {
            await show(face);
            await page.locator(".backupNotice").waitFor();
          });
        }
      }
      // Once, for all typefaces: a running workout with an exercise that was trained before
      await show("system");
      await page.locator("main .button--primary").first().click();
      await top().locator(".button--primary").first().click();
      await top().locator(".list button.row").first().click();
      await top().locator(".button--primary").last().click();
      // The next step loads the page anew, so the exercise has to be in the workout first
      await top().locator("button.cell").first().waitFor();
      await settled(page);
      for (const face of faces) {
        await step(`workout in ${face}`, async () => {
          await show(face);
          await page.locator(".resumeBar").click();
          await top().locator("button.cell").first().waitFor();
        });
      }
    },

    async start() {
      await step("start", () => home(0));
      await open("start", () => home(0), "main", 2);
      // A running workout, last because it stays
      const workout = async () => {
        await home(0);
        // The running one first: starting another only says that one is running, in a toast over the sheet
        const resume = page.locator(".resumeBar");
        await ((await resume.count()) ? resume : page.locator("main .button--primary").first()).click();
        await top().waitFor();
      };
      await step("workout", workout);
      await step("exercise picker", async () => {
        await workout();
        await top().locator(".button--primary").first().click();
      });
      await step("workout with an exercise", async () => {
        await top().locator(".list button.row").first().click();
        await top().locator(".button--primary").last().click();
      });
      await step("number pad", () => top().locator("button.cell").first().click());
      // The message is gone after a few seconds, so large text is set first and it is measured once
      const where = "message above the number pad";
      try {
        await workout();
        await textSize(32);
        // One set has to stay for the pad to write into
        await top().locator(".button--add").first().click();
        await top().locator(".sets__mark").first().click();
        await top().locator(".button--danger").click();
        await top().locator("button.cell").first().click();
        await top().locator(".keypad").waitFor();
        await settled(page);
        for (const fault of await page.evaluate(padFaults)) report(`${name} 200 %`, where, fault);
        await picture(where, "200");
        for (const fault of await page.evaluate(measure)) {
          // The message lies over the head of the sheet for a moment
          if (!/ under (toast\S*|span) /.test(fault)) report(`${name} 200 %`, where, fault);
        }
        const room = () =>
          top()
            .locator(".sheet__body")
            .evaluate((body) => body.clientHeight);
        const beside = await room();
        await top().locator(".toast__close").click({ timeout: 1000 });
        await top().locator(".toast").waitFor({ state: "detached" });
        if ((await room()) > beside) report(`${name} 200 %`, where, "the message takes room from the sets");
      } catch (error) {
        failed(where, error);
      } finally {
        await textSize(16);
      }
      await open("workout", workout, "dialog[open]");
      await step("paused workout", async () => {
        await workout();
        if ((await top().locator(".restBar--paused").count()) === 0) await top().locator(".workoutClock").click();
      });
      await step("start with a paused workout", () => home(0));
    },

    async history() {
      for (const index of [0, 1, 2, 3]) {
        await step(`history view ${index}`, () => view(index));
        if (index !== 0) await open(`history view ${index}`, () => view(index), "main");
      }
      if (!data) return;
      await step("time off", async () => {
        await view(1);
        const marked = page.locator(".calendar__day--away");
        // Early in a month they are on the page before
        if ((await marked.count()) === 0) await page.locator(".calendar__bar .iconButton").first().click();
        await marked.first().click();
        await page.locator("main .list button.row").first().click();
      });
      const year = async () => {
        await view(1);
        await page.getByRole("radio", { name: /^(Year|Jahr)$/ }).click();
      };
      await step("year", year);
      await open("year", year, "main", 1);
      await step("records per body weight", async () => {
        await view(3);
        await page.locator("main .chips .chip").first().click();
      });
      const finished = async () => {
        await view(0);
        await page.locator(".historyCard__open").first().click();
      };
      await step("finished workout", finished);
      await step("comparison", () => top().locator(".compare summary").click());
      await open("finished workout", finished, "dialog[open]");
      // Weekly volume and time, after the workouts
      for (const metric of [1, 2, 3]) {
        await step(`week chart ${metric}`, async () => {
          await view(2);
          await page.locator("main .segmented").nth(1).locator("[role=radio]").nth(metric).click();
          await page.locator("main .chart").first().scrollIntoViewIfNeeded();
        });
      }
    },

    async body() {
      await step("body", () => view(4));
      await open("body", () => view(4), "main");
      if (data) {
        await step("body waist", async () => {
          await view(4);
          await page
            .locator("main .chips [role=radio]")
            .filter({ hasText: /^(Waist|Taille)$/ })
            .click();
        });
      }
      for (const tab of [0, 1, 2, 3]) {
        await step(`calculators ${tab}`, async () => {
          await view(4);
          await page.locator("main .list button.row").last().click();
          await top().locator(".segmented [role=radio]").nth(tab).click();
        });
      }
    },

    async exercises() {
      await step("exercises", () => home(2));
      await open("exercises", () => home(2), "main");
      const exercise = async (tab) => {
        await home(2);
        await page.locator("main input[type=search]").fill("Bench");
        // The one with training behind it, not just the first that matches
        const lift = page
          .locator("main .list button.row")
          .filter({ hasText: /(Bench Press \(Barbell\)|Bankdrücken \(Langhantel\))/ });
        await lift.first().click();
        await top().locator(".segmented [role=radio]").nth(tab).click();
      };
      for (const tab of [0, 1, 2, 3]) {
        await step(`exercise tab ${tab}`, () => exercise(tab));
        await open(`exercise tab ${tab}`, () => exercise(tab), "dialog[open]");
      }
      if (!data) return;
      await exercise(1);
      const metrics = await top().locator(".chips [role=radio]").count();
      for (let metric = 1; metric < metrics; metric += 1) {
        await step(`exercise chart ${metric}`, async () => {
          await exercise(1);
          await top().locator(".chips [role=radio]").nth(metric).click();
        });
      }
    },

    // Every page the overview lists, with its folds opened and its sheets
    async settings() {
      await step("settings", () => home(3));
      await step("settings search", async () => {
        await home(3);
        await page.locator("main input[type=search]").fill("a");
      });
      await home(3);
      const pages = await page.locator(".settings__menu button.row").count();
      for (let index = 0; index < pages; index += 1) {
        const show = async () => {
          await home(3);
          await page.locator(".settings__menu button.row").nth(index).click();
          const folded = top().locator(".group__fold[aria-expanded=false]");
          while (await folded.count()) await folded.first().click();
        };
        await step(`settings ${index}`, show);
        await open(`settings ${index}`, show, "dialog[open]");
      }
    },
  };

  const all = async () => {
    if (data) {
      await home(3);
      await page.locator(".settings__menu button.row").last().click();
      await top()
        .locator('input[type="file"][accept*="json"]')
        .first()
        .setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(madeUp(data)) });
      await top().locator(".button--primary").click();
      await page.locator(".toast").first().waitFor();
    }
    await followPhone();
    await sections[section]();
  };
  let timer;
  // Playwright gives what runs in the page no time limit of its own
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`hangs at "${place}"`)), WALK_LIMIT);
  });
  try {
    await Promise.race([all(), late]);
  } catch (error) {
    failed(section, error);
  } finally {
    clearTimeout(timer);
    await context.close();
  }
}

// Independent parts run side by side, each in its own browser context
const [shard, shards] = (process.env.WALK_SHARD ?? "0/1").split("/").map(Number);
const sections = process.env.WALK_ONLY?.split(",") ?? SECTIONS.filter((_, index) => index % shards === shard);
const queue = sections.flatMap((section) => VARIANTS.map((variant) => ({ variant, section })));

const server = await preview({ preview: { port: 4176 } });
const browser = await chromium.launch();
if (shots) mkdirSync(shots, { recursive: true });

// Each finding is printed once, with the walks that met it
const findings = new Map();
const report = (walkName, where, fault) => {
  const finding = `${where}: ${fault}`;
  findings.set(finding, (findings.get(finding) ?? new Set()).add(walkName));
};

const began = Date.now();
const worker = async () => {
  for (let next = queue.shift(); next; next = queue.shift()) {
    const started = Date.now();
    await walk(browser, server.resolvedUrls.local[0], next.variant, next.section, report);
    const seconds = Math.round((Date.now() - started) / 1000);
    console.log(`ok   walked: ${next.section}, ${next.variant.name} (${seconds} s)`);
  }
};
await Promise.all(Array.from({ length: Math.min(8, availableParallelism()) }, worker));
for (const [finding, walks] of findings) console.log(`FAIL ${finding} [${[...walks].join(", ")}]`);
const seconds = Math.round((Date.now() - began) / 1000);
console.log(`${findings.size ? "FAIL" : "ok  "} every screen: ${findings.size} findings, ${seconds} s`);
if (findings.size) process.exitCode = 1;

await browser.close();
await server.close();
