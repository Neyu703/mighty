/** The 3D figure: MakeHuman body with the muscles of the Z-Anatomy atlas, painted in one shader. */
import { BufferAttribute, BufferGeometry, Color, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import femaleModel from "../../../assets/figure-female.glb?url";
import femaleData from "../../../assets/figure-female.json?url";
import maleModel from "../../../assets/figure-male.glb?url";
import maleData from "../../../assets/figure-male.json?url";
import type { Sex } from "../../../data/health";
import { MUSCLES, type Muscle } from "../../../data/muscles";
import type { Pose, Rig } from "./deform";

const FILES: Record<Sex, { model: string; data: string }> = {
  male: { model: maleModel, data: maleData },
  female: { model: femaleModel, data: femaleData },
};

export interface Frame extends Pose {
  bar: number[];
  hip: number[];
  knee: number[];
}

export type MotionName = "squat" | "latpulldown";

interface FigureData {
  sex: Sex;
  /** Height of the chest, where the sports top sits. */
  chest: number;
  bones: [string, number, number, number, number][];
  motions: Record<MotionName, Frame[]>;
}

export interface Figure {
  mesh: Mesh<BufferGeometry, MeshStandardMaterial>;
  rig: Rig;
  motions: Record<MotionName, Frame[]>;
  /** Colours per muscle; muscles that are not listed keep the skin colour. */
  paint(skin: string, colours: Partial<Record<Muscle, string>>): void;
}

/** Plain floats of a possibly quantised attribute. */
function floats(attribute: BufferAttribute): Float32Array {
  const out = new Float32Array(attribute.count * attribute.itemSize);
  for (let i = 0; i < attribute.count; i++) {
    for (let c = 0; c < attribute.itemSize; c++) {
      out[i * attribute.itemSize + c] = attribute.getComponent(i, c);
    }
  }
  return out;
}

/** Signed distances to the edges of hair, shorts, shoes, eyes and top: positive means inside. */
function clothing(geometry: BufferGeometry, detail: Float32Array, rest: Float32Array, data: FigureData): void {
  const count = rest.length / 3;
  const head = new Map(data.bones.map(([name, , x, y, z]) => [name, new Vector3(x, y, z)]));
  const hipY = head.get("upperleg01.L")!.y;
  const kneeY = head.get("lowerleg01.L")!.y;
  const crown = head.get("head")!;
  const neckY = head.get("neck01")!.y;
  let top = 0;
  for (let i = 1; i < rest.length; i += 3) {
    top = Math.max(top, rest[i]!);
  }
  const female = data.sex === "female";
  const cloth = new Float32Array(count * 4);
  const face = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const x = Math.abs(rest[i * 3]!);
    const y = rest[i * 3 + 1]!;
    const z = rest[i * 3 + 2]! - crown.z;
    const part = Math.round(detail[i * 4 + 1]! * 255);
    const front = MathUtils.clamp((z - 0.02) / 0.07, 0, 1);
    const back = MathUtils.clamp(-z / 0.07, 0, 1);
    const hairline = top - 0.08 + front * 0.038 - back * 0.07 + MathUtils.clamp((x - 0.05) / 0.03, 0, 1) * 0.018;
    const shorts = Math.min(y - (hipY - (hipY - kneeY) * 0.34), hipY + 0.095 - y, 0.24 - x);
    const band = Math.min(y - (data.chest - 0.085), neckY - 0.085 - y, 0.15 - x);
    const hair = part === 3 ? 0.05 : part === 0 ? y - hairline + (female ? 0.012 : 0) : -0.05;
    cloth.set([shorts, hair, female && part === 0 ? band : -0.05, part === 1 ? 0.05 : -0.05], i * 4);
    face.set([part === 1 ? 0.027 - y : -0.05, part === 2 ? 0.05 : -0.05, detail[i * 4 + 2]! * 0.02, 0], i * 4);
  }
  geometry.setAttribute("cloth", new BufferAttribute(cloth, 4));
  geometry.setAttribute("face", new BufferAttribute(face, 4));
}

function material(): {
  material: MeshStandardMaterial;
  uniforms: Record<"uSkin" | "uColour" | "uOn", { value: unknown }>;
} {
  const uniforms = {
    uSkin: { value: new Color() },
    uColour: { value: MUSCLES.map(() => new Color()) },
    uOn: { value: MUSCLES.map(() => 0) },
  };
  const result = new MeshStandardMaterial({ roughness: 0.55, metalness: 0.02 });
  const muscle = (slot: number) => `
    d = (vSdf${slot >> 2}[${slot % 4}] - 0.5) * 0.02;
    line = min(line, abs(d));
    w = uOn[${slot}] * edge(d);
    c = mix(c, uColour[${slot}], w);
    lit = mix(lit, uColour[${slot}], w);
    cover = max(cover, w);`;
  result.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      `attribute vec4 _sdf0, _sdf1, _sdf2, _sdf3, _detail, cloth, face;
      varying vec4 vSdf0, vSdf1, vSdf2, vSdf3, vCloth, vFace;
      varying float vGroove;\n` +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vSdf0 = _sdf0; vSdf1 = _sdf1; vSdf2 = _sdf2; vSdf3 = _sdf3; vCloth = cloth; vFace = face;
        vGroove = _detail.x * 0.05;`,
      );
    shader.fragmentShader =
      `uniform vec3 uSkin, uColour[${MUSCLES.length}];
      uniform float uOn[${MUSCLES.length}];
      varying vec4 vSdf0, vSdf1, vSdf2, vSdf3, vCloth, vFace;
      varying float vGroove;
      float edge(float d) { float w = max(fwidth(d), 0.0012); return smoothstep(-w, w, d); }\n` +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `vec3 c = uSkin;
        vec3 lit = uSkin;
        float d, w, cover = 0.0, line = vGroove + 0.001;
        ${MUSCLES.map((_, slot) => muscle(slot)).join("")}
        c *= 1.0 - 0.17 * (1.0 - smoothstep(0.0, 0.0095, line));
        vec3 shorts = vec3(0.019, 0.023, 0.033);
        c = mix(c, mix(shorts, lit, 0.55 * cover), edge(vCloth.x));
        c = mix(c, mix(shorts, lit, 0.6 * cover), edge(vCloth.z));
        c = mix(c, vec3(0.045, 0.032, 0.026), edge(vCloth.y));
        c = mix(c, vec3(0.022, 0.024, 0.03), edge(vCloth.w));
        c = mix(c, vec3(0.75, 0.73, 0.70), edge(vFace.x));
        c = mix(c, vec3(0.78, 0.76, 0.74), edge(vFace.y));
        c = mix(c, vec3(0.07, 0.045, 0.03), edge(vFace.y) * (1.0 - smoothstep(0.0062, 0.0070, vFace.z)));
        diffuseColor.rgb = c;`,
      );
  };
  return { material: result, uniforms };
}

/** @throws Error when the files cannot be loaded */
export async function loadFigure(sex: Sex, signal: AbortSignal): Promise<Figure> {
  const [gltf, data] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(FILES[sex].model),
    fetch(FILES[sex].data, { signal }).then((response) => response.json() as Promise<FigureData>),
  ]);
  signal.throwIfAborted();
  gltf.scene.updateMatrixWorld(true);
  const source = gltf.scene.getObjectByProperty("isMesh", true) as Mesh<BufferGeometry>;
  const geometry = source.geometry;
  const read = (name: string) => floats(geometry.getAttribute(name) as BufferAttribute);

  // The positions are stored quantised, with the scale on the node
  const position = new BufferAttribute(read("position"), 3);
  position.applyMatrix4(source.matrixWorld);
  geometry.setAttribute("position", position);
  geometry.computeVertexNormals();
  // the loader's bounds are those of the quantised numbers
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  const rest = (position.array as Float32Array).slice();
  const detail = read("_detail");
  clothing(geometry, detail, rest, data);
  (source.material as MeshStandardMaterial).dispose();

  const painted = material();
  const mesh = new Mesh(geometry, painted.material);
  mesh.frustumCulled = false;
  return {
    mesh,
    motions: data.motions,
    rig: {
      bones: data.bones.map(([name, , x, y, z]) => ({ name, head: new Vector3(x, y, z) })),
      rest,
      joints: read("skinIndex"),
      weights: read("skinWeight"),
      part: Uint8Array.from({ length: rest.length / 3 }, (_, i) => Math.round(detail[i * 4 + 1]! * 255)),
      indices: geometry.index!.array,
    },
    paint(skin, colours) {
      (painted.uniforms.uSkin!.value as Color).set(skin);
      MUSCLES.forEach((muscle, slot) => {
        const colour = colours[muscle];
        (painted.uniforms.uOn!.value as number[])[slot] = colour ? 1 : 0;
        (painted.uniforms.uColour!.value as Color[])[slot]!.set(colour ?? skin);
      });
    },
  };
}
