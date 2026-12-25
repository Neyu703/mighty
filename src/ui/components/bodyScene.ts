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
import type { MuscleUsage } from "../../data/muscles";
import modelUrl from "../../assets/full-body-male-mobile.glb?url";

const COLOURS = {
  light: { idle: 0xc4c4cb, primary: 0xff3b30, secondary: 0xffb340 },
  dark: { idle: 0x55555e, primary: 0xff453a, secondary: 0xffb340 },
};
const FIELD_OF_VIEW = 28;

export interface BodyScene {
  setView(view: "front" | "back"): void;
  dispose(): void;
}

/**
 * Draws the anatomy figure with the muscles of one exercise highlighted.
 * Renders only on changes, so it costs no battery while standing still.
 * @throws Error when WebGL or the model is unavailable
 */
export async function createBodyScene(host: HTMLElement, usage: MuscleUsage, signal: AbortSignal): Promise<BodyScene> {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(modelUrl);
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

  const palette = window.matchMedia("(prefers-color-scheme: dark)").matches ? COLOURS.dark : COLOURS.light;
  const materials = {
    idle: new MeshStandardMaterial({ color: palette.idle, roughness: 0.7 }),
    primary: new MeshStandardMaterial({ color: palette.primary, roughness: 0.6 }),
    secondary: new MeshStandardMaterial({ color: palette.secondary, roughness: 0.6 }),
  };
  const meshes: Mesh[] = [];
  gltf.scene.traverse((object) => {
    if (!(object instanceof Mesh)) {
      return;
    }
    (object.material as Material).dispose();
    const muscle = muscleForModelMuscle(object.userData.group, object.userData.key);
    const role =
      muscle && usage.primary.includes(muscle)
        ? "primary"
        : muscle && usage.secondary.includes(muscle)
          ? "secondary"
          : "idle";
    object.material = materials[role];
    meshes.push(object);
  });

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
    dispose() {
      resize.disconnect();
      controls.dispose();
      meshes.forEach((mesh) => mesh.geometry.dispose());
      Object.values(materials).forEach((material) => material.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
