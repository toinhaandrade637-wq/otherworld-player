// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../../otherworld-player/episodes/ep01/v6'));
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






const sofa=root.getObjectByName('referencePart_sofa'),rows=[];function q(a,p){a.sort((x,y)=>x[0]-y[0]);const n=a.reduce((s,v)=>s+v[1],0);let k=0;for(let v of a){k+=v[1];if(k>=n*p)return v[0]}return a.at(-1)[0];}for(const o of sofa.children){if(!o.isMesh||!/^sofaFabricRound2/.test(o.material?.name))continue;const a=o.geometry.attributes.position,u=o.geometry.attributes.uv,n=o.geometry.index;const du=[],dv=[],topU=[],topV=[],sideU=[],sideV=[];for(let i=0;i<(n?n.count:a.count);i+=3){let ids=[0,1,2].map(k=>n?n.getX(i+k):i+k),p=ids.map(j=>new T.Vector3().fromBufferAttribute(a,j)),uv=ids.map(j=>new T.Vector2().fromBufferAttribute(u,j)),A=p[1].clone().sub(p[0]),B=p[2].clone().sub(p[0]),a0=uv[1].x-uv[0].x,a1=uv[1].y-uv[0].y,b0=uv[2].x-uv[0].x,b1=uv[2].y-uv[0].y,den=a0*b1-a1*b0;if(Math.abs(den)<1e-9)continue;const U=A.clone().multiplyScalar(b1).addScaledVector(B,-a1).multiplyScalar(1/den),V=A.clone().multiplyScalar(-b0).addScaledVector(B,a0).multiplyScalar(1/den);if(U.length()>.0001&&V.length()>.0001){const area=A.clone().cross(B).length()*.5,nn=A.clone().cross(B).normalize(),y=(p[0].y+p[1].y+p[2].y)/3;du.push([U.length(),area]);dv.push([V.length(),area]);if(nn.y>.35&&y>0){topU.push([U.length(),area]);topV.push([V.length(),area]);}else{sideU.push([U.length(),area]);sideV.push([V.length(),area]);}}}rows.push({name:o.name,material:o.material.name,triangles:du.length,metresPerTileU:[.05,.25,.5,.75,.95].map(p=>q(du,p)),metresPerTileV:[.05,.25,.5,.75,.95].map(p=>q(dv,p)),topU:topU.length?[.05,.25,.5,.75,.95].map(p=>q(topU,p)):[],topV:topV.length?[.05,.25,.5,.75,.95].map(p=>q(topV,p)):[],sideU:sideU.length?[.05,.25,.5,.75,.95].map(p=>q(sideU,p)):[],sideV:sideV.length?[.05,.25,.5,.75,.95].map(p=>q(sideV,p)):[]});}console.log(JSON.stringify(rows,null,2));
