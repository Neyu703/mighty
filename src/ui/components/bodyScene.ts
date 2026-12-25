import { Box3, Group, Vector3 } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Sex } from "../../data/health";
import type { Muscle } from "../../data/muscles";
import { loadFigure } from "../../shared/three/figure/figure";
import { createStage } from "../../shared/three/stage";
import { lightFigure } from "./figureLights";
import { shadeMode, SHADES, type Shade } from "./muscleShades";

const FIELD_OF_VIEW = 28;

/** Muscles that are not listed stay idle. */
export type MuscleShades = Partial<Record<Muscle, Shade>>;

export interface BodyScene {
  paint(shades: MuscleShades): void;
  setView(view: "front" | "back"): void;
  dispose(): void;
}

/**
 * Draws the figure with its muscles painted.
 * Renders only on changes, so it costs no battery while standing still.
 * @throws Error when WebGL or the model is unavailable
 */
export async function createBodyScene(
  host: HTMLElement,
  sex: Sex,
  shades: MuscleShades,
  signal: AbortSignal,
  onLost: () => void,
): Promise<BodyScene> {
  const figure = await loadFigure(sex, signal);
  const palette = SHADES[shadeMode()];
  const assign = (next: MuscleShades) =>
    figure.paint(
      palette.idle,
      Object.fromEntries(Object.entries(next).map(([muscle, shade]) => [muscle, palette[shade]])),
    );
  assign(shades);

  const box = new Box3().setFromObject(figure.mesh);
  const centre = box.getCenter(new Vector3());
  const height = box.getSize(new Vector3()).y;
  const distance = (height / 2 / Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180))) * 1.08;
  let framed = false;
  const stage = createStage(host, {
    fieldOfView: FIELD_OF_VIEW,
    // once: a later resize keeps the angle the figure is turned to
    frame: (camera) => {
      if (!framed) {
        camera.position.set(centre.x, centre.y, centre.z + distance);
        camera.lookAt(centre);
        framed = true;
      }
    },
    onLost,
  });
  // the lights ride on the camera, so the back is lit like the front
  lightFigure(stage.scene, { x: 0, z: 1 });
  const lights = [...stage.scene.children];
  stage.scene.add(figure.mesh);

  const controls = new OrbitControls(stage.camera, stage.canvas);
  controls.enablePan = false;
  controls.enableZoom = false;
  stage.canvas.style.touchAction = "pan-y";
  controls.target.copy(centre);
  const rig = new Group();
  rig.add(...lights);
  stage.scene.add(rig);
  const redraw = () => {
    rig.rotation.y = controls.getAzimuthalAngle();
    stage.render();
  };
  controls.addEventListener("change", redraw);

  return {
    setView(view) {
      framed = true;
      stage.camera.position.set(centre.x, centre.y, centre.z + (view === "front" ? distance : -distance));
      controls.update();
      redraw();
    },
    paint(next) {
      assign(next);
      stage.render();
    },
    dispose() {
      controls.dispose();
      stage.dispose();
    },
  };
}
