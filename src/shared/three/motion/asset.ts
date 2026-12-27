/*
 * Adapted from the web player of TalktoFit 3D Exercises, commit bb23e63 (MIT, Copyright (c) 2026 Mustafa Cihat Aykaş).
 * https://github.com/cihataykas/talktofit-3d-exercises, licence text in public/motion-1/LICENSE.txt
 */
import type { Sex } from "../../../data/health";

export type Vec3 = [number, number, number];

export interface Framing {
  center: Vec3;
  from: Vec3;
  height: number;
  width: number;
}

export interface Header {
  /** Offset and size in bytes of every section. */
  layout: Record<string, [offset: number, bytes: number]>;
  counts: number[];
  colors: number[];
}

export interface ClipHeader extends Header {
  rig: string;
  fps: number;
  paths: Record<string, string>;
  offsets?: string[];
  timings?: Record<string, string>;
  overheadSwitch?: string;
  /** What the hands hold. */
  prop?: string;
  propJoints?: string[];
  /** Equipment that stands still. */
  stationary?: string;
  /** Machines that stand still: name, position, and turn as a quaternion. */
  pieces?: [string, number, number, number, number, number, number, number][];
  /** Machine parts that move as they are; their places are in the section `<path>Rigid`. */
  rigid?: string[];
  parts?: number[][];
  /** Height of a water surface. */
  water?: number;
  shadows?: [x: number, z: number, radius: number, opacity: number][];
  camera: Framing;
}

export interface RigHeader extends Header {
  joints: string[];
}

type Numbers = Float32Array | Uint16Array | Uint8Array;
interface Maker<T extends Numbers> {
  new (buffer: ArrayBuffer, offset: number, length: number): T;
  BYTES_PER_ELEMENT: number;
}

export interface Asset<H extends Header = Header> {
  header: H;
  has(key: string): boolean;
  /** @throws Error when the section is missing or damaged */
  array<T extends Numbers>(key: string, Type: Maker<T>): T;
  floats(key: string): Float32Array;
}

const MAGIC = 0x54544631;

/**
 * Reads one file: "TTF1", the offset of the payload, a JSON header, the payload.
 * @throws Error when it is something else
 */
export function readAsset<H extends Header>(bytes: ArrayBuffer): Asset<H> {
  const view = new DataView(bytes);
  if (bytes.byteLength < 16 || view.getUint32(0) !== MAGIC) {
    throw new Error("Not an animation file");
  }
  const start = view.getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 8, start - 8))) as H;
  const array = <T extends Numbers>(key: string, Type: Maker<T>): T => {
    const span = header.layout[key];
    if (!span) {
      throw new Error(`Missing section "${key}"`);
    }
    return new Type(bytes, start + span[0], span[1] / Type.BYTES_PER_ELEMENT);
  };
  return { header, has: (key) => key in header.layout, array, floats: (key) => array(key, Float32Array) };
}

/** The version is also the name of the cache that keeps the files on the device, see `src/platform/sw.js`. */
const FOLDER = "motion-1";

const urlOf = (path: string) => new URL(`${FOLDER}/${path}`, document.baseURI).href;

async function get(path: string, signal: AbortSignal): Promise<Response> {
  const response = await fetch(urlOf(path), { signal });
  if (!response.ok) {
    throw new Error(`${response.status} for ${path}`);
  }
  return response;
}

/** The files are packed on disk, because GitHub Pages does not compress them on the way. */
async function load<H extends Header>(name: string, signal: AbortSignal): Promise<Asset<H>> {
  const response = await get(`${name}.bin`, signal);
  const unpacked = response.body!.pipeThrough(new DecompressionStream("gzip"));
  return readAsset<H>(await new Response(unpacked).arrayBuffer());
}

export const loadClip = (clip: string, sex: Sex, signal: AbortSignal) =>
  load<ClipHeader>(`clips/${clip}-${sex}`, signal);
export const loadRig = (name: string, signal: AbortSignal) => load<RigHeader>(`rigs/${name}`, signal);
export const loadEquipment = (name: string, signal: AbortSignal) => load(`equipment/${name}`, signal);

export async function loadSkin(sex: Sex, signal: AbortSignal): Promise<ImageBitmap> {
  const image = await (await get(`skins/${sex}.jpg`, signal)).blob();
  return createImageBitmap(image);
}
