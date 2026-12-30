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





const toy=root.getObjectByName('clothTiger'),seat=root.getObjectByName('corduroySeat'),chair=seat.parent;const parts=[];toy.traverse(o=>{if(o.isMesh)parts.push(o)});
const A=seat.geometry.attributes.position,I=seat.geometry.index;const vertices=[];for(let i=0;i<A.count;i++)vertices.push(chair.worldToLocal(seat.localToWorld(new T.Vector3().fromBufferAttribute(A,i))));const tris=[];for(let i=0;i<(I?I.count:A.count);i+=3){let a=vertices[I?I.getX(i):i],b=vertices[I?I.getX(i+1):i+1],c=vertices[I?I.getX(i+2):i+2];if(Math.min(a.x,b.x,c.x)>.13||Math.max(a.x,b.x,c.x)<-.32||Math.min(a.z,b.z,c.z)>.31||Math.max(a.z,b.z,c.z)<-.14)continue;let D=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(D)<1e-11)continue;tris.push({a,b,c,D});}
const height=(x,z)=>{let max=-Infinity;for(let {a,b,c,D} of tris){let u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/D,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/D;if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7)max=Math.max(max,u*a.y+v*b.y+(1-u-v)*c.y)}return max};
const samples=[0,5,16].map(j=>{const p=parts[j],a=p.geometry.attributes.position,pts=[];for(let i=0;i<a.count;i++){const v=new T.Vector3().fromBufferAttribute(a,i);if(v.y>-.5)continue;p.updateMatrix();pts.push(v.applyMatrix4(p.matrix));}return pts;});
const allSamples=parts.slice(0,32).map(p=>{const a=p.geometry.attributes.position;p.updateMatrix();const pts=[];for(let i=0;i<a.count;i++)pts.push(new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(p.matrix));return pts;});
function minGap(pts){let min=Infinity,point=null;for(let v of pts){let p=v.clone().applyMatrix4(toy.matrix),h=height(p.x,p.z),g=p.y-h;if(g<min){min=g;point=p;}}return {gap:min,p:point.toArray()};}
function set(q){toy.position.y=q[0];toy.rotation.set(0,.92,0);toy.rotateX(q[1]);toy.rotateZ(q[2]);toy.updateMatrix();toy.updateWorldMatrix(true,true);return samples.map(minGap);}
const base=[toy.position.y,0,0];let q=base.slice(),before=set(q).map(r=>r.gap),steps=[];
function solve(m,b){m=m.map((r,i)=>r.concat(b[i]));for(let k=0;k<3;k++){let k2=k;for(let j=k+1;j<3;j++)if(Math.abs(m[j][k])>Math.abs(m[k2][k]))k2=j;[m[k],m[k2]]=[m[k2],m[k]];let d=m[k][k];for(let j=k;j<4;j++)m[k][j]/=d;for(let i=0;i<3;i++)if(i!==k){let t=m[i][k];for(let j=k;j<4;j++)m[i][j]-=t*m[k][j];}}return m.map(r=>r[3]);}
for(let j=0;j<6;j++){const g=set(q).map(r=>r.gap),J=[[],[],[]];for(let k=0;k<3;k++){let t=q.slice();t[k]+=.0001;const n=set(t).map(r=>r.gap);for(let i=0;i<3;i++)J[i][k]=(n[i]-g[i])/.0001;}let delta=solve(J,g.map(v=>-.002-v));q=q.map((v,i)=>v+delta[i]);steps.push({q:q.slice(),g});if(Math.max(...delta.map(Math.abs))<.00001)break;}
const after=set(q),all=allSamples.map(minGap);
const contact=[];for(let i of [0,5,16]) for(const v of allSamples[i]){const p=v.clone().applyMatrix4(toy.matrix),g=p.y-height(p.x,p.z);if(g<=.0005)contact.push([p.x,p.z]);}
function hull(a){const c=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);a=a.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const l=[],u=[];for(const p of a){while(l.length>1&&c(l.at(-2),l.at(-1),p)<=0)l.pop();l.push(p);}for(const p of a.reverse()){while(u.length>1&&c(u.at(-2),u.at(-1),p)<=0)u.pop();u.push(p);}return l.slice(0,-1).concat(u.slice(0,-1));}
// Equal-density solid union approximation only, not inferred textile mass.
const spheres=parts.filter(p=>p.geometry.type==='SphereGeometry').map(p=>p.matrix.clone().invert());let N=0,com=new T.Vector3();for(let x=-.13;x<=.13;x+=.004)for(let y=-.008;y<.32;y+=.004)for(let z=-.11;z<.14;z+=.004){const p=new T.Vector3(x,y,z);if(spheres.some(m=>p.clone().applyMatrix4(m).lengthSq()<=1)){N++;com.add(p);}}com.divideScalar(N);com.applyMatrix4(toy.matrix);const h=hull(contact),margins=h.map((p,i)=>{let q=h[(i+1)%h.length],dx=q[0]-p[0],dz=q[1]-p[1];return (dx*(com.z-p[1])-dz*(com.x-p[0]))/Math.hypot(dx,dz)});
// Exact independent native downward rays at fitted minimum support points.
const real=after.map(r=>{const w=chair.localToWorld(new T.Vector3(...r.p)),h=new T.Raycaster(new T.Vector3(w.x,2,w.z),new T.Vector3(0,-1,0)).intersectObject(seat,false)[0];return (w.y-h.point.y)*1000;});
console.log(JSON.stringify({triangles:tris.length,base,before,q,steps,after,real,all,contactCount:contact.length,hull:h,uniformVolumeProxyN:N,uniformVolumeCOM:com.toArray(),supportMarginMm:Math.min(...margins)*1000},null,2));
