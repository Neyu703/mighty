// Temporary smoke test of the main gestures in WebKit with an iPhone profile.
import { devices, webkit } from "playwright";
import { preview } from "vite";

const server = await preview({ preview: { port: 4190, host: "127.0.0.1" } });
const browser = await webkit.launch();
const context = await browser.newContext({ ...devices["iPhone 14 Plus"], serviceWorkers: "block" });
const page = await context.newPage();
page.setDefaultTimeout(8000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
await page.goto("http://127.0.0.1:4190/", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.getByRole("button", { name: "Start empty workout" }).waitFor({ timeout: 60000 });
const button = (name) => page.getByRole("button", { name, exact: true }).last();
let failed = 0;
const check = (ok, what) => {
  console.log(`${ok ? "ok  " : "FAIL"} ${what}`);
  failed += ok ? 0 : 1;
};
const step = async (name, run) => {
  try {
    await run();
  } catch (error) {
    check(false, `${name}: ${error.message.split("\n")[0]}`);
  }
};

// WebKit has no CDP, so gestures are sent as the events the app listens to
const gesture = (selector, dx, dy, holdMs = 0) =>
  page.evaluate(
    async ({ selector, dx, dy, holdMs }) => {
      const target = document.querySelector(selector);
      const box = target.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const fire = (type, cx, cy) => {
        target.dispatchEvent(
          new PointerEvent(type, { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 1, pointerType: "touch", isPrimary: true }),
        );
      };
      const wait = (ms) => new Promise((done) => setTimeout(done, ms));
      fire("pointerdown", x, y);
      await wait(holdMs || 16);
      for (let i = 1; i <= 10; i++) {
        fire("pointermove", x + (dx * i) / 10, y + (dy * i) / 10);
        await wait(30);
      }
      fire("pointerup", x + dx, y + dy);
    },
    { selector, dx, dy, holdMs },
  );

await step("start", async () => {
  await button("Start empty workout").tap();
  await button("Add exercises").tap();
  await page.getByRole("button", { name: /^Lat Pulldown \(Cable\)/ }).first().tap();
  await page.getByRole("button", { name: /^Bench Dip/ }).first().tap();
  await button("Add 2").tap();
  await page.waitForTimeout(600);
  check((await page.locator(".exercise").count()) === 2, "two exercises added");
});
await step("rest line", async () => {
  await button("Add set").tap().catch(() => page.getByRole("button", { name: /Add set/ }).first().tap());
  await page.waitForTimeout(400);
  await page.getByRole("button", { name: "Tick off set" }).first().tap();
  await page.waitForTimeout(600);
  await page.locator(".restLine").first().tap();
  await page.waitForTimeout(600);
  check(await page.locator(".restEdit--open").isVisible(), "tapping the running rest opens its editor");
  const box = await page.locator(".restEdit--open .restEdit__actions").boundingBox();
  const clip = await page.locator(".restEdit--open .restEdit__clip").boundingBox();
  check(box.y + box.height <= clip.y + clip.height + 1, "rest editor is not clipped");
  await page.screenshot({ path: "webkit-shots/rest.png" });
  await page.locator(".restEdit--open").getByRole("button", { name: "3:00" }).tap();
  await page.locator(".restLine").first().tap();
  await page.waitForTimeout(500);
});
await step("keypad", async () => {
  await page.locator(".cell[aria-label^='kg']").nth(1).tap();
  await page.waitForTimeout(500);
  await button("4").tap();
  await button("2").tap();
  check(/42/.test(await page.locator(".cell[aria-label^='kg']").nth(1).textContent()), "keypad types into the cell");
  await page.screenshot({ path: "webkit-shots/keypad.png" });
  await button("Hide number pad").tap();
});
await step("swipe", async () => {
  const before = await page.locator(".swipeRow").count();
  await gesture(".swipeRow .sets__previous", -60, 0);
  await page.waitForTimeout(500);
  check((await page.locator(".swipeRow").count()) === before, "a short swipe keeps the set");
  await gesture(".swipeRow .sets__previous", -300, 0);
  await page.waitForTimeout(900);
  check((await page.locator(".swipeRow").count()) === before - 1, "a long swipe deletes the set");
});
await step("reorder", async () => {
  const first = await page.locator(".exercise__name").first().textContent();
  await gesture(".exercise__head", 0, 400, 700);
  await page.waitForTimeout(900);
  check((await page.locator(".exercise__name").first().textContent()) !== first, "long press and drag reorders");
});
await step("pull down", async () => {
  await gesture(".sheet--handle .sheet__bar", 0, 40);
  await page.waitForTimeout(500);
  check((await page.locator("dialog.sheet--handle[open]:not(.ghost)").count()) === 1, "a short pull keeps the sheet");
  await gesture(".sheet--handle .sheet__bar", 0, 400);
  await page.waitForTimeout(800);
  check((await page.locator("dialog.sheet--handle[open]:not(.ghost)").count()) === 0, "a long pull minimises the sheet");
  await page.screenshot({ path: "webkit-shots/minimised.png" });
});
check(errors.filter((e) => !e.includes("waiting")).length === 0, `no page errors ${errors.slice(0, 3).join(" | ")}`);
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
