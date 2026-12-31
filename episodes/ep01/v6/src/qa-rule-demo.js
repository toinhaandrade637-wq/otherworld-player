/* Standalone source-time visual-review fixture. Not loaded by normal game. */
(function(){
'use strict';
const frame=document.getElementById('stage'),play=document.getElementById('play'),step=document.getElementById('step'),reset=document.getElementById('reset'),stop=document.getElementById('stop'),seek=document.getElementById('seek'),checkpoint=document.getElementById('checkpoint'),palmRun=document.getElementById('palmRun'),quality=document.getElementById('quality'),sound=document.getElementById('sound'),status=document.getElementById('status'),details=document.getElementById('details');
const times=EP01RuleDemo.observedTimes();
let ctx=null,t=0,busy=false,stats=null,index=0,lastSerial=0,stopRequested=false,visibilityEpoch=0;
document.addEventListener('visibilitychange',()=>{if(document.hidden)visibilityEpoch++;});
const pause=ms=>new Promise(r=>setTimeout(r,ms)),next=()=>new Promise(r=>requestAnimationFrame(r));
function say(msg,data){status.textContent=msg;if(data!==undefined)details.textContent=JSON.stringify(data,null,2);}
function ensureVisible(epoch){if(stopRequested||document.hidden||ctx.w.document.hidden||epoch!==visibilityEpoch)throw Error('浏览器暂停／不再可见，当前连续观察中断');}
async function ready(){
 for(let i=0;i<360;i++){
  const w=frame.contentWindow,a=w?.EP01,b=w?.EP01Boot;
  if(b?.firstDrawFailed)throw Error('真实场景首帧失败');
  if(a?.ready&&b?.firstFrameRendered){if(typeof a.ruleDemoDraw!=='function')throw Error('缺少真实逐帧渲染确认接口，禁止按墙钟跳过演示');const view=a.story.view,D=w.EP01Story,L=w.EP01Layout,demo=EP01RuleDemo.create(w.THREE,D,L,view,w);
   w.document.body.classList.add('collapsed');return{w,a,view,D,L,demo};
  }
  await pause(250);
 }
 throw Error('真实场景初始化超时');
}
let cameraKey=null;
function cameraFor(q){
 const {D,L,w,a}=ctx,shot=q.ruleDemo?.shot,key=shot?JSON.stringify(shot):'prep';
 if(key===cameraKey)return;cameraKey=key;
 if(!shot){if(!a.setCamera('green'))throw Error('准备机位不可用');return;}
 let at,dx=.024,dz=.027,dy=.032,fov=45;
 if(shot.kind==='slot'){at=D.anchors.slot[shot.index];}
 if(shot.kind==='keyHatch'){at=D.anchors.key;dx=.025;dz=.026;}
 if(shot.kind==='lock'){at=D.anchors.lock;dx=-.020;dz=.027;}
 if(shot.kind==='palm'){at=D.palms[shot.id];dx=-.025;dz=.020;dy=.030;}
 const id='qaRuleDemoFixed',target=[at[0],L.GREEN_MAT.h+.004,at[1]],pos=[at[0]+dx,L.GREEN_MAT.h+dy,at[1]+dz];
 let cam=w.EP01Layout.CAMERAS.find(c=>c.id===id);if(!cam){cam={id,label:'QA native rule close-up',group:'贴地',fov,near:.0003,pos,target};w.EP01Layout.CAMERAS.push(cam);}else Object.assign(cam,{fov,pos,target});
 if(!a.setCamera(id))throw Error('真实近景机位不可用');
}
function draw(){
 const d=ctx.a.ruleDemoDraw();
 if(d?.contextOK!==true||d.serial!==lastSerial+1||!Number.isFinite(d.drawMs)||!(d.width>0&&d.height>0))throw Error('真实三维帧确认丢失／顺序错误');
 lastSerial=d.serial;return d;
}
function newStats(totalFrames=times.length){return{totalFrames,frames:0,greenFrames:0,actualDraws:0,reusedStagePoses:0,actualWallElapsed:0,observations:[],audioEvents:[],phaseFrames:{}};}
async function render(time,epoch){
 ensureVisible(epoch);const started=performance.now(),sourceTime=Math.max(0,Math.min(13,time));let q;
 // Render/observe one source step at a time; never accumulate contact on
 // skipped/unacknowledged work or tick game state.
 if(sourceTime<3)q=ctx.demo.prepareFrame(sourceTime,true);
 else {q=ctx.demo.preparation(sourceTime-3);ctx.demo.resetHold();ctx.view.render(q);}
 cameraFor(q);
 const draws=[draw()];
 ensureVisible(epoch);
 if(sourceTime<3){ctx.demo.observeFrame(q);if(q.ruleDemo.ownPalmVerified){draws.push(draw());if(!ctx.demo.confirmGreen(q))draws.push(draw());}}
 // Give the browser a visible paint opportunity before acknowledging the
 // step or advancing the source clock. The child has no autonomous RAF.
 await next();ensureVisible(epoch);
 const visual=q.ruleDemo,phase=visual?visual.phase:sourceTime<13?'preparation':'startCue',view=ctx.view,T=ctx.w.THREE;
 const actual={chips:view.chipGroups.map(o=>({uuid:o.uuid,position:o.getWorldPosition(new T.Vector3()).toArray()})),key:{uuid:view.key.uuid,visible:view.key.visible,position:view.key.getWorldPosition(new T.Vector3()).toArray(),rotation:view.key.rotation.z,hatch:view.keyPad.getObjectByName('keySlidingHatch').position.x},rings:view.palmRings.map(o=>({color:o.material.color.getHexString(),emissive:o.material.emissiveIntensity}))};
 const previous=stats.observations[0]?.actual,GM=ctx.L.GREEN_MAT,D=ctx.D;
 if(previous&&(previous.key.uuid!==actual.key.uuid||previous.chips.some((c,i)=>c.uuid!==actual.chips[i].uuid)))throw Error('实体道具身份改变');
 if(phase==='chipDrop')for(let i=0;i<3;i++){const age=sourceTime-ctx.demo.phases.RELEASES[i];if(age<0)continue;const at=D.anchors.slot[i],y=GM.h+.0012+Math.max(0,.014-.5*9.81*age*age),p=actual.chips[i].position;if(Math.hypot(p[0]-at[0],p[1]-y,p[2]-at[1])>1e-7)throw Error('真实芯片落点／高度不符');}
 if(phase==='keySeat'){const p=visual?.rimProof,g=p?.opposing;if(!p?.opposingGripVerified||!g||g.thumb.gap>.00002||g.index.gap>.00002||g.dot>-.2||g.separation<.0006||p.bodyCount!==0||p.marker>.00002||p.targetError>1e-12)throw Error('实际拇指／食指对向金属缘接触未通过');}
 if(phase==='invalidShoe'){const ring=actual.rings[D.order.indexOf('chen')];if(ring.color!=='e9e5d8'||ring.emissive!==0)throw Error('鞋底示例异常计分灯态');}
 if(phase==='ownPalm'){const ring=actual.rings[D.order.indexOf('zhou')];if(ring.color!==(visual.ownPalmVerified?'45c680':'e9e5d8')||ring.emissive!==(visual.ownPalmVerified?.13:0))throw Error('本人掌面观测与灯态不一致');}
 if(phase==='preparation'||phase==='startCue'){if(actual.key.visible||actual.key.hatch!==0||D.ids.some(id=>q.players[id].moving))throw Error('准备阶段出现实际开钟／人物步行动作');}

 t=sourceTime;stats.frames++;stats.actualDraws+=draws.length;if(visual?.reusedStagePose)stats.reusedStagePoses++;
 if(visual?.ownPalmVerified)stats.greenFrames++;
 stats.phaseFrames[phase]=(stats.phaseFrames[phase]||0)+1;
 if(visual?.rimProof)stats.lastRimProof=visual.rimProof;
 if(visual?.palmProof?.ok)stats.lastPalmProof={skinGap:visual.palmProof.skinGap,clearance:visual.palmProof.clearance,marker:visual.palmProof.marker,keySeatError:visual.palmProof.keySeatError,heldSeconds:visual.heldSeconds};
 stats.observations.push({source:t,phase,shot:visual?.shot||null,draws,stepWallMs:performance.now()-started,green:!!visual?.ownPalmVerified,held:visual?.heldSeconds||0,stageReused:!!visual?.reusedStagePose,rimProof:visual?.rimProof||null,editorialCut:visual?.editorialCut||null,actual});
 const text=phase==='ownPalm'?(visual.ownPalmVerified?'本人掌面真实连续观察，视觉绿灯':'本人掌面待当前真实证明，保持白色'):phase==='keySeat'?'实际拇指／食指对向金属缘接触（几何证明，非受力仿真）':phase==='invalidShoe'?'实际鞋底遮挡：白色、不计分':phase==='preparation'?'完整准备阶段：人物未步行':phase==='startCue'?'起始长信号边界：正常游戏未启动':phase;
 const progress={isolatedSourceSeconds:+t.toFixed(6),mainClock:'00:00',demoDuration:3,preparationSeconds:10,visualPalmProof:!!visual?.ownPalmVerified,phase,frames:stats.frames,totalFrames:stats.totalFrames,quality:ctx.a.graphicsQuality.state().mode,draws:stats.actualDraws,greenFrames:stats.greenFrames,mode:'逐帧源时间审核；图形慢时源钟暂停'};
 window.QA_RULE_DEMO_PROGRESS=progress;say(text,progress);return q;
}
function disabled(flag){busy=flag;document.body.classList.toggle('playing',flag);play.disabled=step.disabled=reset.disabled=seek.disabled=checkpoint.disabled=palmRun.disabled=quality.disabled=flag;stop.disabled=!flag;}
const snapshot=()=>JSON.stringify({normal:ctx.a.game.getState(),live:ctx.a.firstLive.state()});
async function safeWhite(){
 ctx.demo.resetHold();if(t>=2.28&&t<3&&!document.hidden&&!ctx.w.document.hidden){
  // Interrupted review leaves the actual visual-only indicator white.
  ctx.demo.prepareFrame(t);draw();ctx.demo.resetHold();await next();
 }
}
async function playback(which='all'){
 if(busy)return;disabled(true);stopRequested=false;ctx.demo.resetHold();cameraKey=null;const itinerary=which==='palm'?times.filter(x=>x>=2.28&&x<=2.58):times;t=itinerary[0];index=times.indexOf(t);stats=newStats(itinerary.length);window.QA_RULE_DEMO_RESULT=null;
 let audio=null,cues=[],epoch=visibilityEpoch,started=performance.now(),priorTime=null,priorStart=null,error=null;
 const before=snapshot();
 try{
  if(sound.checked&&which==='all'){const A=window.AudioContext||window.webkitAudioContext;if(!A)throw Error('当前环境没有音频上下文');audio=new A();await audio.resume();}
  started=performance.now();
  for(const time of itinerary){
   index=times.indexOf(time);ensureVisible(epoch);
   // Pace faster renderers to source time; slow renderers stretch wall
   // time. No catch-up loop or skipped source step after a late draw.
   if(priorTime!==null){const wait=Math.max(0,priorStart+(time-priorTime)*1000-performance.now());if(wait>0)await pause(wait);}
   priorStart=performance.now();await render(time,epoch);priorTime=time;
   if(audio){for(const cue of EP01RuleDemo.cues.filter(c=>Math.abs(c.at-time)<1e-8)){const when=audio.currentTime+.005;cues.push(EP01RuleDemo.scheduleCues(audio,when-cue.at,[cue]));stats.audioEvents.push({source:cue.at,wallSeconds:(performance.now()-started)/1000,duration:cue.duration});}}
  }
  stats.actualWallElapsed=(performance.now()-started)/1000;
  if(audio)await pause(670); // hear the last short non-musical tone
 }catch(e){error=String(e.message||e);stats.actualWallElapsed=(performance.now()-started)/1000;try{await safeWhite();}catch(_){}say('独立审核停止：'+error);console.error(e);}
 finally{
  const unchanged=before===snapshot(),complete=!error&&t===itinerary.at(-1)&&stats.frames===itinerary.length&&unchanged,ownPalmAccepted=stats.greenFrames>0;
  const report={scope:'isolated source-time rendered QA; no ordinary game state; not a real-time playback/FPS claim',...stats,requested:which,fullSequence:which==='all',reviewResolution:ctx.a.graphicsQuality.state().mode,demoDuration:3,prepSeconds:10,sourceStart:itinerary[0],sourceEnd:t,mainClock:0,ordinaryStateUnchanged:unchanged,completed:complete,ownPalmAccepted,passed:complete&&ownPalmAccepted,error:!unchanged?'ordinary game state changed':error};
  window.QA_RULE_DEMO_RESULT=report;
  if(complete)say((which==='palm'?'独立掌面段审核完成；不代表完整演示':'逐帧源时间审核完成；不是实时通关耗时')+(ownPalmAccepted?'，实际掌面绿灯通过':'，实际掌面未通过，保持白色'),{...window.QA_RULE_DEMO_PROGRESS,actualWallSeconds:+stats.actualWallElapsed.toFixed(2),ordinaryStateUnchanged:true,phaseFrames:stats.phaseFrames});
  else if(!unchanged)say('独立审核失败：正常游戏状态改变');
  cues.forEach(c=>c.cancel());audio?.close();disabled(false);
 }
}
async function single(resetToStart,seekTime=null){
 if(busy)return;disabled(true);stopRequested=false;const epoch=visibilityEpoch;
 try{if(resetToStart||seekTime!==null){ctx.demo.resetHold();cameraKey=null;index=seekTime===null?0:times.indexOf(seekTime);if(index<0)throw Error('不可用的源时间检查点');stats=newStats();}else index=Math.min(times.length-1,index+1);await render(times[index],epoch);}catch(e){ctx.demo.resetHold();say('单步审核停止：'+e.message);}finally{disabled(false);}
}
play.onclick=()=>playback('all');palmRun.onclick=()=>playback('palm');stop.onclick=()=>{stopRequested=true;};reset.onclick=()=>single(true);step.onclick=()=>single(false);seek.onclick=()=>single(false,Number(checkpoint.value));
quality.onchange=()=>{if(!ctx||busy)return;if(!ctx.a.graphicsQuality.set(quality.value)){say('该审查分辨率不可用');return;}single(false,t);};
ready().then(async c=>{ctx=c;stats=newStats();await single(true);}).catch(e=>say('无法启动：'+e.message));
})();
