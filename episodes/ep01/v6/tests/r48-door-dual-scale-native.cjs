/* Real authored door and V4 profile/recessed pull, both exploration body
 * scales. Node uses only a no-pixel canvas host for material texture creation:
 * actual transforms, leaf triangles, body occupancy and sweep guard are live.
 * No claim about WebGL appearance or public input.
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'..'));
const entryFile=process.env.EP01_ENTRY_JS||path.join(ep,'src/entry-door.js');
const T=require(path.join(ep,'src/three.min.js')),L=require(path.join(ep,'src/layout.js')),src=fs.readFileSync(path.join(ep,'src/world.js'),'utf8'),entry= L.ENTRY;
global.window=global;global.location={search:''};
global.document={createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(127)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const cut=(a,b)=>{let i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
const helpers=cut('    function tclone(','    /* ---------- AI 三维模型')+cut('    function roundSlab(','    /* ================= 程序化贴图');
const section=cut('      // Full-size true double door:','      // Segmented bamboo height-marker');
const root=new T.Group(),hooks={},TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
new Function('T','L','root','hooks','TX','entry',`const PI=Math.PI; ${helpers}\nconst archWood=M(0xa27b59,.85);\n${section}`)(T,L,root,hooks,TX,entry);
const world={root,hooks},hook=hooks.entryDoor;assert(hook);
require(path.join(ep,'src/door-emblem-v4.js'));require(path.join(ep,'src/door-recessed-pulls.js'));
const profile=EP01DoorEmblemV4.apply(T,world,{clearancePulls:false}),pulls=EP01DoorRecessedPull.apply(T,world);
assert(profile.ok&&pulls.ok);assert.equal(hook.getDegrees(),0);assert.equal(hook.group.userData.entryMetrics.clearWidth,1.50);assert.equal(hook.group.userData.entryMetrics.clearHeight,2.26);assert.equal(profile.motifMeshes.length,2);
require(path.join(ep,'src/physical-space.js'));const Occ=EP01PhysicalSpace.SceneOccupancy;
const {EntryDoor}=require(entryFile);let rescans=0;const occ=new Occ(T,world),d=new EntryDoor(T,hook,entry,()=>{rescans++;occ.rescan();});
const v=new T.Vector3(),point=(leaf,a,local)=>{hook.setDegrees(a);return leaf.localToWorld(new T.Vector3(...local)).toArray().filter((_,i)=>i!==1);};
const witness=[];
for(const mode of ['human','micro']){
 const r=mode==='human'?.19:.012,height=mode==='human'?1.55:.027;
 const parts=hook.leaves.map(pivot=>pivot.getObjectByName('eastDoorLeafWood'));
 for(const [idx,leaf] of parts.entries()){
  leaf.geometry.computeBoundingBox();const b=leaf.geometry.boundingBox;
  const localCenter=[leaf.position.x+(b.min.x+b.max.x)/2,mode==='human'?.6:.021,0];
  // Select actual center of each moved leaf at 45deg; clear at both
  // endpoints, but explicitly blocked by the real native triangles at 45.
  const pivot=hook.leaves[idx],p=point(pivot,45,localCenter),obs={active:true,mode,p,radius:r,height};
  occ.rescan();assert.equal(occ.test(p,r,mode),false,'actual leaf intersects body at middle angle');
  for(const a of [0,92]){hook.setDegrees(a);occ.rescan();assert.equal(occ.test(p,r,mode),true,'observer legal at endpoints');}
  hook.setDegrees(0);occ.rescan();
  const oldRescan=rescans;
  assert.equal(d.change(true,obs),false,'moving door must not hit active '+mode);
  assert.equal(d.state().degrees,0);assert.equal(hook.getDegrees(),0);assert.equal(rescans,oldRescan);
  assert.equal(occ.test(p,r,mode),true,'rejected open preserves static state');
  const openRejected=d.state().last;
  assert.equal(d.change(true,{active:false}),true);assert.equal(hook.getDegrees(),92);assert.equal(rescans,oldRescan+1);
  assert.equal(occ.test(p,r,mode),true);
  assert.equal(d.change(false,obs),false,'closing door must not hit active '+mode);
  assert.equal(d.state().degrees,92);assert.equal(hook.getDegrees(),92);assert.equal(rescans,oldRescan+1);
  assert.equal(occ.test(p,r,mode),true,'rejected close preserves static state');
  const closeRejected=d.state().last;
  assert.equal(d.change(false,{active:false}),true);assert.equal(rescans,oldRescan+2);
  witness.push({mode,leaf:idx,p,actualMidBlocked:true,endpointsClear:true,openRejected,closeRejected});
 }
 // A body safely outside either leaf sweep can operate both doors.
 const p=[6.55,3.60],obs={active:true,mode,p,radius:r,height};
 const oldRescan=rescans;assert(occ.test(p,r,mode));
 assert(d.change(true,obs));assert.equal(hook.getDegrees(),92);assert.equal(rescans,oldRescan+1);
 assert(occ.test(p,r,mode));
 assert(d.change(false,obs));assert.equal(hook.getDegrees(),0);assert.equal(rescans,oldRescan+2);
 witness.push({mode,p,safeOpenClose:true});
}
// Invalid observer coordinates/radii must not move the leaf or rebuild caches.
for(const obs of [
 {active:true,mode:'micro',p:[6.55,NaN],radius:.012},
 {active:true,mode:'human',p:[6.55,3.6],radius:Infinity},
 {active:true,mode:'micro',p:[6.55,3.6],radius:0},
 {active:true,mode:'human',p:{x:6.55,z:3.6},radius:.19},
]){
 const oldRescan=rescans;assert.equal(d.change(true,obs),false);assert.equal(d.state().degrees,0);assert.equal(hook.getDegrees(),0);assert.equal(rescans,oldRescan);
 assert.equal(d.state().last.reason,'观察位置无效');
}
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
console.log(JSON.stringify({scope:'isolated exact authored world double-leaf source + V4 emblem/recessed pull modules, actual native SceneOccupancy and guard; no WebGL appearance or user-input acceptance',worldSHA:hash(src),controllerSHA:hash(fs.readFileSync(entryFile)),closedDefault:hook.getDegrees(),doorMetrics:hook.group.userData.entryMetrics,profile:profile.version,pulls:pulls.version,tests:witness,invalidObserversRejected:4,rescans},null,2));
