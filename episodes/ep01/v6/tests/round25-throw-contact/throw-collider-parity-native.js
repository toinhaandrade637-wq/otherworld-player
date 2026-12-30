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






const cloth=root.getObjectByName('sofaBlueGrayDrapedWovenThrow'),dir=path.resolve(__dirname,'candidate');require(path.join(dir,'physical-space.js'));const meshes=cloth.parent.children.filter(o=>o===cloth||o.name==='sofaWovenThrowBoundHem'),solver=EP01PhysicalSpace.staticClothClearance(T,meshes);const r=new T.Group(),g=new T.Group();g.name='referencePart_sofa';r.add(g);for(const m of meshes){let c=m.clone();c.matrix.copy(m.matrixWorld);c.matrixAutoUpdate=false;g.add(c)}const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root:r});let n=0,mismatch=0,segN=0,segMiss=0,segStrict=0;for(let x=-4.08;x<=-3.67;x+=.005)for(let z=.65;z<=1.16;z+=.005){const p=[x,z];n++;if(solver.clear(p,.012)!==occ.test(p,.012,'micro'))mismatch++;if(n%20===0)for(const [dx,dz] of [[.05,.04],[.05,-.04],[0,.07],[-.07,0]]){const q=[x+dx,z+dz],exact=solver.clear(q,.012,p);let sample=true;for(let k=0;k<=100;k++)if(!occ.test([x+dx*k/100,z+dz*k/100],.012,'micro')){sample=false;break;}segN++;if(exact&&!sample)segMiss++;if(!exact&&sample)segStrict++;}}assert.equal(mismatch,0);assert.equal(segMiss,0);console.log(JSON.stringify({points:n,mismatch,segments:segN,missedCollision:segMiss,strictTangencies:segStrict},null,2));
