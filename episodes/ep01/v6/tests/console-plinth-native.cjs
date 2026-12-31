// Current authored base-room geometry and native Three ray tests.
// Canvas image pixels, cat/actor models and stage hosts are deliberately
// stubbed; no GPU, live collision or public-input acceptance claim.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
const gateSource=fs.readFileSync(candidate,'utf8').match(/const plinthValues=.*?;\n      const seatedPlinth=.*?;/s)?.[0];assert(gateSource||process.env.EP01_BASELINE_ONLY==='1');
const exactGate=gateSource?new Function('physicalConsole',gateSource+'return seatedPlinth;'):null;
const savedQuery=location.search,gateCases=['','?consolePlinth=seated','?consolePlinth=legacy','?consolePlinth=SEATED','?consolePlinth=seated&consolePlinth=seated','?consolePlinth=seated&consolePlinth=legacy','?consolePlinth=seated&consoleProps=legacy','?consoleSpeakerStands=separate&consolePlinth=seated'];
if(exactGate)for(const q of gateCases){location.search=q;assert.equal(exactGate(new URLSearchParams(q).get('consoleProps')!=='legacy'),q===gateCases[1]||q===gateCases[7],q);}
location.search=savedQuery;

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

const plinth=get('consoleInsetPlinth'),leveler=get('consoleInsetPlinthLeveler'),bearing=leveler||plinth,lower=get('consoleLowerPanel'),boards=get('floor12cmBoards'),floor=get('floorSupport'),plinthBox=new T.Box3().setFromObject(plinth),box=new T.Box3().setFromObject(bearing),dims=box.getSize(new T.Vector3()),baseArea=dims.x*dims.z;
const values=new URLSearchParams(location.search).getAll('consolePlinth'),enabled=new URLSearchParams(location.search).get('consoleProps')!=='legacy'&&values.length===1&&values[0]==='seated';
assert.equal(!!leveler,enabled);assert(Math.abs(plinthBox.min.y-.005)<1e-8&&Math.abs(plinthBox.max.y-.075)<1e-8);assert(Math.abs(box.min.y-(enabled?0:.005))<1e-8);if(leveler){assert(Math.abs(box.max.y-.005)<1e-8);assert.equal(leveler.material,plinth.material);assert(box.min.x>plinthBox.min.x&&box.max.x<plinthBox.max.x&&box.min.z>plinthBox.min.z&&box.max.z<plinthBox.max.z);}
const rects=[],pa=boards.geometry.attributes.position;let area=0;
for(let i=0;i<pa.count;i+=4){
 let r=new T.Box3();for(let k=0;k<4;k++)r.expandByPoint(boards.localToWorld(new T.Vector3().fromBufferAttribute(pa,i+k)));
 assert(Math.abs(r.min.y)<1e-8&&Math.abs(r.max.y)<1e-8);
 const x0=Math.max(r.min.x,box.min.x),x1=Math.min(r.max.x,box.max.x),z0=Math.max(r.min.z,box.min.z),z1=Math.min(r.max.z,box.max.z);
 if(x1>x0&&z1>z0){area+=(x1-x0)*(z1-z0);rects.push({x0,x1,z0,z1});}
}
assert(area/baseArea>.95&&area<=baseArea+1e-8);
const points=[],rays=[];
for(let i=0;i<=96;i++)for(let j=0;j<=8;j++){const x=box.min.x+.001+(dims.x-.002)*i/96,z=box.min.z+.001+(dims.z-.002)*j/8;points.push([x,z]);const a=ray(x,z,[bearing],true),b=ray(x,z,[boards,floor]);assert(a&&b);rays.push({x,z,source:b.object.name,gapMm:(a.point.y-b.point.y)*1000});}
const boardRays=rays.filter(r=>r.source==='floor12cmBoards'),seamRays=rays.filter(r=>r.source==='floorSupport');assert(boardRays.length>800&&seamRays.length>0);
assert(boardRays.every(r=>Math.abs(r.gapMm-(enabled?0:5))<1e-5));assert(seamRays.every(r=>Math.abs(r.gapMm-(enabled?2.1:7.1))<1e-5));
// Exact surface check for any preexisting physical prop below the original
// toe kick. Exclude only actual floor, tested plinth and explicitly non-solid decals.
const gapVolume=new T.Box3(new T.Vector3(plinthBox.min.x,1e-8,plinthBox.min.z),new T.Vector3(plinthBox.max.x,.005-1e-8,plinthBox.max.z)),gapMeshes=[],tri=new T.Triangle();
for(const o of all){if(o===plinth||o===leveler||o===floor||o===boards||o.userData.nonSolidDecal||!new T.Box3().setFromObject(o).intersectsBox(gapVolume))continue;let p=o.geometry.attributes.position,ix=o.geometry.index;if(!p)continue;let hits=0;for(let i=0;i<(ix?ix.count:p.count);i+=3){for(const [j,v]of [[0,tri.a],[1,tri.b],[2,tri.c]])v.fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);if(gapVolume.intersectsTriangle(tri))hits++;}if(hits)gapMeshes.push({name:o.name,triangles:hits,type:o.geometry.type,position:o.position.toArray(),bounds:bbox(o),parent:o.parent.name,material:o.material.name,materialType:o.material.type,opacity:o.material.opacity,transparent:o.material.transparent,depthWrite:o.material.depthWrite});}
assert.equal(gapMeshes.length,1);const skirting=gapMeshes[0];assert.equal(skirting.type,'BoxGeometry');assert.deepEqual(skirting.position,[0,.027,-4.47]);const rearExistingOverlap=skirting.bounds.max[2]-plinthBox.min.z;assert(Math.abs(rearExistingOverlap-.0265)<1e-6);const levelerSkirtingGap=leveler?box.min.z-skirting.bounds.max[2]:null;if(leveler)assert(levelerSkirtingGap>.01999);
const loadPoints=[];for(let i=0;i<=20;i++)for(let j=-2;j<=2;j++)loadPoints.push([plinthBox.min.x+.05+(plinthBox.max.x-plinthBox.min.x-.10)*i/20,center(plinth).z+j*.065]);
const cabinetJoint=joint(lower,plinth,loadPoints);assert.equal(cabinetJoint.valid,105);assert(Math.abs(cabinetJoint.minGapMm+2.5)<1e-4&&Math.abs(cabinetJoint.maxGapMm+2.5)<1e-4);
const levelerPoints=[];if(leveler)for(let i=0;i<=20;i++)for(let j=-2;j<=2;j++)levelerPoints.push([box.min.x+.05+(dims.x-.10)*i/20,center(leveler).z+j*.055]);
const levelerJoint=leveler?joint(plinth,leveler,levelerPoints):null;if(levelerJoint){assert.equal(levelerJoint.valid,105);assert(Math.abs(levelerJoint.maxGapMm)<1e-5&&Math.abs(levelerJoint.minGapMm)<1e-5);}
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),otherDigest=crypto.createHash('sha256');
for(const o of all.filter(o=>o!==leveler)){otherDigest.update(JSON.stringify([o.name,o.matrixWorld.elements,o.material.name,o.material.color?.toArray(),o.material.roughness,o.material.metalness]));for(const [k,a]of Object.entries(o.geometry.attributes)){otherDigest.update(k);otherDigest.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(o.geometry.index)otherDigest.update(Buffer.from(o.geometry.index.array.buffer));}
require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root}),routes=[],staticGrid=[];
for(const mode of ['human','micro']){const radius=mode==='human'?.20:.014,route={};for(const k of Object.keys(EP01Space.routes)){const a=[];for(let i=0;i<=400;i++){let p=EP01Space.routePosition(k,i/400);a.push(occ.test(p,radius,mode)&&EP01Space.obstacleClearance(p)>=radius+1e-6?1:0);}route[k]={legal:a.reduce((x,y)=>x+y,0),count:a.length,sha:hash(Buffer.from(a))};}
 let grid=[],physical=[],outside=[],inside=0;for(let x=-7.5;x<=7.5;x+=.05)for(let z=-4.48;z<=-3.60;z+=.04){let p=[x,z],native=occ.test(p,radius,mode),plan=EP01Space.obstacleClearance(p)>=radius+1e-6;grid.push(native&&plan?1:0);physical.push(native?1:0);if(x>=plinthBox.min.x&&x<=plinthBox.max.x&&z>=plinthBox.min.z&&z<=plinthBox.max.z){inside++;assert(!plan);}else outside.push(native?1:0);}
 routes.push({mode,route});staticGrid.push({mode,count:grid.length,combinedLegal:grid.reduce((x,y)=>x+y,0),combinedSHA:hash(Buffer.from(grid)),physicalOnlySHA:hash(Buffer.from(physical)),physicalOnlyLegal:physical.reduce((x,y)=>x+y,0),physicalOutsidePlinthSHA:hash(Buffer.from(outside)),plinthInteriorSamples:inside});
}
console.log(JSON.stringify({scope:'actual full R65 static mesh/floor board contact area and exact native triangle gap audit; canvas/cat/actor/stage fixture; no GPU or load rating',query:location.search,enabled,sourceSHA:hash(fs.readFileSync(candidate)),otherCount:all.length-(leveler?1:0),otherSHA:otherDigest.digest('hex'),bounds:bbox(plinth),leveler:leveler?bbox(leveler):null,levelerSkirtingGap,rearExistingOverlap,levelerJoint:levelerJoint?{valid:levelerJoint.valid,min:levelerJoint.minGapMm,max:levelerJoint.maxGapMm}:null,material:{color:plinth.material.color.toArray(),roughness:plinth.material.roughness,metalness:plinth.material.metalness},existingGapMeshes:gapMeshes,baseArea,boardAreaAtY0:area,boardCoverage:area/baseArea,actualContactArea:enabled?area:0,boardRectangles:rects.length,floorRays:{count:rays.length,boards:{count:boardRays.length,min:Math.min(...boardRays.map(r=>r.gapMm)),max:Math.max(...boardRays.map(r=>r.gapMm))},seams:{count:seamRays.length,min:Math.min(...seamRays.map(r=>r.gapMm)),max:Math.max(...seamRays.map(r=>r.gapMm))}},cabinetJoint:{valid:cabinetJoint.valid,min:cabinetJoint.minGapMm,max:cabinetJoint.maxGapMm},routes,staticGrid,planAudit:EP01Space.audit(),meshCount:all.length},null,2));
