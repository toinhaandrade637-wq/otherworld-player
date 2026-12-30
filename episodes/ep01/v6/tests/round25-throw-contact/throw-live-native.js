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





const cloth=root.getObjectByName('sofaBlueGrayDrapedWovenThrow');assert.equal(cloth.userData.physicalDrape.rugContact,true);const dir=path.resolve(__dirname,'candidate');require(path.join(dir,'physical-space.js'));const solver=EP01PhysicalSpace.staticClothClearance(T,cloth.parent.children.filter(o=>o===cloth||o.name==='sofaWovenThrowBoundHem'));const First=require(path.join(dir,'first-live.js')).FirstLive,S=EP01Space,D=EP01Story,withCloth=new First({clothClear:(p,r,from)=>solver.clear(p,r,from)}),without=new First();
// Search actual relevant region for legal points newly blocked by real cloth.
for(const l of [withCloth,without])for(const id of D.ids){l.actors[id].p=[-3.2,.25+D.ids.indexOf(id)*.05];}
const blocked=[],legal=[];for(let x=-4.08;x<=-3.67;x+=.005)for(let z=.65;z<=1.16;z+=.005){let p=[x,z];if(!without.available('aye',p))continue;let clear=withCloth.available('aye',p);if(!clear)blocked.push(p);else legal.push(p);}
assert(blocked.length>0);assert(blocked.every(p=>!solver.clear(p,S.personRadius)));const center=blocked[Math.floor(blocked.length*.5)],close=legal.filter(p=>Math.hypot(p[0]-center[0],p[1]-center[1])<.11);let route=null;
outer:for(let i=0;i<close.length;i+=2)for(let j=i+1;j<close.length;j+=3){const a=close[i],b=close[j];if(Math.hypot(a[0]-b[0],a[1]-b[1])<.05||Math.hypot(a[0]-b[0],a[1]-b[1])>.19||solver.clear(b,S.personRadius,a)||!without.clearSegment('aye',a,b))continue;withCloth.actors.aye.p=a.slice();without.actors.aye.p=a.slice();const p=withCloth.localPath('aye',a,b);if(p?.length){route={start:a,goal:b,path:p};break outer;}}
assert(route,'real detour around cloth should exist');let a=route.start;for(const b of route.path){assert(solver.clear(b,S.personRadius,a));a=b;}
const before=withCloth.game.getState();const move=withCloth.walk('aye',route.path);assert(move.ok);let steps=0;for(;steps<3000&&withCloth.actors.aye.path.length;steps++){const p=withCloth.actors.aye.p.slice();withCloth.tick(.025);assert(solver.clear(withCloth.actors.aye.p,S.personRadius,p));}assert.equal(withCloth.actors.aye.routeOutcome.status,'arrived');const after=withCloth.game.getState();assert.deepEqual(after.chips,before.chips);
// Attempt a direct illegal requested raw route: actual tick should stop.
withCloth.actors.aye.p=route.start.slice();assert(withCloth.walk('aye',[route.goal]).ok);let n=0;for(;n<1000&&withCloth.actors.aye.path.length;n++){const p=withCloth.actors.aye.p.slice();withCloth.tick(.025);assert(solver.clear(withCloth.actors.aye.p,S.personRadius,p));}assert.equal(withCloth.actors.aye.routeOutcome.status,'blocked');
console.log(JSON.stringify({actualClippedTriangles:solver.triangles,blockedLegal:blocked.length,actualRoute:route,steps,blockedDirectSteps:n,reason:withCloth.actors.aye.routeOutcome.reason,gameChipsUnchanged:true,shaftBlocked:blocked.filter(p=>!withCloth.shaftClear(p,'aye')).length},null,2));
