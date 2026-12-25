/** Rack, bar and cable machine of the animated exercises, as in tools/figure/render5.html. */
import {
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Frame, MotionName } from "./figure";

export interface Gear {
  group: Group;
  /** Moves the parts that travel with the lifter to where they are at this moment. */
  update(bar: Vector3): void;
}

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);

function toolbox(group: Group) {
  const paint = (color: string, roughness: number, metalness: number) =>
    new MeshStandardMaterial({ color, roughness, metalness });
  const mat = {
    frame: paint("#aeb3bb", 0.38, 0.55),
    chrome: paint("#dfe3e8", 0.22, 0.75),
    rubber: paint("#1d1f24", 0.75, 0.05),
    pad: paint("#23252b", 0.55, 0.05),
    plate: paint("#3b3f47", 0.5, 0.35),
    cable: paint("#2a2c31", 0.5, 0.4),
  };
  const put = (mesh: Mesh, to = group) => {
    to.add(mesh);
    return mesh;
  };
  const rod = (a: Vector3, b: Vector3, radius: number, material: Material = mat.frame, to = group) => {
    const d = b.clone().sub(a);
    const mesh = new Mesh(new CylinderGeometry(radius, radius, d.length(), 24), material);
    mesh.position.copy(a).addScaledVector(d, 0.5);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return put(mesh, to);
  };
  const ball = (at: Vector3, radius: number, material: Material, to = group) => {
    const mesh = new Mesh(new SphereGeometry(radius, 20, 14), material);
    mesh.position.copy(at);
    put(mesh, to);
  };
  const tube = (points: Vector3[], radius: number, material: Material, to = group) => {
    const curve = new CatmullRomCurve3(points, false, "catmullrom", 0.15);
    put(new Mesh(new TubeGeometry(curve, 64, radius, 14), material), to);
    for (const end of [points[0], points[points.length - 1]]) {
      ball(end!, radius, material, to);
    }
  };
  const box = (
    at: Vector3,
    w: number,
    h: number,
    d: number,
    material: Material = mat.pad,
    radius = 0.02,
    to = group,
  ) => {
    const corner = Math.min(radius, h / 2.1, w / 2.1, d / 2.1);
    const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 3, corner), material);
    mesh.position.copy(at);
    put(mesh, to);
  };
  const pulley = (at: Vector3, radius = 0.075) => {
    const wheel = new Mesh(new TorusGeometry(radius, 0.014, 12, 32), mat.rubber);
    wheel.position.copy(at);
    wheel.rotation.y = Math.PI / 2;
    put(wheel);
    rod(at.clone().add(V(-0.028, 0, 0)), at.clone().add(V(0.028, 0, 0)), radius * 0.72, mat.chrome);
    rod(at.clone().add(V(-0.045, 0, 0)), at.clone().add(V(0.045, 0, 0)), 0.012, mat.plate);
  };
  return { mat, rod, ball, tube, box, pulley };
}

/** A loaded barbell around its own origin, the bar along x. */
function barbell(): Group {
  const bar = new Group();
  const { mat, rod } = toolbox(bar);
  const at = (x: number) => V(x, 0, 0);
  rod(at(-0.66), at(0.66), 0.0145, mat.chrome);
  for (const side of [-1, 1]) {
    rod(at(side * 0.66), at(side * 0.69), 0.033, mat.chrome);
    rod(at(side * 0.69), at(side * 0.98), 0.025, mat.chrome);
    for (const x of [0.73, 0.785]) {
      const r = 0.225;
      const w = 0.025;
      const profile = [
        [0.028, -w],
        [r - 0.012, -w],
        [r, -w + 0.012],
        [r, w - 0.012],
        [r - 0.012, w],
        [r - 0.03, w],
        [r - 0.045, w - 0.012],
        [0.06, w - 0.012],
        [0.05, w],
        [0.028, w],
      ].map(([px, py]) => new Vector2(px, py));
      const plate = new Mesh(new LatheGeometry(profile, 40), mat.rubber);
      plate.position.copy(at(side * x));
      plate.rotation.z = (-side * Math.PI) / 2;
      bar.add(plate);
      rod(at(side * (x + 0.005)), at(side * (x + 0.029)), 0.05, mat.chrome);
    }
    rod(at(side * 0.82), at(side * 0.855), 0.034, mat.plate);
  }
  return bar;
}

function rack(): Gear {
  const group = new Group();
  const { mat, rod, box } = toolbox(group);
  for (const side of [-1, 1]) {
    box(V(side * 0.58, 0.9, -0.34), 0.07, 1.8, 0.09, mat.frame, 0.014);
    box(V(side * 0.58, 0.025, -0.18), 0.09, 0.05, 0.72, mat.frame, 0.014);
    box(V(side * 0.58, 1.3, -0.27), 0.06, 0.03, 0.1, mat.chrome, 0.008);
    box(V(side * 0.58, 1.335, -0.22), 0.06, 0.07, 0.02, mat.chrome, 0.008);
  }
  rod(V(-0.58, 0.12, -0.34), V(0.58, 0.12, -0.34), 0.024);
  const bar = barbell();
  group.add(bar);
  return { group, update: (at) => bar.position.copy(at) };
}

/** @param start the first frame: the machine is built around the bar and the seated legs of it */
function pulldown(start: Frame): Gear {
  const group = new Group();
  const { mat, rod, ball, tube, box, pulley } = toolbox(group);
  const z = start.bar[2]!;
  const top = 2.26;

  // the bar with its handles, around its own origin
  const bar = new Group();
  const y = -0.09;
  tube(
    [V(-0.64, y, 0), V(-0.5, -0.012, 0), V(-0.2, 0, 0), V(0.2, 0, 0), V(0.5, -0.012, 0), V(0.64, y, 0)],
    0.0155,
    mat.chrome,
    bar,
  );
  for (const side of [-1, 1]) {
    tube([V(side * 0.55, -0.042, 0), V(side * 0.64, y, 0)], 0.022, mat.rubber, bar);
  }
  box(V(0, 0.022, 0), 0.05, 0.045, 0.035, mat.plate, 0.01, bar);
  ball(V(0, 0.06, 0), 0.018, mat.chrome, bar);
  group.add(bar);

  // a unit cable that is stretched between the bar and the pulley above
  const cable = new Mesh(new CylinderGeometry(0.0045, 0.0045, 1, 8), mat.cable);
  group.add(cable);

  pulley(V(0, top - 0.005, z + 0.075));
  rod(V(0, 2.33, 0.2), V(0, 2.33, 0.86), 0.028);
  pulley(V(0, 2.33, 0.8));
  rod(V(0, top, z + 0.14), V(0, 2.33, z + 0.12), 0.018);
  rod(V(0, top - 0.005, z + 0.14), V(0, 2.405, 0.8), 0.0045, mat.cable);
  rod(V(0, 2.33, 0.875), V(0, 1.14, 0.875), 0.0045, mat.cable);
  for (const side of [-1, 1]) {
    box(V(side * 0.24, 1.17, 0.875), 0.06, 2.34, 0.08, mat.frame, 0.015);
    box(V(side * 0.24, 0.02, 0.72), 0.08, 0.04, 0.62, mat.frame, 0.012);
    rod(V(side * 0.095, 0.3, 0.875), V(side * 0.095, 1.55, 0.875), 0.011, mat.chrome);
  }
  box(V(0, 2.35, 0.875), 0.58, 0.07, 0.1, mat.frame);
  box(V(0, 0.1, 0.875), 0.56, 0.06, 0.1, mat.frame);
  for (let i = 0; i < 12; i++) {
    box(V(0, 0.33 + i * 0.062, 0.875), 0.34, 0.052, 0.11, i > 7 ? mat.plate : mat.rubber, 0.012);
  }
  box(V(0, 1.09, 0.875), 0.1, 0.09, 0.06, mat.chrome, 0.012);
  box(V(0, 0.455, -0.06), 0.34, 0.09, 0.44, mat.pad, 0.035);
  rod(V(0, 0.41, -0.06), V(0, 0.04, -0.06), 0.038);
  box(V(0, 0.025, -0.06), 0.5, 0.045, 0.08, mat.frame, 0.012);
  rod(V(0, 0.06, -0.06), V(0, 0.06, 0.87), 0.033);
  const thigh = (start.hip[1]! + start.knee[1]!) / 2 + 0.14;
  for (const side of [-1, 1]) {
    rod(V(side * 0.03, thigh, 0.25), V(side * 0.27, thigh, 0.25), 0.062, mat.pad);
  }
  rod(V(-0.29, thigh, 0.25), V(0.29, thigh, 0.25), 0.014, mat.chrome);
  rod(V(0, thigh, 0.25), V(0, thigh + 0.02, 0.46), 0.02);
  rod(V(0, thigh + 0.02, 0.46), V(0, 0.06, 0.52), 0.032);

  const end = V(0, top - 0.07, z);
  const hook = V(0, 0, 0);
  const along = V(0, 0, 0);
  return {
    group,
    update(at) {
      bar.position.copy(at);
      hook.copy(at).setY(at.y + 0.06);
      along.subVectors(end, hook);
      cable.position.copy(hook).addScaledVector(along, 0.5);
      cable.scale.y = along.length();
      cable.quaternion.setFromUnitVectors(V(0, 1, 0), along.normalize());
    },
  };
}

export const createGear = (name: MotionName, start: Frame): Gear => (name === "squat" ? rack() : pulldown(start));
