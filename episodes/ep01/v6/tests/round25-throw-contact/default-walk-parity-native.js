// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
global.EP01Layout=require(path.join(ep,'src/layout.js'));global.EP01Space=require(path.join(ep,'src/space.js'));global.EP01Story=require(path.join(ep,'src/story.js'));
require(path.join(ep,'assets/models/desk-details.js'));
global.EP01Cat={build:()=>({group:new T.Group()})};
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






const dir=path.resolve(__dirname,'candidate');require(path.join(dir,'physical-space.js'));require(path.join(__dirname,'base-walkthrough.js'));const Baseline=EP01Walkthrough.Walkthrough;delete require.cache[require.resolve(path.join(dir,'walkthrough.js'))];require(path.join(dir,'walkthrough.js'));const Candidate=EP01Walkthrough.Walkthrough;global.addEventListener=()=>{};document.addEventListener=()=>{};const occ=new EP01PhysicalSpace.SceneOccupancy(T,actualWorld),geometry=(p,r,h,m)=>occ.test(p,r,m),observer=(p,r,h,m)=>m!=='micro'||Math.hypot(p[0]-1.2,p[1]-1.68)>.15;let calls=0;const obs=(...a)=>{calls++;return observer(...a)};obs.lowerBound=()=>0;const canvas={addEventListener(){},focus(){}},a=new Baseline(T,new T.PerspectiveCamera(),canvas,EP01Space,EP01Layout,()=>{},geometry,null,obs),b=new Candidate(T,new T.PerspectiveCamera(),canvas,EP01Space,EP01Layout,()=>{},geometry,null,obs);let n=0;for(const mode of ['human','micro']){a.mode=b.mode=mode;a.radius=b.radius=mode==='micro'?.012:.19;a.height=b.height=mode==='micro'?.027:1.55;for(let x=-7.5;x<=7.5;x+=.15)for(let z=-4;z<=4;z+=.15){n++;assert.equal(a.legal([x,z]),b.legal([x,z]));}for(let x=-4.9;x<=-3.5;x+=.025)for(let z=.55;z<=1.7;z+=.025){n++;assert.equal(a.legal([x,z]),b.legal([x,z]));}}console.log(JSON.stringify({scope:'exact R24 native room geometry, old vs candidate observer control when new exception absent. Deterministic test observer boolean (not skin validation); actual cat observer separately tested.',samples:n,observerCallbackCalls:calls,equal:true},null,2));
