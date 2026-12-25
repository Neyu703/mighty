// Writes the app's figure files from body_<sex>.json: node export.mjs (after build4.py for both sexes)
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { OUT, open } = require('./serve.cjs');
const load = createRequire(path.join(OUT, '..', 'js', 'package.json'));
const { Document, NodeIO } = load('@gltf-transform/core');
const { EXTMeshoptCompression, KHRMeshQuantization } = load('@gltf-transform/extensions');
const { meshopt } = load('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder } = load('meshoptimizer');
await MeshoptEncoder.ready;

// the order of MUSCLES in src/data/muscles.ts, which is also the order of the shader's slots
const MUSCLES = fs
  .readFileSync(path.join(here, '../../src/data/muscles.ts'), 'utf8')
  .match(/MUSCLES = \[([^\]]+)\]/)[1]
  .match(/\w+/g);
const ASSETS = path.join(here, '../../src/assets');
const byte = (value) => Math.round(Math.min(1, Math.max(0, value)) * 255);
const round = (values) => values.map((value) => Math.round(value * 1e4) / 1e4);

for (const [sex, name] of [['M', 'male'], ['F', 'female']]) {
  const data = JSON.parse(fs.readFileSync(path.join(OUT, `body_${sex}.json`)));
  const count = data.p.length / 3;
  const document = new Document();
  const buffer = document.createBuffer();
  const accessor = (type, array, normalized = false) =>
    document.createAccessor().setType(type).setArray(array).setNormalized(normalized).setBuffer(buffer);

  const weights = new Uint8Array(count * 4);
  const detail = new Uint8Array(count * 4);
  const sdf = [0, 1, 2, 3].map(() => new Uint8Array(count * 4));
  for (let i = 0; i < count; i++) {
    // the four weights must still add up to one after rounding
    const own = data.sw.slice(i * 4, i * 4 + 4).map(byte);
    own[own.indexOf(Math.max(...own))] += 255 - own.reduce((sum, value) => sum + value, 0);
    weights.set(own, i * 4);
    detail.set([byte(data.groove[i] / 0.05), data.part[i], byte(data.iris[i] / 0.02), 0], i * 4);
    MUSCLES.forEach((muscle, slot) => {
      sdf[slot >> 2][i * 4 + (slot % 4)] = byte((data.sdf[muscle]?.[i] ?? -0.01) / 0.02 + 0.5);
    });
  }
  const primitive = document
    .createPrimitive()
    .setIndices(accessor('SCALAR', new Uint16Array(data.t)))
    .setAttribute('POSITION', accessor('VEC3', new Float32Array(data.p)))
    .setAttribute('JOINTS_0', accessor('VEC4', new Uint8Array(data.si)))
    .setAttribute('WEIGHTS_0', accessor('VEC4', weights, true))
    .setAttribute('_DETAIL', accessor('VEC4', detail, true));
  sdf.forEach((values, index) => primitive.setAttribute(`_SDF${index}`, accessor('VEC4', values, true)));
  const mesh = document.createMesh('figure').addPrimitive(primitive);
  document.createScene().addChild(document.createNode('figure').setMesh(mesh));
  await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  await io.write(path.join(ASSETS, `figure-${name}.glb`), document);

  // the bone turns of every exercise over half a repetition, as render5.html solves them
  const { tab, close } = await open('render5.html', sex);
  const motions = await tab.evaluate(() => motion());
  await close();
  for (const frames of Object.values(motions)) {
    for (const frame of frames) {
      for (const key of Object.keys(frame)) frame[key] = round(frame[key]);
    }
  }
  fs.writeFileSync(
    path.join(ASSETS, `figure-${name}.json`),
    JSON.stringify({
      sex: name,
      chest: data.chest,
      bones: data.bones.map((bone) => [bone.name, bone.parent, ...round(bone.head)]),
      motions,
    }),
  );
  console.log(name, count, 'vertices');
}
