import { describe, expect, it } from "vitest";
import type { Template, Workout } from "../../src/core/types";
import { daysBetween, folderSections, lastTrained } from "../../src/features/templates/logic";

const template = (name: string, folder?: string): Template => ({ id: name, name, notes: "", exercises: [], folder });

describe("template folders", () => {
  it("lists templates without a folder first", () => {
    const sections = folderSections([template("a", "Push"), template("b"), template("c", "Arms"), template("d", "")]);
    expect(sections.map(({ folder, templates }) => [folder, templates.map((item) => item.name)])).toEqual([
      ["", ["b", "d"]],
      ["Arms", ["c"]],
      ["Push", ["a"]],
    ]);
  });

  it("finds when a template was last trained", () => {
    const workouts = [{ name: "Legs", startedAt: 20 } as Workout, { name: "Legs", startedAt: 10 } as Workout];
    expect([lastTrained(template("Legs"), workouts), lastTrained(template("Upper"), workouts)]).toEqual([20, null]);
    const linked = [{ name: "Renamed", templateId: "Upper", startedAt: 30 } as Workout, ...workouts];
    expect(lastTrained(template("Upper"), linked)).toBe(30);
  });

  it("counts calendar days", () => {
    const at = (day: number, hour: number) => new Date(2026, 9, day, hour).getTime();
    expect([
      daysBetween(at(1, 23), at(2, 1)),
      daysBetween(at(2, 1), at(2, 23)),
      daysBetween(at(1, 1), at(30, 1)),
    ]).toEqual([1, 0, 29]);
  });
});
