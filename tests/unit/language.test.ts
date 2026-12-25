import { describe, expect, it } from "vitest";
import { resolveLanguage } from "../../src/core/language";
import { DEFAULT_SETTINGS, upgradeSettings } from "../../src/core/settings";

describe("language", () => {
  it("follows the device until it is chosen", () => {
    expect(DEFAULT_SETTINGS.language).toBe("auto");
    expect(["de-AT", "de", "en-US", "fr-FR", ""].map((tag) => resolveLanguage("auto", tag))).toEqual([
      "de",
      "de",
      "en",
      "en",
      "en",
    ]);
  });

  it("keeps an existing choice", () => {
    expect(upgradeSettings({ language: "en" }).language).toBe("en");
    expect(resolveLanguage("en", "de-DE")).toBe("en");
  });
});
