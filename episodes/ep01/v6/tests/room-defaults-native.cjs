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
const desk=get('writingDeskStructure'),slab=get('deskStoneSlab'),legs=arr('deskStonePedestal'),deskResults={slab:bbox(slab),legs:legs.map(o=>({box:bbox(o),floor:joint(o,floors,samples(center(o),.244)),slab:joint(slab,o,samples(center(o),.177))}))};
const ot=EP01Layout.OBSTACLES.find(x=>x.id==='orange_table'),tab=get('orangeTableStructure'),felt=get('orangeTableFeltFoot'),base=get('orangeTablePaintedPedestal'),plate=get('orangeTableMountingPlate'),top=get('orangeTablePaintedSolidTop');
const coaster=get('orangeTablePaperCoaster')||all.find(o=>o.geometry?.parameters?.radiusTop===.054&&Math.abs(o.position.x-(ot.x-.16))<1e-5&&Math.abs(o.position.z-(ot.z+.11))<1e-5);
const glass=get('orangeTableDrinkGlass')||tab.children.find(o=>o.geometry?.type==='LatheGeometry'&&o.material?.transparent);
assert(coaster&&glass);
const tableResults={top:bbox(top),base:bbox(base),floor:joint(felt,floors,samples(center(felt),.22)),felt:joint(base,felt,samples(center(base),.208)),plate:joint(plate,base,samples(center(plate),.182)),topJoint:joint(top,plate,samples(center(plate),.182)),coaster:joint(coaster,top,samples(center(coaster),.05)),glass:joint(glass,coaster,samples(center(glass),.025)),coasterParent:coaster.parent.name};
const sofa=get('referencePart_sofa'),foundation=get('sofaUpholsteryBase'),foots=arr('sofaLoadFoot'),pads=arr('sofaLoadFootPad');
const sofaResults={foot:foots.map((o,i)=>({pos:center(o).toArray(),floor:joint(pads[i],floors,samples(center(pads[i]),.033)),pad:joint(o,pads[i],samples(center(o),.031)),foundation:joint(foundation,o,samples(center(o),.031))}))};
const egg=get('eggChairStructure'),e=n=>get(n),seat=e('eggChairSeatCushion'),deck=e('eggChairLoadBearingSeatPan'),shellOut=e('eggChairOuterShell'),shellInner=e('eggChairInnerShell'),rim=e('eggCutEdgeRim'),back=e('eggChairBackCushion'),ped=e('eggChairSwivelPedestal'),bearing=e('eggChairBearing'),cup=e('eggChairIntegratedLoadCup');
const hit=(p,d,objects,far=3)=>{const a=egg.localToWorld(new T.Vector3(...p)),v=new T.Vector3(...d).transformDirection(egg.matrixWorld),r=new T.Raycaster(a,v,0,far),q=r.intersectObjects(objects,false)[0];return q?{name:q.object.name,local:egg.worldToLocal(q.point.clone()).toArray()}:null};
const seatCenter=hit([0,.85,.04],[0,-1,0],[seat],.75),hip=[],feet=[];
for(const x of [-.225,-.15,0,.15,.225])for(const y of [.48,.54,.61,.68,.75]){const q=hit([x,y,.78],[0,0,-1],[shellOut,shellInner,rim,back,seat],1.4);hip.push({x,y,clear:!q||q.local[2]<.12})}
for(const x of [-.14,.14])for(const z of [.44,.50,.57,.65,.74])for(const y of [.06,.15,.25,.35]){const q=hit([x,y,.83],[0,0,-1],[shellOut,shellInner,rim,deck,seat],.83-z);feet.push({x,y,z,clear:!q})}
const deckPoints=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){let x=i*.04,z=.04+j*.035,p=egg.localToWorld(new T.Vector3(x,0,z));deckPoints.push([p.x,p.z]);}
const geom=seat.geometry.attributes.position,er=egg.userData.ergonomics;let outsideInner=[],outsideOuter=[];
const axis=new T.Vector3(0,Math.sin(Math.PI/15),Math.cos(Math.PI/15));
for(let i=0;i<geom.count;i++){const p=egg.worldToLocal(seat.localToWorld(new T.Vector3().fromBufferAttribute(geom,i))),v=p.clone().sub(new T.Vector3(0,er.shellCenterY,0)),r=v.length(),angle=Math.acos(v.clone().normalize().dot(axis));if(angle>=Math.PI*.35){if(r>er.innerRadius+.0001)outsideInner.push({i,r:r-er.innerRadius,p:p.toArray()});if(r>er.outerRadius+.0001)outsideOuter.push({i,r:r-er.outerRadius,p:p.toArray()});}}
require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root});let doorPath=[];for(let x=5.30;x<=7.65;x+=.025)doorPath.push({x,z:EP01Layout.ENTRY.centerZ,clear:occ.test([x,EP01Layout.ENTRY.centerZ],.20,'human')});
const eggResults={seat:bbox(seat),shell:bbox(shellOut),deck:bbox(deck),doorDistanceMm:(EP01Layout.ENTRY.centerX-bbox(shellOut).max[0])*1000,centerSeatLocalY:seatCenter?.local[1],hipSamples:hip.length,hipBlocked:hip.filter(v=>!v.clear),footSamples:feet.length,footBlocked:feet.filter(v=>!v.clear),doorPathSamples:doorPath.length,doorPathBlocked:doorPath.filter(v=>!v.clear),floor:joint(ped,floors,samples(center(ped),.267)),bearing:joint(bearing,ped,samples(center(bearing),.055)),cup:joint(cup,bearing,samples(center(bearing),.055)),shell:joint(shellOut,cup,samples(center(cup),.07)),seatDeck:joint(seat,deck,deckPoints),seatVerticesOutsideInner:outsideInner.length,seatVerticesOutsideOuter:outsideOuter.length,maxOutsideInnerMm:1000*Math.max(0,...outsideInner.map(v=>v.r)),maxOutsideOuterMm:1000*Math.max(0,...outsideOuter.map(v=>v.r)),seatOutsideOuter:outsideOuter};

const localBounds=o=>{let b=new T.Box3(),p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)b.expandByPoint(egg.worldToLocal(o.localToWorld(new T.Vector3().fromBufferAttribute(p,i))));return {min:b.min.toArray(),max:b.max.toArray(),span:b.getSize(new T.Vector3()).toArray()};};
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

const xAxis=new T.Vector3(1,0,0).transformDirection(egg.matrixWorld),yAxis=new T.Vector3(0,1,0),zAxis=new T.Vector3(0,0,1).transformDirection(egg.matrixWorld);
const backSeat=exact(seat,[back],[xAxis,yAxis],zAxis,false),seatPan=exact(seat,[deck],[xAxis,zAxis],yAxis,false);
const hipContact=[];
for(let x=-.18;x<=.1801;x+=.03)for(let z=-.12;z<=.1201;z+=.03){let a=egg.localToWorld(new T.Vector3(x,0,z)),q=joint(seat,deck,[[a.x,a.z]]);hipContact.push({x,z,gapMm:q.rows[0].gap});}
const local=p=>egg.worldToLocal(new T.Vector3(...p)).toArray();

const flag=new URLSearchParams(location.search).getAll('eggSeat'),expected=process.env.EP01_EXPECT_JOINED!==undefined?process.env.EP01_EXPECT_JOINED==='1':flag.length===0||flag.length===1&&flag[0]==='joined';
assert.equal(!!egg.userData.joinedSeatCandidate,expected);assert.equal(backSeat.positive,0);assert.equal(eggResults.seatVerticesOutsideInner,0);assert.equal(eggResults.seatVerticesOutsideOuter,0);assert(hipContact.filter(r=>r.gapMm!==null).length===114&&hipContact.filter(r=>r.gapMm!==null).every(r=>r.gapMm<0));
if(expected)assert(backSeat.max<0&&backSeat.max>-.008);else assert(backSeat.max<-.115);
const floorProof=eggResults.floor;assert(floorProof.valid===25&&Math.abs(floorProof.minGapMm)<1e-7&&Math.abs(floorProof.maxGapMm)<1e-7);
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),hashMesh=(o,geometryPose=true)=>{const d=crypto.createHash('sha256');d.update(JSON.stringify([o.name,o.matrixWorld.elements,o.material.name,o.material.color?.toArray(),o.material.roughness,o.material.metalness]));for(const [k,a]of Object.entries(o.geometry.attributes)){d.update(k);d.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(o.geometry.index)d.update(Buffer.from(o.geometry.index.array.buffer));return d.digest('hex');};
const consoleTop=get('consoleTop'),consoleBase=get('consoleInsetPlinth'),stands=[];
const speakerGroups=root.children.filter(o=>o.name==='consoleInsetSpeakerStructure'),oldSpeakers=root.children.filter(o=>o.isMesh&&o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===.32&&o.geometry.parameters.height===.53);
const supportPoints=(mesh,w,d)=>{let rows=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){let p=mesh.localToWorld(new T.Vector3(i*w*.18,0,j*d*.18));rows.push([p.x,p.z]);}return rows;};
let parts=[];
for(const g of speakerGroups){
 const a=n=>g.getObjectByName(n),base=a('consoleSpeakerStandBase'),post=a('consoleSpeakerStandPost'),top=a('consoleSpeakerStandTop'),body=a('consoleSpeakerCase'),grille=a('consoleSpeakerGrille'),drivers=g.children.filter(o=>o.geometry.type==='CylinderGeometry');
 const b=new T.Box3().setFromObject(g),broad=all.filter(o=>o.parent!==g&&new T.Box3().setFromObject(o).intersectsBox(b)&&!floors.includes(o)&&!o.userData.nonSolidDecal),tri=new T.Triangle();
 const other=broad.filter(o=>{const p=o.geometry.attributes.position,ix=o.geometry.index;for(let i=0;i<(ix?ix.count:p.count);i+=3){for(const [j,v]of [[0,tri.a],[1,tri.b],[2,tri.c]])v.fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);if(b.intersectsTriangle(tri))return true;}return false;}); 
 const contacts={floor:joint(base,floors,supportPoints(base,.46,.37)),post:joint(post,base,supportPoints(post,.20,.18)),top:joint(top,post,supportPoints(post,.20,.18)),case:joint(body,top,supportPoints(body,.32,.24))};
 for(const k of Object.keys(contacts)){assert.equal(contacts[k].valid,25);assert(contacts[k].maxGapMm<.001);}
 assert.deepEqual(other.map(o=>o.name),[]);
 const probe=EP01Layout.OBSTACLES.find(o=>o.id==='console_speaker_'+(g.position.x<0?'left':'right'));assert(probe&&Math.abs(probe.x0-b.min.x)<1e-6&&Math.abs(probe.z1-b.max.z)<1e-6);
 let beltMinimum=Infinity;for(let x=b.min.x;x<=b.max.x+1e-8;x+=.005)for(let z=b.min.z;z<=b.max.z+1e-8;z+=.005)beltMinimum=Math.min(beltMinimum,EP01Space.beltClearance([x,z]));assert(beltMinimum>.05);
 const bad=[],surfaceOnlyLegal=[];for(const [x,z]of supportPoints(base,.46,.37))for(const mode of ['human','micro']){const r=mode==='human'?.20:.014,clear=occ.test([x,z],r,mode);if(clear)surfaceOnlyLegal.push([x,z,mode]);if(clear&&EP01Space.obstacleClearance([x,z])>=r+1e-6)bad.push([x,z,mode]);}
 assert.deepEqual(bad,[]);
 stands.push({position:g.position.toArray(),bounds:bbox(g),contacts,caseToGrilleGap:bbox(grille).min[2]-bbox(body).max[2],driverGaps:drivers.map(o=>bbox(o).min[2]-bbox(grille).max[2]),consoleClearance:g.position.x<0?bbox(consoleTop).min[0]-b.max.x:b.min.x-bbox(consoleTop).max[0],otherIntersection:other.map(o=>o.name),positiveCombinedBlocks:50,surfaceOnlyLegal:surfaceOnlyLegal.length,beltMinimum});parts.push(...g.children);
}
const speakerSelector=new URLSearchParams(location.search),values=speakerSelector.getAll('consoleSpeakerStands'),expectedSpeaker=process.env.EP01_EXPECT_SEPARATE!==undefined?process.env.EP01_EXPECT_SEPARATE==='1':(values.length===0||values.length===1&&values[0]==='separate')&&speakerSelector.get('consoleProps')!=='legacy';
assert.equal(EP01Layout.CONSOLE_SPEAKERS?.enabled??false,expectedSpeaker);
if(expectedSpeaker)assert.equal(stands.length,2);else assert.equal(oldSpeakers.length,2);
for(const o of oldSpeakers){let p=center(o);parts.push(o,...root.children.filter(m=>m.isMesh&&Math.abs(m.position.x-p.x)<1e-6&&(m.geometry?.parameters?.height===.46&&m.geometry?.parameters?.width===.27||m.geometry?.parameters?.radiusTop===.066))); }

const others=all.filter(o=>o!==seat&&o!==deck&&!parts.includes(o)),othersSHA=hash(others.map(o=>hashMesh(o)).join());
const route=[],front=egg.localToWorld(new T.Vector3(0,0,.82)),entry=[7.55,EP01Layout.ENTRY.centerZ],goal=[front.x,front.z],step=.05;
const gx=p=>Math.round((p[0]-2.8)/step),gz=p=>Math.round((p[1]-1.6)/step),point=(x,z)=>[2.8+x*step,1.6+z*step],key=(x,z)=>x+','+z;
const start=[gx(entry),gz(entry)],dest=[gx(goal),gz(goal)],queue=[start],from=new Map([[key(...start),null]]),seen=new Map();let found=false;
const pathLegal=p=>EP01Space.obstacleClearance(p)>=.200001&&occ.test(p,.20,'human'),clear=(x,z)=>{let k=key(x,z);if(!seen.has(k))seen.set(k,pathLegal(point(x,z)));return seen.get(k);};
while(queue.length){const [x,z]=queue.shift();if(x===dest[0]&&z===dest[1]){found=true;break;}for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){let a=x+dx,b=z+dz,k=key(a,b);if(a<0||a>100||b<0||b>53||from.has(k)||!clear(a,b))continue;from.set(k,[x,z]);queue.push([a,b]);}}
if(found){let at=dest;while(at){route.push(point(...at));at=from.get(key(...at));}route.reverse();}
assert(found&&pathLegal(entry)&&pathLegal(goal));route.push(goal);let routeSamples=[];for(let i=1;i<route.length;i++){let a=route[i-1],b=route[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.01);for(let j=0;j<=n;j++){let u=j/n,p=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];routeSamples.push(pathLegal(p));}}assert(routeSamples.every(Boolean));
const grids=[];for(const mode of ['human','micro']){const r=mode==='human'?.20:.014,bits=[],allRoutes={};for(let x=3.4;x<=5.7;x+=.05)for(let z=2.6;z<=4.42;z+=.05){let p=[x,z];bits.push(occ.test(p,r,mode)&&EP01Space.obstacleClearance(p)>=r+1e-6?1:0);}for(const k of Object.keys(EP01Space.routes)){const v=[];for(let i=0;i<=200;i++){const p=EP01Space.routePosition(k,i/200);v.push(occ.test(p,r,mode)&&EP01Space.obstacleClearance(p)>=r+1e-6?1:0);}allRoutes[k]={n:v.length,sha:hash(Buffer.from(v))};}const corridor=[];for(let x=-7.5;x<=7.5;x+=.01){let p=[x,-3.70];corridor.push(occ.test(p,r,mode)&&EP01Space.obstacleClearance(p)>=r+1e-6?1:0);}
grids.push({mode,count:bits.length,sha:hash(Buffer.from(bits)),legal:bits.reduce((a,b)=>a+b,0),allRoutes,corridor:{count:corridor.length,legal:corridor.reduce((a,b)=>a+b,0),sha:hash(Buffer.from(corridor))}});}
const doorRows=[];let minDoor=Infinity;for(let a=0;a<=92;a+=2){actualWorld.hooks.entryDoor.setDegrees(a);root.updateMatrixWorld(true);const b=new T.Box3().setFromObject(egg);let min=Math.min(...actualWorld.hooks.entryDoor.leaves.map(o=>{const t=new T.Box3().setFromObject(o);return Math.hypot(Math.max(0,t.min.x-b.max.x,b.min.x-t.max.x),Math.max(0,t.min.z-b.max.z,b.min.z-t.max.z));}));minDoor=Math.min(minDoor,min);doorRows.push(min);}actualWorld.hooks.entryDoor.setDegrees(0);assert(minDoor>1.9);
const hipGaps=hipContact.map(r=>r.gapMm).filter(x=>x!==null);
console.log(JSON.stringify({scope:'actual integrated R67/R66 chair + speaker geometry, native triangle contact, actual combined plan/occupancy; no GPU/interactive avatar seating',query:location.search,expected,expectedSpeaker,stands,oldSpeakers:oldSpeakers.map(o=>({box:bbox(o),support:joint(o,consoleTop,supportPoints(o,.32,.24))})),sourceSHA:hash(fs.readFileSync(candidate)),othersCount:others.length,othersSHA,seatSHA:hashMesh(seat),panSHA:hashMesh(deck),seatBack:{...backSeat,localContact:local(backSeat.contact)},panSupport:{...seatPan,localContact:local(seatPan.contact)},hipGaps:{samples:hipGaps.length,min:Math.min(...hipGaps),max:Math.max(...hipGaps)},floor:{samples:25,min:floorProof.minGapMm,max:floorProof.maxGapMm},outsideShell:eggResults.seatVerticesOutsideOuter,hipClear:eggResults.hipBlocked.length===0,footClear:eggResults.footBlocked.length===0,door:{angles:doorRows.length,minSeparation:minDoor,sha:hash(JSON.stringify(doorRows)),closed:actualWorld.hooks.entryDoor.getDegrees()===0},route:{samples:routeSamples.length,blocked:routeSamples.filter(x=>!x).length,sha:hash(JSON.stringify(route)),start:entry,goal},grids,planAudit:EP01Space.audit()},null,2));
