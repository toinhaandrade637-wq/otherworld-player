// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})})};
global.EP01Layout=require(path.join(ep,'src/layout.js'));global.EP01Space=require(path.join(ep,'src/space.js'));global.EP01Story=require(path.join(ep,'src/story.js'));
require(path.join(ep,'assets/models/desk-details.js'));
global.EP01Cat={build:()=>({group:new T.Group()})};
global.EP07Characters={create:()=>({make:(_id,parent)=>{const m=new T.Group();parent.add(m);return m;},profile:()=>({height:1.7})})};
let tex=Object.create(null);const TX=new Proxy(tex,{get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
require(candidate);
const {root}=global.buildEP01World(T,EP01Layout,TX);root.updateMatrixWorld(true);


require(path.join(ep,'src/physical-space.js'));
const wrapped={root},occ=new EP01PhysicalSpace.SceneOccupancy(T,wrapped),rows=[];
for(let mode of ['human','micro']){let r=mode==='human'?.20:.014,points=[];for(let x=-7.6;x<=7.61;x+=.19)for(let z=-4.1;z<=4.11;z+=.19)points.push([x,z]);for(let x=-5.3;x<=-1.2;x+=.047)for(let z=-2.2;z<=2.3;z+=.047)points.push([x,z]);let bits=[],hits=[];for(let p of points){const ok=occ.test(p,r,mode);bits.push(ok?1:0);hits.push(ok?null:occ.lastHit?.name||null)}rows.push({mode,points,bits,hits,samples:bits.length,blocked:bits.filter(v=>!v).length});}
console.log(JSON.stringify({query:location.search,sourceSHA256:crypto.createHash('sha256').update(fs.readFileSync(candidate)).digest('hex'),rows}));
