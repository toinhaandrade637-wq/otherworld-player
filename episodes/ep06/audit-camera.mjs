// Node 22.15+. Only canvas drawing is stubbed. Read the same assembled,
// instanced meshes as the renderer, including current rig transforms.
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const url=path=>new URL(path,import.meta.url).href;
registerHooks({resolve(spec,ctx,next){
 if(spec==='three')return {url:url('../../assets/props/vendor/three-r170/three.module.min.js'),shortCircuit:true};
 return next(spec,ctx)
}});
const noop=()=>{},get=(ctx,id)=>id==='getImageData'?((x,y,w,h)=>({data:new Uint8ClampedArray(4*w*h)})):
 id==='createRadialGradient'||id==='createLinearGradient'?()=>({addColorStop:noop}):noop;
globalThis.Path2D=class{};
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get})})};
const [T,{kit},{market},{fleet},{props},{way,tours,route,placeVisitors,standAngles},{startState,start,advance,next,act},{company},{shots}]=await Promise.all(
 ['three',...['kit','market','fleet','props','route','rules','company','shots'].map(name=>url(name+'.js'))].map(p=>import(p)));
const world=new T.Group(),k=kit(world),builders=[market(k),props(k),fleet(k),company(k)];
k.batch();
const town=startState();
town.people=placeVisitors();town.yaw=standAngles.slice();
function draw(s,t=0){for(const sync of builders)sync(s,t);world.updateMatrixWorld(true)}


// Reconstruct the clip volume independently for every lens. Each discarded
// triangle must have all three vertices outside at least one common plane.
{
 const view=new T.PerspectiveCamera(),volume=new T.Frustum(),vp=new T.Matrix4();
 const p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3();
 let clipped=0,total=0;
 for(const {eye,aim,fov,id} of shots){
  view.position.set(...eye);view.lookAt(...aim);
  view.aspect=16/9;view.fov=fov;view.near=.026;view.far=290;
  view.updateMatrixWorld();view.updateProjectionMatrix();
  volume.setFromProjectionMatrix(vp.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
  world.children[0].traverse(o=>{
   if(!o.isMesh||!Object.hasOwn(o,'onBeforeRender'))return;
   const g=o.geometry,idx=g.index.array,position=g.attributes.position;
   o.onBeforeRender(null,null,view);
   const {start,count}=g.drawRange;
   for(let j=0;j<idx.length;j+=3){
    total++;
    if(j>=start&&j<start+count)continue;
    clipped++;
    p.fromBufferAttribute(position,idx[j]).applyMatrix4(o.matrixWorld);
    q.fromBufferAttribute(position,idx[j+1]).applyMatrix4(o.matrixWorld);
    r.fromBufferAttribute(position,idx[j+2]).applyMatrix4(o.matrixWorld);
    if(!volume.planes.some(h=>h.distanceToPoint(p)<0&&h.distanceToPoint(q)<0&&h.distanceToPoint(r)<0))throw Error(id+' lost geometry '+o.name)
   }
   o.onAfterRender();assert(g.drawRange.start===0&&g.drawRange.count===Infinity)
  })
 }
 assert(clipped>0&&clipped<total);
 console.log('Opaque range checks',{total,clipped,shots:shots.length})
}

// These four rays went through the opening between roof and wall above
// the eastern bridge. Match the scale shot's optical axis at 1920 x 1080.
{
 const {eye,aim,fov}=shots.find(o=>o.id==='scale');
 const camera=new T.PerspectiveCamera(fov,16/9,.026,290);
 camera.position.fromArray(eye);
 const target=new T.Vector3(...aim).lerp(new T.Vector3(21,1.417,-4.704),
   1-T.MathUtils.smoothstep(camera.aspect,.72,1.91));
 camera.lookAt(target);camera.updateMatrixWorld();
 const ray=new T.Raycaster();
 const pixels=[[1727,297],[1727,299],[1683,312],[1670,316]];
 for(const [x,y] of pixels){
  ray.setFromCamera(new T.Vector2(x/960-1,1-y/540),camera);
  const hit=ray.intersectObject(world.children[0])[0];
  assert(hit&&hit.object.name==='对岸'&&hit.point.x>69&&hit.point.x<74&&
    hit.point.y>9.7&&hit.point.y<10.2,'sky visible under the far roof '+[x,y])
 }
 console.log('Eastern gable and soffit',pixels.length,'rays into timber');
}

// Independent G1 oracle. Never call the production collision algorithm here.
// Transparent glazing still clears the lens physically but lets sight rays pass.
const tri=new T.Triangle(),q=new T.Vector3(),M=new T.Matrix4(),box=new T.Box3();
function measure(from,to){
 const eye=new T.Vector3(...from),aim=new T.Vector3(...to);
 let sight=eye.distanceTo(aim),space=Infinity,glass=Infinity;
 const ray=new T.Ray(eye,aim.sub(eye).normalize());
 world.traverseVisible(o=>{
  const g=o.geometry,p=g?.attributes?.position,m=o.material;
  if(!o.isMesh||!p||!m.visible||m.map===k.halo||m.alphaTest>.2)return;
  const n=o.isInstancedMesh?o.count:1,ix=g.index?.array,limit=ix?ix.length:p.count;
  if(!g.boundingBox)g.computeBoundingBox();
  for(let h=0;h<n;h++){
   if(o.isInstancedMesh){o.getMatrixAt(h,M);M.premultiply(o.matrixWorld)}else M.copy(o.matrixWorld);
   box.copy(g.boundingBox).applyMatrix4(M);
   const d=box.distanceToPoint(eye),view=d<sight&&ray.intersectsBox(box);
   if(d>=space&&!view)continue;
   for(let j=0;j<limit;j+=3){
    const {a,b,c}=tri;
    a.fromBufferAttribute(p,ix?ix[j]:j).applyMatrix4(M);
    b.fromBufferAttribute(p,ix?ix[j+1]:j+1).applyMatrix4(M);
    c.fromBufferAttribute(p,ix?ix[j+2]:j+2).applyMatrix4(M);
    if(d<space)space=Math.min(space,tri.closestPointToPoint(eye,q).distanceTo(eye));
    if(view&&ray.intersectTriangle(a,b,c,false,q)){
     if(m.isMeshPhysicalMaterial&&m.transparent)glass=Math.min(glass,q.distanceTo(eye));
     else sight=Math.min(sight,q.distanceTo(eye))
    }
   }
  }
 });
 return {space,sight,glass}
}
const round=x=>Number(x.toFixed(4));
for(const hidePeople of [true,false]){
 Object.assign(town,{figures:true,hidePeople});draw(town);
 let tightest=Infinity,name;
 for(const {id,eye,aim} of shots){
  const {space,sight}=measure(eye,aim);
  assert(space>.1&&sight>.1,id+' intrudes into geometry');
  if(space<tightest){tightest=space;name=id}
 }
 console.log('Preset lens clearance (m)',{hidePeople,shots:shots.length,name,minimum:round(tightest)})
}
town.hidePeople=true;draw(town);
let head=Infinity;
for(const x of [-1.696,1.696])for(const z of [3.68,4.13,4.58]){
 const y=1.68+measure([x,1.68,z],[x,3,z]).sight;
 assert(y>=2.1&&y<2.5,'cabin header '+[x,y,z]);head=Math.min(head,y)
}
for(const x of [-.54,0,.54]){
 const {sight,glass}=measure([x,1.68,2.61],[x,1.68,3.79]);
 assert(Math.abs(glass-.5835)<.002&&sight>=1.179,'cabin central sightline '+x)
}
console.log('Cabin clear height (m)',round(head),'three unobstructed window sightlines');
const river=readFileSync(new URL('river.js',import.meta.url),'utf8');
const point=id=>new T.Vector3(...river.match(new RegExp(id+'\\.position\\.set\\(([^)]+)\\)'))[1].split(',').map(Number));
const sun=point('sun').sub(point('sun.target')),deg=180/Math.PI;
assert(sun.y>0);
console.log('Solar calibration (+X east, -Z north)',{
 elevation:round(Math.asin(sun.y/sun.length())*deg),
 azimuth:round((Math.atan2(sun.x,-sun.z)*deg+360)%360),
 shadowXZ:[sun.x,sun.z].map(v=>round(-1.68*v/sun.y))});

// G2. A mesh larger than the entire floor, a moving wall and its reverse
// side. No triangle vertex lies anywhere near the path.
const {clearance}=await import('./clearance.js');
{
 const root=new T.Group(),geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute([-100,-100,0,100,-100,0,0,100,0],3));
 const wall=new T.Mesh(geo,new T.MeshBasicMaterial());wall.userData.live=true;root.add(wall);root.updateMatrixWorld(true);
 const probe=clearance({root});
 for(const sign of [1,-1]){
  const a=[0,1.68,10*sign],b=[0,1.68,-10*sign];
  assert(Math.abs(probe.camera(a,b)-.495)<1e-5);
  assert(!probe.body([0,a[2]],[0,b[2]]));
  const p=probe.slide(a,[3,1.68,-10*sign]);
  assert(Math.abs(p[0]-3)<.001&&p[2]*sign>=.10);
 }
 assert(probe.body([0,.301],[1,.301])&&!probe.body([0,.299],[1,.299]));
 wall.rotation.x=Math.PI/2;wall.position.y=1.88;root.updateMatrixWorld(true);
 assert(!probe.body([-5,0],[5,0]));
 wall.position.y=1.9;root.updateMatrixWorld(true);
 assert(probe.body([-5,0],[5,0]))
}
const sweep=clearance(k);
for(const hidePeople of [true,false]){
 Object.assign(town,{figures:true,hidePeople});draw(town);
 assert(k.eyes.every(e=>!hidePeople||!e.who.visible));
 for(const n of [0,1])assert.equal(world.getObjectByName('记忆手影'+n).visible,!hidePeople);
 for(const {id,eye} of shots)assert.equal(sweep.camera(eye,eye),1,id+' '+sweep.obstacle)
}
town.hidePeople=true;draw(town);
// Read literal cutaway marks from the director, without executing any UI.
// Moving rigs below additionally need a continuous boom test.
const main=readFileSync(new URL('main.js',import.meta.url),'utf8');
const marks=[...main.matchAll(/view\.aim\(\[([-.0-9 ,]+)\]/g)].map(m=>m[1].split(',').map(Number));
assert(marks.length>=30,'cutaway inventory changed');
for(const p of marks)assert.equal(sweep.camera(p,p),1,'cutaway '+p+' '+sweep.obstacle);
for(const [a,b] of [[2.61,3.79],[3.79,2.61]]){
 const stop=sweep.camera([0,1.68,a],[0,1.68,b]);
 assert(Math.abs(Math.abs(a+stop*(b-a)-3.2)-.1065)<.0002);
 assert(!sweep.body([0,a],[0,b]))
}
for(let gate=0;gate<=3;gate++){
 town.gate=gate;draw(town);
 for(const [i,x] of [-2.5,0,2.5].entries()){
  const a=[x,-.55],b=[x,2.61];
  assert.equal(sweep.body(a,b),gate<=i,'gate body '+[i,gate,sweep.obstacle]);
  assert.equal(sweep.camera([x,1.68,a[1]],[x,1.68,b[1]])===1,gate<=i,'gate lens '+[i,gate,sweep.obstacle])
 }
}
town.gate=0;draw(town);
let segments=0,tracking=0,retracted=0,minArm=1;
// Reproduce the two director rigs along each approach. Cuts switch rigs,
// never use a swept motion from the old rig to the new one.
function follow(p,id){
 let arm;
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.30));
  for(let j=0;j<=n;j++){
   const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
   if((['pass','touch'].includes(id)&&z>=2.25)||id==='end'||z>1.94&&x<3.3||z>-.32&&x<3.4){
    arm=null;continue
   }
   const bridge=z>-.12&&x>10;
   const aim=bridge?[x,1,z+.18]:[x+.29,1.04,z];
   let eye=bridge?[x+1.46,2.03,z-1.23]:[x-1.64,2.03,Math.min(.29,z+2.62)];
   const f=sweep.camera(aim,eye,.10,true);
   minArm=Math.min(f,minArm);tracking++;
   if(f<1){
    retracted++;
    eye=eye.map((v,l)=>aim[l]+(v-aim[l])*Math.max(0,f-.015))
   }
   if(arm?.bridge===bridge)eye=sweep.slide(arm.eye,eye,.10,true);
   assert.equal(sweep.camera(eye,eye,.10,true),1,'tracking '+id+' '+eye+' '+sweep.obstacle);
   arm={bridge,eye}
  }
 }
}
function walk(p,tag,eyes=false){
 assert(p,tag+' missing');
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],id=tag+' '+a+' to '+b;
  assert(sweep.body(a,b),id+' blocked by '+sweep.obstacle);
  if(eyes)assert.equal(sweep.camera([a[0],1.68,a[1]],[b[0],1.68,b[1]]),1,id+' head '+sweep.obstacle);
  segments++
 }
}
for(const [name,stops] of tours)for(const row of [stops,stops.slice().reverse()]){
 for(let i=1;i<row.length;i++)walk(route(way[row[i-1]],way[row[i]]),name,true)
}
for(const x of [14,21])walk([[x,-.5],[x,5.21]],'bridge',true);
walk([[-2.5,4.13],[2.5,4.13]],'cabin doors',true);
const s=startState();start(s);advance(s,13);
let actions=0;
while(next(s)){
 const [i,key,id]=next(s);
 draw(s);const path=route(s.people[i],way[key],s,i);walk(path,id);follow(path,id);
 s.people[i]=[...way[key]];
 s.yaw[i]=['map','repair','pier','outer','pass','exit','bench','basket'].includes(key)?0:key==='swap'?2.52:Math.PI;
 assert(act(s,i,id),'failed '+id);actions++;
 advance(s,4);if(s.closing){advance(s,720);advance(s,4)}if(s.watching)advance(s,177)
}
assert(s.end&&s.redeemed&&s.won);
console.log({actions,segments,tours:tours.length,cutaways:marks.length,tracking,retracted,minArm:round(minArm)});
draw(town);
const samples=[];
for(let i=0;i<250;i++){
 const x=i%25,a=[x,-2.1],b=[x+.02,-2.1],t=performance.now();
 sweep.body(a,b);samples.push(performance.now()-t)
}
samples.sort((x,y)=>x-y);
console.log('20 mm street sweep, Node elapsed ms',{median:round(samples[125]),p95:round(samples[237])});

// Inspect actual channels and real support, not a descriptor or a screenshot.
const {litter,weather}=await import('./weather.js');
litter(k);weather(world,k)(0);
let leaves=0;
world.traverse(o=>{
 if(o.name!=='石沿 · 落叶')return;
 const p=o.geometry.attributes.position,q=new T.Vector3(),m=new T.Matrix4();
 for(let i=0;i<o.count;i++){
  leaves++;o.getMatrixAt(i,m);let floor=Infinity;
  for(let j=0;j<p.count;j++){
   q.fromBufferAttribute(p,j).applyMatrix4(m);
   floor=Math.min(floor,q.y);
   assert(k.roadTiles.some(([x,z,w,d])=>Math.abs(q.x-x)<w/2-.013&&Math.abs(q.z-z)<d/2-.013),'unsupported leaf')
  }
  assert(Math.abs(floor)<1e-6)
 }
});
assert(leaves>0);
for(const kind of ['stone','wood','vertical','bronze','cloth','paper']){
 const m=k.texture(kind);
 for(const [t,channel] of [[m.normalMap,0],[m.roughnessMap,1],[m.aoMap,0],[m.map,2]]){
  const a=t.image.data;let lo=255,hi=0;
  for(let i=channel;i<a.length;i+=4){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}
  assert(hi-lo>10,kind+' constant channel '+channel)
 }
}
console.log({leaves,materials:6});
