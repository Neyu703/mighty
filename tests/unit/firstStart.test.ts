import { describe, expect, it } from "vitest";
import { needsSetup } from "../../src/core/firstStart";

describe("needsSetup", () => {
  const fresh = { installed: true, dismissed: false, stored: 0 };

  it("is due on the first start of the installed app", () => {
    expect(needsSetup(fresh)).toBe(true);
  });

  it.each([{ installed: false }, { dismissed: true }, { stored: 1 }])("is not due with %o", (change) => {
    expect(needsSetup({ ...fresh, ...change })).toBe(false);
  });
});
