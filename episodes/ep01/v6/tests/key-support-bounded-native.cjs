/* R60 exact support-ray parity, actual room/key geometry and bounded diagnostic. Native CPU only. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;global.location={search:'?qa=1&livePalmSurfaceFit=1'};global.Path2D=class {constructor(d){this.d=d;}};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)}}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const catFixture={group:new T.Group(),update:()=>{}}; /* Cat is outside this test scope; no collision or rendering claim. */global.EP01RiggedCat={build:()=>catFixture};
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){
 if(file==='src/main.js'||file==='src/three.min.js')continue;
 const use=path.resolve(file.startsWith("../")?path.dirname(fs.realpathSync(path.join(base,"index.html"))):base,file);
 vm.runInThisContext(fs.readFileSync(use,'utf8'),{filename:file});
}
const L=EP01Layout,D=EP01Story,R=EP01ActorRealism,TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:320}))});
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01PropConstruction.apply(T,W,V,D);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);W.root.updateMatrixWorld(true);
// Native harness uses actual R59 stage source and controllers, and the exact
// liveCommand body from main. Only the DOM/render display and external cat
// are fixture stubs. Actual LOS/key/solid/palm/foot probes stay native.
const main=fs.readFileSync(path.join(base,'src/main.js'),'utf8');
const scene=W.root,world=W,hooks=W.hooks,stageView=V,Story=D,Space=EP01Space;
const visStart=main.indexOf('  function opaqueHit('),visEnd=main.indexOf('  // First mechanism geometric local optics',visStart);
let live;
const actualVisible=()=>{};
const losFactory=new Function('T','stageView','scene','world','hooks','live','liveRay','worldV',main.slice(visStart,visEnd)+';return actualVisible;');
const footStart=main.indexOf('  function actualFootCrossing('),footEnd=main.indexOf('  const chipSafetyValues=',footStart);
const probeFactory=new Function('T','stageView','Story','Space','live',main.slice(footStart,footEnd)+';return {actualFootCrossing,actualPalmBlock};');
let los,foot,block;
const throwMesh=W.root.getObjectByName('sofaWovenThrow');const clothCollider=throwMesh?.userData.physicalDrape?.rugContact===true?EP01PhysicalSpace.staticClothClearance(T,throwMesh.parent.children.filter(o=>o===throwMesh||o.name==='sofaWovenThrowBoundHem')):null;
live=new EP01FirstLive.FirstLive({...(clothCollider?{clothClear:(p,r,from)=>clothCollider.clear(p,r,from)}:{}),contact:(id,target,hand)=>V.auditContact(id,target,hand),visible:(...a)=>los(...a),footCrossing:(...a)=>foot(...a),
 chipSafetyPlan:(...a)=>V.chipSafetyPlan(...a),chipSafetyContact:(...a)=>V.chipSafetyContact(...a),chipSafetySignature:(...a)=>V.chipSafetySignature(...a),chipNativePosition:i=>V.chipGroups[i-1].getWorldPosition(new T.Vector3()).toArray(),
 hand:(id,side)=>V.cast.handWorld(V.actors[id],side)?.toArray()});
los=losFactory(T,V,scene,W,hooks,live,new T.Raycaster(),p=>new T.Vector3(...p));({actualFootCrossing:foot,actualPalmBlock:block}=probeFactory(T,V,D,Space,live));
const phy=EP01KeyDropPhysics.create(T,V.key,()=>[V.keyPad,W.hooks.greenMat,W.root.getObjectByName('rug'),W.root.getObjectByName('floor12cmBoards'),W.root.getObjectByName('floorSupport')]);
const verifier=EP01PalmSurfaceContact.create(T,W,V,D);
const finalLive=new EP01FinalLive.FinalStage(live,{palmBlocked:block,keySeated:()=>{const k=V.key;if(!k.visible)return false;k.updateWorldMatrix(true,false);return k.localToWorld(new T.Vector3(.0095,.001,0)).distanceTo(new T.Vector3(D.anchors.lock[0],L.GREEN_MAT.h+.003,D.anchors.lock[1]))<.0008&&Math.abs(k.rotation.z+Math.PI/2)<.01;},keyPhysics:phy,keyBodyClear:ids=>phy.bodyCrossings(V.actors,ids).count===0,palmSurface:(id,target)=>verifier.check(id,target)});
function liveSample(){return finalLive.decorate(live.sample())}
function liveRender(){const q=liveSample();if(hooks.robot){const p=Space.robotPosition(q.t),m=Space.robotPose?.(q.t);hooks.robot.position.set(p[0],D.floorHeight(p),p[1]);hooks.robot.rotation.y=m?.yaw||0;if(hooks.robotBrush)hooks.robotBrush.rotation.y=q.t*9;}V.render(q);scene.updateMatrixWorld(true);const r=live.afterRender(),f=finalLive.afterRender();return r||f}
let liveMode=true,liveActor='aye',liveReceiver='zhou',liveInputNotice='',livePaths=false,liveFocus=false;const $=()=>({value:null}),refreshLive=()=>{};
function startLive(mode){live.reset(mode);finalLive.reset();liveMode=true;liveRender();return true;}
const cmdStart=main.indexOf('  function liveCommand('),cmdEnd=main.indexOf('  function liveActionRows(',cmdStart);
const liveCommand=new Function('window','Story','live','finalLive','startLive','liveRender','refreshLive','$','liveMode','liveActor','liveReceiver','liveInputNotice','livePaths','liveFocus',main.slice(cmdStart,cmdEnd)+';return liveCommand;')(globalThis,D,live,finalLive,startLive,liveRender,refreshLive,$,liveMode,liveActor,liveReceiver,liveInputNotice,livePaths,liveFocus);
function liveState(){return {...live.snapshot(),final:finalLive.snapshot()}}
function liveStep(dt){EP01ObservedStep.advance(dt,true,h=>{finalLive.beforeTick(h);live.tick(h);liveRender();},()=>{const o=finalLive.op;return o?.verified?Math.max(0,o.duration-o.elapsed):Infinity},()=>['prep','gap','running'].includes(live.game.phase));return liveState();}
const api={firstLive:{start:startLive,step:liveStep,state:liveState,sample:liveSample,controller:live,final:finalLive},story:{view:V},invoke:(cmd,val)=>liveCommand(cmd.replace('ep01:live:',''),val)};

startLive('full');live.tick(10);for(let i=1;i<=3;i++)live.game.deliverChip(i,'aye');live.first.state=live.second.state=live.third.state='slotted';liveRender();live.tick(.75);liveRender();

const roomRows=(()=>{
const surface=()=>[V.keyPad,W.hooks.greenMat,W.root.getObjectByName('rug'),W.root.getObjectByName('floor12cmBoards'),W.root.getObjectByName('floorSupport')];
global.location.search='';const old=EP01KeyDropPhysics.create(T,V.key,surface);global.location.search='?keySupportRay=bounded';const bounded=EP01KeyDropPhysics.create(T,V.key,surface),same=old.capture();assert.equal(old.vertexCount,bounded.vertexCount);
const rug=W.root.getObjectByName('rug'),rb=new T.Box3().setFromObject(rug,true);console.error('actual rug bounds',rb.min.toArray(),rb.max.toArray(),'key points',old.vertexCount);
const cases=[{name:'revealed-slot-key',pose:same},{name:'rug-edge',pose:{...same,position:[-3.5,.014,rb.max.z-.001]}},{name:'bare-floor',pose:{...same,position:[-5.5,.014,3.4]}},{name:'seated-vertical',pose:{...same,position:EP01FinalLive.lockSeat.slice(),quaternion:new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.PI/2).toArray()}},{name:'slot-edge',pose:{...same,position:[same.position[0]+.009,same.position[1]+.001,same.position[2]]}}];
const rows=[];
for(const c of cases){let t=performance.now(),b=bounded.audit(c.pose),bms=performance.now()-t;console.error('bounded',c.name,bms,b.gap,b.stable);t=performance.now();const a=old.audit(c.pose),ams=performance.now()-t;assert.deepEqual(a,b,c.name);rows.push({name:c.name,pose:c.pose,oldMs:ams,boundedMs:bms,proof:a});console.error('old',c.name,ams,'same');}
const moved=V.keyPad.getObjectByName('keySlidingHatch'),oldX=moved.position.x;moved.position.x-=.004;W.root.updateMatrixWorld(true);let t=performance.now(),b=bounded.audit(same),bms=performance.now()-t;t=performance.now();let a=old.audit(same),ams=performance.now()-t;assert.deepEqual(a,b);rows.push({name:'actual-moving-hatch',oldMs:ams,boundedMs:bms,proof:a});moved.position.x=oldX;W.root.updateMatrixWorld(true);

return rows;})();
const syntheticRows=(()=>{
const sourcePose=phy.capture(),root=new T.Group(),mat=new T.MeshBasicMaterial({side:T.DoubleSide});
function box(name,x,y,z,w,h,d){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.name=name;m.position.set(x,y,z);root.add(m);return m}
const x=sourcePose.position[0],z=sourcePose.position[2],a=box('first-tied-support',x,.0145,z,.05,.001,.05),b=box('second-tied-support',x,.0145,z,.05,.001,.05),lower=box('lower-support',x,.0095,z,.05,.001,.05),ring=new T.Mesh(new T.RingGeometry(.02,.035,32),mat);ring.name='higher-hole';ring.rotation.x=-Math.PI/2;ring.position.set(x,.018,z);root.add(ring);
let surfaces=[a,b,lower,ring];global.location.search='';const old=EP01KeyDropPhysics.create(T,V.key,()=>surfaces);global.location.search='?keySupportRay=bounded';const bounded=EP01KeyDropPhysics.create(T,V.key,()=>surfaces),rows=[];
function check(name,pose=sourcePose,ceiling){root.updateMatrixWorld(true);const a=old.audit(pose,...(ceiling===undefined?[]:[ceiling])),b=bounded.audit(pose,...(ceiling===undefined?[]:[ceiling]));assert.deepEqual(a,b,name);rows.push({name,stable:a.stable,gap:a.gap,surfaces:a.surfaces,contactCount:a.contactCount});return a;}
let r=check('tie-first-original-order');assert.deepEqual(r.surfaces,['first-tied-support']);surfaces=[b,a,lower,ring];r=check('tie-reversed-original-order');assert.deepEqual(r.surfaces,['second-tied-support']);
surfaces=[a,b,lower,ring];check('higher-hole-misses-actual-rays');check('ceiling-clips-upper',sourcePose,.0135);b.position.y+=.003;b.rotation.z=.08;check('moving-transformed-higher-support',sourcePose,.020);b.position.y-=.003;b.rotation.z=0;
let customCalls=0;b.raycast=function(ray,results){customCalls++;return T.Mesh.prototype.raycast.call(this,ray,results)};customCalls=0;const a0=old.audit(sourcePose),callsOld=customCalls;customCalls=0;const b0=bounded.audit(sourcePose),callsBounded=customCalls;assert.deepEqual(a0,b0);assert.equal(callsOld,callsBounded);assert(callsOld>0);rows.push({name:'unknown-custom-raycast-exact-fallback',callsOld,callsBounded});delete b.raycast;
const edge=box('edge-support',x-.010,.0145,z,.010,.001,.05);surfaces=[edge];r=check('edge-unstable',sourcePose);assert(!r.stable);
surfaces=[a];const drop={...sourcePose,position:[x,.030,z]},A=old.begin(drop,'native release'),B=bounded.begin(drop,'native release'),land=[];
for(let i=0;i<160&&A.state!=='settled';i++){old.step(A,.008);bounded.step(B,.008);assert.deepEqual(A,B,'native release frame '+i);land.push({state:A.state,gap:A.support?.gap,t:A.elapsed,uuid:A.pose.uuid});}
assert.equal(A.state,'settled');assert.equal(A.pose.uuid,sourcePose.uuid);rows.push({name:'actual-same-key-release-and-land',frames:land.length,gap:A.support.gap,state:A.state,identityPreserved:true});

// An instrumented native prototype (not an object-specific custom raycast)
// establishes which query branch actually executes, beyond equal outcomes.
const nativeRaycast=T.Mesh.prototype.raycast, queryRows=[];let lowerCalls=0;
T.Mesh.prototype.raycast=function(ray,results){if(this===lower)lowerCalls++;return nativeRaycast.call(this,ray,results);};
try{surfaces=[a,lower];let reference=null;for(const search of ['', '?keySupportRay=bad','?keySupportRay=bounded&keySupportRay=bounded','?keySupportRay=bounded&keySupportRay=bad','?keySupportRay=bounded']){
 global.location.search=search;const provider=EP01KeyDropPhysics.create(T,V.key,()=>surfaces);lowerCalls=0;const proof=provider.audit(sourcePose);if(reference)assert.deepEqual(reference,proof);else reference=proof;
 queryRows.push({search,lowerCalls});}
 assert(queryRows[0].lowerCalls>0&&queryRows.slice(1,4).every(r=>r.lowerCalls===queryRows[0].lowerCalls));assert.equal(queryRows[4].lowerCalls,0);rows.push({name:'exact-query-gate',queries:queryRows});
}finally{T.Mesh.prototype.raycast=nativeRaycast;global.location.search='';}
return rows;})();
console.log(JSON.stringify({scope:'Actual room/key production module default versus single exact bounded opt-in; separate synthetic support surfaces; native CPU timings only.',vertexCount:phy.vertexCount,roomRows,syntheticRows},null,2));
