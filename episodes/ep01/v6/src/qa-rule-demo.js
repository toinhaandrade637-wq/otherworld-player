/* Standalone visual-review fixture. Not loaded by the normal game. */
(function(){
'use strict';
const frame=document.getElementById('stage'),play=document.getElementById('play'),step=document.getElementById('step'),reset=document.getElementById('reset'),sound=document.getElementById('sound'),status=document.getElementById('status'),details=document.getElementById('details');
let ctx=null,t=0,busy=false,stats=null;
const pause=ms=>new Promise(r=>setTimeout(r,ms)),next=()=>new Promise(r=>requestAnimationFrame(r));
function say(msg,data){status.textContent=msg;if(data!==undefined)details.textContent=JSON.stringify(data,null,2);}
async function ready(){
 for(let i=0;i<360;i++){
  const w=frame.contentWindow,a=w?.EP01,b=w?.EP01Boot;
  if(b?.firstDrawFailed)throw Error('真实场景首帧失败');
  if(a?.ready&&b?.firstFrameRendered){const view=a.story.view,D=w.EP01Story,L=w.EP01Layout,demo=EP01RuleDemo.create(w.THREE,D,L,view,w);
   w.document.body.classList.add('collapsed');return{w,a,view,D,L,demo};
  }
  await pause(250);
 }
 throw Error('真实场景初始化超时');
}
function cameraFor(q){const {D,L,w,a}=ctx,shot=q.ruleDemo?.shot;if(!shot){a.setCamera('green');return;}let at,dx=.024,dz=.027,dy=.032,fov=45;
 if(shot.kind==='slot'){at=D.anchors.slot[shot.index];}
 if(shot.kind==='keyHatch'){at=D.anchors.key;dx=.025;dz=.026;}
 if(shot.kind==='lock'){at=D.anchors.lock;dx=-.020;dz=.027;}
 if(shot.kind==='palm'){at=D.palms[shot.id];dx=-.025;dz=.020;dy=.030;}
 const id='qaRuleDemoFixed',target=[at[0],L.GREEN_MAT.h+.004,at[1]],pos=[at[0]+dx,L.GREEN_MAT.h+dy,at[1]+dz];
 let cam=w.EP01Layout.CAMERAS.find(c=>c.id===id);if(!cam){cam={id,label:'QA native rule close-up',group:'贴地',fov,near:.0003,pos,target};w.EP01Layout.CAMERAS.push(cam);}else Object.assign(cam,{fov,pos,target});
 a.setCamera(id);
}
function render(time){
 t=Math.max(0,Math.min(13,time));let q;
 if(t<3)q=ctx.demo.render(t);
 else {q=ctx.demo.preparation(t-3);ctx.demo.resetHold();ctx.view.render(q);}
 cameraFor(q);
 const visual=q.ruleDemo,phase=visual?visual.phase:t<13?'preparation':'startCue';
 if(visual?.ownPalmVerified)stats&&(stats.greenFrames++);
 stats&&(stats.frames++);
 if(stats&&visual?.palmProof?.ok)stats.lastPalmProof={skinGap:visual.palmProof.skinGap,clearance:visual.palmProof.clearance,marker:visual.palmProof.marker,keySeatError:visual.palmProof.keySeatError,heldSeconds:visual.heldSeconds};
 const text=phase==='ownPalm'?(visual.ownPalmVerified?'本人掌面实体验证，视觉绿灯':'本人掌面待当前真实证明，保持白色'):phase==='invalidShoe'?'实际鞋底遮挡：白色、不计分':phase==='preparation'?'完整准备阶段：人物未步行':phase==='startCue'?'起始长信号边界：正常游戏未启动':phase;
 say(text,{isolatedTimelineSeconds:+t.toFixed(3),mainClock:'00:00',demoDuration:3,preparationSeconds:10,visualPalmProof:visual?.ownPalmVerified||false,phase,frames:stats?.frames||0,greenFrames:stats?.greenFrames||0});
 return q;
}
function disabled(flag){busy=flag;document.body.classList.toggle('playing',flag);play.disabled=step.disabled=reset.disabled=flag;}
async function playback(){
 if(busy)return;disabled(true);ctx.demo.resetHold();t=0;stats={frames:0,greenFrames:0,actualWallElapsed:0};
 let audio=null,cues=null,epoch=performance.now();
 const snapshot=()=>JSON.stringify({normal:ctx.a.game.getState(),live:ctx.a.firstLive.state()});
 const before=snapshot();
 try{
  if(sound.checked){const A=window.AudioContext||window.webkitAudioContext;if(!A)throw Error('当前环境没有音频上下文');audio=new A();await audio.resume();const delay=.10;epoch=performance.now()+delay*1000;cues=EP01RuleDemo.scheduleCues(audio,audio.currentTime+delay);}
  while(true){const n=await next();const elapsed=Math.max(0,(n-epoch)/1000);if(n<epoch)continue;render(elapsed);if(elapsed>=13){stats.actualWallElapsed=elapsed;break;}}
  // Leave start signal audible, with main clock still zero in this QA-only view.
  if(audio)await pause(650);
  const unchanged=before===snapshot();if(!unchanged)throw Error('ordinary game state changed during isolated demonstration');
  window.QA_RULE_DEMO_RESULT={scope:'isolated visual-only review; no ordinary game state',...stats,demoDuration:3,prepSeconds:10,mainClock:0,ordinaryStateUnchanged:unchanged};
 }catch(e){say('独立演示停止：'+e.message);console.error(e);}
 finally{cues?.cancel();audio?.close();disabled(false);}
}
play.onclick=playback;reset.onclick=()=>{ctx.demo.resetHold();stats={frames:0,greenFrames:0};render(0);};step.onclick=()=>{stats=stats||{frames:0,greenFrames:0};render(Math.min(13,t+1/60));};
ready().then(c=>{ctx=c;stats={frames:0,greenFrames:0};render(0);disabled(false);}).catch(e=>say('无法启动：'+e.message));
})();
