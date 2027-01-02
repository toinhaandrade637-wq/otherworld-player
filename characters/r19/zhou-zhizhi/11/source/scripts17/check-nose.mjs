// CPU-only audit of the actual posed R19 surface in studio millimetres.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const bytes = readFileSync(process.argv[2] || 'native17/avatar.wasm');
const a = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
a.avatar_init();
const view = (id, T = Float32Array) => new T(a.memory.buffer, a.avatar_buffer(id), a.avatar_buffer_len(id)/4);
view(6).set([1512,864,0,-.11,1.152,0,0,0,0,1]);
a.avatar_update(0);
const p = view(1), ix = view(3,Uint32Array), draws = view(4,Uint32Array);
assert(draws[0]===0 && draws[1]===0 && draws[4]===1);
const eyes = ix.subarray(draws[5],draws[5]+draws[6]);
const xs = Array.from(new Set(eyes), i=>p[i*6]);
const eye = (Math.min(...xs)+Math.max(...xs))/2;

// Intersect each skin triangle with a horizontal plane. At 1 and 2 mm
// behind its forward crest, locate the two edges of the central ridge.
function centre(y) {
  const lines = [];
  let maxZ = -Infinity;
  for (let i=0; i<draws[2]; i+=3) {
    const u = ix[i]*6, v = ix[i+1]*6, w = ix[i+2]*6;
    if (Math.min(p[u+1],p[v+1],p[w+1])>=y || Math.max(p[u+1],p[v+1],p[w+1])<y) continue;
    const seg = [];
    for (const [m,n] of [[u,v],[v,w],[w,u]]) {
      if ((p[m+1]<y)===(p[n+1]<y)) continue;
      const t = (y-p[m+1])/(p[n+1]-p[m+1]);
      seg.push([p[m]+(p[n]-p[m])*t,p[m+2]+(p[n+2]-p[m+2])*t]);
    }
    if (seg.every(([x,z])=>Math.abs(x)<16 && z>8)) {
      maxZ = Math.max(maxZ,seg[0][1],seg[1][1]);
      lines.push(seg);
    }
  }
  const offsets = [1,2].map(d=>{
    const z = maxZ-d, cuts = [];
    for (const [[x0,z0],[x1,z1]] of lines) {
      if ((z0<z)!==(z1<z)) cuts.push(x0+(x1-x0)*(z-z0)/(z1-z0));
    }
    assert.equal(cuts.length,2,'Ambiguous cross-section at y='+y);
    return (cuts[0]+cuts[1])/2;
  });
  return (offsets[0]+offsets[1])/2;
}
const upperLip = (centre(-59)+centre(-61))/2;
const sections = [0,-10,-15,-20,-28,-33,-37,-39,-40,-42,-45].map(y=>{
  const x = centre(y), target = eye+(upperLip-eye)*y/(-60);
  return {y,x,target,error:x-target};
});
const maxError = Math.max(...sections.map(s=>Math.abs(s.error)));
const passed = maxError<.14;
console.log(JSON.stringify({units:'mm',eye,upperLip,sections,maxError,passed},
  (_,x)=>typeof x==='number'?+x.toFixed(5):x,2));
if (process.argv.includes('--strict') && !passed) process.exitCode = 1;
