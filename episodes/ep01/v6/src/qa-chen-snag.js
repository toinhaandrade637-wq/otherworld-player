/* Opt-in noindex native stage diagnostic; no ordinary game success. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),iframe=$('stage'),run=$('run'),stop=$('stop'),save=$('save'),status=$('status'),details=$('details');
 const one=(p,k,v)=>p.getAll(k).length===1&&p.get(k)===v,p=new URLSearchParams(location.search);
 const exterior=one(p,'physicalSnagDiagnostic','1')&&one(p,'snagInsert','exterior');
 const observationBudgetMs=window.EP01SnagObservedContinuity?.observationBudgetMs?.(p)??5000;
 const budgetLabel=$('observation-budget');if(budgetLabel)budgetLabel.textContent='父页面可见绘制回执墙钟等待上限：'+observationBudgetMs/1000+'秒。仅等待真实的两个可见 RAF；源时间、实体、可见性及不计分审核条件不变，不重试。'+(exterior?' 独立固定低位外部近景：机关内部接触受实体遮挡，末端仅部分尾线可见；不是完整接触可视验收。':'');
 let cancelled=false,evidence=null,running=false,parentEpoch=0,parentIncident=null,activeAPI=null,lastObserved=null,lastSimulationReceipt=null,previousRAF=null,initialParentEpoch=0,baseline=null;
 document.addEventListener('visibilitychange',()=>{parentEpoch++;if(running&&(document.hidden||document.visibilityState!=='visible')&&!parentIncident)parentIncident={reason:'parent-hidden',at:performance.now()};});
 function report(text,data){status.textContent=text;if(data!==undefined)details.textContent=JSON.stringify(data,null,2);}
 function api(){return iframe.contentWindow?.EP01;}
 function gateState(){
  const current=api(),same=!!current&&current===activeAPI,child=same?current.snagDiagnosticQA.observedState():null;
  return {parentVisible:!document.hidden&&document.visibilityState==='visible',parentEpoch,parentIncident:parentIncident||(cancelled?{reason:'observer-stopped'}:null),childVisible:child?.visible===true,childIncident:child?.incident||null,contextOK:child?.contextOK===true,contextEpoch:child?.contextEpoch,childVisibilityEpoch:child?.visibilityEpoch,currentSource:same&&child?.bootReady===true,sourceId:child?.sourceId,sourceStamp:child?.sourceStamp,drawSerial:child?.drawSerial,latestSimulation:child?.latestSimulation||null};
 }
 function sameState(a,b){return JSON.stringify(a)===JSON.stringify(b);}
 function semantic(d){return{hook:d.hook,chips:d.chips,key:d.key};}
 function requireCurrentBeforeStep(){const s=gateState();const invalid=window.EP01SnagObservedContinuity.validate(s,lastObserved.expected);if(invalid)throw Object.assign(new Error(invalid),{code:invalid,state:s});}
 async function observeDraw(d,kind){
  lastSimulationReceipt={kind,draw:d};
  assert(d?.contextOK&&d.visibleCanvas&&d.serial===(lastObserved?.draw.serial||0)+1,'实际绘制确认不连续');
  assert(sameState(semantic(d),baseline),'不应改变钥匙、挂钩或芯片状态');
  const expected={parentEpoch:initialParentEpoch,childVisibilityEpoch:d.childVisibilityEpoch,contextEpoch:d.contextEpoch,sourceId:d.sourceId,sourceStamp:d.sourceStamp,drawSerial:d.serial};
  const ack=await window.EP01SnagObservedContinuity.twoVisibleFrames({requestFrame:requestAnimationFrame.bind(window),cancelFrame:cancelAnimationFrame.bind(window),readState:gateState,expected,previousTimestamp:previousRAF,timeoutMs:observationBudgetMs});
  previousRAF=ack.second;lastObserved={kind,draw:d,observedParentRAF:ack,expected};return lastObserved;
 }
 function failureReceipt(e){
  let state=null;try{state=gateState();}catch(_){}
  const sim=state?.latestSimulation||e?.state?.latestSimulation||null;
  return{reason:e?.code||String(e),error:String(e),lastSimulation:sim,lastSimulationReceipt,lastObserved,gate:state||e?.state||null,unchanged:{hook:sim&&baseline?sameState(sim.hook,baseline.hook):null,chips:sim&&baseline?sameState(sim.chips,baseline.chips):null,key:sim&&baseline?sameState(sim.key,baseline.key):null}};
 }

 function assert(x,msg){if(!x)throw Error(msg);}
 if(!one(p,'physicalSnagDiagnostic','1')){report('仅明确选择 physicalSnagDiagnostic=1 才开放独立诊断。');return;}
 const pairStamp=one(p,'snagPairBins','stamp');
 iframe.src='index.html?v=ep01-r63-20261231&qa=1&physicalSnagDiagnostic=1&snagDiagnosticDraw=observed'+(pairStamp?'&snagPairBins=stamp':'')+(exterior?'&snagInsert=exterior':'');
 const wait=setInterval(()=>{try{const x=api(),boot=iframe.contentWindow?.EP01Boot;if(boot?.firstDrawFailed){clearInterval(wait);report('实际三维首帧失败，未执行诊断。',boot.firstDrawFailure);return;}if(x?.ready&&boot?.firstFrameRendered&&x.snagDiagnosticQA){clearInterval(wait);run.disabled=false;report('实际三维首帧已完成；可启动明确的独立检查点。');}}catch(e){clearInterval(wait);report('独立场景不可访问。',String(e));}},250);
 stop.onclick=()=>{cancelled=true;if(!parentIncident)parentIncident={reason:'observer-stopped',at:performance.now()};stop.disabled=true;report('已请求停止；不会继续推进源证据帧。');};
 save.onclick=()=>{if(!evidence)return;const blob=new Blob([JSON.stringify(evidence,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ep01-chen-snag-diagnostic-evidence.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 run.onclick=async()=>{
  if(running)return;running=true;run.disabled=true;stop.disabled=false;save.disabled=true;cancelled=false;parentIncident=null;activeAPI=api();initialParentEpoch=parentEpoch;lastObserved=null;lastSimulationReceipt=null;previousRAF=null;baseline=null;
  evidence={scope:'Independent source checkpoint assumes already observed reflection; actual short controller route and supported Chen lace diagnostic with visible WebGL draws and two strictly increasing visible parent RAF opportunities per receipt. No normal completion, key/hook/score, pre-station lace acquisition or post-release gravity claim.',...(exterior?{reviewView:'fixed-low-exterior only; interior keeper contact is occluded, not complete visual acceptance'}:{}),observationBudgetMs,...(pairStamp?{snagPairBins:'stamp'}:{}),checkpoint:null,setupDraws:[],approach:[],frames:[],result:'incomplete'};
  try{
   assert(!document.hidden&&document.visibilityState==='visible','父页面不可见');const q=activeAPI?.snagDiagnosticQA;assert(q&&typeof window.EP01SnagObservedContinuity?.observationBudgetMs==='function','缺少独立实际绘制与连续性接口');evidence.checkpoint=q.checkpoint();baseline=semantic(evidence.checkpoint);
   evidence.setupDraws.push(await observeDraw(q.draw(),'checkpoint'));
   requireCurrentBeforeStep();q.approach();evidence.setupDraws.push(await observeDraw(q.draw(),'approach-command'));
   for(let i=0;i<200;i++){requireCurrentBeforeStep();const r=q.stepAndDraw(),a=r.state.players.chen,receipt=await observeDraw(r.draw,'approach');evidence.approach.push({position:a.p,queued:a.queued,moving:a.moving,routeOutcome:a.routeOutcome,receipt});report('实际近距步行 · '+(i+1)+' 次连续观察确认',{position:a.p,queued:a.queued});if(a.queued===0&&!a.moving)break;}
   requireCurrentBeforeStep();const s=activeAPI.firstLive.state();assert(s.players.chen.queued===0&&!s.players.chen.moving&&s.players.chen.routeOutcome.status==='arrived','实际近距路线未完成');q.start();evidence.setupDraws.push(await observeDraw(q.draw(),'snag-command'));
   for(let i=0;i<61;i++){requireCurrentBeforeStep();const r=q.stepAndDraw(),d=r.draw,k=d.proof;lastSimulationReceipt={kind:'diagnostic',draw:d};assert(d.verified===i+1&&k?.index===i&&k.identity==='chen-left-lace'&&k.frameCurrent&&d.actualVisibleMesh&&d.actualMeshInFrustum,'源实体证据帧或可见网格视锥不连续');assert(exterior?d.reviewView==='fixed-low-exterior; internal keeper partly occluded':d.reviewView===undefined,'独立外部近景回执不匹配');assert(k.actualHardPairs===0&&k.selfPairs===0&&k.groundPenetration===0,'实体碰撞或地面穿透');const receipt=await observeDraw(d,'diagnostic');evidence.frames.push(receipt);report('原鞋带实体诊断 · '+(i+1)+'/61 次连续可见观察确认',{pocketSections:k.pocketSections,contactGapMm:k.contactGapMm,sourceLengthMm:k.fullLengthMm,actualMeshLengthMm:k.actualMeshLengthMm,drawMs:d.drawMs,observedParentRAF:receipt.observedParentRAF});}
   requireCurrentBeforeStep();const end=activeAPI.firstLive.state();assert(end.third.physicalSnagDiagnostic.status==='diagnostic-complete'&&!end.third.hook.caught&&!end.third.hook.released&&end.third.hook.open===0,'诊断状态或旧机关状态错误');assert(sameState(end.rule.chips,baseline.chips),'诊断不得计分');evidence.result=exterior?'exterior-review-rendered':'diagnostic-only-rendered';report((exterior?'固定低位外部近景：机关内部受实体遮挡，不是完整接触可视验收。 ':'')+'61/61 源实体证据、实际绘制与两个父页面可见 RAF 机会确认完成；未挂钩、未解扣、未计分。',{initialCuts:evidence.frames[0].draw.proof.pocketSections,finalCuts:evidence.frames.at(-1).draw.proof.pocketSections,hook:end.third.hook,chips:end.rule.chips,key:baseline.key});
  }catch(e){evidence.result='incomplete';evidence.failure=failureReceipt(e);report('诊断未通过或未完成，已停止推进且不重试。',evidence.failure);}
  finally{running=false;stop.disabled=true;save.disabled=false;}
 };
})();
