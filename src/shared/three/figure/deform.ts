/**
 * Poses the figure from the recorded bone turns: linear skinning, then the shoulders are relaxed and the joint folds
 * pressed flat so that no part runs into another. The same steps as tools/figure/render5.html, which check.py verifies.
 */
import { MathUtils, Matrix4, Quaternion, Vector3 } from "three";

export interface Bone {
  name: string;
  head: Vector3;
}

export interface Rig {
  bones: Bone[];
  /** Rest positions, three per vertex. */
  rest: Float32Array;
  /** Four bone indices and weights per vertex. */
  joints: ArrayLike<number>;
  weights: ArrayLike<number>;
  /** Vertices of the body itself are 0; shoes, eyes and hair are not. */
  part: ArrayLike<number>;
  indices: ArrayLike<number>;
}

/** Bone positions (3 per bone) and turns (4 per bone) of one moment. */
export interface Pose {
  p: number[];
  q: number[];
}

interface Fold {
  joint: number;
  toA: number;
  toB: number;
  a: number[];
  b: number[];
  reach: number;
}

const TRUNK = ["spine", "root", "pelvis", "clavicle", "shoulder", "breast", "neck"];

function neighboursOf(indices: ArrayLike<number>, count: number): Set<number>[] {
  const sets = Array.from({ length: count }, () => new Set<number>());
  for (let i = 0; i < indices.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = indices[i + k]!;
      const b = indices[i + ((k + 1) % 3)]!;
      sets[a]!.add(b);
      sets[b]!.add(a);
    }
  }
  return sets;
}

/** Returns a function that writes the posed positions of a moment into `out`. */
export function createDeform(rig: Rig): (pose: Pose, out: Float32Array) => void {
  const { bones, rest, joints, weights, part } = rig;
  const count = rest.length / 3;
  const adjacency = neighboursOf(rig.indices, count);
  const id = new Map(bones.map((bone, index) => [bone.name, index]));
  const bone = (name: string): number => id.get(name)!;

  const shoulder = bones[bone("upperarm01.L")]!.head;
  const mask = new Float32Array(count);
  const relaxed: number[] = [];
  for (let i = 0; i < count; i++) {
    const d = Math.hypot(
      Math.abs(rest[i * 3]!) - shoulder.x * 0.85,
      rest[i * 3 + 1]! - shoulder.y,
      (rest[i * 3 + 2]! - shoulder.z) * 0.8,
    );
    mask[i] = MathUtils.clamp((0.21 - d) / 0.08, 0, 1);
    if (mask[i]! > 0) {
      relaxed.push(i);
    }
  }
  // the neighbours of all relaxed vertices in one list: this loop runs a few million times
  const first = new Int32Array(relaxed.length + 1);
  relaxed.forEach((i, at) => (first[at + 1] = first[at]! + adjacency[i]!.size));
  const around = Int32Array.from(relaxed.flatMap((i) => [...adjacency[i]!]));
  const scratch = new Float32Array(relaxed.length * 3);

  // The bone group that moves each vertex most: "upperarm" for both upperarm bones of both sides
  const stems = bones.map((item) => item.name.split(".")[0]!.replace(/[0-9_-]+$/, ""));
  const dominant = Array.from({ length: count }, (_, i) => {
    const sum: Record<string, number> = {};
    let best = 0;
    let name = "";
    for (let k = 0; k < 4; k++) {
      const stem = stems[joints[i * 4 + k]!]!;
      sum[stem] = (sum[stem]! ?? 0) + weights[i * 4 + k]!;
      if (sum[stem]! > best) {
        best = sum[stem]!;
        name = stem;
      }
    }
    return name;
  });
  const hipY = bones[bone("upperleg01.L")]!.head.y;
  const groin = (i: number) => Math.abs(rest[i * 3]!) < 0.055 && rest[i * 3 + 1]! < hipY + 0.03;
  const pick = (names: string[], side: number) =>
    dominant.flatMap((name, i) =>
      part[i]! === 0 && !groin(i) && names.includes(name) && rest[i * 3]! * side > 0 ? [i] : [],
    );
  const folds: Fold[] = (
    [
      ["L", 1],
      ["R", -1],
    ] as const
  ).flatMap(([k, side]) => {
    const fold = (joint: string, toA: string, toB: string, a: string[], b: string[], reach: number): Fold => ({
      joint: bone(joint),
      toA: bone(toA),
      toB: bone(toB),
      a: pick(a, side),
      b: pick(b, side),
      reach,
    });
    return [
      fold(`upperleg01.${k}`, "neck01", `lowerleg01.${k}`, TRUNK, ["upperleg"], 0.5),
      fold(`lowerleg01.${k}`, `upperleg01.${k}`, `foot.${k}`, ["upperleg"], ["lowerleg"], 0.3),
      fold(`lowerarm01.${k}`, `upperarm01.${k}`, `wrist.${k}`, ["upperarm"], ["lowerarm"], 0.2),
    ];
  });

  function relax(a: Float32Array): void {
    for (let pass = 0; pass < 36; pass++) {
      const f = pass % 2 ? -0.62 : 0.6; // Taubin keeps the volume
      for (let at = 0; at < relaxed.length; at++) {
        let x = 0;
        let y = 0;
        let z = 0;
        for (let n = first[at]!; n < first[at + 1]!; n++) {
          const j = around[n]! * 3;
          x += a[j]!;
          y += a[j + 1]!;
          z += a[j + 2]!;
        }
        const i = relaxed[at]! * 3;
        const share = f * mask[relaxed[at]!]!;
        const count = first[at + 1]! - first[at]!;
        scratch[at * 3] = a[i]! + (x / count - a[i]!) * share;
        scratch[at * 3 + 1] = a[i + 1]! + (y / count - a[i + 1]!) * share;
        scratch[at * 3 + 2] = a[i + 2]! + (z / count - a[i + 2]!) * share;
      }
      for (let at = 0; at < relaxed.length; at++) {
        const i = relaxed[at]! * 3;
        a[i] = scratch[at * 3]!;
        a[i + 1] = scratch[at * 3 + 1]!;
        a[i + 2] = scratch[at * 3 + 2]!;
      }
    }
  }

  function creases(a: Float32Array, p: number[]): void {
    const touched = new Map<number, number>();
    const joint = new Vector3();
    const u = new Vector3();
    const v = new Vector3();
    for (const fold of folds) {
      joint.fromArray(p, fold.joint * 3);
      u.fromArray(p, fold.toA * 3)
        .sub(joint)
        .normalize();
      v.fromArray(p, fold.toB * 3)
        .sub(joint)
        .normalize();
      const open = u.angleTo(v) * MathUtils.RAD2DEG;
      if (open > 125) {
        continue;
      }
      const k = MathUtils.smoothstep(125 - open, 0, 30);
      const normal = u.clone().sub(v).normalize();
      const inner = u.clone().add(v).normalize();
      for (const [list, sign] of [
        [fold.a, 1],
        [fold.b, -1],
      ] as const) {
        for (const i of list) {
          const x = a[i * 3]! - joint.x;
          const y = a[i * 3 + 1]! - joint.y;
          const z = a[i * 3 + 2]! - joint.z;
          const s = (x * normal.x + y * normal.y + z * normal.z) * sign;
          const front = x * inner.x + y * inner.y + z * inner.z;
          const distance = Math.hypot(x, y, z);
          if (s >= 0.004 || front < -0.01 || distance > fold.reach) {
            continue;
          }
          const push =
            (0.004 - s) *
            k *
            MathUtils.smoothstep(front, -0.01, 0.04) *
            (1 - MathUtils.smoothstep(distance, fold.reach * 0.8, fold.reach)) *
            sign;
          a[i * 3]! += normal.x * push;
          a[i * 3 + 1]! += normal.y * push;
          a[i * 3 + 2]! += normal.z * push;
          touched.set(i, Math.min(1, Math.abs(push) / 0.02));
        }
      }
    }
    // soften the rim of each fold
    for (let pass = 0; pass < 6; pass++) {
      const f = pass % 2 ? -0.52 : 0.5;
      const next: [number, number[]][] = [];
      for (const [i, w] of touched) {
        const mean = [0, 0, 0];
        const around = adjacency[i]!;
        for (const j of around) {
          for (let c = 0; c < 3; c++) {
            mean[c]! += a[j * 3 + c]! / around.size;
          }
        }
        next.push([i, mean.map((value, c) => a[i * 3 + c]! + (value - a[i * 3 + c]!) * f * w)]);
      }
      for (const [i, position] of next) {
        a.set(position, i * 3);
      }
    }
  }

  const matrices = bones.map(() => new Matrix4());
  const turn = new Quaternion();
  const move = new Vector3();
  const back = new Matrix4();
  const one = new Vector3(1, 1, 1);

  return (pose, out) => {
    bones.forEach((item, i) => {
      matrices[i]!.compose(move.fromArray(pose.p, i * 3), turn.fromArray(pose.q, i * 4), one).multiply(
        back.makeTranslation(-item.head.x, -item.head.y, -item.head.z),
      );
    });
    for (let i = 0; i < count; i++) {
      const x = rest[i * 3]!;
      const y = rest[i * 3 + 1]!;
      const z = rest[i * 3 + 2]!;
      let ox = 0;
      let oy = 0;
      let oz = 0;
      for (let k = 0; k < 4; k++) {
        const w = weights[i * 4 + k]!;
        if (w === 0) {
          continue;
        }
        const e = matrices[joints[i * 4 + k]!]!.elements;
        ox += (e[0]! * x + e[4]! * y + e[8]! * z + e[12]!) * w;
        oy += (e[1]! * x + e[5]! * y + e[9]! * z + e[13]!) * w;
        oz += (e[2]! * x + e[6]! * y + e[10]! * z + e[14]!) * w;
      }
      out[i * 3] = ox;
      out[i * 3 + 1] = oy;
      out[i * 3 + 2] = oz;
    }
    relax(out);
    creases(out, pose.p);
  };
}
