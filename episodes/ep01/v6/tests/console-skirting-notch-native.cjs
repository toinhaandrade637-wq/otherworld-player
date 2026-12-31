// Current authored base-room geometry and native Three ray tests.
// Canvas image pixels, cat/actor models and stage hosts are deliberately
// stubbed; no GPU, live collision or public-input acceptance claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
const gateText=fs.readFileSync(candidate,'utf8'),g1=gateText.match(/const plinthValues=.*?;\n      const seatedPlinth=.*?;/s)?.[0],g2=gateText.match(/const skirtValues=.*?;\n      if\((.*?)\)\{/s);
assert(g1&&(g2||process.env.EP01_EXPECT_NOTCH==='0'));if(g2){const gate=new Function('physicalConsole',g1+'const leveler=seatedPlinth?{}:null;'+g2[0].split('\n      if(')[0]+'return !!('+g2[1]+');'),saved=location.search;
const cases=['','?consoleSkirting=notched','?consolePlinth=seated','?consolePlinth=seated&consoleSkirting=notched','?consolePlinth=seated&consoleSkirting=legacy','?consolePlinth=seated&consoleSkirting=NOTCHED','?consolePlinth=seated&consoleSkirting=notched&consoleSkirting=notched','?consolePlinth=seated&consolePlinth=seated&consoleSkirting=notched','?consolePlinth=seated&consoleSkirting=notched&consoleProps=legacy'];
for(let i=0;i<cases.length;i++){location.search=cases[i];assert.equal(gate(new URLSearchParams(cases[i]).get('consoleProps')!=='legacy'),i===3,cases[i]);}location.search=saved;}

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

const q=new URLSearchParams(location.search),vf=q.getAll('consolePlinth'),nf=q.getAll('consoleSkirting'),seated=q.get('consoleProps')!=='legacy'&&vf.length===1&&vf[0]==='seated',expected=typeof process.env.EP01_EXPECT_NOTCH==='string'?process.env.EP01_EXPECT_NOTCH==='1':seated&&nf.length===1&&nf[0]==='notched';
const plinth=get('consoleInsetPlinth'),leveler=get('consoleInsetPlinthLeveler'),lower=get('consoleLowerPanel'),skirting=all.find(o=>o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===16&&Math.abs(o.position.z+4.47)<1e-8&&Math.abs(o.position.y-.027)<1e-8);
assert(plinth&&skirting);assert.equal(!!leveler,seated);const report=plinth.userData.skirtingNotch??null;assert.equal(!!report,expected);
const box=new T.Box3().setFromObject(plinth),sb=new T.Box3().setFromObject(skirting),dims=box.getSize(new T.Vector3()),tri=new T.Triangle(),pa=plinth.geometry.attributes.position,ix=plinth.geometry.index;
let surfaceIntersection=0,signedVolume=0,degenerate=0,edges=new Map(),orientation=new Map();
const key=v=>v.toArray().map(x=>Math.round(x*1e7)).join(',');
for(let i=0;i<(ix?ix.count:pa.count);i+=3){
 for(const [j,p]of [[0,tri.a],[1,tri.b],[2,tri.c]])p.fromBufferAttribute(pa,ix?ix.getX(i+j):i+j);
 const {a,b,c}=tri;if(tri.getArea()<1e-14){degenerate++;continue;}
 signedVolume+=a.dot(b.clone().cross(c))/6;
 const names=[a,b,c].map(key);for(let j=0;j<3;j++){let u=names[j],v=names[(j+1)%3],k=u<v?u+'|'+v:v+'|'+u;edges.set(k,(edges.get(k)||0)+1);orientation.set(k,(orientation.get(k)||0)+(u<v?1:-1));}
 for(const v of [a,b,c])v.applyMatrix4(plinth.matrixWorld);if(sb.intersectsTriangle(tri))surfaceIntersection++;
}
const unpaired=[...edges.values()].filter(x=>x!==2).length,misoriented=[...orientation.values()].filter(x=>x!==0).length;
assert.equal(unpaired,0);assert.equal(misoriented,0);assert.equal(degenerate,0);
const baselineVolume=9.61*.07*.345,expectedRemoved=expected?dims.x*report.depth*report.height:0;
assert(Math.abs(Math.abs(signedVolume)-(baselineVolume-expectedRemoved))<1e-6);
const intersectMin=new T.Vector3(Math.max(box.min.x,sb.min.x),Math.max(box.min.y,sb.min.y),Math.max(box.min.z,sb.min.z)),intersectMax=new T.Vector3(Math.min(box.max.x,sb.max.x),Math.min(box.max.y,sb.max.y),Math.min(box.max.z,sb.max.z));
const overlapSize=intersectMax.clone().sub(intersectMin),oldOverlapVolume=overlapSize.x*overlapSize.y*overlapSize.z;
assert(Math.abs(overlapSize.z-.0265)<1e-6&&Math.abs(overlapSize.y-.0495)<1e-6);
const testRay=new T.Raycaster(),vec=(...x)=>new T.Vector3(...x);
// Actual positive/negative solid occupancy witnesses. DoubleSide only for
// point-in-closed-volume parity; original material restored immediately.
const material=plinth.material,oldSide=material.side;material.side=T.DoubleSide;
function inside(p){let hits=testRay.set(vec(...p),vec(1,0,0.000001).normalize()),r=testRay.intersectObject(plinth,false).map(h=>h.distance).filter(d=>d>1e-8).sort((a,b)=>a-b),u=[];for(const x of r)if(!u.length||Math.abs(u.at(-1)-x)>1e-7)u.push(x);return u.length%2===1;}
let overlapSamples=0,occupiedOverlap=0,retainedSamples=0,occupiedRetained=0;
for(let i=0;i<9;i++){let x=box.min.x+.2+(dims.x-.4)*i/8;for(let j=1;j<=5;j++)for(let k=1;k<=5;k++){let y=intersectMin.y+overlapSize.y*j/6,z=intersectMin.z+overlapSize.z*k/6;overlapSamples++;if(inside([x,y,z]))occupiedOverlap++;}
 for(let j=1;j<=3;j++)for(let k=1;k<=3;k++){let y=box.min.y+dims.y*j/4,z=box.max.z-.02-.08*k;retainedSamples++;if(inside([x,y,z]))occupiedRetained++;}
}
material.side=oldSide;assert.equal(occupiedRetained,retainedSamples);assert.equal(occupiedOverlap,expected?0:overlapSamples);
if(expected){assert.equal(surfaceIntersection,0);assert(Math.abs(report.clearance-.0005)<1e-12);assert(Math.abs(report.depth-.027)<1e-6);assert(Math.abs(report.height-.050)<1e-6);}else assert(surfaceIntersection>0);
const surfaceSamples={front:[],top:[]};
for(let i=0;i<=20;i++){let x=box.min.x+.05+(dims.x-.10)*i/20;for(let j=1;j<=7;j++){let y=box.min.y+dims.y*j/8;testRay.set(vec(x,y,box.max.z+.1),vec(0,0,-1));let h=testRay.intersectObject(plinth,false)[0];assert(h);surfaceSamples.front.push(Math.abs(h.point.z-box.max.z));}
for(let j=1;j<=7;j++){let z=box.min.z+dims.z*j/8;testRay.set(vec(x,box.max.y+.1,z),vec(0,-1,0));let h=testRay.intersectObject(plinth,false)[0];assert(h);surfaceSamples.top.push(Math.abs(h.point.y-box.max.y));}}
assert(surfaceSamples.front.every(x=>x<1e-7)&&surfaceSamples.top.every(x=>x<1e-7));
const levelerProof=leveler?(()=>{const b=new T.Box3().setFromObject(leveler),points=[];for(let i=0;i<=20;i++)for(let j=-2;j<=2;j++)points.push([b.min.x+.05+(b.max.x-b.min.x-.10)*i/20,center(leveler).z+j*.055]);const top=joint(plinth,leveler,points),floor=joint(leveler,floors,points);assert.equal(top.valid,105);assert(Math.abs(top.minGapMm)<1e-5&&Math.abs(top.maxGapMm)<1e-5);assert.equal(floor.valid,105);assert(floor.minGapMm<1e-5&&floor.maxGapMm<=2.10001);assert(b.min.z-sb.max.z>.01999);return {top:{valid:top.valid,min:top.minGapMm,max:top.maxGapMm},floor:{valid:floor.valid,min:floor.minGapMm,max:floor.maxGapMm},skirtingGap:b.min.z-sb.max.z};})():null;
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),digest=crypto.createHash('sha256');
for(const o of all.filter(o=>o!==plinth)){digest.update(JSON.stringify([o.name,o.matrixWorld.elements,o.material.name,o.material.color?.toArray(),o.material.roughness,o.material.metalness]));for(const [k,a]of Object.entries(o.geometry.attributes)){digest.update(k);digest.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(o.geometry.index)digest.update(Buffer.from(o.geometry.index.array.buffer));}
require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root}),grids=[];
for(const mode of ['human','micro']){const r=mode==='human'?.20:.014,combined=[],raw=[],outsidePlan=[],route={};for(let x=-7.5;x<=7.5;x+=.05)for(let z=-4.48;z<=-3.60;z+=.04){const p=[x,z],native=occ.test(p,r,mode),plan=EP01Space.obstacleClearance(p)>=r+1e-6;combined.push(native&&plan?1:0);raw.push(native?1:0);if(plan)outsidePlan.push(native?1:0);}
 for(const k of Object.keys(EP01Space.routes)){let a=[];for(let i=0;i<=400;i++){let p=EP01Space.routePosition(k,i/400);a.push(occ.test(p,r,mode)&&EP01Space.obstacleClearance(p)>=r+1e-6?1:0);}route[k]={n:a.length,sha:hash(Buffer.from(a))};}
 grids.push({mode,count:combined.length,combinedSHA:hash(Buffer.from(combined)),rawSHA:hash(Buffer.from(raw)),rawLegal:raw.reduce((a,b)=>a+b,0),outsidePlanSHA:hash(Buffer.from(outsidePlan)),route});
}
console.log(JSON.stringify({scope:'actual R67 native closed notch mesh, exact skirting physical intersection/void witnesses, visible front/top and real leveler contact; no browser/visual release',query:location.search,seated,expected,sourceSHA:hash(fs.readFileSync(candidate)),metadata:report,plinthBounds:bbox(plinth),oldOverlapVolume,overlapSize:overlapSize.toArray(),surfaceIntersection,overlapSamples,occupiedOverlap,retainedSamples,occupiedRetained,closedMesh:{unpaired,misoriented,degenerate,triangles:(ix?ix.count:pa.count)/3,volume:Math.abs(signedVolume),expectedRemoved},surfaces:{front:{samples:surfaceSamples.front.length,maxErrorM:Math.max(...surfaceSamples.front)},top:{samples:surfaceSamples.top.length,maxErrorM:Math.max(...surfaceSamples.top)}},levelerProof,unrelatedCount:all.length-1,unrelatedSHA:digest.digest('hex'),grids,planAudit:EP01Space.audit()},null,2));
