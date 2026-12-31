/* Standalone explicit held-checkpoint fixture. Never loaded from index.html.
 * Existing user-entry API only; no production grants, no contact/ray stubs.
 */
(function(){
'use strict';
const frame=document.getElementById('stage'),status=document.getElementById('status'),details=document.getElementById('details'),buttons=[...document.querySelectorAll('[data-run]')],save=document.getElementById('save');
let result=null,running=false;
const childQuery=new URLSearchParams({v:'ep01-r57-20261231',qa:'1',chipSafety:'nearest'});
if(new URLSearchParams(location.search).get('trace')==='1')childQuery.set('renderProbe','1');
frame.src='index.html?'+childQuery.toString();
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const rawFrame=()=>new Promise(r=>requestAnimationFrame(r));
const draw=async()=>{await rawFrame();await rawFrame();};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const clone=x=>JSON.parse(JSON.stringify(x));
const say=(msg,data)=>{status.textContent=msg;if(data!==undefined)details.textContent=JSON.stringify(data,null,2);};
async function ready(){
 for(let i=0;i<360;i++){const w=frame.contentWindow,api=w?.EP01,boot=w?.EP01Boot;if(boot?.firstDrawFailed)throw Error(boot.firstDrawFailure||'实际场景首帧失败');if(api?.ready&&boot?.firstFrameRendered){assert(typeof api.firstLive?.controller?.probes?.chipSafetyPlan==='function','候选开关未加载；禁止进行人工检查点');return{w,api};}await wait(250);}
 throw Error('实际场景初始化超时');
}
function current(ctx,i){return ctx.view.chipGroups[i-1].getWorldPosition(new ctx.w.THREE.Vector3()).toArray()}
function diag(ctx){return ctx.api.renderDiagnostic?.report?.()||null}
function clock(ctx){return ctx.C.game.elapsed}
function contact(ctx,id,target){return ctx.C.probes.contact(id,target,'R')}
async function step(ctx,dt,render=true){
 const before=clock(ctx),started=performance.now();ctx.api.firstLive.step(dt);ctx.timings.push(performance.now()-started);
 const after=clock(ctx);ctx.manualExpected+=dt;ctx.maxClockError=Math.max(ctx.maxClockError,Math.abs(after-ctx.clockOrigin-ctx.manualExpected));
 assert(Math.abs(after-before-dt)<1e-6,'手动 QA 游戏时钟未严格推进指定时长');
 if(render)await draw();
 assert(Math.abs(clock(ctx)-after)<1e-9,'真实渲染等待中出现额外自动计时');
}
function activeChip(ctx,i){return ctx.C.chip(i)}
function moveCheck(ctx,id){const a=ctx.C.actors[id];return a.routeOutcome?.status==='arrived'&&!a.moving&&!a.path.length}
async function finishWalk(ctx,id){for(let k=0;k<240&&!moveCheck(ctx,id);k++){assert(ctx.C.actors[id].routeOutcome?.status!=='blocked','实体路线阻塞：'+ctx.C.message);await step(ctx,.025);}assert(moveCheck(ctx,id),'人物尚未实际抵达：'+ctx.C.message);}
function summary(ctx,i){let c=activeChip(ctx,i);return {chip:i,owner:c.owner,state:c.state,uuid:ctx.view.chipGroups[i-1].uuid,position:current(ctx,i),clock:clock(ctx),chips:ctx.C.game.getState().chipsIn,out:!!ctx.C.game.out.aye,safety:c.safety?clone(c.safety):null};}
function setCheckpointActor(C,id,p){const a=C.actors[id];a.p=p.slice();a.lastSafe=p.slice();a.path=[];a.moving=false;}
async function runChip(w,api,i){
 const C=api.firstLive.controller,view=api.story.view,S=w.EP01Space,ctx={w,api,C,view,timings:[],manualExpected:0,clockOrigin:0,maxClockError:0};
 const data={i,checkpoint:'explicit held carrier; receiver stations only, no score grant',frames:[],contacts:null,blocked:null};
 api.firstLive.start(i===3?'third':'local');ctx.clockOrigin=clock(ctx);
 // This is the fixture's only chip/actor prerequisite assignment. The
 // test's entire hazard, landing, pickup and handoff after it uses normal probes.
 setCheckpointActor(C,'aye',S.P.safeToe);C.actors.aye.yaw=Math.PI;
 setCheckpointActor(C,'lin',[3.5,1.340]);setCheckpointActor(C,'zhou',[3.56,1.340]);
 const chip=activeChip(ctx,i);chip.state='held';chip.owner='aye';
 assert(C.game.getState().chipsIn===0,'fixture must start unscored');
 const cameraId='qaChipSafety';
 if(!w.EP01Layout.CAMERAS.some(c=>c.id===cameraId))w.EP01Layout.CAMERAS.push({id:cameraId,label:'QA fixed chip safety',group:'贴地',pos:[3.43,.092,1.40],target:[3.51,.016,1.30],fov:58,near:.0003});
 assert(api.setCamera(cameraId),'QA fixed view unavailable');
 await step(ctx,.001);data.start=summary(ctx,i);const uuid=data.start.uuid;
 assert(C.walk('aye',[S.P.dangerToe.slice()],true).ok,'真实危险路线无法开始：'+C.message);
 say('第 '+i+' 芯：真实人物步行，等待实际足底越线');
 let last=null;
 for(let k=0;k<240&&!C.game.out.aye;k++){last=current(ctx,i);await step(ctx,.008);}
 assert(C.game.out.aye&&C.lastHazard?.foot?.clearance<0,'未产生真实足底越线凭据');
 data.hazard=clone(C.lastHazard);data.firstReturn=summary(ctx,i);
 assert(data.firstReturn.uuid===uuid&&chip.owner===null&&chip.state==='returning','越线退回未保持同一实体/归属');
 assert(C.game.getState().chipsIn===0&&!C.can('aye'),'越线不能计分或继续操作');
 const plan=chip.safety?.plan;assert(plan&&plan.uuid===uuid,'无实际支撑计划，禁止继续，不作替代');
 data.plan=clone(plan);
 const first=current(ctx,i);assert(Math.hypot(...first.map((v,j)=>v-plan.from[j]))<1e-6,'首帧实体位置跳变');
 assert(!C.request('lin',['','takeChip','takeSecond','takeThird'][i]).ok,'退回途中不应允许拾取');
 if(i===1){
  // Explicit adversarial QA injection only. Real shaft model is moved onto
  // the planned return path after the plan, then moved away again.
  say('第一芯：注入移动实体轴阻挡，验证保留上一安全位置');
  const originalSpool=C.spool.p.slice();C.spool.p=[plan.to[0],plan.to[2]];let prior=first;
  for(let k=0;k<12&&chip.safety.plan;k++){await step(ctx,.025);const p=current(ctx,i);if(!chip.safety.plan){assert(Math.hypot(...p.map((x,j)=>x-prior[j]))<1e-6,'受阻时仍然推进');data.blocked={lastClear:prior,retained:p};}prior=p;}
  assert(data.blocked&&chip.state==='returning','真实动态实体未触发持位');C.spool.p=originalSpool;
  for(let k=0;k<80&&!chip.safety.plan;k++)await step(ctx,.025);
  assert(chip.safety.plan,'移开实体后无法重新规划');
 }
 say('第 '+i+' 芯：连续实体退回与实际支撑复核');
 for(let k=0;k<120&&chip.state==='returning';k++){await step(ctx,.025);data.frames.push(summary(ctx,i));}
 assert(chip.state==='dropped'&&view.chipGroups[i-1].uuid===uuid,'实际支撑未确认或实体身份变化');
 const settled=summary(ctx,i);data.settled=settled;const proof=chip.safety.plan;
 assert(C.probes.chipSafetyContact(i,proof,'aye',[]),'实际最终支撑复核失败');
 // Ordinary receiver movement after the initial positions.
 const take=['','takeChip','takeSecond','takeThird'][i],move=['','chip','secondChip','thirdChip'][i],pass=['','passChip','passSecond','passThird'][i];
 say('第 '+i+' 芯：林序实际步行拾取，不授予计分');
 assert(C.moveTo('lin',move).ok,'实际拾取路线不可达：'+C.message);await finishWalk(ctx,'lin');
 assert(C.request('lin',take).ok,'实际拾取动作拒绝：'+C.message);
 const pickupTarget=C.pending?.target?.slice();assert(pickupTarget,'无真实拾取目标');
 await step(ctx,.001);assert(chip.owner==='lin'&&view.chipGroups[i-1].uuid===uuid,'真实拾取失败：'+C.message+' '+JSON.stringify(C.lastBlock));
 assert(!chip.safety,'拾取后残留旧支撑状态');data.picked=summary(ctx,i);
 // Real stage controller route, not a second position injection.
 let route=null;for(const [dx,dz] of [[.028,0],[0,.028],[.022,.022],[-.028,0]]){const p=C.actors.lin.p.map((x,j)=>x+[dx,dz][j]);route=C.localPath('zhou',C.actors.zhou.p,p);if(route?.length)break;}
 assert(route?.length&&C.walk('zhou',route).ok,'接收者真实路线失败');await finishWalk(ctx,'zhou');
 say('第 '+i+' 芯：真实双掌、遮挡及实体接触交接');
 assert(C.request('lin',pass,{to:'zhou'}).ok,'交接请求拒绝：'+C.message);const handTarget=C.pending?.target?.slice();assert(handTarget,'无真实交接目标');
 await step(ctx,.001);assert(C.transfer&&chip.owner==='lin','交接真实接触未建立：'+C.message+' '+JSON.stringify(C.lastBlock));
 const palmErrors=['lin','zhou'].map(id=>contact(ctx,id,handTarget));assert(palmErrors.every(x=>x<=.002),'真实掌面距离超限');
 const visible=['lin','zhou'].map(id=>C.probes.visible(id,handTarget,pass));const solid=C.probes.handoffSolid('lin','zhou',handTarget,pass);
 assert(visible.every(Boolean)&&solid,'真实可见性或实体接触拒绝');
 const handoffStart=clock(ctx);
 for(let k=0;k<12&&chip.owner==='lin';k++)await step(ctx,.05);
 assert(chip.owner==='zhou'&&view.chipGroups[i-1].uuid===uuid,'完整交接失败：'+C.message+' '+JSON.stringify(C.lastBlock));
 assert(clock(ctx)-handoffStart>=.35-1e-6,'交接时间不足');
 assert(!C.request('lin',pass,{to:'zhou'}).ok,'旧持有人被错误允许二次交接');
 assert(C.game.getState().chipsIn===0&&!C.game.keyInserted&&!C.game.out.lin&&!C.game.out.zhou,'异常计分或人物状态');
 data.contacts={pickupTarget,handTarget,palmErrors,visible,solid,handoffDuration:clock(ctx)-handoffStart};data.clockAudit={observedManualSeconds:ctx.manualExpected,actualGameSeconds:clock(ctx)-ctx.clockOrigin,maxError:ctx.maxClockError};
 data.final=summary(ctx,i);data.stepCpuMs={scope:'manual tick + geometry/probes only; not FPS or browser draw time',count:ctx.timings.length,max:Math.max(...ctx.timings),median:ctx.timings.slice().sort((a,b)=>a-b)[Math.floor(ctx.timings.length/2)]};
 data.renderDiagnostics=diag(ctx);return data;
}
async function run(which){
 if(running)return;running=true;document.body.classList.add('running');buttons.forEach(b=>b.disabled=true);save.disabled=true;
 result={scope:'explicit isolated QA checkpoint, production entry/renderer and actual probes; not ordinary progression or full acceptance',started:new Date().toISOString(),requested:which,passed:false,results:[]};
 try{const {w,api}=await ready();for(const i of which==='all'?[1,2,3]:[Number(which)]){const data=await runChip(w,api,i);result.results.push(data);say('第 '+i+' 芯通过独立 QA',{chip:i,owner:data.final.owner,score:data.final.chips,uuid:data.final.uuid,contacts:data.contacts});}
 result.passed=true;say('独立 QA 完成（不是全游戏验收）',result.results.map(r=>({chip:r.i,owner:r.final.owner,score:r.final.chips,uuid:r.final.uuid,contacts:r.contacts,blocked:r.blocked})));
 }catch(e){result.error=String(e.message||e);say('独立 QA 失败／停止：'+result.error,{completed:result.results.length});console.error(e);}
 finally{result.finished=new Date().toISOString();window.QA_CHIP_SAFETY_RESULT=clone(result);running=false;document.body.classList.remove('running');buttons.forEach(b=>b.disabled=false);save.disabled=false;}
}
buttons.forEach(b=>b.onclick=()=>run(b.dataset.run));
save.onclick=()=>{if(!result)return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));a.download='ep01-chip-safety-qa.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
ready().then(()=>{buttons.forEach(b=>b.disabled=false);say('实际场景已就绪；请选择独立人工检查点。');const q=new URLSearchParams(location.search).get('run');if(['1','2','3','all'].includes(q))run(q);}).catch(e=>say('无法启动：'+e.message));
})();
