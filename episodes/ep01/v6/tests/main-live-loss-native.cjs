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
const chair=W.root.getObjectByName('eggChairStructure'),speakerBases=[];W.root.traverse(o=>{if(o.name==='consoleSpeakerStandBase')speakerBases.push(o);});const roomGeometry={legacyRoom,joinedChair:!!chair?.userData.joinedSeatCandidate,speakerStandCount:speakerBases.length,layoutSpeakerEnabled:D?L.CONSOLE_SPEAKERS.enabled:null};assert.equal(roomGeometry.joinedChair,!legacyRoom);assert.equal(roomGeometry.speakerStandCount,legacyRoom?0:2);assert.equal(roomGeometry.layoutSpeakerEnabled,!legacyRoom);
// Native harness uses actual R59 stage source and controllers, and the exact
// liveCommand body from main. Only the DOM/render display and external cat
// are fixture stubs. Actual LOS/key/solid/palm/foot probes stay native.
const main=fs.readFileSync(process.env.EP01_MAIN_JS||path.join(base,'src/main.js'),'utf8'),IQA=null;
const scene=W.root,world=W,hooks=W.hooks,stageView=V,Story=D,Space=EP01Space;
const visStart=main.indexOf('  function opaqueHit('),visEnd=main.indexOf('  // First mechanism geometric local optics',visStart);
let live;
const actualVisible=()=>{};
const losFactory=new Function('T','stageView','scene','world','hooks','live','liveRay','worldV',main.slice(visStart,visEnd)+';return actualVisible;');
const footStart=main.indexOf('  function actualFootCrossing('),footEnd=main.indexOf('  const chipSafetyValues=',footStart);
const probeFactory=new Function('T','stageView','Story','Space','live',main.slice(footStart,footEnd)+';return {actualFootCrossing,actualPalmBlock};');
let los,foot,block;
const throwMesh=W.root.getObjectByName('sofaBlueGrayDrapedWovenThrow');const clothCollider=throwMesh?.userData.physicalDrape?.rugContact===true?EP01PhysicalSpace.staticClothClearance(T,throwMesh.parent.children.filter(o=>o===throwMesh||o.name==='sofaWovenThrowBoundHem')):null;
live=new EP01FirstLive.FirstLive({...(clothCollider?{clothClear:(p,r,from)=>clothCollider.clear(p,r,from)}:{}),contact:(id,target,hand)=>V.auditContact(id,target,hand),visible:(...a)=>los(...a),footCrossing:(...a)=>foot(...a),
 chipSafetyPlan:(...a)=>V.chipSafetyPlan(...a),chipSafetyContact:(...a)=>V.chipSafetyContact(...a),chipSafetySignature:(...a)=>V.chipSafetySignature(...a),chipNativePosition:i=>V.chipGroups[i-1].getWorldPosition(new T.Vector3()).toArray(),
 hand:(id,side)=>V.cast.handWorld(V.actors[id],side)?.toArray()});
los=losFactory(T,V,scene,W,hooks,live,new T.Raycaster(),p=>new T.Vector3(...p));({actualFootCrossing:foot,actualPalmBlock:block}=probeFactory(T,V,D,Space,live));
const phy=EP01KeyDropPhysics.create(T,V.key,()=>[V.keyPad,W.hooks.greenMat,W.root.getObjectByName('rug'),W.root.getObjectByName('floor12cmBoards'),W.root.getObjectByName('floorSupport')]);
const verifier=EP01PalmSurfaceContact.create(T,W,V,D);
const meetGateSource=main.match(/const keyMeetValues=.*?;\n  const keyMeetClear=.*?;/s)?.[0],meetProbeSource=main.match(/\.\.\.\(keyMeetClear\?\{keyMeetBounds:.*?\}:\{\}\)/s)?.[0];
assert(meetGateSource&&meetProbeSource,'actual source key-meet gate/probe missing');
const keyMeetProbe=new Function('location','T','stageView',meetGateSource+';return ({'+meetProbeSource+'});')(global.location,T,V);
assert.equal(typeof keyMeetProbe.keyMeetBounds,'function');
const finalLive=new EP01FinalLive.FinalStage(live,{palmBlocked:block,keySeated:()=>{const k=V.key;if(!k.visible)return false;k.updateWorldMatrix(true,false);return k.localToWorld(new T.Vector3(.0095,.001,0)).distanceTo(new T.Vector3(D.anchors.lock[0],L.GREEN_MAT.h+.003,D.anchors.lock[1]))<.0008&&Math.abs(k.rotation.z+Math.PI/2)<.01;},keyPhysics:phy,keyBodyClear:ids=>phy.bodyCrossings(V.actors,ids).count===0,...keyMeetProbe,palmSurface:(id,target)=>verifier.check(id,target)});

const Latch=require(process.env.EP01_LOSS_MODULE||path.join(base,'src/live-loss-hold.js'));window.EP01LiveLossHold=Latch;
const rows=[],game=new EP01Game(),ids=D.ids;
function digest(){const h=crypto.createHash('sha256');scene.updateMatrixWorld(true);scene.traverse(o=>h.update(JSON.stringify([o.uuid,o.visible,o.matrixWorld.elements,o.geometry?.uuid??null,Array.isArray(o.material)?o.material.map(m=>m.uuid):o.material?.uuid??null])));return h.digest('hex');}
function raw(){return JSON.stringify({c:live.snapshot(),f:finalLive.snapshot(),hands:live.hands,actors:live.actors,gameEvents:live.game.events});}
function extract(start,end){const a=main.indexOf(start),b=main.indexOf(end,a);assert(a>=0&&b>a,start);return main.slice(a,b);}
const hooksSource=extract('  function liveLossReadout(){','  function followLiveActor(q){');
const renderSource=extract('  function syncVacuum(t){','  function clearLivePaths(){');
const commands=extract('  function startLive(mode){','  function liveActionRows(');
const frameSource=extract('  function frame(now) {','  // Exact production photo/contact renderer');
const visibilitySource=extract("  document.addEventListener('visibilitychange',()=>{\n    const now=performance.now();","  // Keep the static loading cover");
const studioSource=extract('  function studioState() {','  function invoke(id, value)');
const invokeSource=extract('  function invoke(id, value) {','  function captureFullQuality()');
const gateSource=extract('  const liveLossQueryValues=','  const scene = new T.Scene();');
assert(gateSource.includes("window.self===window.top")&&gateSource.includes("!restoreQuery.has('qa')")&&gateSource.includes("EP01LiveLossHold.selected"));
const facade=extract('  else window.EP01 = {','  if(liveLossOptIn)mountLiveLoss();').replace(/\/\/[^\n]*/g,'');
for(const field of ['controller:live','final:finalLive','game,','scene, world','renderer, camera','stageView.actors','view:stageView','step:dt','photo,','capture:'])assert(!facade.includes(field),field);
for(const name of ['applyCameraPreset','updateOrbit','doorCommand','walkCommand','previewRoute','seekStory','reviewStation','selectStudioCamera','startWholePlayback','setGraphicsQuality','resize','drawActorPaths','drawLivePaths','refreshLive']){const m=main.match(new RegExp('function '+name+'\\([^)]*\\)\\s*\\{\\s*if\\(liveLossGuard\\(\\)\\)return false;'));assert(m,name+' not guarded');}
assert(main.includes('if(liveLossGuard()||!liveMode||walkView?.active)return;'));
assert(main.includes('if(liveLossGuard())return;const goal=[hit.point.x,hit.point.z],r=live.clickWalk'));
assert(main.includes("for(const type of ['click','dblclick','pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','wheel','keydown','keyup','input','change','touchstart','touchmove','touchend'])"));
function fixture(opt=true,force=true){
 let wall=100,draws=0,raf=0,lost=false,loseInDraw=false,visible=true,requested=0,restored=0,rawSourceDraws=0;
 const windowEvents={},canvasEvents={},documentEvents={},dom={};
 const add=(bag,k,v)=>{(bag[k]??=[]).push(v);};
 const emit=(bag,k,e={})=>{for(const fn of bag[k]||[])fn(e);};
 const node=(id='')=>({id,hidden:false,disabled:false,style:{},textContent:'',children:[],setAttribute(){},append(...x){this.children.push(...x);},appendChild(x){this.children.push(x);return x;},addEventListener(k,f){add(this.events??={},k,f);},contains(x){return x===this||this.children.some(c=>c.contains?.(x));}});
 const doc={hidden:false,visibilityState:'visible',createElement:()=>node(),body:node('body'),addEventListener:(k,f)=>add(documentEvents,k,f)};
 const win={EP01LiveLossHold:Latch,EP01Boot:{firstFrameRendered:true,firstDrawFailed:false},EP01:{ready:true},EP01ObservedStep,EP01ThirdLive,EP01FinalLive,EP01FirstLive,addEventListener:(k,f)=>add(windowEvents,k,f),setInterval:f=>{win.interval=f;}};
 const ext={loseContext(){requested++;lost=true;emit(canvasEvents,'webglcontextlost',{});},restoreContext(){restored++;lost=false;emit(canvasEvents,'webglcontextrestored',{});}};
 const gl={isContextLost:()=>lost,getExtension:k=>k==='WEBGL_lose_context'?ext:null,drawingBufferWidth:100,drawingBufferHeight:100};
 const renderer={getContext:()=>gl,getDrawingBufferSize:v=>v.set(100,100),domElement:{getBoundingClientRect:()=>({width:100,height:100}),addEventListener:(k,f)=>add(canvasEvents,k,f)},info:{render:{frame:0,calls:1}}};
 const photo={draw(){draws++;renderer.info.render.frame++;if(loseInDraw){loseInDraw=false;lost=true;}}};
 const stubs={T,stageView:V,scene,world:W,hooks,live,finalLive,Story:D,Space,Game:EP01Game,game,window:win,document:doc,performance:{now:()=>wall},renderer,photo,
  $:id=>dom[id]??=(node(id)),requestAnimationFrame:()=>{raf++;},entryDoorView:{change:()=>true},applyCameraPreset:()=>true,clearScout:()=>{},clearLivePaths:()=>{},refreshLive:()=>{},drawLivePaths:()=>{},followLiveActor:()=>false,selectBeat:()=>true,
  updateNativeContact:()=>{},renderTrace:{},renderDiagnostic:{state:()=>({mode:'baseline'})},graphicsQuality:{beforeFrame:()=>false,recordFrame:()=>{}},finishInitialDraw:()=>{},failInitialDraw:()=>{},walkView:{active:false,stop(){this.active=false;},interacting:()=>false},
  location:{reload(){throw Error('reload not executed in native mock')}},liveLossOptIn:opt,liveLossForceOptIn:force};
 const names=Object.keys(stubs),values=Object.values(stubs);
 const lexical=`
 let liveLossLatch=null,liveLossClockWall=null,liveLossDrawSerial=0,liveLossPreStartLost=false,liveLossOverlay=null,liveLossText=null,liveLossForceButton=null,liveLossRestoreButton=null,liveLossForceExtension=null,liveLossForceRequested=false,liveLossRestoreRequested=false,liveLossEmergency=null;
 let liveMode=false,storyMode=true,storyPlaying=false,clockOn=false,coldOpen=false,storyActor='',livePaths=false,liveFocus=false,liveActor='aye',liveReceiver='zhou',liveInputTrace=[],liveInputNotice='',dirty=true,lastNow=performance.now(),hiddenAt=null,preview=null,renderMs=0;
 const rendererRecovery=null,restoreOptIn=false,chipSafetyNearest=true,qaManual=false,qaRuleDraw=false,qaKeyDraw=false,qaSnagDraw=false;
 `;
 const source=lexical+hooksSource+renderSource+commands+frameSource+visibilitySource+studioSource+invokeSource+`
 mountLiveLoss();
 return {startLive,liveStep,liveRender,liveCommand,frame,invoke,studioState,force:liveLossForce,restore:liveLossForceRestore,forceReady:liveLossForceReady,blocked:liveLossGuard,readout:liveLossReadout,
 state:()=>liveLossLatch?.state(),last:()=>({dirty,liveMode,liveLossClockWall,liveLossDrawSerial,liveLossEmergency,overlayVisible:liveLossOverlay?.hidden===false,forceReady:liveLossForceReady()}),setActor:id=>{liveActor=id;}};
 `;
 const api=new Function(...names,source)(...values);
 return {api,draws:()=>draws,raf:()=>raf,requested:()=>requested,restored:()=>restored,contextLost:()=>lost,window:win,document:doc,dom,advance:dt=>{wall+=dt*1000;api.frame(wall);},advanceWall:dt=>{wall+=dt*1000;win.interval?.();},loseDuringDraw:()=>{loseInDraw=true;},emitContextLoss:()=>{lost=true;emit(canvasEvents,'webglcontextlost',{});},loseWithoutEvent:()=>{lost=true;},hide:()=>{doc.hidden=true;doc.visibilityState='hidden';emit(documentEvents,'visibilitychange');},show:()=>{doc.hidden=false;doc.visibilityState='visible';emit(documentEvents,'visibilitychange');},input:()=>{const e={target:node('outside'),preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}};emit(windowEvents,'keydown',e);return e;}};
}
const negatives=['?liveLoss=bad','?liveLoss=hold&liveLoss=hold','?liveLoss=hold&qa=0','?liveLoss=hold&contextRestore=regen','?liveLoss=hold&renderProbe=1','?liveLoss=hold&ordinaryLosQA=1','?liveLoss=hold&stills=1'];
for(const x of negatives)assert(!Latch.selected(x,true),x);assert(!Latch.selected('?liveLoss=hold',false));assert(Latch.selected('?liveLoss=hold',true));assert(!Latch.forceSelected('?liveLoss=hold&liveLossTest=1&liveLossTest=1',true));assert(Latch.forceSelected('?liveLoss=hold&liveLossTest=1',true));
let f=fixture(),a=f.api;assert(!a.force());assert(a.startLive('desk'));assert(!a.forceReady());f.advance(.075);assert(a.forceReady());
live.game.crossLine('aye');live.pod.occupants.aye=true;live.pod.door=.005;live.actors.chen.p=D.anchors.leverFoot.slice();a.liveRender();a.setActor('chen');assert(a.liveCommand('pressRescue'));for(let i=0;i<20;i++)f.advance(.05);assert(live.rescueContact?.down===1&&live.game.rescue.progress>0);assert(V.auditContact('chen',live.rescueTarget(true),'R')<=.002);
const old=raw(),ph=digest(),draws=f.draws(),raf=f.raf(),before=a.state().checkpoint,elapsed=live.game.elapsed;assert(a.forceReady());assert(a.force());assert.equal(f.requested(),1);assert(a.blocked()&&f.contextLost()&&a.last().overlayVisible&&!f.window.EP01.ready);assert.equal(raw(),old);assert.equal(digest(),ph);
assert.equal(a.state().acceptedRule.rescue.progress,0);assert(a.state().acceptedRule.out.aye);assert(!a.liveCommand('release'));assert(!a.startLive('full'));assert(!a.invoke('ep01:live:startFull'));a.liveStep(1);a.liveRender();f.advance(.5);assert.equal(f.draws(),draws);assert.equal(f.raf(),raf);assert.equal(raw(),old);assert.equal(digest(),ph);assert.equal(a.studioState().readout.phase,'interrupted');assert(f.input().prevented&&f.input().stopped);
f.hide();f.advanceWall(.6);f.show();assert.equal(raw(),old);assert.equal(digest(),ph);assert(a.restore());assert.equal(f.restored(),1);assert(!a.restore());assert(a.blocked()&&!f.contextLost());f.advance(.2);assert.equal(f.draws(),draws);assert.equal(raw(),old);assert.equal(digest(),ph);assert(Math.abs(a.state().acceptedRule.elapsed-elapsed-1.3)<1e-7);rows.push({case:'actual native lever + mocked forced loss event and restore; current main gates, actual scene frozen',checkpoint:before,drawsBeforeAfter:[draws,f.draws()],rafBeforeAfter:[raf,f.raf()],rawUnchanged:true,sceneUnchanged:true,receipt:a.state(),forceRequests:f.requested(),restoreRequests:f.restored()});
// Last palm is genuinely verified from actual skin and source controller.
// Other five scores and inserted key are explicit fixture prerequisites.
for(const lossWhen of ['during-draw','stale-returned']){
f=fixture();a=f.api;assert(a.startLive('full'));f.advance(10);assert.equal(live.game.phase,'running');
for(let i=1;i<=3;i++){assert(live.game.deliverChip(i,'aye').ok);live.chip(i).state='slotted';}assert(live.game.takeKey('aye').ok&&live.game.insertKey('aye').ok);for(const id of ids.filter(x=>x!=='zhou'))assert(live.game.pressPalm(id).ok);
live.actors.zhou.p=D.palmFeet.zhou.slice();a.liveRender();for(let i=0;i<12;i++)f.advance(.05);a.setActor('zhou');assert(a.liveCommand('pressOwnPalm'));for(let i=0;i<5;i++){assert(finalLive.op?.verified);assert(verifier.check('zhou',finalLive.op.target).ok);f.advance(.05);}
assert.equal(live.game.palms.zhou,null);assert(a.state().checkpoint.kind==='renderer-returned-visible-source');const priorSerial=a.state().checkpoint.serial;
if(lossWhen==='during-draw')f.loseDuringDraw();f.advance(.05);if(lossWhen==='stale-returned'){assert(!a.blocked());assert.equal(live.game.phase,'success');assert.equal(V.last().rule.palmCount,5);assert.equal(a.state().checkpoint.serial,priorSerial);assert(!a.forceReady());f.emitContextLoss();}assert(a.blocked());assert.equal(live.game.phase,'success');assert.equal(a.state().acceptedRule.phase,'running');assert.equal(a.state().acceptedRule.palmCount,5);assert.equal(a.state().acceptedRule.palms.zhou,null);assert.equal(a.state().incident.rawAtLoss.phase,'success');assert.equal(a.state().checkpoint.serial,priorSerial);const raw2=raw(),pose2=digest(),draw2=f.draws(),raf2=f.raf();f.advanceWall(1801);assert.equal(a.state().acceptedRule.phase,'failed');assert.equal(a.state().acceptedRule.failReason,'timeout');f.advance(.075);assert.equal(raw(),raw2);assert.equal(digest(),pose2);assert.equal(f.draws(),draw2);assert.equal(f.raf(),raf2);rows.push({case:'actual last central skin, loss '+lossWhen+' before matching source acknowledgement',rawSameFrameSuccess:true,acceptedFiveOnly:true,rawUnchanged:true,sceneUnchanged:true,receipt:a.state()});
}
// True polling before source step, no event dispatch, and no forced resume.
f=fixture();a=f.api;assert(a.startLive('full'));f.advance(.05);const beforePrep=raw(),posePrep=digest();f.loseWithoutEvent();assert(a.blocked());assert(!a.startLive('full'));f.advanceWall(9.95);assert.equal(a.state().acceptedRule.phase,'running');assert.equal(a.state().acceptedRule.elapsed,0);f.advanceWall(1800);assert.equal(a.state().acceptedRule.phase,'running');f.advanceWall(.001);assert.equal(a.state().acceptedRule.phase,'failed');assert.equal(raw(),beforePrep);assert.equal(digest(),posePrep);rows.push({case:'prep loss + exact absolute 30:00 and 30:00.001 timeout',rawUnchanged:true,sceneUnchanged:true,receipt:a.state()});
console.log(JSON.stringify({scope:'Exact candidate main actual extracted live source, actual R66 room/controller geometry + contacts; only renderer/DOM/context events and wall time are controlled mocks. No actual browser, display pixels, GPU or ordinary progression claim.',mainSha:crypto.createHash('sha256').update(main).digest('hex'),roomGeometry,queryNegatives:9,restrictedFacade:true,guardedEntryPoints:14,rows},null,2));
