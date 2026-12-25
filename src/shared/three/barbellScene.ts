/** One end of a loaded bar, built from plain shapes. Lengths are in largest-plate radii. */
import {
  Color,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Vector2,
} from "three";
import { createStage } from "./stage";

export interface BarPlate {
  /** Diameter and thickness relative to the largest plate. */
  diameter: number;
  width: number;
}

export interface BarbellScene {
  /** Heaviest first, from the collar outwards. */
  load(plates: readonly BarPlate[]): void;
  dispose(): void;
}

const FIELD_OF_VIEW = 26;
const THICKNESS = 0.34;
const GAP = 0.04;
const SHAFT = 1.8;
const SLEEVE_END = 0.55;
const SLIDE_MS = 260;
const STAGGER_MS = 70;
const SLIDE_FROM = 1.4;
const TILT = 0.16;
const YAW = 0.34;
const MAX_YAW = 1.2;

function rod(radius: number, length: number, material: MeshStandardMaterial): Mesh {
  const mesh = new Mesh(new CylinderGeometry(radius, radius, length, 40), material);
  mesh.rotation.z = -Math.PI / 2;
  return mesh;
}

/** A disc with a bore, a raised rim and a bevelled edge, turned around the bar. */
function disc(radius: number, width: number, material: MeshStandardMaterial): Mesh {
  const half = width / 2;
  const bevel = Math.min(0.04, width / 4);
  const profile = [
    [0.1, -half * 0.7],
    [radius * 0.74, -half * 0.55],
    [radius * 0.8, -half],
    [radius - bevel, -half],
    [radius, -half + bevel],
    [radius, half - bevel],
    [radius - bevel, half],
    [radius * 0.8, half],
    [radius * 0.74, half * 0.55],
    [0.1, half * 0.7],
  ].map(([x, y]) => new Vector2(x, y));
  const mesh = new Mesh(new LatheGeometry(profile, 56), material);
  mesh.rotation.z = -Math.PI / 2;
  return mesh;
}

/**
 * Draws the sleeve with the plates that belong on it; a horizontal drag turns it.
 * @param host its CSS `color` paints the plates
 * @throws Error when WebGL is unavailable
 */
export function createBarbellScene(host: HTMLElement, onLost: () => void): BarbellScene {
  let length = 1;
  let yaw = YAW;
  const centre = () => (length + SLEEVE_END - SHAFT) / 2;
  const place = (camera: PerspectiveCamera) => {
    const tangent = Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180));
    const wide = (length + SLEEVE_END + SHAFT) * Math.cos(YAW) + 2 * Math.sin(YAW);
    const distance = Math.max(1.12 / tangent, (wide / 2 + 0.1) / (tangent * camera.aspect)) + 0.6;
    camera.position.set(
      centre() + distance * Math.sin(yaw) * Math.cos(TILT),
      distance * Math.sin(TILT),
      distance * Math.cos(yaw) * Math.cos(TILT),
    );
    camera.lookAt(centre(), 0, 0);
  };
  const stage = createStage(host, { fieldOfView: FIELD_OF_VIEW, onLost, frame: place });

  const keyLight = new DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(2, 3, 4);
  const rimLight = new DirectionalLight(0xffffff, 1.2);
  rimLight.position.set(4, 1, -2);
  stage.scene.add(new HemisphereLight(0xffffff, 0x333a44, 1.4), keyLight, rimLight);

  const steel = new MeshStandardMaterial({ color: 0xc3cbd6, metalness: 0.55, roughness: 0.32 });
  const tint = new Color().setStyle(getComputedStyle(host).color);
  const bar = new Group();
  const stack = new Group();
  stage.scene.add(bar, stack);

  const redraw = () => {
    place(stage.camera);
    stage.render();
  };
  let from: { x: number; yaw: number } | null = null;
  const down = (event: PointerEvent) => {
    from = { x: event.clientX, yaw };
    stage.canvas.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    if (from) {
      const turned = from.yaw - (event.clientX - from.x) / 120;
      yaw = Math.min(MAX_YAW, Math.max(-MAX_YAW, turned));
      redraw();
    }
  };
  const up = () => (from = null);
  stage.canvas.addEventListener("pointerdown", down);
  stage.canvas.addEventListener("pointermove", move);
  stage.canvas.addEventListener("pointerup", up);
  stage.canvas.addEventListener("pointercancel", up);

  const clear = (group: Group) => {
    for (const child of [...group.children] as Mesh[]) {
      child.geometry.dispose();
      if (child.material !== steel) {
        (child.material as MeshStandardMaterial).dispose();
      }
      group.remove(child);
    }
  };

  return {
    load(plates) {
      clear(bar);
      clear(stack);
      let x = 0;
      const places = plates.map((plate, index) => {
        const width = plate.width * THICKNESS;
        const colour = tint.clone().offsetHSL(0, 0, index % 2 === 0 ? 0 : -0.13);
        const mesh = disc(
          plate.diameter,
          width,
          new MeshStandardMaterial({ color: colour, metalness: 0.15, roughness: 0.45 }),
        );
        stack.add(mesh);
        const rest = x + width / 2;
        x += width + GAP;
        return { mesh, rest };
      });
      length = Math.max(x, 0.5);

      const shaft = rod(0.07, SHAFT, steel);
      shaft.position.x = -SHAFT / 2 - 0.08;
      const collar = rod(0.2, 0.1, steel);
      collar.position.x = -0.05;
      const sleeve = rod(0.12, length + SLEEVE_END, steel);
      sleeve.position.x = (length + SLEEVE_END) / 2;
      bar.add(shaft, collar, sleeve);

      place(stage.camera);
      stage.animate(SLIDE_MS + STAGGER_MS * Math.max(0, places.length - 1), (elapsed) => {
        places.forEach(({ mesh, rest }, index) => {
          const done = Math.min(1, Math.max(0, (elapsed - index * STAGGER_MS) / SLIDE_MS));
          mesh.visible = done > 0;
          mesh.position.x = rest + SLIDE_FROM * (1 - done) ** 3;
        });
      });
    },
    dispose: () => stage.dispose(),
  };
}
