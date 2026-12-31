// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.addEventListener=()=>{};global.location={search:process.env.EP01_NATIVE_QUERY||''};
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




const get=n=>root.getObjectByName(n),bounds=o=>new T.Box3().setFromObject(o,true),track=get('curtainTrack'),tb=bounds(track),curtains=[],hangers=[],plates=[],arms=[],screws=[],all=[];
const isLegacyHanger=o=>{if(!o.isMesh||o.geometry.type!=='CylinderGeometry')return false;const c=o.getWorldPosition(new T.Vector3()),g=o.geometry.parameters;return Math.abs(c.x+7.76)<1e-5&&Math.abs(c.y-2.642)<1e-5&&Math.abs(g.radiusTop-.005)<1e-6&&Math.abs(g.height-.019)<1e-6};
root.traverse(o=>{if(!o.isMesh)return;if(o.name==='linenCurtainVolume')curtains.push(o);else if(o.name==='curtainRailGlider'||isLegacyHanger(o))hangers.push(o);else if(o.name==='curtainRailWallPlate')plates.push(o);else if(o.name==='curtainRailSupportArm')arms.push(o);else if(o.name==='curtainRailMountScrew')screws.push(o);else if(o!==track&&!desc(o,garden))all.push(o);});
assert.equal(curtains.length,2);assert.equal(hangers.length,22);
const other=crypto.createHash('sha256');for(const o of all){const g=o.geometry;other.update(JSON.stringify([o.name,o.matrixWorld.elements,g.type,o.visible]));for(const a of [g.attributes.position,g.index])if(a)other.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}
const meshData=curtains.map((m,i)=>{const b=bounds(m),a=m.geometry.attributes.position,top=[],hem=[],body=[];for(let n=0;n<a.count;n++){const p=m.localToWorld(new T.Vector3().fromBufferAttribute(a,n));if(n<113)top.push(p.toArray());if(n>=39*113)hem.push([p.x,p.y,p.z]);if(p.y<2.54)body.push([p.x,p.y,p.z]);}
 const xmin=Math.min(...top.map(p=>p[0])),xmax=Math.max(...top.map(p=>p[0]));
 return {min:b.min.toArray(),max:b.max.toArray(),topFoldSpan:xmax-xmin,top,hem,body};});
const hangerProof=hangers.map(o=>{const b=bounds(o),c=o.getWorldPosition(new T.Vector3()),top=meshData.flatMap(m=>m.top).sort((a,b)=>Math.hypot(a[0]-c.x,a[2]-c.z)-Math.hypot(b[0]-c.x,b[2]-c.z))[0];const trackOverlap=b.clone().intersect(tb),centerError=Math.hypot(top[0]-c.x,top[2]-c.z);
 const supportNames=['windowLintel','windowPillarNorth','windowPillarSouth'];
 return {center:c.toArray(),trackOverlap:trackOverlap.isEmpty()?null:trackOverlap.getSize(new T.Vector3()).toArray(),headerError:centerError,headerY:top[1],insideHeader:top[1]>=b.min.y-1e-7&&top[1]<=b.max.y+1e-7&&centerError<=.005};});
const wall=['windowLintel','windowPillarNorth','windowPillarSouth'].map(get);const mounts=arms.map((o,i)=>{const a=bounds(o),p=bounds(plates[i]),trackContact=a.clone().intersect(tb),plateContact=a.clone().intersect(p),wallHits=wall.filter(m=>p.intersectsBox(bounds(m))).map(m=>m.name);
 return {z:o.position.z,track:trackContact.isEmpty()?null:trackContact.getSize(new T.Vector3()).toArray(),plate:plateContact.isEmpty()?null:plateContact.getSize(new T.Vector3()).toArray(),wallHits};
});
const result={scope:'actual native current world and geometry; canvas/actor/cat visual hosts stubbed; no GPU',query:location.search,sourceSHA256:hash(fs.readFileSync(candidate)),otherMeshHash:other.digest('hex'),otherMeshes:all.length,track:{min:tb.min.toArray(),max:tb.max.toArray()},meshData,hangerProof,mounts,screws:screws.length};
if(location.search.includes('curtainRail=mounted')){assert(tb.min.z>=L.ROOM.z0&&tb.max.z<=L.ROOM.z1&&tb.max.y<L.ROOM.h);assert(meshData.every(m=>m.min[2]>=L.ROOM.z0&&m.max[2]<=L.ROOM.z1&&m.min[0]>=L.ROOM.x0&&m.max[1]<L.ROOM.h));assert(hangerProof.every(h=>h.trackOverlap&&h.trackOverlap.every(v=>v>0)&&h.insideHeader));assert(mounts.length===8&&mounts.every(m=>m.track&&m.plate&&m.wallHits.length));assert.equal(screws.length,16);assert(Math.max(...mounts.slice(1).map((m,i)=>m.z-mounts[i].z))<=1.15+1e-8);}
if(process.env.EP01_RAIL_BASELINE_JSON){
 const base=JSON.parse(fs.readFileSync(process.env.EP01_RAIL_BASELINE_JSON,'utf8'));assert.equal(result.otherMeshHash,base.otherMeshHash);
 if(location.search.includes('curtainRail=mounted')){
  for(let i=0;i<2;i++){const a=base.meshData[i],b=result.meshData[i],shift=i===0?.35:0;for(const key of ['body','hem']){assert.equal(a[key].length,b[key].length);assert(a[key].every((p,j)=>Math.hypot(p[0]-b[key][j][0],p[1]-b[key][j][1],p[2]+shift-b[key][j][2])<1e-8));}}
 }else{assert.deepEqual(result.meshData,base.meshData);assert.deepEqual(result.track,base.track);assert.deepEqual(result.hangerProof,base.hangerProof);}
}
console.log(JSON.stringify(result));
