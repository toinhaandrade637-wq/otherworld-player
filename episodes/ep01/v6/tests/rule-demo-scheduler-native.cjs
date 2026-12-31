/* Actual isolated page JS, mock DOM/renderer timing only. This checks
 * scheduling, acknowledgement and abort behavior, not native geometry,
 * actual display, audio, game contacts or real browser performance. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path'),base=path.resolve(process.env.EP01_ROOT||path.resolve(__dirname,'..'));
const modulePath=process.env.EP01_DEMO_MODULE_JS||path.join(base,'src/rule-demo.js'),qaPath=process.env.EP01_DEMO_QA_JS||path.join(base,'src/qa-rule-demo.js');
const moduleCode=fs.readFileSync(modulePath,'utf8'),qaCode=fs.readFileSync(qaPath,'utf8');
const tick=()=>new Promise(r=>setImmediate(r));
async function fixture({interruptAt=null,duplicateAt=null,missingRimProof=false}={}){
 let now=0,serial=0,drawAttempts=0,source=null,drawAtPrepare=null,prepared=null,hold=0,prior=null,mode='auto',events=[],audioEvents=[],listeners={},state={phase:'idle',score:0,elapsed:0},live={pending:null};
 const node=()=>({disabled:true,textContent:'',value:'0',checked:false,classList:{add(){},toggle(){}}}),ids=Object.fromEntries(['stage','play','step','reset','stop','seek','checkpoint','palmRun','quality','sound','status','details'].map(x=>[x,node()]));
 ids.quality.value='auto';ids.sound.checked=true;
 const body=node(),doc={hidden:false,body,getElementById:k=>ids[k],addEventListener:(k,fn)=>listeners[k]=fn};
 const D={ids:['zhou','chen'],order:['zhou','chen'],anchors:{slot:[[1,1],[1.02,1],[1.04,1]],key:[1,1],lock:[1.05,1]},palms:{zhou:[1.02,1.02],chen:[1.04,1.02]}},L={GREEN_MAT:{h:.016},CAMERAS:[]};
 function vec(a=[0,0,0]){return{toArray:()=>a.slice()};}
 const chips=D.anchors.slot.map((p,i)=>({uuid:'c'+i,p:[p[0],.0172,p[1]],getWorldPosition(){return vec(this.p);}}));
 const key={uuid:'key',visible:false,rotation:{z:0},getWorldPosition(){return vec([1.05,.019,1]);}},hatch={position:{x:0}};
 const rings=D.ids.map(()=>({material:{hex:'68796c',emissiveIntensity:0,color:{getHexString(){return this.owner.hex;}}}}));rings.forEach(o=>o.material.color.owner=o.material);
 function phase(t){return t<.7?'chipDrop':t<1.35?'keyRelease':t<1.67?'keySeat':t<2.28?'invalidShoe':t<3?'ownPalm':t<13?'preparation':'startCue';}
 function qFor(t){const p=phase(t),q={t,players:Object.fromEntries(D.ids.map(x=>[x,{moving:false}]))};
 if(t<3)q.ruleDemo={phase:p,shot:p==='chipDrop'?{kind:'slot',index:t<.22?0:t<.44?1:2}:p==='keyRelease'?{kind:'keyHatch'}:p==='keySeat'?{kind:'lock'}:{kind:'palm',id:p==='ownPalm'?'zhou':'chen'},ownPalmVerified:false};
 return q;}
 function apply(t){source=t;const p=phase(t);key.visible=t>=.7&&t<3;hatch.position.x=key.visible?.03:0;for(const o of rings){o.material.hex=t>=1.67&&t<3?'e9e5d8':'68796c';o.material.emissiveIntensity=0;}
 for(let i=0;i<3;i++){const age=t-[0,.22,.44][i],a=D.anchors.slot[i];chips[i].p=[a[0],.0172+(p==='chipDrop'&&age>=0?Math.max(0,.014-.5*9.81*age*age):0),a[1]];}}
 const view={chipGroups:chips,key,keyPad:{getObjectByName:()=>hatch},palmRings:rings,render:q=>{apply(q.t);events.push(['prep',q.t]);}};
 const demo={phases:{RELEASES:[0,.22,.44]},resetHold(){hold=0;prior=null;prepared=null;},prepareFrame(t){if(prepared)hold=0;apply(t);drawAtPrepare=serial;prepared=qFor(t);events.push(['prepare',t]);return prepared;},observeFrame(q){assert.equal(q,prepared);assert(serial>drawAtPrepare,'source must be drawn before observation');prepared=null;let t=q.t;
 if(phase(t)==='ownPalm'){if(prior!==null&&t>prior&&t-prior<=.075+1e-9)hold+=t-prior;else hold=0;prior=t;q.ruleDemo.heldSeconds=hold;q.ruleDemo.ownPalmVerified=hold>=.30-1e-9;
 if(q.ruleDemo.ownPalmVerified){rings[0].material.hex='45c680';rings[0].material.emissiveIntensity=.13;}}
 else{hold=0;prior=null;if(phase(t)==='keySeat'&&!missingRimProof)q.ruleDemo.rimProof={opposingGripVerified:true,opposing:{thumb:{gap:.00001},index:{gap:.00001},dot:-.5,separation:.001},bodyCount:0,marker:0,targetError:0};}
 events.push(['observe',t]);return q;},confirmGreen(q){assert(q.ruleDemo.ownPalmVerified);assert(serial>=drawAtPrepare+2);events.push(['confirm',q.t]);return true;},preparation:t=>qFor(t+3)};
 const api={ready:true,story:{view},game:{getState:()=>state},firstLive:{state:()=>live},setCamera:()=>true,graphicsQuality:{set:m=>(mode=m,true),state:()=>({mode})},
 ruleDemoDraw(){drawAttempts++;now+=4000;
  if(drawAttempts===interruptAt){doc.hidden=true;listeners.visibilitychange?.();}
  const n=drawAttempts===duplicateAt?serial:++serial;events.push(['draw',source,n]);return {serial:n,drawMs:4000,width:800,height:500,pixelRatio:1,contextOK:true};}};
 ids.stage.contentWindow={EP01:api,EP01Boot:{firstFrameRendered:true},EP01Story:D,EP01Layout:L,THREE:{Vector3:class{}},document:{hidden:false,body:node()}};
 const window={AudioContext:class{get currentTime(){return now/1000;}resume(){return Promise.resolve();}close(){return Promise.resolve();}destination={};createOscillator(){return{frequency:{setValueAtTime(){}},connect(){},start:t=>audioEvents.push(['start',t]),stop:t=>audioEvents.push(['stop',t])};}createGain(){return{gain:{setValueAtTime(){},linearRampToValueAtTime(){}},connect(){}};}}};
 const context=vm.createContext({window,document:doc,performance:{now:()=>now},console:{error(){}},requestAnimationFrame:fn=>queueMicrotask(()=>{now+=1000;fn(now);}),setTimeout:(fn,ms)=>queueMicrotask(()=>{now+=ms;fn();}),URLSearchParams});
 vm.runInContext(moduleCode,context);
 window.EP01RuleDemo.create=()=>demo;context.EP01RuleDemo=window.EP01RuleDemo;
 vm.runInContext(qaCode,context);
 for(let k=0;k<20&&ids.play.disabled;k++)await tick();
 assert(!ids.play.disabled,'page initializes explicit actual draw interface');
 return {window,ids,events,audioEvents,doc,listeners,stats:()=>window.QA_RULE_DEMO_RESULT,expected:context.EP01RuleDemo.observedTimes()};
}
(async()=>{
 const f=await fixture();await f.ids.play.onclick();
 const r=f.stats(),actual=Array.from(r.observations,x=>x.source);assert.deepEqual(actual,Array.from(f.expected));assert(r.completed&&r.passed&&r.fullSequence&&r.ordinaryStateUnchanged);assert.equal(r.sourceEnd,13);assert(r.actualWallElapsed>500);assert.equal(r.actualDraws,r.frames+r.greenFrames);assert.deepEqual(Array.from(r.audioEvents,x=>x.source),[0,.16,13]);assert(r.audioEvents[2].wallSeconds>13);
 // Targeted direct seek must be white; separate source interval requires
 // the full contiguous actual observation schedule before showing green.
 f.ids.checkpoint.value='2.58';await f.ids.seek.onclick();assert.equal(f.window.QA_RULE_DEMO_PROGRESS.visualPalmProof,false);
 await f.ids.palmRun.onclick();let p=f.stats();assert(p.passed&&!p.fullSequence&&p.sourceStart===2.28&&p.sourceEnd===2.58);assert.equal(p.observations.at(-1).green,true);assert(p.observations.slice(0,-1).every(x=>!x.green));
 let hidden=await fixture({interruptAt:4});await hidden.ids.play.onclick();assert(!hidden.stats().completed&&hidden.stats().frames===2&&hidden.stats().sourceEnd<.1);
 let dup=await fixture({duplicateAt:4});await dup.ids.play.onclick();assert(!dup.stats().completed&&dup.stats().frames===2&&/顺序/.test(dup.stats().error));
 const missing=await fixture({missingRimProof:true});await missing.ids.play.onclick();assert(!missing.stats().completed&&missing.stats().sourceEnd<1.35&&/对向金属缘/.test(missing.stats().error));
 console.log(JSON.stringify({scope:'mock wall/DOM/renderer timing for actual isolated page JS; synthetic rim proof for scheduling only; no GPU/contact/audio claim',missingRimAbort:missing.stats().sourceEnd,frames:r.frames,draws:r.actualDraws,wallSeconds:r.actualWallElapsed,sourceEnd:r.sourceEnd,sourceCueEvents:r.audioEvents,palmFrames:p.frames,firstGreen:p.observations.at(-1).source,hiddenAbort:hidden.stats().frames,duplicateAckAbort:dup.stats().frames},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
