/* Default EP01 cat geometry must keep the imported V37 face and tail.
 * The older R22 sculpt remains available through explicit query flags. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from '../src/vendor/three.module.min.js';
import {loadCat} from '../src/vendor/rigged-cat-short-hair-v37-paper-candidate.js';

globalThis.window=globalThis.self=globalThis;
globalThis.location={search:''};
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const fallback=globalThis.fetch;
globalThis.fetch=async path=>String(path).startsWith('assets/models/')
  ?new Response(fs.readFileSync(new URL('../'+path,import.meta.url))):fallback(path);
await import('../src/tabby-life.js');
await import('../src/tabby-whiskers.js');
await import('../src/tabby-domestic.js');
const rig=(await loadCat()).build(T);
let skin;
rig.group.traverse(o=>{if(o.isSkinnedMesh)skin=o;});
const before=new Float32Array(skin.geometry.attributes.position.array);
const coat=EP01TabbyDomestic.apply(T,{hooks:{catRig:rig}});
const after=skin.geometry.attributes.position.array;
for(let i=0;i<after.length;i++)assert.equal(after[i],before[i],`default native vertex ${i}`);
const source=skin.geometry.getAttribute('furSource');
assert(source,'native face keeps furSource for the coat shader');
for(let i=0;i<source.array.length;i++)assert.equal(source.array[i],before[i],`native furSource ${i}`);
assert.equal(coat.faceProfile,'native');
assert.equal(coat.tailProfile,'native');
console.log(JSON.stringify({scope:'EP01 giant-scene native cat silhouette',vertices:after.length/3,
  faceProfile:coat.faceProfile,tailProfile:coat.tailProfile}));
