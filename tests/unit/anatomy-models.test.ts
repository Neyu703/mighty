import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { muscleForModelMuscle } from "../../src/core/anatomy";
import { MUSCLES } from "../../src/data/muscles";

interface Node {
  mesh?: number;
  extras?: { group: string; key: string };
}

/** The muscles the app paints on a model, one entry per mesh. */
function paintedMuscles(sex: "male" | "female") {
  const file = readFileSync(`src/assets/full-body-${sex}-mobile.glb`);
  const json = JSON.parse(file.toString("utf8", 20, 20 + file.readUInt32LE(12))) as { nodes: Node[] };
  return json.nodes
    .filter((node) => node.mesh !== undefined)
    .map((node) => muscleForModelMuscle(node.extras!.group, node.extras!.key));
}

describe("anatomy models", () => {
  it("map the same muscles, leaving none of the app's muscles unpainted", () => {
    const male = new Set(paintedMuscles("male"));
    const female = new Set(paintedMuscles("female"));
    expect(female).toEqual(male);
    expect(MUSCLES.filter((muscle) => !female.has(muscle))).toEqual([]);
  });
});
