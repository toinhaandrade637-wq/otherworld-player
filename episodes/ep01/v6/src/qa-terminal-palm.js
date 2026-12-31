/* Standalone explicit terminal checkpoints, never loaded by index.html.
 * No production shortcut or probe replacement. Normal named UI commands,
 * actual production geometry/controller and observed manual clock steps. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports){module.exports=api;return;}api.mount(root);
})(globalThis,function(){
'use strict';
const assert=(ok,msg)=>{if(!ok)throw Error(msg)},clone=x=>JSON.parse(JSON.stringify(x)),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),eps=1e-7;
const ids=['zhou','lin','cheng','ji','aye','chen'];
function makeContext(w,api,io={}){
 const I=api.firstLive,C=I?.controller,F=I?.final,V=api.story?.view,D=w.EP01Story,T=w.THREE,K=F?.probes?.keyPhysics;
 assert(I&&C&&F&&V&&D&&T&&K&&F.probes.palmSurface&&F.probes.keySeated&&F.probes.palmBlocked,'实际终端候选 API 未就绪，禁止建立检查点');
 assert(typeof C.probes.visible==='function'&&typeof C.probes.contact==='function'&&typeof F.probes.keyBodyClear==='function'&&w.EP01MechanicalContact,'实际光线／实体探针缺失');
 return {w,api,I,C,F,V,D,T,K,draw:io.draw||(()=>Promise.resolve()),say:io.say||(()=>{}),manual:0,manualGame:0,maxClockError:0,timings:[],events:[],keyUUID:V.key.uuid,stage:'boot'};
}
function setStage(c,name){c.stage=name;c.say(name);}
function state(c){return c.C.game.getState()}
function clockAudit(c){return {manualSeconds:c.manual,actualGameSeconds:c.C.game.elapsed,manualGameSeconds:c.manualGame,maxError:c.maxClockError};}
function pose(c){const p=c.K.capture();assert(p&&p.uuid===c.keyUUID,'同一实体钥匙身份丢失');return p}
function noPalms(c){assert(ids.every(id=>c.C.game.palms[id]===null),'检查点意外授予掌印');}
async function frame(c){
 const before=c.C.game.elapsed,prep=c.C.game.prepLeft,phase=c.C.game.phase;
 await c.draw();assert(Math.abs(c.C.game.elapsed-before)<eps&&Math.abs(c.C.game.prepLeft-prep)<eps&&c.C.game.phase===phase,'真实绘制等待中有额外时钟推进');
}
async function step(c,dt,draw=true){
 assert(dt>0&&dt<=.075+1e-12,'只允许观察到的 ≤75ms 手动步长');
 const game=c.C.game,before=game.elapsed,prep=game.phase==='prep'?game.prepLeft:0,gap=game.phase==='gap'?game.gapLeft:game.phase==='prep'?game.options.gapSeconds:0,phase=game.phase;
 const want=['prep','gap','running'].includes(phase)?Math.max(0,dt-prep-gap):0,started=performance.now();
 c.I.step(dt);c.timings.push(performance.now()-started);c.manual+=dt;c.manualGame+=want;
 const err=Math.abs(game.elapsed-before-want);c.maxClockError=Math.max(c.maxClockError,err);
 assert(err<eps,'实际手动时钟步长错误 '+JSON.stringify({dt,before,after:game.elapsed,want,phase,stage:c.stage}));
 assert(Math.abs(game.elapsed-c.manualGame)<eps,'手动观察累计时钟不一致');
 assert(game.phase!=='failed','实体局失败：'+c.C.message);
 if(draw)await frame(c);
}
function command(c,id,op,to){
 assert(c.api.invoke('ep01:live:actor',id),'当前人物选择失败');
 if(to)assert(c.api.invoke('ep01:live:receiver',to),'接收人选择失败');
 const before=c.C.game.elapsed,ok=c.api.invoke('ep01:live:'+op);
 assert(Math.abs(c.C.game.elapsed-before)<eps,'操作命令额外推进时钟');
 const row={t:before,id,op,to:to||null,ok:!!ok,message:c.C.message,block:c.C.lastBlock?clone(c.C.lastBlock):null};
 c.events.push(row);return row;
}
function must(c,row){assert(row.ok,'真实命令拒绝 '+row.id+' '+row.op+' '+row.message+' '+JSON.stringify(row.block));}
function checkNoCredit(c,id){assert(c.C.game.palms[id]===null,'未完成连续本人接触却计分 '+id);}
async function begin(c){
 assert(c.I.start('full'),'原入口起局失败');c.keyUUID=c.V.key.uuid;c.manual=0;c.manualGame=0;c.maxClockError=0;
 assert(c.C.game.phase==='prep'&&c.C.game.elapsed===0,'不是原准备期');
 const early=command(c,'zhou','takePhysicalKey');assert(!early.ok,'准备期提前取钥成功');
 // Real observed preparation. A render opportunity is given at each bounded
 // visible batch; no contact or movement is credited during preparation.
 setStage(c,'实际准备期：无额外自动计时');
 let n=0;
 while(['prep','gap'].includes(c.C.game.phase)){
  const left=c.C.game.phase==='prep'?c.C.game.prepLeft:c.C.game.gapLeft;
  assert(left>0&&n++<200,'准备期不能按原规则结束');
  await step(c,Math.min(.075,left),n%8===0);
 }
 await frame(c);assert(c.C.game.phase==='running'&&Math.abs(c.C.game.elapsed)<eps,'原准备期未严格结束于零');
 noPalms(c);assert(c.C.game.getState().chipsIn===0&&!c.C.game.keyReady&&!c.C.game.keyInserted,'原起局已有得分');
 const early2=command(c,'zhou','takePhysicalKey'),earlyPalm=command(c,'chen','pressOwnPalm');assert(!early2.ok&&!earlyPalm.ok,'未归芯／未插钥的动作错误通过');
 return {prepManualSeconds:c.manual,early,early2,earlyPalm};
}
function fixtureActor(c,id,p){const a=c.C.actors[id];a.p=p.slice();a.lastSafe=p.slice();a.path=[];a.moving=false;a.yaw=Math.PI;}
async function prerequisite(c){
 // The ONLY explicit scored prerequisites in this separate QA page.
 // No ordinary game state or UI grants are added to production.
 assert(c.C.game.getState().chipsIn===0&&!c.C.game.keyReady,'检查点不是空局');
 for(let i=1;i<=3;i++)assert(c.C.game.deliverChip(i,'aye').ok,'人工三芯检查点建立失败');
 c.C.first.state=c.C.second.state=c.C.third.state='slotted';
 for(const id of ids)fixtureActor(c,id,c.D.palmFeet[id]);
 assert(c.C.game.takeKey('zhou').ok&&c.C.game.insertKey('zhou').ok,'人工已插钥检查点建立失败');
 noPalms(c);
 await step(c,.001);for(let i=0;i<10;i++)await step(c,.075);
 assert(c.C.game.keyReady&&c.C.game.keyInserted===true&&c.V.key.visible,'检查点实际钥匙未出现／状态异常');
 assert(c.F.probes.keySeated(),'人工已插钥检查点没有真实座入的钥匙');
 return {kind:'explicit-three-chips-and-inserted-key',actorPositionsInjected:ids.slice(),actorStartPositions:Object.fromEntries(ids.map(id=>[id,c.C.actors[id].p.slice()])),keyUUID:pose(c).uuid,t:c.C.game.elapsed,score:{chips:3,keyInserted:true,palms:0}};
}
function contact(c,o){
 assert(o&&o.target,'实际动作缺少接触目标');
 const {id,to,action,target,receiverTarget}=o,contacts=[{id,p:target}];if(to)contacts.push({id:to,p:receiverTarget});
 const measured=contacts.map(({id,p})=>{
  const marker=c.C.probes.contact(id,p,'R'),visible=c.C.probes.visible(id,p,action),solid=c.w.EP01MechanicalContact.check(c.T,c.V.stage,c.V.cast,c.V.actors[id],p,'R');
  return {id,marker,visible,solid:!!solid.ok,reason:solid.reason||null};
 });
 assert(measured.every(x=>x.marker<=.002&&x.visible&&x.solid),'实际手部距离／视线／实体穿越拒绝 '+JSON.stringify(measured));
 if(action==='pressOwnPalm'){
  const skin=c.F.probes.palmSurface(id,target);
  assert(skin?.ok&&skin.central&&skin.skinGap>=0&&skin.skinGap<=.00002&&skin.clearance>=0&&!c.F.probes.palmBlocked(id,target),'实际本人掌面／鞋挡证明失败 '+JSON.stringify(skin));
  return {measured,skin};
 }
 const body=c.K.bodyCrossings(c.V.actors,[id,...(to?[to]:[])]);
 assert(body.count===0&&c.F.probes.keyBodyClear([id,...(to?[to]:[])]),'实际钥匙与人物实体穿越');
 return {measured,bodyCount:body.count,identity:pose(c).uuid};
}
async function palm(c,id,{releaseFirst=false}={}){
 assert(dist(c.C.actors[id].p,c.D.palmFeet[id])<1e-6,'明确的本人掌印检查点站位已改变');
 checkNoCredit(c,id);
 if(releaseFirst){
  const req=command(c,id,'pressOwnPalm');must(c,req);assert(c.F.op?.verified,'实体本人掌未建立');contact(c,c.F.op);await step(c,.05);await step(c,.05);
  checkNoCredit(c,id);const stop=command(c,id,'release');assert(!c.F.op,'解除本人掌动作失败 '+stop.message);checkNoCredit(c,id);
 }
 const at=c.C.game.elapsed,req=command(c,id,'pressOwnPalm');must(c,req);assert(c.F.op?.verified,'本人掌面未通过真实接触');
 const wrong=c.F.probes.palmSurface(ids.find(x=>x!==id),c.F.op.target);
 assert(!wrong?.ok,'他人掌面被错误认可');
 const rows=[];for(let k=0;k<6;k++){
  checkNoCredit(c,id);assert(c.F.op?.verified&&c.F.op.id===id,'连续掌面接触中断 '+c.C.message);
  rows.push({t:c.C.game.elapsed,...contact(c,c.F.op)});await step(c,.05);
  if(k<5)checkNoCredit(c,id);
 }
 const credit=c.C.game.palms[id];assert(credit!==null&&Math.abs(credit-at-.30)<eps&&!c.F.op,'本人掌印不是实际连续 .30 秒后计分');
 return {id,at,credit,rows,wrongOwnerRejected:true,releaseFirst};
}
async function insertedPalms(c){
 const prep=await begin(c),checkpoint=await prerequisite(c),inserted=pose(c),palms=[];
 setStage(c,'已插钥独立检查点：只验证六名实际本人掌印');
 for(const id of ids){c.say('本人掌印 '+id);palms.push(await palm(c,id,{releaseFirst:id==='zhou'}));}
 assert(c.C.game.phase==='success'&&ids.every(id=>c.C.game.palms[id]!==null),'本人掌印缺失');
 const after=pose(c);assert(after.uuid===inserted.uuid&&dist(after.position,inserted.position)<1e-10,'钥匙身份／座入位置改变');
 await step(c,.05);return {prep,checkpoint,palms,inserted,after,phase:c.C.game.phase,keyRouteClaim:false};
}
async function negatives(c){
 // Explicit isolated adversarial test; every reset rebuilds prerequisites.
 let prep=await begin(c),checkpoint=await prerequisite(c);
 setStage(c,'反例：已验证后抬起实际手掌，2mm 标记仍近但不得计分');
 let r=command(c,'zhou','pressOwnPalm');must(c,r);assert(c.F.op?.verified,'实际初始本人接触未建立');const good=contact(c,c.F.op);
 await step(c,.05);checkNoCredit(c,'zhou');
 // Test-only physical negative injection in a fresh rendered state, never
 // production movement or score. The real next tick must cancel contact.
 const beforeInjection=c.C.game.elapsed,q=c.I.sample();c.V.render(q);c.V.stage.updateWorldMatrix(true,true);assert(c.C.game.elapsed===beforeInjection,'反例渲染意外推进时钟');
 const rig=c.V.cast.native(c.V.actors.zhou),hand=rig.footR.parent.getObjectByName('hand.R'),raised=hand.getWorldPosition(new c.T.Vector3()).add(new c.T.Vector3(0,.0005,0));hand.position.copy(hand.parent.worldToLocal(raised));c.V.stage.updateWorldMatrix(true,true);c.V.actors.zhou.updateWorldMatrix(true,true);
 const target=c.F.op.target.slice(),marker=c.C.probes.contact('zhou',target,'R'),proof=c.F.probes.palmSurface('zhou',target);assert(marker<.002&&!proof.ok,'悬空手掌反例未被实际面拒绝');
 await step(c,.05);assert(!c.F.op&&c.C.game.palms.zhou===null,'抬掌后错误计分');
 const hover={good,raisedByMetres:.0005,marker,proof,noScore:true,clockAudit:clockAudit(c)};
 // Explicit other-shoe checkpoint before request; no actor is relocated
 // during an ongoing physical action.
 prep=await begin(c);checkpoint=await prerequisite(c);setStage(c,'反例：他人可见鞋底压在感应位，实际请求应被拒绝');
 const victim='zhou',who='lin',mark=c.w.EP01FinalLive.palmTarget(victim);fixtureActor(c,who,[mark[0],mark[2]]);await step(c,.001);
 let blocked=c.F.probes.palmBlocked(victim,mark);if(!blocked){
  const f=c.V.cast.native(c.V.actors[who]).footR,b=new c.T.Box3().setFromObject(f,true).getCenter(new c.T.Vector3());
  fixtureActor(c,who,[c.C.actors[who].p[0]+mark[0]-b.x,c.C.actors[who].p[1]+mark[2]-b.z]);await step(c,.001);blocked=c.F.probes.palmBlocked(victim,mark);
 }
 assert(blocked&&blocked.by===who,'实际他人鞋挡反例未成立');r=command(c,victim,'pressOwnPalm');assert(!r.ok&&!c.F.op&&c.C.game.palms[victim]===null,'实际鞋挡仍计分');
 const shoe={blocked,r,noScore:true,clockAudit:clockAudit(c)};
 prep=await begin(c);checkpoint=await prerequisite(c);setStage(c,'反例：连续本人接触不足 0.30 秒时松手');
 r=command(c,'zhou','pressOwnPalm');must(c,r);assert(c.F.op?.verified,'实际本人接触未建立');contact(c,c.F.op);await step(c,.05);await step(c,.05);const release=command(c,'zhou','release');assert(!c.F.op&&c.C.game.palms.zhou===null,'提前松手仍计分');
 const released={release,noScore:true,clockAudit:clockAudit(c)};
 // Own shoe projected over its actual mark is not an active own-palm action;
 // keep the visual sensor pale and the rule untouched.
 prep=await begin(c);checkpoint=await prerequisite(c);setStage(c,'反例：本人鞋底覆盖感应位，但没有本人掌面动作，必须白色');
 const own='zhou',ownMark=c.w.EP01FinalLive.palmTarget(own),foot=c.V.cast.native(c.V.actors[own]).footR,center=new c.T.Box3().setFromObject(foot,true).getCenter(new c.T.Vector3());
 fixtureActor(c,own,[c.C.actors[own].p[0]+ownMark[0]-center.x,c.C.actors[own].p[1]+ownMark[2]-center.z]);await step(c,.001);
 const ring=c.V.palmRings[c.D.order.indexOf(own)],footBox=new c.T.Box3().setFromObject(foot,true),ringBox=new c.T.Box3().setFromObject(ring,true),overlap=footBox.max.x>=ringBox.min.x&&footBox.min.x<=ringBox.max.x&&footBox.max.z>=ringBox.min.z&&footBox.min.z<=ringBox.max.z;
 const ownProof=c.F.probes.palmSurface(own,ownMark),color=ring.material.color.getHexString();assert(overlap&&!ownProof.ok&&color==='e9e5d8'&&!c.F.op&&c.C.game.palms[own]===null,'本人鞋底覆盖误判或非白色');
 return {checkpoint,hover,shoe,release:released,ownShoe:{projectedOverlap:overlap,proof:ownProof,color,noScore:true,clockAudit:clockAudit(c)},palms:state(c).palms,phase:state(c).phase,keyRouteClaim:false};
}
async function execute(c,which){
 let out;try{out=which==='palms'?await insertedPalms(c):which==='negatives'?await negatives(c):(()=>{throw Error('未知独立检查点')})();
  return {passed:true,requested:which,result:out,events:c.events,clockAudit:clockAudit(c),cpuStepMs:{scope:'actual manual tick/geometry/probes only, not GPU FPS',count:c.timings.length,median:c.timings.slice().sort((a,b)=>a-b)[Math.floor(c.timings.length/2)],max:Math.max(...c.timings)}};
 }catch(e){return {passed:false,requested:which,error:String(e.message||e),stage:c.stage,events:c.events,clockAudit:clockAudit(c),keyUUID:c.keyUUID,state:c.I.state()};}
}
function mount(w){
 const frame=w.document.getElementById('stage'),status=w.document.getElementById('status'),details=w.document.getElementById('details'),buttons=[...w.document.querySelectorAll('[data-run]')],save=w.document.getElementById('save');
 let running=false,result=null;
 const query=new URLSearchParams({v:'ep01-r60-20261231',qa:'1',livePalmSurfaceFit:'1'});frame.src='index.html?'+query;
 const wait=ms=>new Promise(r=>w.setTimeout(r,ms)),raf=()=>new Promise(r=>w.requestAnimationFrame(r)),draw=async()=>{await raf();await raf();};
 const say=(msg,obj)=>{status.textContent=msg;if(obj!==undefined)details.textContent=JSON.stringify(obj,null,2)};
 async function ready(){for(let i=0;i<600;i++){const child=frame.contentWindow,api=child?.EP01,boot=child?.EP01Boot;if(boot?.firstDrawFailed)throw Error(boot.firstDrawFailure||'实际场景首帧失败');if(api?.ready&&boot?.firstFrameRendered){makeContext(child,api);return{child,api};}await wait(250);}throw Error('实际场景初始化超时');}
 async function run(which){if(running)return;running=true;buttons.forEach(b=>b.disabled=true);save.disabled=true;
  const scope='Standalone explicit already-inserted-key terminal prerequisite QA. Production iframe actual controller/renderer/probes; never a key-route or ordinary progression claim. No score grants except the labelled checkpoint.';
  try{const {child,api}=await ready();const ctx=makeContext(child,api,{draw,say});result={scope,started:new Date().toISOString(),childUrl:child.location.href,sourceEntries:[...child.document.querySelectorAll('script[src]')].map(e=>e.getAttribute('src')).filter(v=>/stage-view|first-live|final-live|palm-surface|main\.js/.test(v)),...await execute(ctx,which)};
   say(result.passed?'独立终端 QA 通过（非全流程验收）':'独立终端 QA 失败／停止：'+result.error,{requested:which,stage:result.stage,clockAudit:result.clockAudit,phase:result.result?.phase,proofCount:result.result?.palms?.length});
  }catch(e){result={scope,requested:which,passed:false,error:String(e.message||e)};say('独立终端 QA 失败／停止：'+result.error);}
  finally{result.finished=new Date().toISOString();w.QA_TERMINAL_PALM_RESULT=clone(result);running=false;buttons.forEach(b=>b.disabled=false);save.disabled=false;}
 }
 buttons.forEach(b=>b.onclick=()=>run(b.dataset.run));
 save.onclick=()=>{if(!result)return;const a=w.document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));a.download='ep01-terminal-palm-qa.json';a.click();w.setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
 ready().then(()=>{buttons.forEach(b=>b.disabled=false);say('实际场景已就绪，请明确选择独立人工检查点。');const q=queryRun();if(['palms','negatives'].includes(q))run(q);}).catch(e=>say('无法启动：'+e.message));
 function queryRun(){return new URLSearchParams(w.location.search).get('run');}
}
return {makeContext,execute,mount};
});
