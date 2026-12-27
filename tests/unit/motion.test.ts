import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { motionFor } from "../../src/core/motion";
import { CATALOGUE } from "../../src/data/catalogue";
import motions from "../../src/data/motion.json";
import { readAsset, type Asset, type ClipHeader, type RigHeader } from "../../src/shared/three/motion/asset";
import { Skin } from "../../src/shared/three/motion/skin";

const FOLDER = "public/motion-1";

function read(name: string): ArrayBuffer {
  const content = gunzipSync(readFileSync(`${FOLDER}/${name}.bin`));
  return new Uint8Array(content).buffer;
}

describe("exercise animations", () => {
  it("belong to built-in exercises", () => {
    const known = new Set(CATALOGUE.map((exercise) => exercise.id));
    expect(Object.keys(motions).filter((id) => !known.has(id))).toEqual([]);
  });

  it("are found by exercise and missing for own ones", () => {
    expect(motionFor("bench-press-barbell")?.clip).toBe("barbell-bench-press");
    expect(motionFor("my-own-exercise")).toBeNull();
  });

  it("bring every file they need, and one strength per muscle", () => {
    const missing: string[] = [];
    for (const [id, { clip, shares }] of Object.entries(motions)) {
      for (const sex of ["male", "female"]) {
        const { header } = readAsset<ClipHeader>(read(`clips/${clip}-${sex}`));
        // The first group is the rest of the body
        expect(shares, id).toHaveLength(header.counts.length - 1);
        const equipment = [
          header.prop,
          header.stationary,
          ...(header.pieces ?? []).map(([name]) => name),
          ...(header.rigid ?? []),
        ].filter((name) => name !== undefined);
        const names = [`rigs/${header.rig}`, ...equipment.map((name) => `equipment/${name}`)];
        missing.push(...names.filter((name) => !existsSync(`${FOLDER}/${name}.bin`)));
      }
    }
    expect(missing).toEqual([]);
  });

  it("move the body without breaking it", () => {
    const clip = readAsset<ClipHeader>(read("clips/barbell-squat-female"));
    const skin = new Skin(clip, readAsset(read(`rigs/${clip.header.rig}`)));
    const heightAt = (frame: number) => {
      skin.pose(frame);
      expect(skin.points.every(Number.isFinite)).toBe(true);
      return skin.points.reduce((most, value, index) => (index % 3 === 1 ? Math.max(most, value) : most), 0);
    };
    const heights = Array.from({ length: 8 }, (_, step) => heightAt(Math.floor((step * skin.frames) / 8)));
    expect(Math.max(...heights)).toBeGreaterThan(1.5);
    expect(Math.min(...heights)).toBeLessThan(Math.max(...heights) - 0.3);
  });

  it("can be posed in every clip", () => {
    const rigs = new Map<string, Asset<RigHeader>>();
    for (const clip of new Set(Object.values(motions).map((motion) => motion.clip))) {
      for (const sex of ["male", "female"]) {
        const asset = readAsset<ClipHeader>(read(`clips/${clip}-${sex}`));
        const { rig } = asset.header;
        const bones = rigs.get(rig) ?? readAsset<RigHeader>(read(`rigs/${rig}`));
        rigs.set(rig, bones);
        const skin = new Skin(asset, bones);
        skin.pose(Math.floor(skin.frames / 2));
        expect(skin.points.every(Number.isFinite), `${clip} ${sex}`).toBe(true);
      }
    }
  }, 60_000);

  it("refuse a file that is something else", () => {
    expect(() => readAsset(new ArrayBuffer(64))).toThrow("Not an animation file");
  });
});
