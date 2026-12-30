// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,putImageData:(im)=>{c._pixels=im.data.slice()},getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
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





const H=()=>crypto.createHash('sha256'),hash=x=>H().update(x).digest('hex'),blanket=root.getObjectByName('sofaBlueGrayDrapedWovenThrow'),M=blanket.material;const maps={};for(const key of ['map','normalMap','roughnessMap']){const t=M[key],a=t.image._pixels||t.image.data;const min=[255,255,255],max=[0,0,0],mean=[0,0,0];for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++){min[k]=Math.min(min[k],a[i+k]);max[k]=Math.max(max[k],a[i+k]);mean[k]+=a[i+k]/(a.length/4);}maps[key]={width:t.image.width,height:t.image.height,sha:hash(Buffer.from(a)),min,max,mean,colorSpace:t.colorSpace,wrapS:t.wrapS,wrapT:t.wrapT};}const others=[];root.traverse(o=>{if(o.isMesh){let attrs=Object.keys(o.geometry.attributes).sort().map(k=>[k,hash(Buffer.from(o.geometry.attributes[k].array.buffer))]);others.push([o.name,o.matrixWorld.elements,attrs,o.geometry.index?hash(Buffer.from(o.geometry.index.array.buffer)):null,o===blanket?'excluded':o.material?.name]);}});console.log(JSON.stringify({source:hash(fs.readFileSync(candidate)),maps,normalScale:M.normalScale.toArray(),specular:M.specularIntensity,sheen:M.sheen,ref:M.userData.referenceKnit,geometryHash:hash(JSON.stringify(others)),physicalDrape:blanket.userData.physicalDrape},null,2));
