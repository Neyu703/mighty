/** Zoom for a 3D view inside a page that scrolls: two fingers, a double tap, or Ctrl and the wheel. */
import { Plane, Raycaster, Vector2, Vector3 } from "three";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { prefersStill } from "../ui/leave";
import type { Stage } from "./stage";

const CLOSEST = 6;
const DOUBLE_TAP_ZOOM = 2.5;
const DOUBLE_TAP_MS = 320;
const TAP_PX = 12;
const DOUBLE_TAP_PX = 40;
const GLIDE_MS = 220;

export interface Zoom {
  /** How many times closer than the whole picture. */
  factor(): number;
  /** The camera was placed for a new size: `distance` shows everything, `reach` is half of what is shown. */
  fit(centre: Vector3, distance: number, reach: number): void;
  dispose(): void;
}

export function addZoom({ camera, canvas, animate }: Stage, controls: OrbitControls): Zoom {
  let whole = 1;
  let half = 0;
  const factor = () => whole / camera.position.distanceTo(controls.target);

  controls.enableZoom = true;
  controls.zoomToCursor = true;

  // The closer, the further from the middle one may look; zoomed out everything is back in place
  let gliding = false;
  const leash = () => {
    if (gliding) {
      return;
    }
    controls.maxTargetRadius = half * Math.max(0, 1 - 1 / factor());
  };
  const settle = () => {
    leash();
    controls.update();
  };
  controls.addEventListener("change", leash);
  controls.addEventListener("end", settle);

  // Two fingers belong to the figure, not to the page
  const hold = (event: TouchEvent) => {
    if (event.touches.length > 1 && event.cancelable) {
      event.preventDefault();
    }
  };
  // The wheel keeps scrolling the page; a pinch on a trackpad arrives as a wheel with Ctrl
  const wheel = (event: WheelEvent) => {
    if (!event.ctrlKey) {
      event.stopImmediatePropagation();
    }
  };

  const glide = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    const spot = new Vector2(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    const fromTarget = controls.target.clone();
    const offset = camera.position.clone().sub(fromTarget);
    const closer = factor() < 1.1;
    const target = controls.cursor.clone();
    if (closer) {
      const ray = new Raycaster();
      ray.setFromCamera(spot, camera);
      const facing = new Plane().setFromNormalAndCoplanarPoint(offset.clone().normalize(), fromTarget);
      ray.ray.intersectPlane(facing, target);
      target
        .sub(controls.cursor)
        .clampLength(0, half * (1 - 1 / DOUBLE_TAP_ZOOM))
        .add(controls.cursor);
    }
    const start = offset.length();
    const end = closer ? whole / DOUBLE_TAP_ZOOM : whole;
    const direction = offset.normalize();
    controls.maxTargetRadius = half;
    gliding = true;
    const duration = prefersStill() ? 1 : GLIDE_MS;
    animate(duration, (elapsed) => {
      const share = 1 - (1 - elapsed / duration) ** 3;
      controls.target.lerpVectors(fromTarget, target, share);
      camera.position.copy(controls.target).addScaledVector(direction, start + (end - start) * share);
      if (share === 1) {
        gliding = false;
        leash();
      }
    });
  };

  let down: PointerEvent | null = null;
  let tapped: PointerEvent | null = null;
  const near = (a: PointerEvent, b: PointerEvent, limit: number) =>
    Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) < limit;
  const press = (event: PointerEvent) => {
    down = event.isPrimary ? event : null;
  };
  const release = (event: PointerEvent) => {
    const tap = down?.pointerId === event.pointerId && near(down, event, TAP_PX);
    down = null;
    if (!tap) {
      tapped = null;
    } else if (tapped && event.timeStamp - tapped.timeStamp < DOUBLE_TAP_MS && near(tapped, event, DOUBLE_TAP_PX)) {
      tapped = null;
      glide(event);
    } else {
      tapped = event;
    }
  };

  canvas.addEventListener("touchstart", hold, { passive: false });
  canvas.addEventListener("touchmove", hold, { passive: false });
  canvas.addEventListener("wheel", wheel, { capture: true });
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointerup", release);

  return {
    factor,
    fit(centre, distance, reach) {
      whole = distance;
      half = reach;
      controls.cursor.copy(centre);
      controls.maxDistance = distance;
      controls.minDistance = distance / CLOSEST;
      leash();
    },
    dispose() {
      controls.removeEventListener("change", leash);
      controls.removeEventListener("end", settle);
      canvas.removeEventListener("touchstart", hold);
      canvas.removeEventListener("touchmove", hold);
      canvas.removeEventListener("wheel", wheel, { capture: true });
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointerup", release);
    },
  };
}
