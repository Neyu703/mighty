/**
 * Straightens wrists. The clips hold every hand square to its bar, so where the forearm comes in at an angle
 * the wrist bends sideways further than a real one can (up to 47° in the lat pulldown).
 */
import { MathUtils, Quaternion, Vector3 } from "three";

/** From the middle of the grip to the wrist, along the hand. */
const HAND = 0.09;
/** Up to here the bend stays as it is, beyond it approaches the sum of both. */
const FREE = MathUtils.degToRad(8);
const EXTRA = MathUtils.degToRad(12);

/** Joints of one arm as indices, turning points in the space of their joint. */
export interface Arm {
  upper: number;
  forearms: number[];
  grip: number;
  shoulder: Vector3;
  elbow: Vector3;
}

const WRIST = new Vector3(0, -HAND, -0.015);

const S = new Vector3();
const E = new Vector3();
const W = new Vector3();
const G = new Vector3();
const nextW = new Vector3();
const nextE = new Vector3();
const along = new Vector3();
const across = new Vector3();
const axis = new Vector3();
const from = new Vector3();
const to = new Vector3();
const point = new Vector3();
const turn = new Quaternion();

/** The matrices are rows of three times four numbers, one after the other. */
function apply(m: ArrayLike<number>, joint: number, { x, y, z }: Vector3, out: Vector3): Vector3 {
  const k = 12 * joint;
  return out.set(
    m[k]! * x + m[k + 1]! * y + m[k + 2]! * z + m[k + 3]!,
    m[k + 4]! * x + m[k + 5]! * y + m[k + 6]! * z + m[k + 7]!,
    m[k + 8]! * x + m[k + 9]! * y + m[k + 10]! * z + m[k + 11]!,
  );
}

const column = (m: ArrayLike<number>, joint: number, c: number, out: Vector3) =>
  out.set(m[12 * joint + c]!, m[12 * joint + 4 + c]!, m[12 * joint + 8 + c]!);

/** Turns a joint by `turn` and moves it so that `pivot` arrives at `target`. */
function move(m: Float64Array, joint: number, pivot: Vector3, target: Vector3): void {
  for (let c = 0; c < 4; c++) {
    column(m, joint, c, point);
    if (c === 3) {
      point.sub(pivot).applyQuaternion(turn).add(target);
    } else {
      point.applyQuaternion(turn);
    }
    m[12 * joint + c] = point.x;
    m[12 * joint + 4 + c] = point.y;
    m[12 * joint + 8 + c] = point.z;
  }
}

/** Finds the elbow closest to the old one that keeps both lengths; false if the wrist is out of reach. */
function bendElbow(upper: number, lower: number): boolean {
  along.subVectors(nextW, S);
  const reach = along.length();
  along.divideScalar(reach);
  const middle = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const radius = upper * upper - middle * middle;
  if (radius < 0) {
    return false;
  }
  across.subVectors(E, S);
  across.addScaledVector(along, -across.dot(along)).normalize();
  nextE.copy(S).addScaledVector(along, middle).addScaledVector(across, Math.sqrt(radius));
  return true;
}

/** Sideways bend between hand and forearm in radians, 0 is straight. */
export function sidewaysBend(m: ArrayLike<number>, { forearms, grip, elbow }: Arm): number {
  apply(m, forearms[0]!, elbow, E);
  apply(m, grip, WRIST, W);
  from.subVectors(W, E);
  return Math.atan2(column(m, grip, 0, to).dot(from), column(m, grip, 1, to).dot(from));
}

/** Turns the hand a little on its bar and lets the elbow follow; the lengths of the arm and the grip stay. */
export function easeWrist(m: Float64Array, arm: Arm): void {
  const bend = sidewaysBend(m, arm);
  const size = Math.abs(bend);
  if (size <= FREE) {
    return;
  }
  apply(m, arm.upper, arm.shoulder, S);
  column(m, arm.grip, 3, G);
  column(m, arm.grip, 2, axis).normalize();
  const upper = S.distanceTo(E);
  const lower = E.distanceTo(W);
  // Angle at the grip between hand and elbow, for a given bend of the wrist
  const slant = (angle: number) => Math.atan2(lower * Math.sin(angle), HAND + lower * Math.cos(angle));
  const wanted = FREE + EXTRA * (1 - Math.exp((FREE - size) / EXTRA));
  const whole = Math.sign(bend) * (slant(wanted) - slant(size));

  const tilt = (share: number) => {
    turn.setFromAxisAngle(axis, share * whole);
    nextW.subVectors(W, G).applyQuaternion(turn).add(G);
    return bendElbow(upper, lower);
  };
  // An almost straight arm does not reach all the way: go as far as it does
  if (!tilt(1)) {
    let low = 0;
    let high = 1;
    for (let step = 0; step < 10; step++) {
      const half = (low + high) / 2;
      if (tilt(half)) {
        low = half;
      } else {
        high = half;
      }
    }
    if (!tilt(low)) {
      return;
    }
  }

  move(m, arm.grip, G, G);
  turn.setFromUnitVectors(from.subVectors(E, S).normalize(), to.subVectors(nextE, S).normalize());
  move(m, arm.upper, S, S);
  turn.setFromUnitVectors(from.subVectors(W, E).normalize(), to.subVectors(nextW, nextE).normalize());
  arm.forearms.forEach((joint) => move(m, joint, E, nextE));
}
