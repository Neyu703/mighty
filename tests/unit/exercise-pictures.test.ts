import { describe, expect, it } from "vitest";
import { readBackup, writeBackup } from "../../src/core/backup";
import { isPicture, pictureBytes } from "../../src/core/exercisePictures";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import type { AppData } from "../../src/core/types";

const data: AppData = {
  settings: DEFAULT_SETTINGS,
  workouts: [],
  templates: [],
  customExercises: [],
  body: [],
  programmes: [],
};
const picture = { id: "bench", data: "data:image/jpeg;base64,AAAA" };

describe("exercise pictures", () => {
  it("adds up what they occupy", () => {
    expect(pictureBytes([picture, picture])).toBe(picture.data.length * 2);
  });

  it("accepts only embedded images", () => {
    expect(isPicture(picture)).toBe(true);
    expect(isPicture({ id: "a", data: "https://example.org/a.jpg" })).toBe(false);
    expect(isPicture({ id: 1, data: picture.data })).toBe(false);
    expect(isPicture(null)).toBe(false);
  });

  it("travels in a backup only when handed over", () => {
    expect(readBackup(writeBackup(data, 1, [picture])).pictures).toEqual([picture]);
    expect(writeBackup(data, 1)).not.toContain("pictures");
    expect(readBackup(writeBackup(data, 1)).pictures).toEqual([]);
  });
});
