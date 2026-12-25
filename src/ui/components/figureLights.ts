import { DirectionalLight, HemisphereLight, type Scene } from "three";

/** Soft light from all around, a key light from the viewer's side and a cool rim from behind. */
export function lightFigure(scene: Scene, towards: { x: number; z: number }): void {
  const length = Math.hypot(towards.x, towards.z);
  const x = towards.x / length;
  const z = towards.z / length;
  const key = new DirectionalLight(0xfff2e6, 2);
  key.position.set(x * 2.2 + z * 1.6, 4, z * 2.2 - x * 1.6);
  const rim = new DirectionalLight(0xe4ecff, 1.2);
  rim.position.set(-x * 3 - z * 2, 2.5, -z * 3 + x * 2);
  scene.add(new HemisphereLight(0xffffff, 0x8c8994, 1.7), key, rim);
}
