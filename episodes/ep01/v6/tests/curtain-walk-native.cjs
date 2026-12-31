// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
const worldQuery=process.env.EP01_WORLD_QUERY||'';
global.window=global;global.THREE=T;global.addEventListener=()=>{};global.location={search:worldQuery};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
global.EP01Layout=require(path.join(ep,'src/layout.js'));global.EP01Space=require(path.join(ep,'src/space.js'));global.EP01Story=require(path.join(ep,'src/story.js'));
require(path.join(ep,'assets/models/desk-details.js'));
global.EP01RiggedCat={build:()=>({group:new T.Group()})};
global.EP07Characters={create:()=>({make:(_id,parent)=>{const m=new T.Group();parent.add(m);return m;},profile:()=>({height:1.7})})};
let tex=Object.create(null);const TX=new Proxy(tex,{get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
require(candidate);
const actualWorld=global.buildEP01World(T,EP01Layout,TX),root=actualWorld.root;root.updateMatrixWorld(true);
// R15's actual new separately mounted optics and residential joinery.
// Stage-only cavity/foil host groups use the original real positions; their
// render artwork is mocked, but new furniture prop geometry is actual.
require(path.join(ep,'src/sofa-glass.js'));require(process.env.EP01_RESIDENCE_JS||path.join(ep,'src/residence.js'));
const cavity=new T.Group();cavity.position.set(-3.93,EP01Story.floorHeight(EP01Story.anchors.sofa),.35);root.add(cavity);
const foil=new T.Group();foil.position.set(-3.56,.019,.35);root.add(foil);root.updateMatrixWorld(true);
const glassMont=EP01SofaGlass.mount(T,actualWorld,foil);const residential=EP01Residence.fitOut(T,actualWorld,{cavity},TX);root.updateMatrixWorld(true);
assert(glassMont.cup&&residential.shell&&root.getObjectByName('clothTiger')&&root.getObjectByName('deskArchitecturalTimberModel'));






// Execute current actual main static survey callbacks, not duplicated rules.
const L=EP01Layout,Story=EP01Story,Space=EP01Space,world=actualWorld,mainFile=process.env.EP01_MAIN_JS||path.join(ep,'src/main.js'),main=fs.readFileSync(mainFile,'utf8');require(path.join(ep,'src/physical-space.js'));require(path.join(ep,'src/walkthrough.js'));const ActorCamera=require(path.join(ep,'src/live-camera.js')).ActorCamera,EntryDoor=require(path.join(ep,'src/entry-door.js')).EntryDoor;
const block=(a,b)=>main.slice(main.indexOf(a),main.indexOf(b,main.indexOf(a)));const source=block('  let deskBoxes=null;','  let observerCat=null;')+block('  function surveyClear(','  walkView=new window.EP01Walkthrough.Walkthrough');const {roomOccupancy,clothCollider,throwSurveyExceptions,surveyClear,entrySurvey}=new Function('T','world','L','Story',source+'\nreturn {roomOccupancy,clothCollider,throwSurveyExceptions,surveyClear,entrySurvey};')(T,world,L,Story);assert(roomOccupancy.meshes.length>100&&clothCollider);
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),desc=(o,g)=>{for(let a=o;a;a=a.parent)if(a===g)return true;return false;},garden=root.getObjectByName('courtyardRebuilt');assert(garden);
const dig=crypto.createHash('sha256');let meshCount=0,triangleCount=0;root.traverse(o=>{if(!o.isMesh||desc(o,garden))return;const g=o.geometry,a=g?.attributes?.position;if(!a)return;meshCount++;triangleCount+=(g.index?.count||a.count)/3*(o.isInstancedMesh?o.count:1);dig.update(JSON.stringify([o.name,o.type,o.matrixWorld.elements,o.visible,o.castShadow,o.receiveShadow,o.isInstancedMesh?o.count:0]));for(const [k,p] of Object.entries(g.attributes)){dig.update(k);dig.update(Buffer.from(p.array.buffer,p.array.byteOffset,p.array.byteLength));}if(g.index)dig.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));if(o.isInstancedMesh){dig.update(Buffer.from(o.instanceMatrix.array.buffer));if(o.instanceColor)dig.update(Buffer.from(o.instanceColor.array.buffer));}});const interiorGeometryHash=dig.digest('hex');
const cam=new T.PerspectiveCamera(),canvas={addEventListener(){},focus(){}};const wv=new EP01Walkthrough.Walkthrough(T,cam,canvas,Space,L,null,surveyClear,entrySurvey,null,throwSurveyExceptions);const ac=new ActorCamera(T,roomOccupancy.meshes,null,null);const occupancy=[],rays=[],routes=[];


const before=roomOccupancy,beforeLegal=wv.geometryLegal,curtains=[];root.traverse(o=>{if(o.name==='linenCurtainVolume')curtains.push(o)});
assert.equal(curtains.length,2);
const candidatePhysical=path.resolve(process.env.EP01_PHYSICAL_CANDIDATE||path.join(ep,'src/physical-space.js'));location.search='?curtainWalk=solid';delete require.cache[require.resolve(candidatePhysical)];require(candidatePhysical);const candidateOcc=new EP01PhysicalSpace.SceneOccupancy(T,world);
const infos=[];
for(const mode of ['human','micro']){
 const radius=mode==='human'?.19:.012,height=mode==='human'?1.55:.027;
 wv.mode=mode;wv.radius=radius;wv.height=height;let rows=[],total=0,diff=0;
 for(let x=-7.98;x<=-7.20;x+=.025)for(let z=-4.48;z<=4.48;z+=.025){wv.geometryLegal=beforeLegal;const old=wv.staticLegal([x,z]);if(!old)continue;total++;wv.geometryLegal=(p,r,h,m)=>beforeLegal(p,r,h,m)&&candidateOcc.test(p,r,m);if(!wv.staticLegal([x,z])){diff++;if(rows.length<10)rows.push({x,z,hit:candidateOcc.lastHit});}}
 infos.push({mode,totalOldLegal:total,nowRejected:diff,examples:rows});
}
const cboxes=curtains.map(o=>({size:new T.Box3().setFromObject(o,true).getSize(new T.Vector3()).toArray(),min:new T.Box3().setFromObject(o,true).min.toArray(),max:new T.Box3().setFromObject(o,true).max.toArray(),triangles:o.geometry.index.count/3}));
if(new URLSearchParams(worldQuery).getAll('curtainRail').length===1&&new URLSearchParams(worldQuery).get('curtainRail')==='mounted')assert(cboxes.every(b=>b.min[2]>=L.ROOM.z0),'mounted curtain native bounds within wall');
const z=2.339750657081604,y=1.55,ray=new T.Raycaster(new T.Vector3(-7.20,y,z),new T.Vector3(-1,0,0),0,.8),native=ray.intersectObjects(curtains,false)[0];
assert(native,'actual curtain eye-height ray');
const paths=[];
for(const [label,geom] of [['old',beforeLegal],['candidate',(p,r,h,m)=>beforeLegal(p,r,h,m)&&candidateOcc.test(p,r,m)]]){
 wv.mode='human';wv.radius=.19;wv.height=1.55;wv.geometryLegal=geom;wv.p=[-7.20,z];wv.active=true;wv.yaw=-Math.PI/2;wv.pitch=0;
 assert(wv.staticLegal(wv.p));
 const wouldCross=wv.translate(1,0,.59),end=wv.p.slice(),stop=wv.lastStop;
 // Same approach point, parallel accessible strip around both drapes.
 wv.p=[-7.20,-4.1];wv.yaw=Math.PI;let along=wv.translate(1,0,8.2);
 paths.push({label,end,stop,wouldCross,parallelEnd:wv.p.slice(),parallelMoved:along});
}
assert(paths[0].end[0]<native.point.x&&paths[1].end[0]>native.point.x+.17,'observer must stop before real material');
assert(Math.abs(paths[0].parallelEnd[1]-paths[1].parallelEnd[1])<1e-8,'window approach remains open');
const microPaths={blocked:null,underGap:null};wv.mode='micro';wv.radius=.012;wv.height=.027;
for(let z=2.13;z<=3.15;z+=.01){
 const geometry=(p,r,h,m)=>beforeLegal(p,r,h,m)&&candidateOcc.test(p,r,m);
 const start=[-7.4,z],end=-7.92;if(!beforeLegal(start,.012,.027,'micro'))continue;
 wv.geometryLegal=geometry;wv.p=start.slice();wv.yaw=-Math.PI/2;wv.lastStop='';
 wv.translate(1,0,.52);const reached=wv.p[0]<end+.001;
 // Compare the native fold at miniature body height, not a solid AABB.
 const hit=new T.Raycaster(new T.Vector3(start[0],.035,z),new T.Vector3(-1,0,0),0,.55).intersectObjects(curtains,false)[0];
 const highRay=new T.Raycaster(new T.Vector3(start[0],.20,z),new T.Vector3(-1,0,0),0,.55).intersectObjects(curtains,false)[0];
 if(!reached&&hit&&!microPaths.blocked){
  const fix=wv.p.slice();wv.geometryLegal=beforeLegal;wv.p=start.slice();wv.lastStop='';wv.translate(1,0,.52);if(wv.p[0]<hit.point.x)microPaths.blocked={z,old:wv.p.slice(),fix,nativeHemPoint:hit.point.toArray()};
 }
 if(reached&&!hit&&highRay&&!microPaths.underGap)microPaths.underGap={z,end:wv.p.slice(),actualFoldAboveBody:highRay.point.toArray()};
 if(microPaths.blocked&&microPaths.underGap)break;
}
assert(microPaths.blocked&&microPaths.underGap,'must retain genuine under-drape passage while blocking actual hem');
const routeResults=[];wv.mode='micro';wv.radius=.012;wv.height=.027;
for(const key of Object.keys(Space.routes)){let old=0,fix=0;for(let i=0;i<=200;i++){let p=Space.routePosition(key,i/200);wv.geometryLegal=beforeLegal;if(wv.staticLegal(p))old++;wv.geometryLegal=(p,r,h,m)=>beforeLegal(p,r,h,m)&&candidateOcc.test(p,r,m);if(wv.staticLegal(p))fix++;}assert.equal(old,fix,key);routeResults.push({key,old,fix});}

const controls={};
function entry(mode,geom){wv.mode=mode;wv.radius=mode==='human'?.19:.012;wv.height=mode==='human'?1.55:.027;wv.geometryLegal=geom;let bits=[];for(let x=7.15;x<=9.4;x+=.015)for(let z=3.48;z<=3.72;z+=.12)bits.push(wv.staticLegal([x,z])?1:0);return bits;}
const fixLegal=(p,r,h,m)=>beforeLegal(p,r,h,m)&&candidateOcc.test(p,r,m);
const door=new EntryDoor(T,world.hooks.entryDoor,L.ENTRY,()=>{before.rescan();candidateOcc.rescan();});
for(const open of [false,true]){assert(door.change(open,null));let old=entry('human',beforeLegal),fixed=entry('human',fixLegal);assert.deepEqual(old,fixed);controls[open?'openDoor':'closedDoor']={samples:old.length,legal:old.reduce((a,b)=>a+b,0),equal:true};}
assert(door.change(false,null));
const perf=[];
for(const mode of ['human','micro']){
 const r=mode==='human'?.19:.012;
 let pts=[];for(let x=-7.94;x<7.95;x+=.19)for(let z=-4.44;z<4.45;z+=.19)pts.push([x,z]);
 let local=[];for(let x=-7.98;x<-7.2;x+=.025)for(let z=2.08;z<3.25;z+=.025)local.push([x,z]);
 for(const [label,occ] of [['baseline',before],['curtain',candidateOcc]]){
  occ.bins={};global.gc?.();let buildStart=performance.now();const b=occ.build(mode),buildMs=performance.now()-buildStart;
  const query=(set)=>{const rows=[];for(let warm=0;warm<2;warm++)for(const p of set)occ.test(p,r,mode);for(let i=0;i<5;i++){let t=performance.now();for(const p of set)occ.test(p,r,mode);rows.push(performance.now()-t);}rows.sort((a,b)=>a-b);return{count:set.length,medianMs:rows[2],maxMs:rows[4]};};
  perf.push({mode,label,buildMs,triangles:b.tris.length,bins:b.grid.size,room:query(pts),local:query(local)});
 }
}
location.search='';delete require.cache[require.resolve(candidatePhysical)];require(candidatePhysical);const defaultOcc=new EP01PhysicalSpace.SceneOccupancy(T,world);assert.equal(defaultOcc.meshes.length,before.meshes.length);assert(defaultOcc.meshes.every((m,i)=>m.o===before.meshes[i].o));
console.log(JSON.stringify({defaultMeshParity:true,worldQuery,scope:'actual full authored world and actual static native curtain geometry; canvas/actor/cat hosts mocked; actual current Walkthrough.translate and static occupancy, no GPU and no live game change',curtainBoxes:cboxes,infos,nativeEyeHit:native.point.toArray(),paths,microPaths,routeResults,controls,perf,beforeMeshes:before.meshes.length,candidateMeshes:candidateOcc.meshes.length},null,2));
