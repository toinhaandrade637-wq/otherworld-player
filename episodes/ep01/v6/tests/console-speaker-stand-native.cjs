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
const candidateL=require(path.resolve(process.env.EP01_LAYOUT_JS||path.join(ep,'src/layout.js'))),candidateS=require(path.resolve(process.env.EP01_SPACE_JS||path.join(ep,'src/space.js')));global.EP01Story=require(path.join(ep,'src/story.js'));global.EP01Layout=candidateL;global.EP01Space=candidateS;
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

require(path.join(ep,'src/physical-space.js'));
const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root}),consoleTop=get('consoleTop'),consoleBase=get('consoleInsetPlinth'),stands=[];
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
const selector=new URLSearchParams(location.search),values=selector.getAll('consoleSpeakerStands'),expected=process.env.EP01_EXPECT_SEPARATE!==undefined?process.env.EP01_EXPECT_SEPARATE==='1':(values.length===0||values.length===1&&values[0]==='separate')&&selector.get('consoleProps')!=='legacy';
assert.equal(EP01Layout.CONSOLE_SPEAKERS?.enabled??false,expected);
if(expected)assert.equal(stands.length,2);else assert.equal(oldSpeakers.length,2);
for(const o of oldSpeakers){let p=center(o);parts.push(o,...root.children.filter(m=>m.isMesh&&Math.abs(m.position.x-p.x)<1e-6&&(m.geometry?.parameters?.height===.46&&m.geometry?.parameters?.width===.27||m.geometry?.parameters?.radiusTop===.066))); }
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),digest=crypto.createHash('sha256');
for(const o of all.filter(o=>!parts.includes(o))){digest.update(JSON.stringify([o.name,o.matrixWorld.elements,o.material.name,o.material.color?.toArray(),o.material.roughness,o.material.metalness]));for(const [k,a]of Object.entries(o.geometry.attributes)){digest.update(k);digest.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(o.geometry.index)digest.update(Buffer.from(o.geometry.index.array.buffer));}
const routeRows=[];for(const mode of ['human','micro']){const r=mode==='human'?.2:.014,route={};for(const key of Object.keys(EP01Space.routes)){const b=[];for(let i=0;i<=400;i++){let p=EP01Space.routePosition(key,i/400);b.push(occ.test(p,r,mode)&&EP01Space.obstacleClearance(p)>=r+1e-6?1:0);}route[key]={count:b.reduce((a,b)=>a+b,0),samples:b.length,sha:hash(Buffer.from(b))};}
const path=[];for(let x=-7.5;x<=7.5;x+=.01){let p=[x,-3.70];path.push(occ.test(p,r,mode)&&EP01Space.obstacleClearance(p)>=r+1e-6?1:0);}
routeRows.push({mode,route,northCorridor:{count:path.reduce((a,b)=>a+b,0),samples:path.length,sha:hash(Buffer.from(path))}});}
console.log(JSON.stringify({scope:'actual R64 full native static furniture and speaker supports, current route/physical occupancy; no GPU/visual approval; reference-derived optional placement',query:location.search,sourceSHA:hash(fs.readFileSync(candidate)),stands,oldSpeakers:oldSpeakers.map(o=>({box:bbox(o),support:joint(o,consoleTop,supportPoints(o,.32,.24))})),unchangedCount:all.length-parts.length,unchangedSHA:digest.digest('hex'),consolePlinthFloor:joint(consoleBase,floors,supportPoints(consoleBase,consoleBase.geometry.parameters?.width??bbox(consoleBase).span[0],consoleBase.geometry.parameters?.depth??bbox(consoleBase).span[2])),layout:EP01Layout.CONSOLE_SPEAKERS??null,planAudit:EP01Space.audit(),routeRows},null,2));
