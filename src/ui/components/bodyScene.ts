import {
  Box3,
  DirectionalLight,
  HemisphereLight,
  Material,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { muscleForModelMuscle } from "../../core/anatomy";
import type { Muscle } from "../../data/muscles";
import { shadeMode, SHADES, type Shade } from "./muscleShades";
import femaleUrl from "../../assets/full-body-female-mobile.glb?url";
import maleUrl from "../../assets/full-body-male-mobile.glb?url";
import type { Sex } from "../../data/health";

const MODELS: Record<Sex, string> = { male: maleUrl, female: femaleUrl };
const FIELD_OF_VIEW = 28;

/** Muscles that are not listed stay idle. */
export type MuscleShades = Partial<Record<Muscle, Shade>>;

export interface BodyScene {
  paint(shades: MuscleShades): void;
  setView(view: "front" | "back"): void;
  dispose(): void;
}

/**
 * Draws the anatomy figure with its muscles painted.
 * Renders only on changes, so it costs no battery while standing still.
 * @throws Error when WebGL or the model is unavailable
 */
export async function createBodyScene(
  host: HTMLElement,
  sex: Sex,
  shades: MuscleShades,
  signal: AbortSignal,
): Promise<BodyScene> {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODELS[sex]);
  signal.throwIfAborted();
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  scene.add(new HemisphereLight(0xffffff, 0x555555, 1.6));
  const keyLight = new DirectionalLight(0xffffff, 1.8);
  keyLight.position.set(2, 3, 4);
  const backLight = new DirectionalLight(0xffffff, 1.4);
  backLight.position.set(-2, 2, -4);
  scene.add(keyLight, backLight, gltf.scene);

  const palette = SHADES[shadeMode()];
  const materials = Object.fromEntries(
    (Object.keys(palette) as Shade[]).map((shade) => [
      shade,
      new MeshStandardMaterial({ color: palette[shade], roughness: shade === "idle" ? 0.7 : 0.6 }),
    ]),
  ) as Record<Shade, MeshStandardMaterial>;
  const meshes: { mesh: Mesh; muscle: Muscle | null }[] = [];
  gltf.scene.traverse((object) => {
    if (object instanceof Mesh) {
      (object.material as Material).dispose();
      // The female model lays breast tissue over the chest muscles; it takes their colour so they stay readable
      const muscle = object.name.startsWith("breast_tissue")
        ? "chest"
        : muscleForModelMuscle(object.userData.group, object.userData.key);
      meshes.push({ mesh: object, muscle });
    }
  });
  const assign = (next: MuscleShades) =>
    meshes.forEach(({ mesh, muscle }) => {
      mesh.material = materials[(muscle && next[muscle]) || "idle"];
    });
  assign(shades);

  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 20);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  // Vertical swipes keep scrolling the page, horizontal swipes turn the figure
  renderer.domElement.style.touchAction = "pan-y";

  const box = new Box3().setFromObject(gltf.scene);
  const size = box.getSize(new Vector3());
  controls.target.copy(box.getCenter(new Vector3()));
  const distance = (size.y / 2 / Math.tan((FIELD_OF_VIEW / 2) * (Math.PI / 180))) * 1.08;

  const render = () => renderer.render(scene, camera);
  const setView = (view: "front" | "back") => {
    camera.position.set(
      controls.target.x,
      controls.target.y,
      controls.target.z + (view === "front" ? distance : -distance),
    );
    controls.update();
    render();
  };
  const resize = new ResizeObserver(() => {
    const { width, height } = host.getBoundingClientRect();
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    render();
  });
  resize.observe(host);
  controls.addEventListener("change", render);
  setView("front");

  return {
    setView,
    paint(next) {
      assign(next);
      render();
    },
    dispose() {
      resize.disconnect();
      controls.dispose();
      meshes.forEach(({ mesh }) => mesh.geometry.dispose());
      Object.values(materials).forEach((material) => material.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
