// Current authored base-room geometry and native Three ray tests.
// Canvas image pixels, cat/actor models and stage hosts are deliberately
// stubbed; no GPU, live collision or public-input acceptance claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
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
function grid(mode){wv.mode=mode;wv.radius=mode==='micro'?.012:.19;wv.height=mode==='micro'?.027:1.55;const bits=[];for(let x=-7.94;x<7.95;x+=.12)for(let z=-4.44;z<4.45;z+=.12)bits.push(wv.staticLegal([x,z])?1:0);return {mode,samples:bits.length,legal:bits.reduce((a,b)=>a+b,0),hash:hash(Buffer.from(bits))};}
const closedInfo={};for(const mode of ['human','micro']){roomOccupancy.bins={};global.gc?.();occupancy.push(grid(mode));closedInfo[mode]=roomOccupancy.info();}
wv.mode='micro';wv.radius=.012;wv.height=.027;for(const key of Object.keys(Space.routes)){const bits=[],cloth=[],frames=[];for(let i=0;i<=200;i++){const p=Space.routePosition(key,i/200);bits.push(wv.staticLegal(p)?1:0);cloth.push(clothCollider.clear(p,.012)?1:0);if(i%5===0){const ahead=Space.routePosition(key,Math.min(1,(i+1)/200)),yaw=Math.atan2(ahead[0]-p[0],ahead[1]-p[1]);const frame=ac.frame({}, {p,y:Story.floorHeight(p),yaw});frames.push(frame?ac.last:null);}}routes.push({key,samples:bits.length,staticLegal:bits.reduce((a,b)=>a+b,0),staticHash:hash(Buffer.from(bits)),clothHash:hash(Buffer.from(cloth)),staticCameraFrames:frames.length,staticCameraHash:hash(JSON.stringify(frames))});}
const entry=(mode)=>{wv.mode=mode;wv.radius=.19;wv.height=1.55;let pts=[];for(let x=7.15;x<=9.4;x+=.015)for(let z=3.48;z<=3.72;z+=.12)pts.push(wv.staticLegal([x,z])?1:0);return {samples:pts.length,legal:pts.reduce((a,b)=>a+b,0),hash:hash(Buffer.from(pts))}};const door=new EntryDoor(T,world.hooks.entryDoor,L.ENTRY,()=>roomOccupancy.rescan());roomOccupancy.bins={};global.gc?.();const closedEntry=entry('human');assert(door.change(true,null));global.gc?.();const openEntry=entry('human'),openInfo=roomOccupancy.info();assert(door.change(false,null));
const sourceHashes=Object.fromEntries(['src/physical-space.js','src/walkthrough.js','src/live-camera.js','src/entry-door.js','src/layout.js','src/space.js','src/residence.js','src/sofa-glass.js'].map(f=>[f,hash(fs.readFileSync(path.join(ep,f)))]));sourceHashes['src/main.js']=hash(main);sourceHashes['src/world.js']=hash(fs.readFileSync(candidate));
console.log(JSON.stringify({scope:'current actual authored base world and actual residence/sofa glass; canvas image pixels/cat/actor models and stage hosts stubbed; actual static tagged furniture triangle occupancy, actual main static survey, actual cloth, actual door, static-only actor camera rays; excludes modern overlays, live collision, GPU and public input',sourceHashes,interiorGeometryHash,meshCount,triangleCount,occupancy,closedInfo,routes,closedEntry,openEntry,openInfo},null,2));
