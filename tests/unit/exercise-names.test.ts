import { describe, expect, it } from "vitest";
import { asStored, fileName, inGerman, matchesName } from "../../src/core/exerciseNames";
import { CATALOGUE } from "../../src/data/catalogue";
import { selectExercises } from "../../src/store/selectors";
import type { RootState } from "../../src/store";

const bench = CATALOGUE.find((item) => item.id === "bench-press-barbell")!;

describe("German exercise names", () => {
  it("exist for every built-in exercise", () => {
    expect(CATALOGUE.filter((item) => !item.germanName)).toEqual([]);
  });

  it("are shown in German while files keep the English name", () => {
    const shown = inGerman(bench, bench.name);
    expect([shown.name, fileName(shown)]).toEqual(["Bankdrücken (Langhantel)", "Bench Press (Barbell)"]);
    expect(matchesName(shown, ["bench", "flach"])).toBe(true);
    expect(matchesName(bench, ["bankdrücken"])).toBe(true);
    expect(matchesName({ ...bench, aliases: undefined }, ["squat"])).toBe(false);
    expect(asStored(shown).name).toBe("Bench Press (Barbell)");
    expect(asStored({ ...shown, name: "Mine" }).name).toBe("Mine");
  });

  it("follow the language and leave renamed ones alone", () => {
    const names = (language: string, exercises = {}) =>
      selectExercises({ exercises, settings: { language } } as unknown as RootState).find(
        (item) => item.id === bench.id,
      )!.name;
    expect(names("de")).toBe("Bankdrücken (Langhantel)");
    expect(names("en")).toBe("Bench Press (Barbell)");
    expect(names("de", { [bench.id]: { ...bench, name: "Mine" } })).toBe("Mine");
  });
});
