// Current authored base-room geometry and native Three ray tests.
// Canvas image pixels, cat/actor models and stage hosts are deliberately
// stubbed; no GPU, live collision or public-input acceptance claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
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
require(path.join(ep,'src/sofa-glass.js'));require(path.join(ep,'src/residence.js'));
const cavity=new T.Group();cavity.position.set(-3.93,EP01Story.floorHeight(EP01Story.anchors.sofa),.35);root.add(cavity);
const foil=new T.Group();foil.position.set(-3.56,.019,.35);root.add(foil);root.updateMatrixWorld(true);
const glassMont=EP01SofaGlass.mount(T,actualWorld,foil);const residential=EP01Residence.fitOut(T,actualWorld,{cavity},TX);root.updateMatrixWorld(true);
assert(glassMont.cup&&residential.shell&&root.getObjectByName('clothTiger')&&root.getObjectByName('deskArchitecturalTimberModel'));



const get=n=>root.getObjectByName(n),all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});
const arr=n=>all.filter(o=>o.name===n),center=o=>o.getWorldPosition(new T.Vector3()),bbox=o=>{let b=new T.Box3().setFromObject(o);return{min:b.min.toArray(),max:b.max.toArray(),span:b.getSize(new T.Vector3()).toArray()}};
const floors=['floorSupport','floor12cmBoards','rug','greenMat'].map(get).filter(Boolean);
function ray(x,z,objects,up=false){let r=new T.Raycaster(new T.Vector3(x,up?-1:2,z),new T.Vector3(0,up?1:-1,0),0,3);return r.intersectObjects(objects,false)[0]||null;}
function samples(c,r){let out=[[c.x,c.z]];for(let f of [.45,.9])for(let i=0;i<12;i++){let a=i*Math.PI/6;out.push([c.x+r*f*Math.cos(a),c.z+r*f*Math.sin(a)])}return out;}
function joint(upper,lower,points){let rows=[];for(const [x,z] of points){let a=ray(x,z,[upper],true),b=ray(x,z,Array.isArray(lower)?lower:[lower]);rows.push({x,z,upper:a?.point.y??null,lower:b?.point.y??null,gap:a&&b?(a.point.y-b.point.y)*1000:null,lowerName:b?.object.name??null});}
 const gaps=rows.filter(a=>a.gap!==null).map(a=>a.gap);return{upper:upper.name||upper.geometry.type,lower:Array.isArray(lower)?lower.map(o=>o.name):lower.name||lower.geometry.type,valid:gaps.length,samples:rows.length,minGapMm:gaps.length?Math.min(...gaps):null,maxGapMm:gaps.length?Math.max(...gaps):null,positiveGapSamples:gaps.filter(v=>v>.1).length,overlapSamples:gaps.filter(v=>v<-.1).length,rows};}
const seats=arr('sofaUpholsterySeat'),backs=all.filter(o=>o.name.startsWith('sofaTailoredBackPanel')),pillows=arr('sofaUpholsteryLoosePillow');
function project(objs,axes,depth){
 const out=[];
 for(const o of objs){let g=o.geometry,a=g.attributes.position,ind=g.index?.array,verts=Array.from({length:a.count},(_,i)=>{let p=o.localToWorld(new T.Vector3().fromBufferAttribute(a,i));return [p.dot(axes[0]),p.dot(axes[1]),p.dot(depth)];});
 for(let i=0;i<(ind?.length||a.count);i+=3){let v=[0,1,2].map(j=>verts[ind?ind[i+j]:i+j]),[A,B,C]=v,den=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(den)<1e-14)continue;if(den<0){[v[1],v[2]]=[v[2],v[1]];den=-den;}out.push({v,den,min:[Math.min(...v.map(p=>p[0])),Math.min(...v.map(p=>p[1]))],max:[Math.max(...v.map(p=>p[0])),Math.max(...v.map(p=>p[1]))]});}
 }return out;
}
function clip(subject,tri){let result=subject;for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],line=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),old=result;result=[];for(let j=0;j<old.length;j++){let u=old[j],v=old[(j+1)%old.length],du=line(u),dv=line(v),iu=du>=-1e-12,iv=dv>=-1e-12;if(iu)result.push(u);if(iu!==iv){let t=du/(du-dv);result.push([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1]),u[2]+t*(v[2]-u[2])]);}}if(!result.length)return result;}return result;}
function exact(pillow,other,axes,depth,reverse){
 const A=project([pillow],axes,depth),B=project(other,axes,depth),grid=new Map(),size=.025,key=(x,y)=>x+','+y,cell=t=>[Math.floor(t.min[0]/size),Math.floor(t.max[0]/size),Math.floor(t.min[1]/size),Math.floor(t.max[1]/size)];
 for(const b of B){let [x0,x1,y0,y1]=cell(b);for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){let k=key(x,y);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}}
 let max=-Infinity,maxContact=null,pairs=0,overlap=0,positive=0,points=0,near=0;
 for(const a of A){let [x0,x1,y0,y1]=cell(a),seen=new Set();for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(const b of grid.get(key(x,y))||[]){if(seen.has(b))continue;seen.add(b);if(b.min[0]>a.max[0]||b.max[0]<a.min[0]||b.min[1]>a.max[1]||b.max[1]<a.min[1])continue;pairs++;
 const pol=clip(a.v,b.v);if(!pol.length)continue;overlap++;
 let pairMax=-Infinity;for(const q of pol){const [u,v,w]=b.v,alpha=((v[0]-q[0])*(w[1]-q[1])-(v[1]-q[1])*(w[0]-q[0]))/b.den,beta=((w[0]-q[0])*(u[1]-q[1])-(w[1]-q[1])*(u[0]-q[0]))/b.den,gamma=1-alpha-beta,d=alpha*u[2]+beta*v[2]+gamma*w[2],gap=reverse?q[2]-d:d-q[2];points++;if(gap>pairMax)pairMax=gap;if(gap>max){max=gap;maxContact=axes[0].clone().multiplyScalar(q[0]).addScaledVector(axes[1],q[1]).addScaledVector(depth,q[2]).toArray();}}
 if(pairMax>1e-6)positive++;if(pairMax>-.002)near++;
 }}
 return{max,contact:maxContact,pillowTriangles:A.length,supportTriangles:B.length,pairs,overlap,points,positive,near};
}
function solidInfo(o){const g=o.geometry,a=g.attributes.position,ind=g.index.array,verts=Array.from({length:a.count},(_,i)=>o.localToWorld(new T.Vector3().fromBufferAttribute(a,i))),edges=new Map();let vol=0,weighted=new T.Vector3(),ref=center(o),minArea=Infinity,degenerate=0;
const key=p=>p.toArray().map(x=>Math.round(x*1e7)).join(',');
for(let i=0;i<ind.length;i+=3){const [A,B,C]=[0,1,2].map(j=>verts[ind[i+j]]),keys=[A,B,C].map(key);if(new Set(keys).size<3){degenerate++;continue;}let d=A.clone().sub(ref).dot(B.clone().sub(ref).cross(C.clone().sub(ref)))/6;vol+=d;weighted.addScaledVector(A.clone().add(B).add(C).add(ref).multiplyScalar(.25),d);
for(let j=0;j<3;j++){let a=keys[j],b=keys[(j+1)%3],k=a<b?a+'|'+b:b+'|'+a;edges.set(k,(edges.get(k)||0)+1);}
}return {volume:Math.abs(vol),com:weighted.multiplyScalar(1/vol).toArray(),unpairedEdges:[...edges.values()].filter(n=>n!==2).length,weldedEdges:edges.size,degenerate};}
const out=[],Y=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0),Z=new T.Vector3(0,0,1);
for(const p of pillows){const orig=center(p),n=new T.Vector3(0,0,1).transformDirection(new T.Matrix4().makeRotationY(p.rotation.y)),support=EP01Layout.OBSTACLES.filter(o=>o.id.startsWith('sofa_')).find(o=>Math.hypot(orig.x-o.x,orig.z-o.z)<.2);if(n.dot(orig.clone().sub(new T.Vector3(support.x,orig.y,support.z)))<0)n.negate();const side=new T.Vector3(n.z,0,-n.x),localSeat=seats.filter(o=>center(o).distanceTo(orig)<1.6),localBack=backs.filter(o=>new T.Box3().setFromObject(o).distanceToPoint(orig)<1),
 measure=()=>({seat:exact(p,localSeat,[X,Z],Y,false),back:exact(p,localBack,[side,Y],n,true)});
 const values=new URLSearchParams(location.search).getAll('sofaPillowFit');
 const fitted=process.env.EP01_EXPECT_PILLOW_FIT!==undefined?process.env.EP01_EXPECT_PILLOW_FIT==='1':values.length===0||values.length===1&&values[0]==='seated';
 const final=measure(),pos=center(p),seatC=new T.Vector3(...final.seat.contact),backC=new T.Vector3(...final.back.contact),h=backC.y-seatC.y,solid=solidInfo(p),lever=n.dot(seatC.clone().sub(new T.Vector3(...solid.com)));
 if(fitted){assert(final.seat.max<0&&final.seat.max>-.00010);assert(final.back.max<0&&final.back.max>-.00010);assert.equal(final.seat.positive,0);assert.equal(final.back.positive,0);assert(h>.09&&lever<-.01&&-lever/h<.20);}
 else{assert(final.seat.max>.075);assert(final.back.max>.04);}
 assert.equal(solid.unpairedEdges,0);assert(solid.volume>.014&&solid.volume<.015);
 const b=new T.Box3().setFromObject(p),otherTouch=all.filter(o=>o!==p&&!seats.includes(o)&&!backs.includes(o)&&new T.Box3().setFromObject(o).intersectsBox(b)).map(o=>o.name||o.geometry.type);
 if(fitted)assert.deepEqual(otherTouch,[]);
 out.push({index:pillows.indexOf(p),position:pos.toArray(),angle:p.rotation.x,solid,stability:{heightOfBackContact:h,seatLever:lever,frictionRatio:-lever/h},final,otherTouch,dimensions:b.getSize(new T.Vector3()).toArray()});
}
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),meshBytes=(o,pose=true)=>{const g=o.geometry,d=crypto.createHash('sha256');d.update(JSON.stringify([o.name,o.material.name,pose?o.matrixWorld.elements:[],o.material.color?.toArray(),o.material.roughness,o.material.metalness]));for(const k of Object.keys(g.attributes).sort()){d.update(k);d.update(Buffer.from(g.attributes[k].array.buffer,g.attributes[k].array.byteOffset,g.attributes[k].array.byteLength));}if(g.index)d.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));return d.digest('hex');};
require(path.join(ep,'src/physical-space.js'));
const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root}),routeGrid=[];
for(const mode of ['human','micro']){const r=mode==='human'?.20:.014,bits=[],route={};
 for(let x=-5.1;x<=-2.7;x+=.04)for(let z=-1.9;z<=.25;z+=.04)bits.push(occ.test([x,z],r,mode)?1:0);
 for(const key of Object.keys(EP01Space.routes)){const b=[];for(let i=0;i<=200;i++)b.push(occ.test(EP01Space.routePosition(key,i/200),r,mode)?1:0);route[key]={count:b.reduce((a,b)=>a+b,0),samples:b.length,sha:hash(Buffer.from(b))};}
 routeGrid.push({mode,samples:bits.length,legal:bits.reduce((a,b)=>a+b,0),sha:hash(Buffer.from(bits)),route});
}
console.log(JSON.stringify({scope:'actual authored room and actual native indexed disjoint surface projection/triangle clipping; canvas pixels, cat/actor and stage hosts mocked; not WebGL or public walk acceptance',sourceSHA:hash(fs.readFileSync(candidate)),query:location.search,othersSHA:hash(all.filter(o=>!pillows.includes(o)).map(o=>meshBytes(o)).join()),pillowGeometrySHA:pillows.map(o=>meshBytes(o,false)),meshCount:all.length,routeGrid,out},null,2));
