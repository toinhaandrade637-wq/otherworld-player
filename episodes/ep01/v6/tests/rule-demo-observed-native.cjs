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
const demo=EP01RuleDemo.create(T,D,L,V),baseRule=D.ruleAt(-10),gm=L.GREEN_MAT,times=EP01RuleDemo.observedTimes();
assert.equal(times[0],0);assert.equal(times.at(-1),13);assert(times.every((t,i)=>!i||t>times[i-1]));for(const cue of EP01RuleDemo.cues)assert(times.includes(cue.at));
const phaseCounts={},frames=[],prep0=D.sample(-10),prepGeometry=V.chipGroups.map(o=>o.uuid),keyUUID=V.key.uuid;const ownRing=V.palmRings[D.order.indexOf('zhou')];
const ringColor=()=>ownRing.material.color.getHexString(),measure=()=>{W.root.updateMatrixWorld(true,true);return {key:V.key.getWorldPosition(new T.Vector3()).toArray(),chips:V.chipGroups.map(o=>o.getWorldPosition(new T.Vector3()).toArray()),hatch:V.keyPad.getObjectByName('keySlidingHatch').position.x};};
const clockBefore=JSON.stringify(baseRule);
for(const t of times){let phase,q,t0=performance.now(),prepareMs,observeMs=0,confirmMs=0;
 if(t<3){q=demo.prepareFrame(t,true);prepareMs=performance.now()-t0;assert.deepEqual(q.rule,baseRule);assert.equal(q.ruleDemo.ownPalmVerified,false);
  if(q.ruleDemo.phase==='ownPalm')assert.equal(ringColor(),'e9e5d8','must stay white before fresh observation');
  const start=performance.now();demo.observeFrame(q);observeMs=performance.now()-start;
  if(q.ruleDemo.ownPalmVerified){let s=performance.now();assert(demo.confirmGreen(q));confirmMs=performance.now()-s;}
  phase=q.ruleDemo.phase;
  if(phase==='ownPalm'&&process.env.DEMO_PALM_PROOF){assert(q.ruleDemo.palmProof?.ok,JSON.stringify(q.ruleDemo.palmProof));assert.equal(q.ruleDemo.ownPalmVerified,t>=2.58-1e-9);assert.equal(ringColor(),t>=2.58-1e-9?'45c680':'e9e5d8');}
 }else{demo.resetHold();q=demo.preparation(t-3);V.render(q);prepareMs=performance.now()-t0;phase=t===13?'startCue':'preparation';for(const id of D.ids){assert.deepEqual(q.players[id].p,prep0.players[id].p);assert(!q.players[id].moving);}}
 assert.deepEqual(V.chipGroups.map(o=>o.uuid),prepGeometry);assert.equal(V.key.uuid,keyUUID);
 const actual=measure();
 if(phase==='chipDrop')for(let i=0;i<3;i++){let age=t-demo.phases.RELEASES[i];if(age<0)continue;const p=D.anchors.slot[i],y=gm.h+.0012+Math.max(0,.014-.5*9.81*age*age);assert(Math.hypot(actual.chips[i][0]-p[0],actual.chips[i][2]-p[1])<1e-9);assert(Math.abs(actual.chips[i][1]-y)<1e-8);}
 if(phase==='keyRelease'){assert(actual.hatch>=0&&actual.hatch<=.030);if(t<1.1-1e-6)assert(!V.key.visible);}
 if(phase==='invalidShoe'){assert.equal(V.palmRings[D.order.indexOf('chen')].material.color.getHexString(),'e9e5d8');assert.equal(V.palmRings[D.order.indexOf('chen')].material.emissiveIntensity,0);}
 if(phase==='preparation'||phase==='startCue'){assert(!V.key.visible);assert(actual.hatch===0);assert(V.palmRings.every(r=>r.material.color.getHexString()==='68796c'));}
 phaseCounts[phase]=(phaseCounts[phase]||0)+1;frames.push({t,phase,prepareMs,observeMs,confirmMs,reused:!!q.ruleDemo?.reusedStagePose,held:q.ruleDemo?.heldSeconds||0,green:!!q.ruleDemo?.ownPalmVerified,actual});
}
assert.equal(JSON.stringify(baseRule),clockBefore);
for(let i=0;i<3;i++){const release=demo.phases.RELEASES[i],drops=frames.filter(f=>f.t>=release&&f.t<=release+demo.dropTime+1e-8);assert(drops.length>=5);for(let j=1;j<drops.length;j++)assert(drops[j].t-drops[j-1].t<=1/60+1e-8);}
assert(frames.filter(f=>f.phase==='keyRelease').length>=21);assert(frames.filter(f=>f.phase==='keySeat').length>=10);
if(process.env.DEMO_PALM_PROOF){
 assert.equal(frames.find(f=>f.green).t,2.58);assert(frames.filter(f=>f.phase==='ownPalm').every((f,i,a)=>!i||f.t-a[i-1].t<=.05+1e-8));
 // Unobserved, duplicate, stale, skipped source, direct seek, and
 // post-ack actual mesh mutations all fail closed; no credit on retries.
 const observe=t=>demo.observeFrame(demo.prepareFrame(t,true));
 demo.resetHold();for(let i=0;i<7;i++)demo.prepareFrame(2.28+i*.05,true);let withheld=demo.observeFrame(demo.prepareFrame(2.63,true));assert(!withheld.ruleDemo.ownPalmVerified&&withheld.ruleDemo.heldSeconds===0);
 demo.resetHold();observe(2.28);observe(2.33);let jump=observe(2.55);assert(!jump.ruleDemo.ownPalmVerified&&jump.ruleDemo.heldSeconds===0);
 let direct=observe(2.98);assert(!direct.ruleDemo.ownPalmVerified&&direct.ruleDemo.heldSeconds===0);
 demo.resetHold();let old=demo.prepareFrame(2.28,true);let fresh=demo.prepareFrame(2.33,true);assert.throws(()=>demo.observeFrame(old),/unobserved/);assert.throws(()=>demo.observeFrame(fresh),/unobserved/);assert.equal(ringColor(),'e9e5d8');
 demo.resetHold();let once=observe(2.28);assert.throws(()=>demo.observeFrame(once),/unobserved/);assert.equal(ringColor(),'e9e5d8');
 demo.resetHold();for(let i=0;i<=6;i++)once=observe(2.28+i*.05);assert(once.ruleDemo.ownPalmVerified);
 // Real drawn geometry altered after initial proof. Re-confirmation
 // invalidates actual green, without accruing time or mutating rules.
 const original=V.key.position.clone();V.key.position.x+=.003;assert(!demo.confirmGreen(once));assert.equal(ringColor(),'e9e5d8');assert.equal(once.ruleDemo.heldSeconds,0);V.key.position.copy(original);
 let again=observe(2.65);assert(!again.ruleDemo.ownPalmVerified&&again.ruleDemo.heldSeconds===0);
 // Re-used fixed pose must be bit-identical to a genuine fresh stage
 // geometry transform; only visual material/hold and source seconds differ.
 function transforms(){W.root.updateMatrixWorld(true,true);const rows=[];W.root.traverse(o=>{if(o.isMesh)rows.push([o.uuid,o.visible,o.matrixWorld.elements.slice()]);});return crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');}
 const pairs=[];for(const [a,b] of [[1.75,1.80],[2.28,2.33]]){demo.resetHold();let first=demo.prepareFrame(a,true);demo.observeFrame(first);let reused=demo.prepareFrame(b,true);assert(reused.ruleDemo.reusedStagePose);let ra=transforms();demo.observeFrame(reused);demo.resetHold();let fresh=demo.prepareFrame(b,false);let rb=transforms();assert.equal(ra,rb,'fixed source reuse must retain exact current native mesh matrices');demo.observeFrame(fresh);pairs.push({a,b,sha:ra});}
 frames.push({reuseParity:pairs,negatives:['unobserved','duplicate','stale','sparse source gap','direct seek','actual moved key after observed green']});
}
function summary(a){return{count:a.length,median:a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)],max:Math.max(...a)};}
const fixed=frames.filter(f=>f.phase==='ownPalm'||f.phase==='invalidShoe');
console.log(JSON.stringify({scope:'actual current native scene/stage finished meshes + actual inspector; canvas/cat hosts stubbed; no WebGL, wall-time performance or browser render claim',schedule:times,phaseCounts,frames,sourceEnd:times.at(-1),prepSeconds:10,mainClock:0,stageCpuMs:{fresh:summary(fixed.filter(x=>!x.reused).map(x=>x.prepareMs)),reused:summary(fixed.filter(x=>x.reused).map(x=>x.prepareMs)),actualOwnPalm:summary(frames.filter(f=>f.phase==='ownPalm').map(x=>x.observeMs))}},null,2));
