// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../../'));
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





const H=()=>crypto.createHash('sha256'),hash=x=>H().update(x).digest('hex');const V=(...a)=>new T.Vector3(...a),b=o=>{let q=new T.Box3().setFromObject(o);return [q.min.toArray(),q.max.toArray()]};
const toy=root.getObjectByName('clothTiger'),seat=root.getObjectByName('corduroySeat');let parts=[];toy.traverse(o=>{if(o.isMesh)parts.push(o)});const toyRows=[];for(const [id,p] of parts.entries()){if(![0,5,6,16,17].includes(id))continue;const a=p.geometry.attributes.position,rows=[];for(let i=0;i<a.count;i++){const v=V().fromBufferAttribute(a,i);if(v.y>-.45)continue;const w=p.localToWorld(v),h=new T.Raycaster(V(w.x,2,w.z),V(0,-1,0)).intersectObject(seat,false)[0];if(h)rows.push((w.y-h.point.y)*1000);}toyRows.push({id,n:rows.length,minGapMm:Math.min(...rows),penetrationOver3mm:rows.filter(d=>d< -3).length,within2_1mm:rows.filter(d=>Math.abs(d)<=2.1).length});}
const chairs=[],changed=new Set(parts);for(const id of ['desk_chair_1','desk_chair_2']){const chair=root.getObjectByName('realCane_'+id),panel=chair.children.find(o=>o.name==='caneChairFittedBackInsert'||o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters.width===.305);assert(panel);changed.add(panel);const frame=chair.children.filter(o=>o.geometry?.type==='CylinderGeometry'&&o.position.y>.5),legs=frame.filter(o=>o.geometry.parameters.height>.39),rails=frame.filter(o=>o.geometry.parameters.height>.3&&o.geometry.parameters.height<.39);assert.equal(legs.length,2);assert.equal(rails.length,2);
function signed(p,o){const a=o.worldToLocal(p.clone()),half=o.geometry.parameters.height/2;if(Math.abs(a.y)>half)return Math.hypot(Math.abs(a.y)-half,Math.max(0,Math.hypot(a.x,a.z)-o.geometry.parameters.radiusTop))*1000;const v=V(a.x,0,a.z),r=v.length();if(r<1e-12)return -o.geometry.parameters.radiusTop*1000;v.normalize();let local=V(0,a.y,0).addScaledVector(v,.15),start=o.localToWorld(local),dir=v.negate().transformDirection(o.matrixWorld),h=new T.Raycaster(start,dir,0,.15).intersectObject(o,false)[0];return h?(r-o.worldToLocal(h.point.clone()).setY(0).length())*1000:null;}
const rows=[];const {width,height}=panel.geometry.parameters;for(const [which,objects] of [['left',legs],['right',legs],['bottom',rails],['top',rails]])for(let i=0;i<=16;i++){const t=i/16-.5,x=which==='left'?-width*.5:which==='right'?width*.5:t*width,y=which==='bottom'?-height*.5:which==='top'?height*.5:t*height,p=panel.localToWorld(V(x,y,0));const ds=objects.map(o=>signed(p,o)).filter(v=>v!==null);rows.push({which,i,d:Math.min(...ds)});}
const frameBox=new T.Box3();for(const o of chair.children)if(o!==panel)frameBox.union(new T.Box3().setFromObject(o));const pBox=new T.Box3().setFromObject(panel),overrun=V(Math.max(0,frameBox.min.x-pBox.min.x,pBox.max.x-frameBox.max.x),Math.max(0,frameBox.min.y-pBox.min.y,pBox.max.y-frameBox.max.y),Math.max(0,frameBox.min.z-pBox.min.z,pBox.max.z-frameBox.max.z));
chairs.push({id,panelBox:b(panel),chairBox:b(chair),frameBox:[frameBox.min.toArray(),frameBox.max.toArray()],frameOverrun:overrun.toArray(),signedEdge:rows,edgeStats:Object.fromEntries(['left','right','bottom','top'].map(k=>{let a=rows.filter(r=>r.which===k).map(r=>r.d);return [k,{min:Math.min(...a),max:Math.max(...a),gapOver05mm:a.filter(x=>x>.5).length}]}))});}
const others=[];root.traverse(o=>{if(!o.isMesh||changed.has(o))return;const g=o.geometry,a=g.attributes,attrs=Object.keys(a).sort().map(k=>[k,hash(Buffer.from(a[k].array.buffer))]);others.push([o.name,o.matrixWorld.elements,attrs,g.index?hash(Buffer.from(g.index.array.buffer)):null,o.material?.name,o.material?.color?.toArray(),o.material?.roughness]);});
require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root}),occupancy=[];for(const mode of ['human','micro']){let r=mode==='human'?.20:.014,rows=[];for(let x=-7.6;x<=7.61;x+=.19)for(let z=-4.1;z<=4.11;z+=.19)rows.push(occ.test([x,z],r,mode)?1:0);for(let x=.8;x<=3.2;x+=.035)for(let z=.7;z<=2.9;z+=.035)rows.push(occ.test([x,z],r,mode)?1:0);for(let x=5.5;x<=7.75;x+=.035)for(let z=-1.0;z<=2.3;z+=.035)rows.push(occ.test([x,z],r,mode)?1:0);occupancy.push({mode,n:rows.length,hash:hash(Buffer.from(rows))});}
console.log(JSON.stringify({query:location.search,worldSHA:hash(fs.readFileSync(candidate)),residenceSHA:hash(fs.readFileSync(process.env.EP01_RESIDENCE_JS||path.join(ep,'src/residence.js'))),toyRows,toyBox:b(toy),toyTransform:[toy.position.toArray(),toy.quaternion.toArray(),toy.scale.toArray()],toyPartHash:hash(JSON.stringify(parts.map(p=>[p.position.toArray(),p.quaternion.toArray(),p.scale.toArray(),hash(Buffer.from(p.geometry.attributes.position.array.buffer)),p.material.color?.toArray()]))),chairs,otherMeshes:others.length,otherHash:hash(JSON.stringify(others)),occupancy},null,2));
