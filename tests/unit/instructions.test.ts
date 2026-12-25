import { describe, expect, it } from "vitest";
import { instructionsFor } from "../../src/core/instructions";
import { CATALOGUE } from "../../src/data/catalogue";

describe("instructionsFor", () => {
  it.each(["en", "de"] as const)("has three steps for every built-in exercise (%s)", (language) => {
    const incomplete = CATALOGUE.filter((exercise) => instructionsFor(exercise.id, language)?.length !== 3);
    expect(incomplete.map((exercise) => exercise.id)).toEqual([]);
  });

  it("follows an alias to the shared text", () => {
    expect(instructionsFor("chest-fly", "en")).toEqual(instructionsFor("chest-fly-dumbbell", "en"));
  });

  it("has nothing for an own exercise", () => {
    expect(instructionsFor("own-exercise", "de")).toBeNull();
  });
});
