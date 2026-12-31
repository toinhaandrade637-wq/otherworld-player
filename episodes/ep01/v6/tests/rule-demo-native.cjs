const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;global.location={search:process.env.DEMO_PALM_PROOF?'?directorPalmSurfaceFit=1':''};global.Path2D=class {constructor(d){this.d=d;}};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)}}
const clockWrites=[];global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),fillText:(str)=>clockWrites.push(String(str)),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const C={group:new T.Group(),update:()=>{}}; /* Cat is outside this test scope; no collision or rendering claim. */global.EP01RiggedCat={build:()=>C};
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){
 if(file==='src/main.js'||file==='src/three.min.js')continue;
 const use=file==='src/stage-view.js'&&process.env.EP01_DEMO_STAGE_JS?path.resolve(process.env.EP01_DEMO_STAGE_JS):path.resolve(base,file);
 vm.runInThisContext(fs.readFileSync(use,'utf8'),{filename:file});
}
const L=EP01Layout,D=EP01Story,R=EP01ActorRealism,TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:320}))});
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01MicroLook?.apply(T,V);EP01PropConstruction?.apply(T,W,V,D);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);W.root.updateMatrixWorld(true);
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
function pose(t){let q=D.sample(t);V.render(q);W.root.updateMatrixWorld(true);return q;}
const v=new T.Vector3(),ray=new T.Raycaster(),up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
function triPoints(o){const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,a=[];for(let j=0;j<n-2;j+=3){let row=[];for(let k=0;k<3;k++){let i=ix?ix.getX(j+k):j+k;if(o.getVertexPosition)o.getVertexPosition(i,v);else v.fromBufferAttribute(p,i);v.applyMatrix4(o.matrixWorld);row.push(v.toArray());}a.push(row);}return a;}
function yHit(t,x,z){const [a,b,c]=t,det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-16)return null;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v;if(Math.min(u,v,w)<-1e-9)return null;return u*a[1]+v*b[1]+w*c[1];}

if(process.env.DEMO_PALM_PROOF&&!global.EP01PalmSurfaceContact)vm.runInThisContext(fs.readFileSync(process.env.EP01_DEMO_PALM_JS||path.join(base,'src/palm-surface-contact.js'),'utf8'),{filename:'palm-surface-contact.js'});
vm.runInThisContext(fs.readFileSync(process.env.EP01_DEMO_MODULE_JS||path.join(base,'src/rule-demo.js'),'utf8'),{filename:'rule-demo.js'});
const demo=EP01RuleDemo.create(T,D,L,V),baseRule=D.ruleAt(-10),gm=L.GREEN_MAT,range=[];
function show(t){const q=demo.render(t);W.root.updateMatrixWorld(true,true);assert.deepEqual(q.rule,baseRule);assert(q.palms.every(x=>!x));assert.equal(q.ruleDemo.mainClock,0);return q;}
const dieNames=V.chipGroups.map(c=>c.children.find(o=>/^die_/.test(o.name))?.name);
assert.equal(new Set(dieNames).size,3);assert(dieNames.every(Boolean));
const chipIds=V.chipGroups.map(c=>c.uuid),keyId=V.key.uuid,chipProof=[];
for(let i=0;i<3;i++){
 const release=demo.phases.RELEASES[i],slot=V.slots[i],p=D.anchors.slot[i],seat=gm.h+.0012;
 for(const age of [0,.01,.025,.04,demo.dropTime-.001,demo.dropTime+.001]){
  const q=show(release+age),chip=V.chipGroups[i],center=chip.getWorldPosition(v).toArray();assert.equal(chip.uuid,chipIds[i]);assert(Math.hypot(center[0]-p[0],center[2]-p[1])<1e-9);
  const expected=seat+Math.max(0,.014-.5*9.81*age*age);assert(Math.abs(center[1]-expected)<1e-8);
  const meshes=[];chip.traverse(o=>{if(o.isMesh&&visible(o)&&o.geometry?.attributes?.position)meshes.push(o);});
  const tri=meshes.flatMap(triPoints),support=[];V.keyPad.traverse(o=>{if(!o.isMesh||!visible(o)||o.userData?.nonSolidDecal||!o.geometry?.attributes?.position)return;const b=new T.Box3().setFromObject(o,true);if(b.max.x>=p[0]-.005&&b.min.x<=p[0]+.005&&b.max.z>=p[1]-.005&&b.min.z<=p[1]+.005&&b.max.y<=seat+.00003) support.push(o);});
  const st=support.flatMap(triPoints),gaps=[];for(const d of [0,.001,.002,.003,.004,.0046])for(let k=0;k<(d?16:1);k++){let x=p[0]+d*Math.cos(k*Math.PI/8),z=p[1]+d*Math.sin(k*Math.PI/8),cy=Infinity,sy=-Infinity;for(const t of tri){let y=yHit(t,x,z);if(y!==null)cy=Math.min(cy,y);}for(const t of st){let y=yHit(t,x,z);if(y!==null)sy=Math.max(sy,y);}if(Number.isFinite(cy)&&Number.isFinite(sy))gaps.push(cy-sy);}
  assert.equal(gaps.length,81);assert(Math.min(...gaps)>=-1e-8);
  const bb=new T.Box3().setFromObject(chip,true),r=Math.max(bb.max.x-p[0],p[0]-bb.min.x,bb.max.z-p[1],p[1]-bb.min.z),sleeve=V.keyPad.getObjectByName('machined_recess_inner_wall_'+i),sr=new T.Box3().setFromObject(sleeve,true).getSize(new T.Vector3()).x/2;
  assert(sr-r>.001,'native disc radial clearance');
  if(age>demo.dropTime)assert(Math.max(...gaps)<.00004,'actual seated native support gap');
  chipProof.push({i,age,uuid:chip.uuid,die:dieNames[i],center,slottedVisual:q.chips[i],minGap:Math.min(...gaps),maxGap:Math.max(...gaps),radialClearance:sr-r,samples:gaps.length});
 }
}
const hatch=V.keyPad.getObjectByName('keySlidingHatch'),hatchCover=hatch.children[0],releaseProof=[];
for(let k=0;k<=26;k++){
 const t=.70+k*.0249,q=show(t),key=V.key;assert.equal(key.uuid,keyId);
 const b=new T.Box3().setFromObject(key,true),lid=new T.Box3().setFromObject(hatchCover,true),ht=hatch.position.x;
 assert(!b.intersectsBox(lid),'actual key/hatch overlap '+t);
 if(t<1.1-1e-6)assert(!key.visible,'key remains hidden before lid clears');
 const keyTris=[];key.traverse(o=>{if(o.isMesh)keyTris.push(...triPoints(o));});
 const gaps=V.liftPins.map(({m})=>{const p=m.getWorldPosition(new T.Vector3()),pb=new T.Box3().setFromObject(m,true);let bottom=Infinity;for(const tr of keyTris){const y=yHit(tr,p.x,p.z);if(y!==null)bottom=Math.min(bottom,y);}return Number.isFinite(bottom)?bottom-pb.max.y:null;});
 releaseProof.push({t,visible:key.visible,hatch:ht,keyBottom:b.min.y,keyTop:b.max.y,lidBottom:lid.min.y,pinGaps:gaps});
}
assert(releaseProof.every(r=>r.pinGaps.filter(g=>g!==null).every(g=>g>=-.00002&&g<=.00015)),'actual lift pin bearing clearance');
const lock=V.keyPad.getObjectByName('actual-keyed-lock-bore'),lb=new T.Box3().setFromObject(lock,true),lockCenter=lock.getWorldPosition(new T.Vector3()),shape=lock.geometry.parameters.shapes;
const hole=shape.holes[0].getPoints(),xmin=lockCenter.x+Math.min(...hole.map(p=>p.x)),xmax=lockCenter.x+Math.max(...hole.map(p=>p.x)),zmin=lockCenter.z-Math.max(...hole.map(p=>p.y)),zmax=lockCenter.z-Math.min(...hole.map(p=>p.y));
function clipY(poly,y,above){let out=[],inside=p=>above?p[1]>=y:p[1]<=y;for(let j=0;j<poly.length;j++){let a=poly[j],b=poly[(j+1)%poly.length],aa=inside(a),bb=inside(b);if(aa)out.push(a);if(aa!==bb){let u=(y-a[1])/(b[1]-a[1]);out.push(a.map((v,i)=>v+(b[i]-v)*u));}}return out;}
const insertion=[];
for(let k=0;k<=32;k++){
 const t=k===32?1.67:1.35+k*.01,q=show(t),key=V.key,verts=[];
 key.traverse(o=>{if(o.isMesh)for(const tr of triPoints(o))verts.push(...clipY(clipY(tr,lb.min.y,true),lb.max.y,false));});
 const margins=verts.map(p=>Math.min(p[0]-xmin,xmax-p[0],p[2]-zmin,zmax-p[2]));
 const tip=key.localToWorld(new T.Vector3(.0095,.001,0)),delta=tip.distanceTo(new T.Vector3(D.anchors.lock[0],gm.h+.003,D.anchors.lock[1]));
 insertion.push({t,phase:q.ruleDemo.phase,visible:key.visible,intersectSlabVertices:verts.length,minApertureMargin:margins.length?Math.min(...margins):null,tipDelta:delta,rotation:key.rotation.z,uuid:key.uuid});
}
assert(insertion.every(r=>r.minApertureMargin===null||r.minApertureMargin>=.00049),'native key aperture sweep');
const last=insertion.at(-1);assert(last.tipDelta<.0008&&Math.abs(last.rotation+Math.PI/2)<.01&&last.uuid===keyId,'actual seated live lock transform');
const q=show(2.00),target=D.palms.chen,stamps=[];V.keyPad.traverse(o=>{if(o.name==='inlaid_palm')stamps.push(o);});
const stamp=stamps.find(o=>{const p=o.getWorldPosition(new T.Vector3());return Math.hypot(p.x-target[0],p.z-target[1])<1e-6;});assert(stamp);
const rig=V.cast.native(V.actors.aye),shoe=[];
for(const side of ['L','R'])rig['foot'+side].traverseVisible(o=>{if(o.isMesh&&/shoe$|sandal$/.test(o.name))shoe.push(o);});
const st=triPoints(stamp),sh=shoe.flatMap(triPoints),proof=[];
for(const d of [0,.0007,.0014,.00168])for(let k=0;k<(d?16:1);k++){
 const x=target[0]+d*Math.cos(k*Math.PI/8),z=target[1]+d*Math.sin(k*Math.PI/8);let py=-Infinity,sole=Infinity;
 for(const tr of st){let y=yHit(tr,x,z);if(y!==null)py=Math.max(py,y);}
 for(const tr of sh){let y=yHit(tr,x,z);if(y!==null)sole=Math.min(sole,y);}
 if(Number.isFinite(py))proof.push({covered:Number.isFinite(sole),gap:Number.isFinite(sole)?sole-py:null});
}
const ring=V.keyPad.getObjectByName('palm_chen'),shoeProof={points:proof.length,covered:proof.filter(p=>p.covered).length,minGap:Math.min(...proof.filter(p=>p.covered).map(p=>p.gap)),maxGap:Math.max(...proof.filter(p=>p.covered).map(p=>p.gap)),color:ring.material.color.getHexString(),emissive:ring.material.emissiveIntensity};
assert(shoeProof.covered>0&&shoeProof.color==='e9e5d8'&&shoeProof.emissive===0,'actual shoe white');
const nearby=[];V.keyPad.traverse(o=>{if(!o.isMesh||!visible(o)||o.userData?.nonSolidDecal||!o.geometry?.attributes?.position)return;const b=new T.Box3().setFromObject(o,true);if(b.max.x>=target[0]-.012&&b.min.x<=target[0]+.012&&b.max.z>=target[1]-.012&&b.min.z<=target[1]+.012&&b.max.y<=gm.h+.005)nearby.push({name:o.name||o.type,t:triPoints(o)});});
const supportProof=[];
for(const d of [0,.001,.002,.003,.004,.005,.006,.008,.010])for(let k=0;k<(d?24:1);k++){
 const x=target[0]+d*Math.cos(k*Math.PI/12),z=target[1]+d*Math.sin(k*Math.PI/12);let sole=Infinity,sy=-Infinity,support=null;
 for(const tr of sh){let y=yHit(tr,x,z);if(y!==null)sole=Math.min(sole,y);}
 if(!Number.isFinite(sole))continue;
 for(const o of nearby)for(const tr of o.t){let y=yHit(tr,x,z);if(y!==null&&y>sy){sy=y;support=o.name;}}
 if(Number.isFinite(sy))supportProof.push({x,z,gap:sole-sy,support});
}
shoeProof.supportSamples=supportProof.length;shoeProof.supportMinGap=Math.min(...supportProof.map(p=>p.gap));shoeProof.supportClosest=supportProof.slice().sort((a,b)=>a.gap-b.gap).slice(0,8);shoeProof.supportPenetration=supportProof.filter(p=>p.gap<-.00005).length;assert(shoeProof.supportPenetration===0&&shoeProof.supportMinGap>=0&&shoeProof.supportMinGap<=.00012,'actual invalid shoe rests on physical ring without crossing');

const final=show(2.80),ownRing=V.keyPad.getObjectByName('palm_zhou');assert(!final.ruleDemo.ownPalmVerified&&ownRing.material.color.getHexString()==='e9e5d8','unobserved seek cannot green');
const palmFrames=[];
if(process.env.DEMO_PALM_PROOF){
 demo.resetHold();
 for(let j=0;j<=14;j++){const t=2.28+j*.05,q=show(t),r=q.ruleDemo,proof=r.palmProof;
  assert(proof?.ok,JSON.stringify(proof));assert.equal(r.ownPalmVerified,j>=6);
  assert.equal(ownRing.material.color.getHexString(),j>=6?'45c680':'e9e5d8');
  palmFrames.push({t,held:r.heldSeconds,verified:r.ownPalmVerified,skinGap:proof.skinGap,armClearance:proof.clearance,marker:proof.marker,color:ownRing.material.color.getHexString(),ruleUntouched:q.palms.every(v=>!v)});
 }
 demo.resetHold();let seek=show(2.98);assert(!seek.ruleDemo.ownPalmVerified&&ownRing.material.color.getHexString()==='e9e5d8');
 show(2.30);show(2.35);let jump=show(2.55);assert(!jump.ruleDemo.ownPalmVerified&&jump.ruleDemo.heldSeconds===0,'unobserved gap resets');
 show(2.00);assert.equal(V.keyPad.getObjectByName('palm_chen').material.color.getHexString(),'e9e5d8');
}
const prep=demo.preparation(0),start=demo.sequence(13),stations=[];
for(let k=0;k<100;k++){const q=demo.sequence(3+k*.1);assert.equal(q.phase,'preparation');for(const id of D.ids){assert.deepEqual(q.q.players[id].p,prep.players[id].p);assert(!q.q.players[id].moving);}assert.equal(q.mainClock,0);}
assert.equal(start.phase,'startCue');assert.equal(start.mainClock,0);assert.equal(start.preparationElapsed,10);assert(clockWrites.includes('DEMO')&&clockWrites.includes('00:00'));
V.render(prep);W.root.updateMatrixWorld(true);
for(let i=0;i<3;i++){const c=V.chipGroups[i].getWorldPosition(new T.Vector3());assert.equal(V.chipGroups[i].uuid,chipIds[i]);assert(Math.hypot(c.x-prep.props.chips[i][0],c.z-prep.props.chips[i][1])<1e-9);}
assert.equal(V.key.visible,false);assert.equal(V.keyPad.getObjectByName('keySlidingHatch').position.x,0);
assert(V.palmRings.every(r=>r.material.color.getHexString()==='68796c'&&r.material.emissiveIntensity===0));assert(clockWrites.includes('MASTER'));

const scheduled=[];const fakeAudio={destination:{},createOscillator:()=>({frequency:{setValueAtTime(){}},connect(){},start:t=>scheduled.push(['start',t]),stop:t=>scheduled.push(['stop',t])}),createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}})};EP01RuleDemo.scheduleCues(fakeAudio,100);assert.deepEqual(scheduled.filter(x=>x[0]==='start').map(x=>x[1]),[100,100.16,113]);assert(Math.abs(scheduled.at(-1)[1]-113.65)<1e-9);
console.log(JSON.stringify({scope:'isolated V6.1 rule montage native finished stage geometry; no Game instance, no score or main clock mutation; canvas and cat host stub, no browser or final palm green grant',dropTime:demo.dropTime,chipProof,releaseProof,insertion,shoeProof,palmFrames,final:{phase:final.ruleDemo.phase,seekVerified:false,continuousVerified:palmFrames.some(r=>r.verified)},prep:{demoDuration:demo.duration,stationarySeconds:demo.preparationSeconds,mainClock:start.mainClock,startCue:start.phase,actualClockCanvas:clockWrites.includes('DEMO'),beforeGameVisualReset:true,cueSchedule:EP01RuleDemo.cues,audioScheduleMock:scheduled}},null,2));
