import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { motionFor } from "../../src/core/motion";
import { CATALOGUE } from "../../src/data/catalogue";
import motions from "../../src/data/motion.json";
import { readAsset, type Asset, type ClipHeader, type RigHeader } from "../../src/shared/three/motion/asset";
import { Skin } from "../../src/shared/three/motion/skin";
import { easeWrist, sidewaysBend } from "../../src/shared/three/motion/wrist";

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

  it("can be posed in every clip, with wrists that bend no further than real ones", () => {
    const rigs = new Map<string, Asset<RigHeader>>();
    for (const clip of new Set(Object.values(motions).map((motion) => motion.clip))) {
      for (const sex of ["male", "female"]) {
        const asset = readAsset<ClipHeader>(read(`clips/${clip}-${sex}`));
        const { rig } = asset.header;
        const bones = rigs.get(rig) ?? readAsset<RigHeader>(read(`rigs/${rig}`));
        rigs.set(rig, bones);
        const skin = new Skin(asset, bones);
        for (const share of [0, 0.5]) {
          skin.pose(Math.floor(share * skin.frames));
          expect(skin.points.every(Number.isFinite), `${clip} ${sex}`).toBe(true);
          const bends = skin.arms.map((arm) => Math.abs(sidewaysBend(skin.now, arm)) * (180 / Math.PI));
          expect(Math.max(0, ...bends), `${clip} ${sex} at ${share}`).toBeLessThan(30);
        }
      }
    }
  }, 60_000);

  it("keep the hand on the bar and the length of the arm when a wrist is straightened", () => {
    const clip = readAsset<ClipHeader>(read("clips/lat-pulldown-male"));
    const skin = new Skin(clip, readAsset(read(`rigs/${clip.header.rig}`)));
    const arm = skin.arms[0]!;
    const at = (joint: number, { x, y, z }: { x: number; y: number; z: number }) =>
      [0, 4, 8].map((row) => {
        const [a, b, c, d] = skin.now.subarray(12 * joint + row, 12 * joint + row + 4);
        return a! * x + b! * y + c! * z + d!;
      });
    const measure = () => {
      const [shoulder, elbow] = [at(arm.upper, arm.shoulder), at(arm.forearms[0]!, arm.elbow)];
      const [upperEnd, grip] = [at(arm.upper, arm.elbow), at(arm.grip, { x: 0, y: 0, z: 0 })];
      return { shoulder, grip, gap: Math.hypot(...elbow.map((v, i) => v - upperEnd[i]!)) };
    };
    skin.pose(60);
    const before = measure();
    // Bend it far again by turning the hand on its bar
    const [cos, sin] = [Math.cos(0.6), Math.sin(0.6)];
    for (const row of [0, 4, 8]) {
      const k = 12 * arm.grip + row;
      const [x, y] = [skin.now[k]!, skin.now[k + 1]!];
      skin.now[k] = cos * x + sin * y;
      skin.now[k + 1] = cos * y - sin * x;
    }
    const bent = Math.abs(sidewaysBend(skin.now, arm));
    easeWrist(skin.now, arm);
    const after = measure();
    expect(Math.abs(sidewaysBend(skin.now, arm))).toBeLessThan(bent);
    before.grip.forEach((value, i) => expect(after.grip[i]).toBeCloseTo(value, 6));
    before.shoulder.forEach((value, i) => expect(after.shoulder[i]).toBeCloseTo(value, 6));
    expect(after.gap).toBeCloseTo(before.gap, 3);
  });

  it("refuse a file that is something else", () => {
    expect(() => readAsset(new ArrayBuffer(64))).toThrow("Not an animation file");
  });
});
