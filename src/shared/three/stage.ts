/** The three.js ground every 3D view stands on: draws only on demand and gives everything back. */
import { Material, Mesh, PerspectiveCamera, Scene, Texture, WebGLRenderer } from "three";

export interface Stage {
  scene: Scene;
  camera: PerspectiveCamera;
  canvas: HTMLCanvasElement;
  render(): void;
  /** Draws frame by frame until `ms` have passed, then rests; a new call replaces a running one. */
  animate(ms: number, step: (elapsed: number) => void): void;
  dispose(): void;
}

export interface StageOptions {
  fieldOfView: number;
  /** Places the camera for the current size; a frame is drawn afterwards. */
  frame(camera: PerspectiveCamera): void;
  /** The browser took the WebGL context away, so the view has to fall back. */
  onLost(): void;
}

function free(scene: Scene): void {
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose();
      for (const material of [object.material].flat() as Material[]) {
        Object.values(material).forEach((value) => value instanceof Texture && value.dispose());
        material.dispose();
      }
    }
  });
}

/** @throws Error when WebGL is unavailable */
export function createStage(host: HTMLElement, { fieldOfView, frame, onLost }: StageOptions): Stage {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  // Vertical swipes keep scrolling the page, horizontal ones are left to the view
  canvas.style.touchAction = "pan-y";
  host.appendChild(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(fieldOfView, 1, 0.1, 100);
  const render = () => renderer.render(scene, camera);
  let running = 0;

  // Layout sizes, not the bounding box: a dialog that is still growing into place is scaled
  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = host;
    if (width === 0 || height === 0) {
      return;
    }
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    frame(camera);
    render();
  });
  resize.observe(host);
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    scene,
    camera,
    canvas,
    render,
    animate(ms, step) {
      cancelAnimationFrame(running);
      let start: number | null = null;
      const tick = (now: number) => {
        start ??= now;
        const elapsed = Math.min(now - start, ms);
        step(elapsed);
        render();
        if (elapsed < ms) {
          running = requestAnimationFrame(tick);
        }
      };
      step(0);
      running = requestAnimationFrame(tick);
    },
    dispose() {
      cancelAnimationFrame(running);
      resize.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      free(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
