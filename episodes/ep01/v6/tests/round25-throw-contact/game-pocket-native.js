// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../otherworld-player/episodes/ep01/v6'));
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






const cloth=root.getObjectByName('sofaBlueGrayDrapedWovenThrow'),dir=path.resolve(__dirname,'candidate');require(path.join(dir,'physical-space.js'));const collider=EP01PhysicalSpace.staticClothClearance(T,cloth.parent.children.filter(o=>o===cloth||o.name==='sofaWovenThrowBoundHem')),S=EP01Space,D=EP01Story,r=S.personRadius;const step=.01,minX=-5.3,maxX=-3.0,minZ=.10,maxZ=2.95,nx=Math.floor((maxX-minX)/step)+1,nz=Math.floor((maxZ-minZ)/step)+1,N=nx*nz,pt=i=>[minX+i%nx*step,minZ+Math.floor(i/nx)*step];const legal0=Uint8Array.from({length:N},(_,i)=>S.legal(pt(i))?1:0),legal1=Uint8Array.from({length:N},(_,i)=>legal0[i]&&collider.clear(pt(i),r)?1:0);function swept(a,b,withCloth){let d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.max(1,Math.ceil(d/.0025));for(let i=0;i<=n;i++)if(!S.legal([a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n]))return false;return !withCloth||collider.clear(b,r,a)}
function components(legal,withCloth){const comp=new Int32Array(N).fill(-1),rows=[];for(let i=0;i<N;i++){if(!legal[i]||comp[i]>=0)continue;const k=rows.length,q=[i];comp[i]=k;let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(let j=0;j<q.length;j++){let u=q[j],x=u%nx,z=Math.floor(u/nx),p=pt(u);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){let a=x+dx,b=z+dz;if(a<0||a>=nx||b<0||b>=nz)continue;let v=b*nx+a;if(!legal[v]||comp[v]>=0||!swept(p,pt(v),withCloth))continue;comp[v]=k;q.push(v);}}rows.push({id:k,count:q.length,box:[x0,z0,x1,z1],points:q});}return{comp,rows};}
const B=components(legal0,false),A=components(legal1,true);const newPockets=[];for(const row of A.rows){let old=new Set(row.points.map(i=>B.comp[i]));if(old.size!==1)continue;let parent=[...old][0],siblings=A.rows.filter(q=>q.points.some(i=>B.comp[i]===parent)).sort((a,b)=>b.count-a.count);if(siblings[0]!==row)newPockets.push({id:row.id,count:row.count,box:row.box,parent,Bcount:B.rows[parent].count});}
const marks=[];for(let id of D.ids)for(let t of [-11,71,477])marks.push({id,label:'live '+t,p:t===71&&id==='lin'?[-3.825,.438]:D.liveAt(id,t).p});marks.push({id:'reflector',p:[-3.547,.35]},{id:'mouth',p:[-3.82,.35]},{id:'safe-cat',p:[-3.65,.50]});const results=[];const nearest=(p,legal,comp)=>{let best=-1,d=Infinity;for(let i=0;i<N;i++){if(!legal[i])continue;const a=pt(i),q=Math.hypot(p[0]-a[0],p[1]-a[1]);if(q<d){d=q;best=i;}}return best>=0?{point:pt(best),distance:d,component:comp[best]}:null;};for(const m of marks){if(m.p[0]<minX||m.p[0]>maxX||m.p[1]<minZ||m.p[1]>maxZ)continue;const before=nearest(m.p,legal0,B.comp),after=nearest(m.p,legal1,A.comp);results.push({...m,declaredLegal:S.legal(m.p),clothClear:collider.clear(m.p,r),before,after,newPocket:newPockets.some(q=>q.id===after.component)});}
assert(results.every(x=>!x.newPocket&&x.clothClear));console.log(JSON.stringify({scope:'native actual cloth triangles + existing conservative gameplay static path rule only; 10mm local grid 2.5mm swept adjacency. Dynamic actors, prop gates independently tested in actual first chain.',N,newlyBlocked:legal0.reduce((n,v,i)=>n+(v&&!legal1[i]?1:0),0),oldComponents:B.rows.map(({points,...q})=>q),newComponents:A.rows.map(({points,...q})=>q),newPockets,officialMarks:results},null,2));
