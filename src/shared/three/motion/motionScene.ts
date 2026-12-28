/*
 * Adapted from the web player of TalktoFit 3D Exercises, commit bb23e63 (MIT, Copyright (c) 2026 Mustafa Cihat Aykaş).
 * https://github.com/cihataykas/talktofit-3d-exercises, licence text in public/motion-1/LICENSE.txt
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Texture,
  Vector3,
  type Object3D,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Sex } from "../../../data/health";
import { prefersStill } from "../../ui/leave";
import { createStage } from "../stage";
import { addZoom } from "../zoom";
import { loadClip, loadEquipment, loadRig, loadSkin, type Asset, type ClipHeader } from "./asset";
import { paintMuscles } from "./paint";
import { Skin } from "./skin";

const FIELD_OF_VIEW = 6;
const STEEL = [0xd4dcde, 0xbac1c2];
/** A tab that was in the background must not jump ahead when it comes back. */
const LONGEST_STEP = 1 / 12;
const LIGHTS: { strength: number; at: [number, number, number] }[] = [
  { strength: 2.1, at: [-2.5, 5, 3.5] },
  { strength: 0.9, at: [2, 2, -3] },
  { strength: 0.5, at: [1, 0, 2] },
];
/** How much of the muscle colour covers the skin at full strength. */
const COVER = 0.8;

export interface MotionOptions {
  clip: string;
  sex: Sex;
  /** Strength of each muscle of the clip, from 0 to 1. */
  shares: number[];
  tint: string;
  signal: AbortSignal;
  /** Told while playing, as a share of the whole movement from 0 to 1. */
  onProgress(progress: number): void;
  onLost(): void;
}

export interface MotionScene {
  play(speed: number): void;
  pause(): void;
  seek(progress: number): void;
  dispose(): void;
}

function equipmentMesh(asset: Asset): Mesh {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(asset.floats("positions"), 3));
  geometry.setAttribute("normal", new BufferAttribute(asset.floats("normals"), 3));
  geometry.setIndex(new BufferAttribute(asset.array("indices", Uint16Array), 1));
  let start = 0;
  const materials = asset.header.colors.map((color, index) => {
    const count = asset.header.counts[index]!;
    geometry.addGroup(start, count, index);
    start += count;
    return new MeshStandardMaterial({ color, roughness: 0.6, side: DoubleSide });
  });
  return new Mesh(geometry, materials);
}

/** Simple benches, bands and handles are made of cylinders, boxes and balls. */
function partMesh([shape, width, depth, color]: number[]): Mesh {
  const geometry =
    shape === 0
      ? new CylinderGeometry(0.5, 0.5, 1, 24)
      : shape === 1
        ? new BoxGeometry()
        : new SphereGeometry(0.5, 24, 16);
  const roughness = STEEL.includes(color!) ? 0.35 : 0.72;
  const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: color!, roughness }));
  mesh.scale.set(width!, 1, depth!);
  return mesh;
}

const UP = new Vector3(0, 1, 0);
const head = new Vector3();
const tail = new Vector3();

/** Puts a part between two points, given as six numbers. */
function stretch(mesh: Mesh, ends: ArrayLike<number>, at: number): void {
  tail.set(ends[at]!, ends[at + 1]!, ends[at + 2]!);
  head.set(ends[at + 3]!, ends[at + 4]!, ends[at + 5]!);
  const length = tail.distanceTo(head);
  mesh.visible = length > 0.0001;
  if (mesh.visible) {
    mesh.position.lerpVectors(tail, head, 0.5);
    mesh.scale.y = length;
    mesh.quaternion.setFromUnitVectors(UP, head.sub(tail).divideScalar(length));
  }
}

/** Position and turn, given as seven numbers. */
function place(object: Object3D, at: ArrayLike<number>, i: number): void {
  object.position.set(at[i]!, at[i + 1]!, at[i + 2]!);
  object.quaternion.set(at[i + 3]!, at[i + 4]!, at[i + 5]!, at[i + 6]!).normalize();
}

/** The surface of a pool: see-through, so the body stays visible above and below it. */
function waterMesh(height: number): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(1.6, 3.3),
    new MeshStandardMaterial({
      color: 0x4aa3d8,
      roughness: 0.15,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: DoubleSide,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = height;
  mesh.renderOrder = 5;
  return mesh;
}

/** Soft shadows on an invisible floor. */
function shadowMesh(spots: NonNullable<ClipHeader["shadows"]>): Mesh {
  const size = 512;
  const metres = 2.5;
  const scale = size / metres;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  for (const [x, z, radius, opacity] of spots) {
    const [cx, cy] = [(x + metres / 2) * scale, (z + metres / 2) * scale];
    const fade = context.createRadialGradient(cx, cy, 0, cx, cy, radius * scale);
    fade.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
    fade.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = fade;
    context.fillRect(0, 0, size, size);
  }
  const mesh = new Mesh(
    new PlaneGeometry(metres, metres),
    new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/** Skin whose vertices carry how much of the muscle colour they take. */
function skinMaterial(image: ImageBitmap, tint: string): MeshStandardMaterial {
  const map = new Texture(image);
  map.colorSpace = SRGBColorSpace;
  // The rigs count v from the top of the picture
  map.flipY = false;
  map.anisotropy = 4;
  map.needsUpdate = true;
  const material = new MeshStandardMaterial({ map, color: 0xcad5e1, roughness: 0.6, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.muscleTint = { value: new Color(tint) };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float paint;\nvarying float vPaint;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPaint = paint;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vPaint;\nuniform vec3 muscleTint;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, muscleTint, ${COVER} * smoothstep(0.0, 1.0, clamp(vPaint, 0.0, 1.0)));`,
      );
  };
  return material;
}

/** Everything of one exercise in a group, and a function that moves it to a frame. */
async function buildMotion({ clip: name, sex, shares, tint, signal }: MotionOptions) {
  const clip = await loadClip(name, sex, signal);
  const { rig, prop, stationary, pieces = [], rigid = [], parts = [], water, shadows } = clip.header;
  const equipment = (names: string[]) => Promise.all(names.map((item) => loadEquipment(item, signal)));
  const [bones, image, held, standing, machines, moving] = await Promise.all([
    loadRig(rig, signal),
    loadSkin(sex, signal),
    equipment(prop ? [prop] : []),
    equipment(stationary ? [stationary] : []),
    equipment(pieces.map(([piece]) => piece)),
    equipment(rigid),
  ]);
  const skin = new Skin(clip, bones);
  const group = new Group();

  const count = skin.weld.length;
  const body = new BufferGeometry();
  const position = new BufferAttribute(new Float32Array(count * 3), 3);
  const normal = new BufferAttribute(new Float32Array(count * 3), 3);
  const paint = paintMuscles(
    skin,
    shares.map((share) => COVER * share),
  );
  body.setAttribute("position", position);
  body.setAttribute("normal", normal);
  body.setAttribute(
    "paint",
    new BufferAttribute(
      Float32Array.from(skin.weld, (vertex) => paint[vertex]!),
      1,
    ),
  );
  body.setAttribute("uv", new BufferAttribute(bones.array("uv", Uint16Array), 2, true));
  body.setIndex(new BufferAttribute(skin.indices, 1));
  const figure = new Mesh(body, skinMaterial(image, tint));
  figure.frustumCulled = false;
  [figure, ...standing.map(equipmentMesh)].forEach((mesh) => group.add(mesh));

  machines.forEach((asset, index) => {
    const mesh = equipmentMesh(asset);
    place(mesh, pieces[index]!.slice(1) as number[], 0);
    group.add(mesh);
  });
  // One bar follows its own path, dumbbells follow the hands
  const props = held.flatMap((asset) => {
    const mesh = equipmentMesh(asset);
    const joints = skin.propJoints.length > 0 ? skin.propJoints : [null];
    return joints.map((joint, index) => ({ joint, object: index === 0 ? mesh : mesh.clone() }));
  });
  const turning = moving.map(equipmentMesh);
  const stretched: Mesh[] = [];
  for (const part of parts) {
    const mesh = partMesh(part);
    group.add(mesh);
    // Four numbers describe a part whose ends move with the clip; the others bring their ends along
    if (part.length === 4) {
      stretched.push(mesh);
    } else {
      stretch(mesh, part, 4);
    }
  }
  [...props.map(({ object }) => object), ...turning].forEach((mesh) => group.add(mesh));
  if (water) {
    group.add(waterMesh(water));
  } else if (shadows) {
    group.add(shadowMesh(shadows));
  }

  const pose = (frame: number) => {
    skin.pose(frame);
    skin.weld.forEach((vertex, index) => {
      for (let axis = 0; axis < 3; axis++) {
        position.array[3 * index + axis] = skin.points[3 * vertex + axis]!;
        normal.array[3 * index + axis] = skin.normals[3 * vertex + axis]!;
      }
    });
    position.needsUpdate = true;
    normal.needsUpdate = true;
    for (const { joint, object } of props) {
      if (joint === null) {
        object.position.copy(skin.bar);
      } else {
        skin.hold(joint, object.position, object.quaternion);
      }
    }
    stretched.forEach((mesh, index) => stretch(mesh, skin.ends, 6 * index));
    turning.forEach((mesh, index) => place(mesh, skin.places, 7 * index));
  };
  return { group, pose, frames: skin.frames, fps: clip.header.fps, framing: clip.header.camera, image };
}

/**
 * Plays the movement of one exercise and turns slowly until it is touched; two fingers or a double tap zoom. Draws only while it plays,
 * is turned or was changed.
 * @throws Error when WebGL or the files are unavailable
 */
export async function createMotionScene(host: HTMLElement, options: MotionOptions): Promise<MotionScene> {
  const { group, pose, frames, fps, framing, image } = await buildMotion(options);
  options.signal.throwIfAborted();

  const centre = new Vector3(...framing.center);
  const from = new Vector3(...framing.from).normalize();
  let placed = false;
  const stage = createStage(host, {
    fieldOfView: FIELD_OF_VIEW,
    frame: (camera) => {
      const height = Math.max(framing.height, framing.width / camera.aspect);
      const distance = height / (2 * Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)));
      // A later resize keeps the angle and the zoom
      const closer = placed ? zoom.factor() : 1;
      const direction = placed ? camera.position.clone().sub(controls.target).normalize() : from;
      camera.position.copy(controls.target).addScaledVector(direction, distance / closer);
      camera.lookAt(controls.target);
      zoom.fit(centre, distance, height / 2);
      placed = true;
    },
    onLost: options.onLost,
  });
  stage.scene.add(group);
  stage.scene.add(new HemisphereLight(0xffffff, 0xb9c3cf, 1.5));
  for (const { strength, at } of LIGHTS) {
    const light = new DirectionalLight(0xffffff, strength);
    light.position.set(...at);
    stage.scene.add(light);
  }

  const controls = new OrbitControls(stage.camera, stage.canvas);
  controls.enablePan = false;
  controls.autoRotateSpeed = 1;
  controls.autoRotate = !prefersStill();
  stage.canvas.style.touchAction = "pan-y";
  controls.target.copy(centre);
  const zoom = addZoom(stage, controls);

  let clock = 0;
  let speed = 0;
  let last = 0;
  let next = 0;
  let visible = true;

  const show = () => {
    pose(Math.floor(clock));
    stage.render();
  };
  const tick = (now: number) => {
    const passed = last === 0 ? 0 : Math.min(LONGEST_STEP, (now - last) / 1000);
    last = now;
    clock = (clock + passed * fps * speed) % frames;
    controls.update(passed);
    show();
    options.onProgress(clock / frames);
    next = requestAnimationFrame(tick);
  };
  const rest = () => {
    cancelAnimationFrame(next);
    next = 0;
    last = 0;
  };
  const wake = () => {
    if (speed > 0 && visible) {
      next ||= requestAnimationFrame(tick);
    } else {
      rest();
    }
  };
  controls.addEventListener("start", () => {
    controls.autoRotate = false;
  });
  controls.addEventListener("change", () => {
    if (next === 0) {
      stage.render();
    }
  });
  // Scrolled out of sight it must not cost battery
  const sight = new IntersectionObserver((entries) => {
    visible = entries.at(-1)!.isIntersecting;
    wake();
  });
  sight.observe(host);
  show();

  return {
    play(factor) {
      speed = factor;
      wake();
    },
    pause() {
      speed = 0;
      wake();
    },
    seek(progress) {
      clock = Math.min(progress * frames, frames - 1);
      show();
    },
    dispose() {
      rest();
      sight.disconnect();
      zoom.dispose();
      controls.dispose();
      stage.dispose();
      image.close();
    },
  };
}
