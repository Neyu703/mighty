// usage: node dump.mjs <atlas.glb> <out.json>
import fs from 'fs';
import path from 'path';
import {createRequire} from 'module';
const load=createRequire(path.join(path.resolve(process.env.FIGURE_WORK||'E:/Projects/mighty-figure'),'js','package.json'));
const {NodeIO}=load('@gltf-transform/core');
const {ALL_EXTENSIONS}=load('@gltf-transform/extensions');
const {dequantize}=load('@gltf-transform/functions');
const {MeshoptDecoder}=load('meshoptimizer');
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const doc=await io.read(process.argv[2]); await doc.transform(dequantize());
const out=[];
for(const n of doc.getRoot().listNodes()){const m=n.getMesh(); if(!m)continue; const M=n.getWorldMatrix();
 for(const p of m.listPrimitives()){const a=p.getAttribute('POSITION'),P=[],v=[];for(let i=0;i<a.getCount();i++){a.getElement(i,v);P.push(...[0,1,2].map(k=>+(M[k]*v[0]+M[4+k]*v[1]+M[8+k]*v[2]+M[12+k]).toFixed(5)));}
 out.push({name:n.getName(),extras:n.getExtras(),mat:p.getMaterial()?.getName(),p:P,t:Array.from(p.getIndices().getArray())});}}
fs.writeFileSync(process.argv[3],JSON.stringify(out));
console.log(out.length, out.slice(0,3).map(o=>[o.name,o.extras,o.mat]));
