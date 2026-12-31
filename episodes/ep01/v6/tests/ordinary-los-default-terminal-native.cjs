const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;const legacyRoom=process.env.EP01_ROOM_LEGACY==='1';global.location={search:'?qa=1&livePalmSurfaceFit=1&keySupportRay=bounded&keyMeetClear=1'+(legacyRoom?'&eggSeat=legacy&consoleSpeakerStands=legacy':'')};global.Path2D=class {constructor(d){this.d=d;}};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)}}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const catFixture={group:new T.Group(),update:()=>{}}; /* Cat is outside this test scope; no collision or rendering claim. */global.EP01RiggedCat={build:()=>catFixture};
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){
 if(file==='src/main.js'||file==='src/three.min.js')continue;
 const use=path.resolve(file.startsWith('../')?path.dirname(fs.realpathSync(path.join(base,'index.html'))):base,file);
 vm.runInThisContext(fs.readFileSync(use,'utf8'),{filename:file});
}
const L=EP01Layout,D=EP01Story,R=EP01ActorRealism,TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:320}))});
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01PropConstruction.apply(T,W,V,D);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);W.root.updateMatrixWorld(true);
const chair=W.root.getObjectByName('eggChairStructure'),speakerBases=[];W.root.traverse(o=>{if(o.name==='consoleSpeakerStandBase')speakerBases.push(o);});const roomGeometry={legacyRoom,joinedChair:!!chair?.userData.joinedSeatCandidate,speakerStandCount:speakerBases.length,layoutSpeakerEnabled:L.CONSOLE_SPEAKERS.enabled};assert.equal(roomGeometry.joinedChair,!legacyRoom);assert.equal(roomGeometry.speakerStandCount,legacyRoom?0:2);assert.equal(roomGeometry.layoutSpeakerEnabled,!legacyRoom);
// Native harness uses actual R59 stage source and controllers, and the exact
// liveCommand body from main. Only the DOM/render display and external cat
// are fixture stubs. Actual LOS/key/solid/palm/foot probes stay native.
const main=fs.readFileSync(path.join(base,'src/main.js'),'utf8'),IQA=require(path.join(base,'src/qa-terminal-key.js'));
const scene=W.root,world=W,hooks=W.hooks,stageView=V,Story=D,Space=EP01Space;
const visStart=main.indexOf('  function opaqueHit('),visEnd=main.indexOf('  // First mechanism geometric local optics',visStart);
let live;
const actualVisible=()=>{};
const losFactory=new Function('T','stageView','scene','world','hooks','live','liveRay','worldV',main.slice(visStart,visEnd)+';return actualVisible;');
const candidateMain=fs.readFileSync(process.env.EP01_CANDIDATE_MAIN||path.join(base,'src/main.js'),'utf8'),candidateStart=candidateMain.indexOf('  function opaqueHit('),candidateEnd=candidateMain.indexOf('  // First mechanism geometric local optics',candidateStart);
const candidateLOSFactory=new Function('T','stageView','scene','world','hooks','live','liveRay','worldV',candidateMain.slice(candidateStart,candidateEnd)+';return actualVisible;');
const footStart=main.indexOf('  function actualFootCrossing('),footEnd=main.indexOf('  const chipSafetyValues=',footStart);
const probeFactory=new Function('T','stageView','Story','Space','live',main.slice(footStart,footEnd)+';return {actualFootCrossing,actualPalmBlock};');
let los,foot,block;
const throwMesh=W.root.getObjectByName('sofaBlueGrayDrapedWovenThrow');const clothCollider=throwMesh?.userData.physicalDrape?.rugContact===true?EP01PhysicalSpace.staticClothClearance(T,throwMesh.parent.children.filter(o=>o===throwMesh||o.name==='sofaWovenThrowBoundHem')):null;
live=new EP01FirstLive.FirstLive({...(clothCollider?{clothClear:(p,r,from)=>clothCollider.clear(p,r,from)}:{}),contact:(id,target,hand)=>V.auditContact(id,target,hand),visible:(...a)=>los(...a),footCrossing:(...a)=>foot(...a),
 chipSafetyPlan:(...a)=>V.chipSafetyPlan(...a),chipSafetyContact:(...a)=>V.chipSafetyContact(...a),chipSafetySignature:(...a)=>V.chipSafetySignature(...a),chipNativePosition:i=>V.chipGroups[i-1].getWorldPosition(new T.Vector3()).toArray(),
 hand:(id,side)=>V.cast.handWorld(V.actors[id],side)?.toArray()});
const savedQuery=global.location.search;
global.location.search=savedQuery+'&ordinaryLOS=legacy';const legacyLOS=losFactory(T,V,scene,W,hooks,live,new T.Raycaster(),p=>new T.Vector3(...p));
global.location.search=savedQuery;const boundedDefaultLOS=candidateLOSFactory(T,V,scene,W,hooks,live,new T.Raycaster(),p=>new T.Vector3(...p));los=legacyLOS;({actualFootCrossing:foot,actualPalmBlock:block}=probeFactory(T,V,D,Space,live));
const phy=EP01KeyDropPhysics.create(T,V.key,()=>[V.keyPad,W.hooks.greenMat,W.root.getObjectByName('rug'),W.root.getObjectByName('floor12cmBoards'),W.root.getObjectByName('floorSupport')]);
const verifier=EP01PalmSurfaceContact.create(T,W,V,D);
const meetGateSource=main.match(/const keyMeetValues=.*?;\n  const keyMeetClear=.*?;/s)?.[0],meetProbeSource=main.match(/\.\.\.\(keyMeetClear\?\{keyMeetBounds:.*?\}:\{\}\)/s)?.[0];
assert(meetGateSource&&meetProbeSource,'actual source key-meet gate/probe missing');
const keyMeetProbe=new Function('location','T','stageView',meetGateSource+';return ({'+meetProbeSource+'});')(global.location,T,V);
assert.equal(typeof keyMeetProbe.keyMeetBounds,'function');
const finalLive=new EP01FinalLive.FinalStage(live,{palmBlocked:block,keySeated:()=>{const k=V.key;if(!k.visible)return false;k.updateWorldMatrix(true,false);return k.localToWorld(new T.Vector3(.0095,.001,0)).distanceTo(new T.Vector3(D.anchors.lock[0],L.GREEN_MAT.h+.003,D.anchors.lock[1]))<.0008&&Math.abs(k.rotation.z+Math.PI/2)<.01;},keyPhysics:phy,keyBodyClear:ids=>phy.bodyCrossings(V.actors,ids).count===0,...keyMeetProbe,palmSurface:(id,target)=>verifier.check(id,target)});
function liveSample(){return finalLive.decorate(live.sample())}
function liveRender(){const q=liveSample();if(hooks.robot){const p=Space.robotPosition(q.t),m=Space.robotPose?.(q.t);hooks.robot.position.set(p[0],D.floorHeight(p),p[1]);hooks.robot.rotation.y=m?.yaw||0;if(hooks.robotBrush)hooks.robotBrush.rotation.y=q.t*9;}V.render(q);scene.updateMatrixWorld(true);const r=live.afterRender(),f=finalLive.afterRender();return r||f}
let liveMode=true,liveActor='aye',liveReceiver='zhou',liveInputNotice='',livePaths=false,liveFocus=false;const $=()=>({value:null}),refreshLive=()=>{};
function startLive(mode){live.reset(mode);finalLive.reset();liveMode=true;liveRender();return true;}
const cmdStart=main.indexOf('  function liveCommand('),cmdEnd=main.indexOf('  function liveActionRows(',cmdStart);
const liveCommand=new Function('window','Story','live','finalLive','startLive','liveRender','refreshLive','$','liveMode','liveActor','liveReceiver','liveInputNotice','livePaths','liveFocus',main.slice(cmdStart,cmdEnd)+';return liveCommand;')(globalThis,D,live,finalLive,startLive,liveRender,refreshLive,$,liveMode,liveActor,liveReceiver,liveInputNotice,livePaths,liveFocus);
function liveState(){return {...live.snapshot(),final:finalLive.snapshot()}}
function liveStep(dt){EP01ObservedStep.advance(dt,true,h=>{finalLive.beforeTick(h);live.tick(h);liveRender();},()=>{const o=finalLive.op;return o?.verified?Math.max(0,o.duration-o.elapsed):Infinity},()=>['prep','gap','running'].includes(live.game.phase));return liveState();}

const api={world:W,firstLive:{start:startLive,step:liveStep,state:liveState,sample:liveSample,controller:live,final:finalLive},story:{view:V},invoke:(cmd,val)=>liveCommand(cmd.replace('ep01:live:',''),val)};

(async()=>{
 const samePhysicalKey=V.key.uuid,rows=[];
 for(const [label,fn] of [['legacy-original',legacyLOS],['candidate-default',boundedDefaultLOS]]){
  los=fn;live.lastBlock=null; // independent isolated QA attempts, diagnostic-only stale readout reset; same native source/key.
  const c=IQA.makeContext(globalThis,api,{say:msg=>console.error(label+' '+msg)}),r=await IQA.execute(c,'key');
  assert(r.passed,JSON.stringify({label,error:r.error,stage:r.stage}));assert.equal(r.result.checkpoint.keyUUID,samePhysicalKey);rows.push({label,r});
 }
 const a=rows[0].r,b=rows[1].r,exact={result:JSON.stringify(a.result)===JSON.stringify(b.result),events:JSON.stringify(a.events)===JSON.stringify(b.events),clockAudit:JSON.stringify(a.clockAudit)===JSON.stringify(b.clockAudit)};
 assert(Object.values(exact).every(Boolean),JSON.stringify(exact));
 console.log(JSON.stringify({scope:'Same actual R68 native stage/world and same physical key UUID through two explicit three-chip-only terminal checkpoints; no actor staging, actual native LOS/hand/key/feet/skin. Default candidate vs explicit legacy, exact original route/game logic, no GPU or full ordinary progression claim. Diagnostic-only lastBlock readout reset between independent sessions.',baseMainSha:crypto.createHash('sha256').update(main).digest('hex'),candidateMainSha:crypto.createHash('sha256').update(candidateMain).digest('hex'),roomGeometry,samePhysicalKey,exact,clockAudit:a.clockAudit,rows},null,2));
})().catch(e=>{console.error(e);process.exitCode=2;});
