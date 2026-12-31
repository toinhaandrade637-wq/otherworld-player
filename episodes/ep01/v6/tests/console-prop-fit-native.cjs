/* Current exact production cabinet-wall source, native mesh support, wall
 * thickness and intersection tests. Canvas uses actual generated textures;
 * unrelated source images are not needed for these actual geometry rays. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.join(__dirname,'..')),file=process.env.EP01_WORLD_JS||path.join(ep,'src/world.js'),src=fs.readFileSync(file,'utf8');
global.location={search:'?consoleSpeakerStands=legacy'};
const T=require(path.join(ep,'src/three.min.js')),L=require(path.resolve(process.env.EP01_LAYOUT_JS||path.join(ep,'src/layout.js'))),C=require('@napi-rs/canvas');
global.window=global;global.document={createElement:()=>C.createCanvas(1,1)};
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
const helpers=cut('    function tclone(','    /* ---------- AI 三维模型')+cut('    function roundSlab(','    /* ================= 程序化贴图');
const section=cut('    /* ================= 装饰柜墙（-Z） ================= */','    /* ================= 入口墙（+Z） ================= */');
const vec=(...a)=>new T.Vector3(...a),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function run(query){
 global.location={search:query+(query?'&':'?')+'consoleSpeakerStands=legacy'};
 const root=new T.Group(),TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
 new Function('T','L','root','TX',`const PI=Math.PI,ob=id=>L.OBSTACLES.find(o=>o.id===id);\n${helpers}\nconst archWood=S({map:TX.v6oakColor,normalMap:TX.v6oakNormal,roughnessMap:TX.v6oakRough,color:0xa67a56,roughness:.75,envMapIntensity:.33});archWood.normalScale.set(.25,.25);\n${section}`)(T,L,root,TX);
 root.updateMatrixWorld(true);
 const top=root.getObjectByName('consoleTop'),lower=root.getObjectByName('consoleLowerPanel'),all=root.children.filter(o=>o.isMesh),bound=o=>new T.Box3().setFromObject(o,true),B=o=>{const b=bound(o);return[b.min.toArray(),b.max.toArray()]};
 const ray=new T.Raycaster(),down=vec(0,-1,0),up=vec(0,1,0);
 const hit=(origin,dir,o,far=2)=>{ray.set(origin,dir);ray.far=far;return ray.intersectObject(o,false)[0]??null};
 const support=(o,base)=>{
  const p=o.position,bottom=hit(vec(p.x,-.15,p.z),up,o),surface=hit(vec(p.x,1.6,p.z),down,base);
  return {gap:bottom&&surface?bottom.point.y-surface.point.y:null,boundsGap:bound(o).min.y-bound(base).max.y};
 };
 const pots=all.filter(o=>o.geometry.type==='LatheGeometry'&&Math.abs(o.position.z+4.24)<1e-6);
 assert.equal(pots.length,12);
 const speakers=all.filter(o=>o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===.32&&o.geometry.parameters.height===.53);
 assert.equal(speakers.length,2);
 const frames=all.filter(o=>o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===.27&&o.geometry.parameters.height===.46);
 const drivers=all.filter(o=>o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===.066);
 assert.equal(frames.length,2);assert.equal(drivers.length,4);
 const pulls=all.filter(o=>o.geometry.type==='CylinderGeometry'&&o.geometry.parameters.radiusTop===.011&&o.geometry.parameters.height===.007);
 const cabinetDoors=all.filter(o=>o.name==='consoleWoodDoor');
 assert.equal(pulls.length,4);assert.equal(cabinetDoors.length,4);
 const bookStacks=[all.filter(o=>o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===.26&&o.geometry.parameters.height===.035),all.filter(o=>o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===.24&&o.geometry.parameters.height===.035)].map(a=>a.sort((a,b)=>a.position.y-b.position.y));assert.deepEqual(bookStacks.map(x=>x.length),[4,3]);
 // Exact real outer triangles intersect the closed speaker box. The box
 // is unrotated and triangle-AABB intersection is exact surface witness.
 const trianglesIntersect=(o,box)=>{const g=o.geometry,a=g.attributes.position,ix=g.index,tri=new T.Triangle();let n=0;for(let i=0;i<(ix?ix.count:a.count);i+=3){for(const [j,p] of [[0,tri.a],[1,tri.b],[2,tri.c]])p.fromBufferAttribute(a,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);if(box.intersectsTriangle(tri))n++;}return n;};
 const pairClearance=(a,b)=>Math.hypot(Math.max(0,a.min.x-b.max.x,b.min.x-a.max.x),Math.max(0,a.min.y-b.max.y,b.min.y-a.max.y),Math.max(0,a.min.z-b.max.z,b.min.z-a.max.z));
 const topology=o=>{const g=o.geometry,a=g.attributes.position,ix=g.index,seen=new Map(),ids=[],edges=new Map(),orientation=new Map();for(let i=0;i<a.count;i++){const k=[a.getX(i),a.getY(i),a.getZ(i)].map(v=>Math.round(v*1e7)).join(',');if(!seen.has(k))seen.set(k,seen.size);ids[i]=seen.get(k);}let faces=0;for(let i=0;i<ix.count;i+=3){let f=[0,1,2].map(j=>ids[ix.getX(i+j)]);if(new Set(f).size!==3)continue;faces++;for(const [u,v] of [[f[0],f[1]],[f[1],f[2]],[f[2],f[0]]]){let k=[Math.min(u,v),Math.max(u,v)].join(',');edges.set(k,(edges.get(k)||0)+1);orientation.set(k,(orientation.get(k)||0)+(u<v?1:-1));}}return{welded:seen.size,faces,boundary:[...edges.values()].filter(v=>v===1).length,nonManifold:[...edges.values()].filter(v=>v!==2).length,orientationErrors:[...orientation.values()].filter(v=>v!==0).length,rawTriangles:ix.count/3};};
 const vesselReport=pots.map((o,i)=>{
  const b=bound(o),yMin=b.min.y,yMax=b.max.y,mid=(yMin+yMax)/2,p=o.position,hor=[];
  for(const y of [yMin+.01,mid,yMax-.005])for(let k=0;k<12;k++){
   const a=(k+.371)*Math.PI/6,d=vec(Math.cos(a),0,Math.sin(a)),inner=hit(vec(p.x,y,p.z),d,o),outer=hit(vec(p.x,y,p.z).addScaledVector(d,.4),d.clone().negate(),o);
   hor.push({both:!!(inner&&outer),thickness:inner&&outer?.point?outer.point.clone().sub(inner.point).dot(d):null});
  }
  const pole=hit(vec(p.x,1.5,p.z),down,o),basePole=hit(vec(p.x,-.15,p.z),up,o);
  const radial=vec(.0041,0,.0023),floor=hit(vec(p.x,1.5,p.z).add(radial),down,o),base=hit(vec(p.x,-.15,p.z).add(radial),up,o);
  const baseSamples=[];for(const r of [0,.25,.5,.8])for(let k=0;k<(r===0?1:8);k++){
   const a=(k+.253)*Math.PI/4,R=o.geometry.parameters.points[1].x*r,x=p.x+Math.cos(a)*R,z=p.z+Math.sin(a)*R,
     below=hit(vec(x,-.15,z),up,o),surface=hit(vec(x,1.5,z),down,top);
   baseSamples.push(below&&surface?below.point.y-surface.point.y:null);
  }
  const actualGaps=baseSamples.filter(v=>v!==null),baseSupport={requested:baseSamples.length,hit:actualGaps.length,gap:actualGaps.length?[Math.min(...actualGaps),Math.max(...actualGaps)]:null};
  const clear=speakers.map(sp=>pairClearance(b,bound(sp)));
  const collisions=speakers.map(sp=>trianglesIntersect(o,bound(sp)));
  const wall=hor.map(r=>r.thickness).filter(v=>v!==null);
  return {i,p:p.toArray(),bounds:B(o),topology:topology(o),profile:o.geometry.parameters.points.map(v=>[v.x,v.y]),support:support(o,top),baseSupport,closedCenterBoth:!!(pole&&basePole),actualCenterFloorThickness:pole&&basePole?pole.point.y-basePole.point.y:null,baseThickness:floor&&base?floor.point.y-base.point.y:null,innerWallSamples:hor.length,innerWallHits:hor.filter(r=>r.both).length,wallThickness:wall.length?[Math.min(...wall),Math.max(...wall)]:null,clear,collisions,segments:o.geometry.parameters.segments,material:o.material.color.getHex(),outerRadius:Math.max(...o.geometry.parameters.points.map(v=>v.x))};
 });
 const speakersReport=speakers.map((o,i)=>({support:support(o,top),grilleGap:bound(frames[i]).min.z-bound(o).max.z,driverGaps:drivers.filter(d=>Math.abs(d.position.x-o.position.x)<.01).map(d=>bound(d).min.z-bound(frames[i]).max.z)}));
 const knobs=pulls.map((o,i)=>({gap:bound(o).min.z-bound(cabinetDoors[i]).max.z}));
 const footprint=(o,base)=>{
  const g=o.geometry.parameters,rows=[];for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const p=vec(i*.15*g.width,0,j*.15*g.depth).applyMatrix4(o.matrixWorld),
    a=hit(vec(p.x,-.15,p.z),up,o),b=hit(vec(p.x,1.6,p.z),down,base);
   rows.push(a&&b?a.point.y-b.point.y:null);
  }
  const ok=rows.filter(x=>x!==null);return{n:rows.length,hit:ok.length,gap:ok.length?[Math.min(...ok),Math.max(...ok)]:null};
 };
 const bookReport=bookStacks.map(a=>a.map((o,i)=>({...support(o,a[i-1]||top),footprint:footprint(o,a[i-1]||top)})));
 const shelfBoards=all.filter(o=>o.geometry.type==='BoxGeometry'&&Math.abs(o.geometry.parameters.height-.022)<1e-8&&Math.abs(o.position.y-.311)<1e-8);
 const upright=all.filter(o=>o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===.027&&o.geometry.parameters.depth===.13);
 const stacked=all.filter(o=>o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width===.27&&o.geometry.parameters.height===.018&&o.geometry.parameters.depth===.16);
 assert.equal(shelfBoards.length,6);assert.equal(upright.length,30);assert.equal(stacked.length,18);
 const nearestShelf=o=>shelfBoards.slice().sort((a,b)=>Math.abs(a.position.x-o.position.x)-Math.abs(b.position.x-o.position.x))[0];
 const uprightContacts=upright.map(o=>({...support(o,nearestShelf(o)),footprint:footprint(o,nearestShelf(o))}));
 const lowerContacts=(()=>{const groups=new Map();for(const o of stacked){const key=o.position.x;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}return [...groups.values()].flatMap(a=>a.sort((a,b)=>a.position.y-b.position.y).map((o,i)=>({...support(o,a[i-1]||lower),footprint:footprint(o,a[i-1]||lower)})));})();
 const neighbors=[];for(let i=1;i<pots.length;i++)neighbors.push({i,gap:pairClearance(bound(pots[i-1]),bound(pots[i]))});
 const outside=pots.map((o,i)=>{const b=bound(o),x=b.min.x>=bound(top).min.x&&b.max.x<=bound(top).max.x,z=b.min.z>=bound(top).min.z&&b.max.z<=bound(top).max.z;return{i,wholeAABBWithinTop:x&&z};});
 const dig=crypto.createHash('sha256'),skip=new Set([...pots,...speakers,...frames,...drivers,...pulls,...bookStacks.flat(),...upright,...stacked]);
 for(const o of all.filter(o=>!skip.has(o))){dig.update(JSON.stringify([o.name,o.geometry.type,o.matrixWorld.elements,o.material.name,o.material.color?.toArray(),o.material.roughness,o.material.metalness]));for(const[k,a] of Object.entries(o.geometry.attributes)){dig.update(k);dig.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(o.geometry.index)dig.update(Buffer.from(o.geometry.index.array.buffer));}
 return {query,unaffectedHash:dig.digest('hex'),unaffectedCount:all.filter(o=>!skip.has(o)).length,top:B(top),vessels:vesselReport,speakers:speakersReport,knobs,books:bookReport,uprightContacts,lowerContacts,neighbors,outside};
}
const baseline=run('?consoleProps=legacy');if(process.env.BASELINE_ONLY==='1'){console.log(JSON.stringify({baseline}));process.exit(0);}
const candidate=run(''),explicit=run('?consoleProps=physical');
assert.deepEqual({...candidate,query:explicit.query},explicit,'default exactly equals verified physical console');
assert.equal(baseline.unaffectedHash,candidate.unaffectedHash);assert.equal(baseline.unaffectedCount,candidate.unaffectedCount);
assert.equal(baseline.vessels[11].collisions[1],74);
for(const [i,b] of baseline.vessels.entries()){
 const c=candidate.vessels[i];assert.equal(c.material,b.material);assert.equal(c.outerRadius,b.outerRadius);
 assert.deepEqual(c.profile.slice(1,6),b.profile.slice(1,6));assert.equal(c.p[2],b.p[2]);if(i<10)assert.equal(c.p[0],b.p[0]);
 assert.equal(c.innerWallHits,36);assert(c.wallThickness[0]>.0035&&c.wallThickness[1]<.011);
 assert(Math.abs(c.baseThickness-.006)<1e-7);assert(c.closedCenterBoth);
 assert.equal(c.topology.boundary,0);assert.equal(c.topology.nonManifold,0);assert.equal(c.topology.orientationErrors,0);
 assert.equal(c.baseSupport.hit,25);assert(c.baseSupport.gap.every(x=>Math.abs(x)<1e-7));
 assert.deepEqual(c.collisions,[0,0]);
}
assert(candidate.neighbors.every(o=>o.gap>.00999));
assert(Math.abs(candidate.vessels[11].p[0]-3.33)<1e-8&&Math.abs(candidate.vessels[10].p[0]-3.02)<1e-8);
assert(candidate.speakers.every(o=>Math.abs(o.support.gap)<1e-7&&o.driverGaps.every(x=>Math.abs(x+.0002)<1e-7)));
assert(candidate.knobs.every(o=>Math.abs(o.gap+.0003)<1e-7));
assert([...candidate.books.flat(),...candidate.uprightContacts,...candidate.lowerContacts].every(o=>o.gap!==null&&Math.abs(o.gap)<1e-7&&o.footprint.hit===25&&o.footprint.gap.every(v=>Math.abs(v)<1e-7)));
console.log(JSON.stringify({scope:'actual production cabinet-wall section, true source helpers, actual ray hits and triangle-vs-speaker collision, native only; explicitly old speaker placement for ceramic/support regression, no WebGL',sourceSHA:hash(src),baseline,candidate},null,2));
