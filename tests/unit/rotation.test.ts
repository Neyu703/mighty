import { describe, expect, it } from "vitest";
import { upgradeSettings } from "../../src/core/settings";
import type { Template, Workout } from "../../src/core/types";
import { nextInRotation } from "../../src/features/templates/logic";
import { workout } from "./data";

const template = (id: string): Template => ({ id, name: id, notes: "", exercises: [] });
const cycle = [template("push"), template("pull"), template("legs")];
/** Newest first, as the store hands them out. */
const trained = (...ids: string[]): Workout[] =>
  ids.map((id, index) => ({ ...workout(id, (ids.length - index) * 1000, []), templateId: id }));

describe("nextInRotation", () => {
  it("has nothing to offer without templates", () => {
    expect(nextInRotation([], [])).toBeNull();
  });

  it("starts at the top and then goes through the untrained ones", () => {
    expect(nextInRotation(cycle, [])?.id).toBe("push");
    expect(nextInRotation(cycle, trained("push"))?.id).toBe("pull");
    expect(nextInRotation(cycle, trained("legs"))?.id).toBe("push");
  });

  it("goes round and keeps a skipped day due", () => {
    expect(nextInRotation(cycle, trained("legs", "pull", "push"))?.id).toBe("push");
    expect(nextInRotation(cycle, trained("legs", "push", "pull"))?.id).toBe("pull");
  });
});

describe("rotation folders", () => {
  it("are stored as a list of names", () => {
    expect(upgradeSettings({}).rotationFolders).toEqual([]);
    expect(upgradeSettings({ rotationFolders: ["PPL", 3] as string[] }).rotationFolders).toEqual(["PPL"]);
  });
});
