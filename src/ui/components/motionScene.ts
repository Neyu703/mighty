import { BufferAttribute, Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Sex } from "../../data/health";
import type { MuscleUsage } from "../../data/muscles";
import { createDeform } from "../../shared/three/figure/deform";
import { loadFigure, type MotionName } from "../../shared/three/figure/figure";
import { createGear } from "../../shared/three/figure/gear";
import { createStage } from "../../shared/three/stage";
import { lightFigure } from "./figureLights";
import { shadeMode, SHADES } from "./muscleShades";

const CAMERAS: Record<MotionName, { from: [number, number, number]; at: [number, number, number]; fov: number }> = {
  latpulldown: { from: [-2.15, 1.62, -3.35], at: [0, 1.13, 0.14], fov: 33 },
  squat: { from: [3.5, 1.2, 2.25], at: [0, 0.9, 0], fov: 31 },
};

/** One way, then a short rest at the end, and the same back. */
const MOVE_MS = 1500;
const REST_MS = 400;

export interface MotionScene {
  play(): void;
  pause(): void;
  dispose(): void;
}

/** Where in the repetition a time is: 0 at the start position, 1 at the end of the movement. */
function phaseAt(ms: number): number {
  const t = ms % (2 * (MOVE_MS + REST_MS));
  if (t < MOVE_MS) {
    return t / MOVE_MS;
  }
  const back = t - MOVE_MS - REST_MS;
  return back < 0 ? 1 : Math.max(0, 1 - back / MOVE_MS);
}

/**
 * The figure doing an exercise. The moments are posed once after loading; playing only blends between them.
 * Starts paused at the end of the movement.
 * @throws Error when WebGL or the model is unavailable
 */
export async function createMotionScene(
  host: HTMLElement,
  sex: Sex,
  name: MotionName,
  usage: MuscleUsage,
  signal: AbortSignal,
  onLost: () => void,
): Promise<MotionScene> {
  const figure = await loadFigure(sex, signal);
  const geometry = figure.mesh.geometry;
  const position = geometry.getAttribute("position") as BufferAttribute;
  const normal = geometry.getAttribute("normal") as BufferAttribute;
  const deform = createDeform(figure.rig);
  const frames = figure.motions[name];
  const moments: { position: Float32Array; normal: Float32Array; bar: Vector3 }[] = [];
  for (const frame of frames) {
    // one moment per task, so the page stays responsive on a phone
    await new Promise((done) => setTimeout(done));
    signal.throwIfAborted();
    deform(frame, position.array as Float32Array);
    geometry.computeVertexNormals();
    moments.push({
      position: (position.array as Float32Array).slice(),
      normal: (normal.array as Float32Array).slice(),
      bar: new Vector3().fromArray(frame.bar),
    });
  }

  const palette = SHADES[shadeMode()];
  figure.paint(
    // the light skin in both themes: the movement has to read against the dark frame and machine
    SHADES.light.idle,
    Object.fromEntries([
      ...usage.secondary.map((muscle) => [muscle, palette.secondary]),
      ...usage.primary.map((muscle) => [muscle, palette.primary]),
    ]),
  );
  const camera = CAMERAS[name];
  const from = new Vector3(...camera.from);
  const target = new Vector3(...camera.at);
  let framed = false;
  const stage = createStage(host, {
    fieldOfView: camera.fov,
    frame: (view) => {
      if (!framed) {
        view.position.copy(from);
        view.lookAt(target);
        framed = true;
      }
    },
    onLost,
  });
  lightFigure(stage.scene, { x: from.x - target.x, z: from.z - target.z });
  const gear = createGear(name, frames[0]!);
  stage.scene.add(figure.mesh, gear.group);

  const bar = new Vector3();
  const show = (phase: number) => {
    const at = phase * (moments.length - 1);
    const i = Math.min(Math.floor(at), moments.length - 2);
    const share = at - i;
    const a = moments[i]!;
    const b = moments[i + 1]!;
    for (const [attribute, start, end] of [
      [position, a.position, b.position],
      [normal, a.normal, b.normal],
    ] as const) {
      const out = attribute.array as Float32Array;
      for (let k = 0; k < out.length; k++) {
        out[k] = start[k]! + (end[k]! - start[k]!) * share;
      }
      attribute.needsUpdate = true;
    }
    gear.update(bar.lerpVectors(a.bar, b.bar, share));
  };
  show(1);

  const controls = new OrbitControls(stage.camera, stage.canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  // turning only sideways, at the height the camera starts at
  controls.minPolarAngle = controls.maxPolarAngle = Math.acos((from.y - target.y) / from.distanceTo(target));
  stage.canvas.style.touchAction = "pan-y";
  controls.target.copy(target);
  controls.addEventListener("change", stage.render);

  // Where playing was stopped, so that it goes on from there
  let played = MOVE_MS;
  let running = false;
  return {
    play() {
      const begin = played;
      running = true;
      stage.animate(Number.POSITIVE_INFINITY, (elapsed) => {
        played = begin + elapsed;
        show(phaseAt(played));
      });
    },
    pause() {
      if (running) {
        running = false;
        stage.animate(0, () => undefined);
      }
    },
    dispose() {
      controls.dispose();
      stage.dispose();
    },
  };
}
