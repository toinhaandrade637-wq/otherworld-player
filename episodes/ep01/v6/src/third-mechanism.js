/* A15.06/07 — third disc, physical constrained mechanism.
 * Browser probes check rendered optics, knot/peg and sole clearance. No
 * director event, gift score, animal skill, nor simulated score shortcut.
 */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./story.js'):root.EP01Story,typeof module==='object'&&module.exports?require('./space.js'):root.EP01Space,typeof module==='object'&&module.exports?require('./shoe-return-flow.js'):root.EP01ShoeReturnFlow);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ThirdLive=api;
})(globalThis,function(D,S,ReturnFit){
 'use strict';
 const A=D.anchors,F=D.floorHeight,PAW=[1.216,1.690],BARB=[1.50,1.64],LOOP_START=D.ringAt(0).p,LOOP_SEAT=[BARB[0],F(BARB)+.010,BARB[1]],HOOK=[A.hook[0]-.012,.010,A.hook[1]-.0045];
 const CUP_FOOT=[.808,1.394],ZONE={aye:[.922,1.554],zhou:[.958,1.554],cheng:CUP_FOOT,ji:[1.484,1.635],chen:[.922,1.626],lin:[.958,1.626]};
 const PULL={aye:[1.020,F([1.02,1.59])+.004,1.590],chen:[1.045,F([1.045,1.625])+.004,1.625]},SPOOL_FOOT=[.94,1.59];
 const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),xz=p=>[p[0],p[2]],mix=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u),clamp=u=>Math.max(0,Math.min(1,u));
 function qmix(a,b,u){if(!a||!b)return b||a;let q=b.slice(),dot=a.reduce((n,v,i)=>n+v*q[i],0);if(dot<0){q=q.map(v=>-v);dot=-dot;}let x=1-u,y=u;if(dot<.9995){let ang=Math.acos(Math.max(-1,Math.min(1,dot))),sn=Math.sin(ang);x=Math.sin((1-u)*ang)/sn;y=Math.sin(u*ang)/sn;}let out=a.map((v,i)=>x*v+y*q[i]),len=Math.hypot(...out)||1;return out.map(v=>v/len);}
 const actions=[['cupSight','程希：从杯壁倒影辨认第三芯'],['loopAbility','纪衡：伸手穿环，套稳木刺'],['loanShoe','程希：解右鞋并取下长带鞋'],['tossShoe','程希：向相邻阿野抛鞋'],['catchShoe','阿野：从实物落点拾取鞋'],['loanPad','纪衡：把自己的左鞋交给程希垫脚'],['shineShoe','阿野：转实际鞋眼反光'],['testSnag','陈默：检查鞋带真实挂钩'],['wristPull','阿野：试拉陈默手腕'],['freeWrist','阿野：先松开手腕'],['laceUnlock','阿野：用鞋上长带打开释放扣'],['thirdHold','陈默：固定第三芯牵引带'],['thirdPull','阿野：实际合拉一次（共三次）'],['returnShoe','阿野：归还长带鞋给程希'],['wearShoe','程希：重新穿回自己的鞋'],['returnPad','纪衡：拾回垫脚鞋'],['takeThird','拾取轴上第三芯'],['passThird','第三芯双掌交接'],['depositThird','持第三芯压入第三槽']];
 const moves=[['thirdZone','沿真实通道走向第三芯区域'],['thirdCup','程希走向杯壁观察点'],['thirdRing','纪衡走近椅脚布环'],['thirdShoeMeet','走近程希／阿野借鞋位置'],['thirdShoePick','走近掉落鞋'],['thirdPad','走近纪衡留下的垫脚鞋'],['thirdPadStep','程希重新站到真实垫脚鞋上'],['thirdLight','阿野走到鞋眼反光位'],['thirdHook','走向避险仓外鞋带钩'],['thirdPullPoint','走向实际第三芯牵引端'],['thirdChip','走近第三芯'],['thirdSlot','第三槽边']];
 const roles={cupSight:'cheng',loopAbility:'ji',loanShoe:'cheng',tossShoe:'cheng',catchShoe:'aye',loanPad:'ji',shineShoe:'aye',testSnag:'chen',wristPull:'aye',freeWrist:'aye',laceUnlock:'aye',thirdHold:'chen',thirdPull:'aye',returnShoe:'aye',wearShoe:'cheng',returnPad:'ji'};
 class ThirdMechanism{
  constructor(ctrl){this.c=ctrl;this.reset()}
  reset(mode='local'){
   this.returnFlow=null;this.returnDt=0;
   this.s={active:mode==='third',stage:'waiting',state:'hidden',owner:null,p:A.chip3.slice(),world:null,chipY:F(A.chip3),optics:null,seen:false,
    loop:{p:LOOP_START.slice(),moving:false,fall:false,seated:false,pathIndex:0,path:null},shoe:{detached:false,holder:null,world:null,flight:null,caught:false,returned:false,jiPad:false,padWorld:null},light:null,lightEver:false,lightAt:null,
    hook:{caught:false,released:false,tugged:false,wristFree:false,open:0},paw:0,pawAudit:null,catReady:mode==='third',pulses:0,pulseProgress:0,drive:null,held:{},path:null};
  }
  physicalSnagEnabled(){return this.c.mode==='third'&&this.c.probes.physicalSnagEnabled?.()===true||!!this.s?.physicalSnagDiagnostic}
  physicalSnagStation(){return[A.hook[0]-.02802,A.hook[1]-.003]}
  physicalSnagWalkBlock(id){
   const h=this.s.physicalSnagDiagnostic;
   if(id!=='chen'||!h||!this.physicalSnagEnabled())return null;
   if(h.status==='running')this.physicalSnagStop('walk-interrupted');
   return '实体鞋带诊断姿势保持，需重置独立诊断后再移动；未挂钩、未计分';
  }
  physicalSnagStop(reason){
   const h=this.s.physicalSnagDiagnostic;if(!h||h.status!=='running')return;
   h.status='interrupted';h.reason=reason;h.awaiting=false;this.c.actors.chen.moving=false;
   this.c.probes.physicalSnagCancel?.(h.token,reason);
   this.c.log('physical-snag-diagnostic-interrupted',{reason,index:h.index,verified:h.verified});
  }
  physicalSnagStart(id){
   const c=this.c,s=this.s,a=c.actors[id],goal=this.physicalSnagStation();
   if(!s.lightEver||s.hook.caught||s.hook.released||s.physicalSnagDiagnostic||d(a.p,goal)>1e-7||Math.abs(Math.atan2(Math.sin(a.yaw-Math.PI/6),Math.cos(a.yaw-Math.PI/6)))>1e-5||c.handBusy(id))return c.reject('实体诊断需要正确合法站位、朝向、空手及已确认反光',id,'testSnag');
   const start=c.probes.physicalSnagBegin?.(id,a.p.slice(),a.yaw,c.charges[id]);
   if(!start||typeof start.token!=='string'||start.identity!=='chen-left-lace'||start.frames!==61)return c.reject('缺少当帧原鞋带实体诊断源，不使用旧包围盒',id,'testSnag');
   s.physicalSnagDiagnostic={status:'running',token:start.token,identity:start.identity,frames:start.frames,index:0,verified:0,awaiting:false,progress:0,meshUuid:null,lastVerified:null,reason:null};
   return c.ok('开始原鞋带实体步行动作诊断；只记录实物接触，未挂钩、未计分','physical-snag-diagnostic-start',{id});
  }
  physicalSnagTick(){
   const c=this.c,s=this.s,h=s.physicalSnagDiagnostic,a=c.actors.chen;
   if(h?.status!=='running'||!this.physicalSnagEnabled())return;
   if(!c.can('chen')||!s.lightEver||c.game.phase!=='running'||a.path.length||c.handBusy('chen')){this.physicalSnagStop('actor-or-rule-interrupted');return;}
   if(h.awaiting)return; // advance only after the observed native render proof
   const p=c.probes.physicalSnagPlan?.(h.token,h.index);
   if(!p||p.index!==h.index||!Array.isArray(p.center)||p.center.length!==2||!p.center.every(Number.isFinite)||!Number.isFinite(p.yaw)||d(p.center,a.p)>.001||!c.available('chen',p.center,false,true,a.p)||!c.clearSegment('chen',a.p,p.center,false)){this.physicalSnagStop('actual-route-blocked');return;}
   const delta=d(p.center,a.p);a.p=p.center.slice();a.yaw=p.yaw;a.moving=delta>1e-9;a.walkDistance=(a.walkDistance||0)+delta;a.lastSafe=a.p.slice();h.awaiting=true;h.requested={index:h.index,p:a.p.slice(),yaw:a.yaw};
  }
  physicalSnagAfter(){
   const c=this.c,s=this.s,h=s.physicalSnagDiagnostic,a=c.actors.chen;
   if(h?.status!=='running'||!this.physicalSnagEnabled())return;
   if(!c.can('chen')||c.game.phase!=='running'||!s.lightEver){this.physicalSnagStop('actor-or-rule-interrupted');return;}
   if(!h.awaiting)return;
   const p=c.probes.physicalSnagAfterRender?.(h.token,h.index,a.p.slice(),a.yaw);
   const current=p?.frameCurrent===true&&p.token===h.token&&p.index===h.index&&p.identity===h.identity&&Array.isArray(p.nativePosition)&&d(p.nativePosition,a.p)<1e-7&&Math.abs(Math.atan2(Math.sin(p.nativeYaw-a.yaw),Math.cos(p.nativeYaw-a.yaw)))<1e-5;
   const proper=current&&p.actualHardPairs===0&&p.selfPairs===0&&p.groundPenetration===0&&p.bodySupport===true&&Number.isFinite(p.fullLengthMm)&&Math.abs(p.fullLengthMm-43.4946988172606)<1e-7&&Number.isFinite(p.actualMeshLengthMm)&&Math.abs(p.actualMeshLengthMm-p.fullLengthMm)<.001&&Number.isFinite(p.materialStepMm)&&p.materialStepMm<=.5&&typeof p.actualMeshUuid==='string'&&(!h.meshUuid||h.meshUuid===p.actualMeshUuid)&&Number.isFinite(p.progress)&&p.progress>=h.progress-1e-8&&p.progress<=1+1e-8&&Number.isFinite(p.contactGapMm)&&p.contactGapMm<=.008;
   const first=h.index!==0||p?.pocketSections===0&&p.groundSupportVertices>0&&p.contactNormal?.[1]>.5&&Math.abs(p.progress)<1e-8;
   const final=h.index!==h.frames-1||p?.pocketSections>=8&&p.contactNormal?.[0]>.8&&p.progress>1-1e-8;
   if(!proper||!first||!final){this.physicalSnagStop('actual-render-proof-missing-or-invalid');return;}
   h.meshUuid=p.actualMeshUuid;h.verified++;h.progress=p.progress;h.lastVerified={index:h.index,p:a.p.slice(),yaw:a.yaw,sections:p.pocketSections,contactGapMm:p.contactGapMm};h.awaiting=false;
   if(h.verified===h.frames){h.status='diagnostic-complete';a.moving=false;c.ok('原鞋带实体步行动作诊断完成；未授予挂钩状态或积分','physical-snag-diagnostic-complete',{id:'chen',frames:h.verified});}
   else h.index++;
  }
  eligible(){return this.c.mode==='third'||this.c.mode==='full'||this.c.game.getState().chips[0]&&this.c.game.getState().chips[1]}
  activate(){this.s.active=true}
  pos(){const s=this.s;if(s.state==='onAxle')return this.c.chipPosition();if(s.state==='held')return s.world?xz(s.world):this.c.actors[s.owner].p.slice();return s.p.slice()}
  bodyEye(id){const p=this.c.actors[id].p;return[p[0],F(p)+.027,p[1]]}
  release(id){const s=this.s;if(id==='chen'&&s.physicalSnagDiagnostic?.status==='running'&&this.physicalSnagEnabled())this.physicalSnagStop('release-interrupted');if(this.c.skill?.id===id&&this.c.skill.kind==='loop')this.c.skill=null;if(id==='ji'&&this.returnFlow?.state?.owner){this.returnFlow.release(this.c.probes.returnFitDrop?.());this.syncReturnFit();}delete s.held[id];if(s.drive&&(s.drive.id===id||s.drive.to===id)){if(this.c.hands[s.drive.id]?.action===s.drive.action)delete this.c.hands[s.drive.id];if(s.drive.to&&this.c.hands[s.drive.to]?.action===s.drive.action)delete this.c.hands[s.drive.to];s.drive=null;this.c.log('third-pause',{id,stage:s.stage})}}
  blockedWalk(id){return id==='chen'&&this.s.hook.caught&&!this.s.hook.released}
  footFor(id,where){
   const s=this.s,c=this.c;
   if(where==='thirdZone')return ZONE[id].slice();
   if(where==='thirdCup')return CUP_FOOT.slice();
   if(where==='thirdRing')return ZONE.ji.slice();
   if(where==='thirdLight')return[.99,1.49];
   if(where==='thirdHook'&&id==='chen'&&this.physicalSnagEnabled())return this.physicalSnagStation();
   if(where==='thirdHook')return id==='chen'?[A.hook[0]-.032,A.hook[1]-.0018]:s.hook.wristFree?[A.hook[0]+.001,A.hook[1]-.0161]:[A.hook[0]-.032,A.hook[1]-.030];
   if(where==='thirdSlot')return[A.slot[2][0],A.slot[2][1]+.013];
   if(where==='thirdPullPoint'){let t=PULL[id]||PULL.aye;return[t[0]-.015,t[2]];}
   return null;
  }
  closestPath(id,goal,allowLong){
   const c=this.c,a=c.actors[id].p;
   if(d(a,goal)<1.20){let direct=c.localPath(id,a,goal);if(direct?.length)return direct;}
   if(!allowLong)return null;
   // Join the already surveyed green/cat/desk links. The nearest reachable
   // segment is chosen from the actor's actual location, no coordinate jump.
   let routes=[];
   const off=D.offsets[id];
   const add=p=>p.map((v,i)=>v+off[i]);
   if(goal[0]>2){routes=[D.catDesk.map(add),D.routeToDesk.map(add)];}
   else if(goal[0]>-1&&goal[0]<2){routes=[D.routeToCat.map(add),D.catDesk.slice().reverse().map(add)];}
   else routes=[D.routeToCat.slice().reverse().map(add)];
   const choices=[];
   for(let route of routes)for(let i=0;i<route.length;i++){let last=route[route.length-1];if(d(last,goal)<1.1&&d(a,route[i])<1.3)choices.push({route,i,dist:d(a,route[i])})}
   choices.sort((u,v)=>u.dist-v.dist);
   // Check every segment against present teammates, not just the route's
   // first and last short leg. If a planned intermediate waypoint is
   // occupied, choose a nearby clear bypass; the exact goal is preserved.
   function stitch(points){
    let from=a.slice(),out=[];
    for(let i=0;i<points.length;i++){
     let target=points[i],final=i===points.length-1,options=[target];
     if(!final)for(let r of [.035,.055,.075])for(let j=0;j<8;j++){let ph=j*Math.PI/4;options.push([target[0]+r*Math.cos(ph),target[1]+r*Math.sin(ph)])}
     let leg=null,chosen=null;
     for(let p of options){if(!c.available(id,p))continue;let l=c.localPath(id,from,p);
      if(!l&&d(from,p)>.65){
       let last=from,trial=[],n=Math.ceil(d(from,p)/.6),ok=true;
       for(let k=1;k<=n;k++){let sub=mix(from,p,k/n),r=c.localPath(id,last,sub);if(!r?.length){ok=false;break}trial.push(...r);last=sub;}
       if(ok)l=trial;
      }
      if(l?.length){leg=l;chosen=p;break}
     }
     if(!leg)return null;out.push(...leg);from=chosen;
    }return out;
   }
   for(let q of choices){let path=stitch([...q.route.slice(q.i),goal]);if(path?.length)return path}
   return c.routePath?.(id,goal)||null;
  }
  sendPath(id,path,where){
   const c=this.c;if(!path?.length)return c.reject('route-blocked',id,where);
   if(c.spool.holder===id&&where==='thirdZone'){if((c.spool.gripU||0)<1)return c.reject('busy',id,where);c.actors[id].path=path;c.actors[id].allowDanger=false;c.routeStart?.(id,path);return c.ok('实际握环携轴沿第三芯合法通道行进','third-transport',{id,path})}
   return c.walk(id,path);
  }
  moveTo(id,where){const c=this.c,s=this.s,a=c.actors[id]?.p;if(!a||!c.can(id))return c.reject('not-eligible',id,where);
   const diagBlock=this.physicalSnagWalkBlock(id);if(diagBlock)return c.reject(diagBlock,id,where);
   if(this.blockedWalk(id))return c.reject('陈默鞋带仍实际挂在钩上，先解扣',id,where);
   if(!this.eligible()&&!s.active)return c.reject('需进入全局或第三芯独立试演',id,where);if(where==='thirdZone'||where==='thirdCup')this.activate();
   if(where==='thirdPadStep'){if(id!=='cheng'||!s.shoe.jiPad||s.shoe.padFlight||!s.shoe.padPlan?.plannedFoot)return c.reject('没有可复位的垫脚鞋或人物不符',id,where);let goal=s.shoe.padPlan.plannedFoot,path=this.closestPath(id,goal,true);if(!path?.length)return c.reject('route-blocked',id,where);let r=c.walk(id,path);if(r.ok)s.shoe.padAlign=true;return r;}
   if(where==='thirdShoeMeet'){
    const other=id==='cheng'?'aye':'cheng',b=c.actors[other].p,choices=[];
    // A loaded third disc needs a closer actual bilateral handoff than
    // the earlier loose shoe toss. Keep 25.9mm actor separation.
    const reach=id==='cheng'&&s.shoe.holder==='aye'&&['onAxle','held','slotted'].includes(s.state)?.028:.032;
    for(let i=0;i<16;i++){let ph=i*Math.PI/8;choices.push([b[0]+reach*Math.cos(ph),b[1]+reach*Math.sin(ph)])}
    for(let goal of choices.filter(p=>c.available(id,p)).sort((p,q)=>d(p,a)-d(q,a))){let path=this.closestPath(id,goal,true);if(path?.length)return c.walk(id,path)}
    return c.reject('route-blocked',id,where);
   }
   if(where==='thirdChip'){let path=c.pickupPath(id,3);return path?.length?c.walk(id,path):c.reject('route-blocked',id,where);}
   if(where==='thirdShoePick'&&id==='aye'&&s.shoe.caught&&!s.shoe.flight){return c.ok('鞋已在本人实际脚背，保持站位，直接伸左掌拾鞋','shoe-foot-ready',{id});}
   if(where==='thirdPad'&&s.shoe.padReturn&&!['ground','bodyRest','bodySlide','freeFall'].includes(s.shoe.padReturn.phase))return c.reject('鞋仍在实际穿回/落地过程中',id,where);
   if(where==='thirdShoePick'||where==='thirdPad'){
    const target=where==='thirdShoePick'?(s.shoe.world?xz(s.shoe.world):null):where==='thirdPad'?(s.shoe.padWorld?xz(s.shoe.padWorld):null):this.pos();if(!target)return c.reject('没有可拾取的实物',id,where);
    let choices=[],yawFit=where==='thirdPad'&&id==='ji'&&c.probes.returnFitEnabled?.()?c.probes.returnFitApproach?.(s.shoe.padOrientation):null;if(Number.isFinite(yawFit))choices.push([target[0]-.017*Math.sin(yawFit),target[1]-.017*Math.cos(yawFit)]);for(let r of where==='thirdPad'&&id==='ji'&&c.probes.returnFitEnabled?.()?[.017]:[.012,.014,.017])for(let i=0;i<16;i++){let ph=i*Math.PI/8;choices.push([target[0]+r*Math.cos(ph),target[1]+r*Math.sin(ph)])}
    for(let goal of choices.filter(p=>c.available(id,p)).sort((p,q)=>{const align=v=>Number.isFinite(yawFit)?Math.abs(Math.atan2(Math.sin(Math.atan2(target[0]-v[0],target[1]-v[1])-yawFit),Math.cos(Math.atan2(target[0]-v[0],target[1]-v[1])-yawFit))):0;return align(p)-align(q)||d(p,a)-d(q,a);})){let path=this.closestPath(id,goal,false);if(path?.length)return c.walk(id,path)}
    return c.reject('route-blocked',id,where);
   }
   let goal=this.footFor(id,where);if(goal)c.actors[id].routeIntent=goal.slice();if(!goal)return c.reject('unknown-action',id,where);
   let path;
   if(where==='thirdHook'&&id==='chen'){
    if(this.physicalSnagEnabled()){const staging=[goal[0]-.005,goal[1]-.005*Math.sqrt(3)],pre=this.closestPath(id,staging,true),post=c.localPath(id,staging,goal);path=pre?.length&&post?.length?[...pre,...post]:null;return this.sendPath(id,path,where);}
    // Approach westward (trailing lace points back east). If a measured
    // shoe/keeper miss remains, a second approach corrects the lane from
    // the real rendered lace; no automatic snag or enlarged trigger.
    let lane=goal[1],audit=d(a,A.hook)<.06?c.probes.laceAlign?.(id):null;
    if(audit&&audit.gap>.00032){lane=a[1]+Math.max(-.012,Math.min(.012,audit.delta[1]));goal=[Math.min(A.hook[0]-.030,a[0]+Math.max(-.006,Math.min(.006,audit.delta[0]))),lane];}
    const turn=[A.hook[0]-.028,lane],pre=this.closestPath(id,turn,true),post=c.localPath(id,turn,goal);path=pre?.length&&post?.length?[...pre,...post]:null;
   }else path=this.closestPath(id,goal,true);
   return this.sendPath(id,path,where);
  }
  target(id,action){
   const c=this.c,s=this.s;
   if(action==='loanShoe')return c.probes.shoeEye?.('cheng','R',false)||[c.actors.cheng.p[0]+.004,F(c.actors.cheng.p)+.005,c.actors.cheng.p[1]+.004];
   if(action==='loanPad')return c.probes.shoeEye?.('ji','L',false)||[c.actors.ji.p[0]-.004,F(c.actors.ji.p)+.005,c.actors.ji.p[1]+.004];
   if(action==='returnPad')return s.shoe.padWorld;
   if(action==='catchShoe')return s.shoe.world;
   if(action==='wristPull')return c.probes.hand?.('chen','R')||[c.actors.chen.p[0],F(c.actors.chen.p)+.016,c.actors.chen.p[1]];
   if(action==='laceUnlock')return HOOK.slice();
   if(action==='thirdHold'||action==='thirdPull')return PULL[id];
   if(action==='takeThird'){let p=this.pos();return[p[0],(s.state==='dropped'&&s.safety?.plan?s.safety.plan.to[1]:F(p))+(s.state==='onAxle'?c.support(p):0)+.0025,p[1]]}
   if(action==='depositThird')return[A.slot[2][0],F(A.slot[2])+.0018,A.slot[2][1]];
   if(action==='wearShoe')return c.probes.shoeEye?.('cheng','R',false)||[c.actors.cheng.p[0],F(c.actors.cheng.p)+.005,c.actors.cheng.p[1]];
   return null;
  }
  request(id,action,opts={}){
   const c=this.c,s=this.s;
   if(!this.eligible())return c.reject('需进入全局或第三芯独立试演',id,action);
   if(!c.can(id))return c.reject('not-eligible',id,action);
   if(roles[action]&&roles[action]!==id)return c.reject('wrong-role',id,action);
   if(c.actors[id].path.length||c.actors[id].moving)return c.reject('moving',id,action);
   if(c.pending||c.transfer||c.depositing||c.spool.holder===id)return c.reject('busy',id,action);
   // Once the third chip is loaded, the shoe sequence is restoration-only.
   // Keep actual dropped-shoe recovery available, but never reopen a finished
   // loan, toss or reflection cycle or let a carried chip block shoe recovery.
   if(s.state==='slotted')return c.reject('第三芯已归槽，实体机关及借用道具流程已完成',id,action);
   const haulingFinished=['onAxle','held','dropped','returning'].includes(s.state);
   if(haulingFinished&&['loanShoe','loanPad','tossShoe','shineShoe'].includes(action))return c.reject('第三芯已装轴，只能归还或拾回借用鞋，不可重新借鞋、抛鞋或照光',id,action);
   if(action==='takeThird'&&(s.shoe.detached||s.shoe.jiPad))return c.reject('先恢复程希右鞋与纪衡左鞋，再领取第三芯',id,action);

   if(action==='cupSight'){
    if(s.state!=='hidden'||s.seen)return c.reject('第三芯观察已完成',id,action);if(c.skill)return c.reject('ability-busy',id,action);
    if(d(c.actors[id].p,A.cups)>.18)return c.reject('程希要先沿杯壁走到实际可见观察位',id,action);
    this.activate();if(!s.catReady)return c.reject('猫仍在实际回程，等待第三芯压住',id,action);s.pawAudit=c.probes.thirdPaw?.(this.pos(),s.paw,PAW)||null;s.pawAuditCurrent=!!s.pawAudit;s.pawAuditScope='actual current linked/nearby disc';if(!s.pawAudit?.contact)return c.reject('猫爪真实蒙皮三角尚未接触第三芯盘面，等待压稳',id,action);
    const optical=c.probes.cupReflection?.(id,this.bodyEye(id),A.chip3,s);
    if(!optical||!optical.hit||!optical.edge||d(this.bodyEye(id),optical.edge)>.5+1e-9||d(this.bodyEye(id),optical.hit)>.5)return c.reject('杯壁真实反光不可见、受挡或超过0.50m',id,action);
    c.skill={id,kind:'cup',target:optical.hit.slice(),edge:optical.edge.slice(),eye:this.bodyEye(id),until:c.game.elapsed+10};s.seen=true;s.optics=optical;s.stage='seen';
    return c.ok('杯壁倒影露出猫爪下的第三芯边缘','cup-sight',{id,optical});
   }
   if(action==='loopAbility'){
    if(!s.seen||s.loop.seated)return c.reject('先真正看到杯影，布环尚未挂稳',id,action);
    if(c.skill||c.handBusy(id)||s.loop.fall||s.loop.moving)return c.reject('busy',id,action);
    const target=D.ringGrip(s.loop.p);
    if(!c.near(id,target,.020)||d(c.actors[id].p,ZONE.ji)>.005)return c.reject('先走到椅脚旁，手要够到布环',id,action);
    c.hands[id]={kind:'floorPress',target,action,hand:'R'};
    c.pending={id,action,target,hand:'R'};return{ok:true,pending:true};
   }
   if(action==='tossShoe'){
    if(s.shoe.holder!==id||!s.loop.seated||!s.shoe.jiPad||s.shoe.padFlight||d(c.actors.aye.p,c.actors.cheng.p)>.065)return c.reject('纪衡已交左鞋垫脚，阿野须邻近，程希实际持长带鞋',id,action);
    if(c.probes.padSupport){s.shoe.padProof=c.probes.padSupport(false)||null;s.shoe.padProofCurrent=!!s.shoe.padProof;s.shoe.padProofScope='current actual rendered pad and sole';if(!s.shoe.padProof?.supported)return c.reject('程希实际右脚未踩稳纪衡左鞋，请先回到垫脚位',id,action);s.shoe.padUsed=true;}
    let from=c.probes.hand?.(id,'R')||s.shoe.world;if(!from)return c.reject('no-palm',id,action);
    let a=c.actors.aye.p,fallback=[a[0]+.010,F(a)+.0016,a[1]+.008],plan=c.probes.footLandingPlan?.('aye');
    if(!c.available('aye',xz(fallback)))fallback=[a[0]-.009,F(a)+.0016,a[1]+.009];
    const ground=!plan&&c.probes.groundShoePlan?.('aye',fallback,null);if(!plan&&c.probes.groundShoePlan&&!ground)return c.reject('脚背和附近地面均无物理落点，先让开',id,action);const to=plan?.to||ground?.to||fallback;
    const orientation=plan?.orientation||ground?.orientation||null,orientationFrom=plan?.fromOrientation||ground?.fromOrientation||orientation;s.shoe.flight={from:from.slice(),to,u:0,plan:plan||null,duration:.125,gravity:9.81,orientationFrom,orientationTo:orientation};s.shoe.orientation=orientationFrom;s.shoe.unsettled=false;s.shoe.holder=null;s.shoe.world=from.slice();s.shoe.caught=false;s.shoe.footProof=null;
    return c.ok('鞋按实际抛物线飞向脚背；以最后渲染鞋底和脚背接触验收，未接住则落地','shoe-toss',{from,to,side:plan?.side||null});
   }
   if(action==='shineShoe'){
    if(s.shoe.holder!==id||!s.shoe.jiPad||s.shoe.padFlight||!s.loop.seated||!s.catReady)return c.reject('实际持鞋、布环挂稳、猫在爪下位置后才可反光',id,action);
    if(d(c.actors[id].p,A.cat)>.2)return c.reject('到鞋眼反光位再试',id,action);
    const optical=c.probes.shoeLight?.(id,s);
    if(!optical||!optical.hit||!optical.normal||optical.cosine<.998)return c.reject('实际鞋眼不能照到桌／椅脚受光面',id,action);
    if(c.probes.shoeLightActual){s.lightCandidate=optical;s.light=null;s.lightAt=c.actors[id].p.slice();return c.ok('先转动实际鞋眼，待渲染金属光路确认','shoe-light-pending',{id});}s.light=optical;s.lightEver=true;s.lightAt=c.actors[id].p.slice();s.stage=s.hook.released?'paw-lifting':'half-paw';
    return c.ok('鞋眼金属反射实体受光面；猫自行察觉光点，异能未操控活物','shoe-light',{optical});
   }
   if(this.physicalSnagEnabled()&&['wristPull','freeWrist','laceUnlock','thirdHold','thirdPull','takeThird','passThird','depositThird'].includes(action))return c.reject('实体鞋带诊断模式不推进机关或积分',id,action);
   if(action==='testSnag'){
    if(this.physicalSnagEnabled())return this.physicalSnagStart(id);
    if(!s.lightEver||s.hook.released||d(c.actors[id].p,A.hook)>.045||!c.probes.laceCatch?.(id,s))return c.reject('陈默需实际鞋带碰到挡板外浅钩，不是离线出局',id,action);
    s.hook.caught=true;s.stage='snagged';return c.ok('鞋带实际挂住浅钩，腕环仍绿','lace-snag',{id});
   }
   if(action==='wristPull'){
    if(!s.hook.caught||s.hook.released||s.hook.tugged)return c.reject('陈默未被钩住或已试拉',id,action);
    if(c.hands[id]||!c.can('chen')||c.actors.chen.moving||c.actors.chen.path.length||c.handBusy('chen'))return c.reject('陈默须在场、停稳且右手未被占用后才能试拉',id,action);
    let a=c.actors.aye.p,b=c.actors.chen.p;if(d(a,b)>.044)return c.reject('too-far',id,action);
    let m=mix(a,b,.5),target=[m[0],Math.max(F(a),F(b))+.017,m[1]];
    c.hands.aye={kind:'reach',target,action,hand:'R'};c.hands.chen={kind:'reach',target,action,hand:'R'};c.pending={id,action,target,to:'chen',hand:'R',toHand:'R'};return{ok:true,pending:true};
   }
   if(action==='freeWrist'){
    if(!s.hook.tugged||!s.hook.caught)return c.reject('需先试拉并发现张力锁住',id,action);c.release(id);if(c.hands.chen?.action==='wristPull')delete c.hands.chen;s.hook.wristFree=true;return c.ok('先松开陈默手腕，长带才能解扣','wrist-free',{id});
   }
   if(action==='returnShoe'){
    if(c.hands[id]||!c.can('cheng')||c.actors.cheng.moving||c.actors.cheng.path.length||c.handBusy('cheng'))return c.reject('程希手已占用，不能同时接鞋',id,action);
    if(s.shoe.holder!==id||s.state!=='onAxle'&&s.state!=='held'&&s.state!=='slotted'||d(c.actors.aye.p,c.actors.cheng.p)>.044)return c.reject('第三芯装轴后，靠近程希归还长带鞋',id,action);
    let a=c.actors.aye.p,b=c.actors.cheng.p,m=mix(a,b,.5),target=[m[0],Math.max(F(a),F(b))+.017,m[1]];
    c.hands.aye={kind:'reach',target,action,hand:'L'};c.hands.cheng={kind:'reach',target,action,hand:'R'};c.pending={id,action,target,to:'cheng',hand:'L',toHand:'R'};return{ok:true,pending:true};
   }
   if(action==='loanShoe'&&(!s.loop.seated||s.shoe.detached))return c.reject('布环先靠木刺挂稳，鞋不能重复借出',id,action);
   if(action==='loanPad'&&(!s.shoe.detached||s.shoe.jiPad||!c.can('cheng')||c.actors.cheng.moving||c.actors.cheng.path.length||d(c.actors.ji.p,c.actors.cheng.p)>.044))return c.reject('程希脱鞋后纪衡须相邻交自己的左鞋',id,action);
   if(action==='returnPad'&&c.probes.returnFitEnabled?.()&&c.handBusy(id))return c.reject('手已持其它实物或机关，请先释放',id,action);
   if(action==='returnPad'&&s.shoe.padReturn&&!['ground','bodyRest','bodySlide'].includes(s.shoe.padReturn.phase))return c.reject('左鞋仍在实际拾取/穿回或落地中',id,action);
   if(action==='returnPad'&&(!s.shoe.jiPad||!s.shoe.returned))return c.reject('程希穿回右鞋后才可取回垫脚鞋',id,action);
   if(action==='catchShoe'&&(s.shoe.flight||s.shoe.verifyLanding||s.shoe.unsettled||s.shoe.holder||!s.shoe.detached||!s.shoe.world))return c.reject('鞋仍在飞行/已有持有者',id,action);
   if(action==='wristPull'&&(!s.hook.caught||s.hook.released||s.hook.tugged))return c.reject('陈默未被钩住或已试拉',id,action);
   if(action==='laceUnlock'&&(!s.hook.caught||!s.hook.wristFree||s.shoe.holder!==id||s.drive))return c.reject('先松开手腕并持程希长带鞋到实际释放扣',id,action);
   if(action==='thirdHold'&&(!s.hook.released||!s.loop.seated||!s.light||s.pulses>=3))return c.reject('布环、解扣及鞋光齐后才能固定带端',id,action);
   if(action==='thirdPull'){
    if(!this.validateLight())return c.reject('当前实际鞋眼光路未成立，重新转鞋',id,action);
    s.pawAudit=c.probes.thirdPaw?.(this.pos(),s.paw,PAW)||null;s.pawAuditCurrent=!!s.pawAudit;s.pawAuditScope='actual current linked/nearby disc';
    if(s.pulses>=3||!s.loop.seated||!s.hook.released||!s.light||s.paw<.55||!s.pawAudit?.clear||!this.holds('chen','thirdHold')||d(c.spool.p,A.cat)>.14||c.spool.holder||s.drive||c.spool.binding&&c.spool.binding!=='cat'||c.spool.cargo!==null)return c.reject('先挂环、解扣、重新照光，确认实际猫爪抬起且陈默握带、轴在位',id,action);
   }
   if(action==='takeThird'&&(c.spool.holder||!(s.state==='onAxle'&&c.spool.cargo===3&&d(c.spool.p,A.green)<.22||s.state==='dropped')))return c.reject('not-at-green',id,action);
   if(action==='depositThird'&&(s.shoe.detached||s.shoe.jiPad||!s.shoe.returned))return c.reject('先归还原右鞋及纪衡垫脚鞋',id,action);
   if(action==='depositThird'&&(s.state!=='held'||s.owner!==id))return c.reject('not-held',id,action);
   if(action==='passThird'){
    let to=opts.to;if(s.state!=='held'||s.owner!==id||to===id||!c.can(to)||c.spool.holder===to||c.hands[to]||c.first.owner===to||c.second.owner===to||s.shoe.holder===to)return c.reject('wrong-handoff',id,action);let a=c.actors[id].p,b=c.actors[to].p;if(d(a,b)>.044||c.actors[to].path.length)return c.reject('wrong-handoff',id,action);
    let p=mix(a,b,.5),target=[p[0],Math.max(F(a),F(b))+.017,p[1]];c.hands[id]={kind:'reach',target,action};c.hands[to]={kind:'reach',target,action};c.pending={id,action,target,to};return{ok:true,pending:true};
   }
   if(action==='wearShoe'&&(s.shoe.holder!=='cheng'||!s.shoe.detached))return c.reject('先真正把鞋交还程希',id,action);
   let target=this.target(id,action);if(!target||!c.near(id,target))return c.reject('too-far',id,action);
   // Long lace actuates the latch from a hand-held eyelet, not a remote score.
   let hand=['catchShoe','laceUnlock'].includes(action)||action==='returnPad'&&c.probes.returnFitEnabled?.()?'L':'R';
   c.hands[id]={kind:target[1]-F(c.actors[id].p)>.012?'kneelPress':'floorPress',target:target.slice(),action,hand};
   c.pending={id,action,target:target.slice(),hand};return{ok:true,pending:true};
  }
  holds(id,action){const c=this.c,h=c.hands[id];return this.s.held[id]===action&&h?.action===action&&c.can(id)&&c.probe(id,h.target,h.hand||'R')}
  after(id,action,target,to){const c=this.c,s=this.s,shoe=s.shoe;
   if(this.physicalSnagEnabled()&&['wristPull','freeWrist','laceUnlock','thirdHold','thirdPull','takeThird','passThird','depositThird'].includes(action)){delete c.hands[id];if(to)delete c.hands[to];return c.reject('实体诊断不推进机关或积分',id,action); }
   if(action==='loopAbility'){
    // The legacy command id is kept for saved rehearsals. This is a
    // physical grip, never telekinesis, and uses no personal charge.
    c.skill={id,kind:'loop',target:target.slice(),until:c.game.elapsed+10};
    s.loop.path=[[s.loop.p[0],F(BARB)+.021,s.loop.p[2]],[BARB[0],F(BARB)+.021,BARB[1]],LOOP_SEAT.slice()];
    s.loop.pathIndex=0;s.loop.moving=true;s.loop.fall=false;s.stage='loop-moving';
    return c.ok('右手穿进布环，抬过木刺后套下。松手则落回支撑面。','loop-grip',{id});
   }
   if(action==='loanShoe'){shoe.detached=true;shoe.holder=id;shoe.world=target.slice();delete c.hands[id];return c.ok('实际鞋眼接触后脱右鞋，长带与同一实物随手','loan-shoe',{id})}
   if(action==='catchShoe'){shoe.holder=id;shoe.world=target.slice();shoe.caught=false;delete c.hands[id];return c.ok('手掌在实际鞋落点接取鞋，未计分','shoe-pick',{id})}
   if(action==='loanPad'){let plan=c.probes.padLandingPlan?.();if(c.probes.padLandingPlan&&!plan){delete c.hands[id];return c.reject('纪衡左鞋与程希真实裸足之间没有安全落点，先调整站位',id,action)}shoe.jiPad=true;let foot=c.probes.shoeEye?.('cheng','R',false)||[c.actors.cheng.p[0],F(c.actors.cheng.p)+.0015,c.actors.cheng.p[1]];let goal=plan?.to||[foot[0],F([foot[0],foot[2]])+.003,foot[2]];shoe.padWorld=target.slice();shoe.padPlan=plan||null;shoe.padProof=null;shoe.padProofCurrent=false;shoe.padUsed=false;shoe.padAlign=false;shoe.padOrientation=plan?.fromOrientation||null;shoe.padFlight={from:target.slice(),to:goal,u:0,duration:.125,gravity:9.81,orientationFrom:plan?.fromOrientation||null,orientationTo:plan?.orientation||null};delete c.hands[id];return c.ok('纪衡取下实际左鞋，待鞋落稳及程希裸足真实接触','loan-pad',{id})}
   if(action==='returnPad'&&c.probes.returnFitEnabled?.()){
    const plan=c.probes.returnFitPlan?.();if(!plan||!ReturnFit){delete c.hands[id];return c.reject('实际左掌或垫脚鞋尚未站稳，不可提起',id,action)}
    s.shoe.padRecoveryStance=null;this.returnFlow=new ReturnFit.ReturnFlow();if(!this.returnFlow.start({world:plan.from,orientation:plan.orientation,proof:plan.proof,frame:plan.frame})){delete c.hands[id];return c.reject('实际拾鞋接触未确认',id,action)}
    this.returnFlow.state.plan=plan;this.returnFlow.state.phaseFrom=plan.from.slice();this.returnFlow.state.phaseOrientation=plan.orientation.slice();this.syncReturnFit();
    return c.ok('左掌已接触实物，抬鞋、贴合本人左足、真实落地后才完成', 'pad-return-start',{id});
   }
   if(action==='returnPad'){shoe.jiPad=false;shoe.padWorld=null;shoe.padPlan=null;shoe.padProof=null;shoe.padProofCurrent=false;shoe.padAlign=false;shoe.padFlight=null;shoe.padOrientation=null;shoe.verifyPadLanding=false;delete c.hands[id];return c.ok('纪衡捡回自己的左鞋','return-pad',{id})}
   if(action==='wristPull'){s.hook.tugged=true;s.hook.wristFree=false;return c.ok('手确实碰住手腕，但鞋带张紧，拉人失败','wrist-tight',{id})}
   if(action==='laceUnlock'){s.drive={id,action};s.stage='unlocking';return c.ok('鞋的实际长带绕到释放扣，保持接触拨动','lace-unlock',{id})}
   if(action==='thirdHold'){s.held[id]=action;return c.ok('陈默实际掌按牵引带','third-hold',{id})}
   if(action==='thirdPull'){if(!this.validateLight()){delete c.hands[id];return c.reject('当前实际鞋眼光路未成立，重新转鞋',id,action);}if(!c.bind('cat'))return c.reject('wrong-axle',id,action);s.drive={id,action};s.state='hauling';s.stage='hauling';
    if(!s.path){s.path=[A.chip3.slice(),[1.11,1.643],[1.02,1.612],c.chipPosition()];s.length=s.path.slice(1).reduce((n,p,i)=>n+d(p,s.path[i]),0);s.travel=0}
    return c.ok('两人真实接触，进行第'+(s.pulses+1)+'次牵引','third-pull-start',{id,pulse:s.pulses+1})}
   if(action==='returnShoe'){s.drive={id,action,to,target:target.slice(),time:.35};return c.ok('两掌实际同位接触，归还鞋','return-shoe-contact',{id,to})}
   if(action==='wearShoe'){shoe.detached=false;shoe.holder=null;shoe.world=null;shoe.returned=true;delete c.hands[id];return c.ok('程希自己穿回右鞋系好，原鞋模型复位','wear-shoe',{id})}
   if(action==='takeThird'){if(s.state==='onAxle'&&!c.leaveCargo(3))return c.reject('wrong-axle',id,action);s.state='held';s.owner=id;if(s.safety)s.safety=null;s.world=target.slice();delete c.hands[id];return c.ok('第三芯实际拾取，尚未计分','chip-pick',{chip:3,id})}
   if(action==='passThird'){c.transfer={from:id,to,target:target.slice(),remaining:.35,chip:3};return c.ok('第三芯双方实际接触交接','handoff-contact',{chip:3,id,to})}
   if(action==='depositThird'){let slot=this.target(id,action);if(s.owner!==id||!s.world||d(s.world,slot)>.002||!c.probe(id,slot))return c.reject('slot-contact',id,action);c.depositing={id,target:slot,remaining:.30,chip:3};return c.ok('第三芯对准实体槽，保持实触才计分','socket-contact',{chip:3,id})}
  }
  skillValid(sk){
   const c=this.c,s=this.s;if(sk.kind==='cup')return c.can(sk.id)&&d(this.bodyEye(sk.id),sk.edge)<=.5&&d(this.bodyEye(sk.id),sk.eye)<.003&&c.los(sk.id,sk.target,'cupSight');
   if(sk.kind==='loop')return c.can(sk.id)&&c.hands[sk.id]?.action==='loopAbility'&&c.probe(sk.id,D.ringGrip(s.loop.p));
   return false;
  }
  validateLight(){
   const c=this.c,s=this.s;if(!s.light)return false;
   // Only the real installed production probe may refresh a visible ray.
   // Older isolated rule fixtures intentionally inject no actual optical probe.
   if(!c.probes.shoeLightActual)return true;
   const trace=c.probes.shoeLightActual('aye',s,s.light);
   if(trace?.actualAfterRotation&&trace.cosine>=.998){s.light=trace;s.lightChecked=c.game.elapsed;return true;}
   s.light=null;s.lightAt=null;c.message='当前真实鞋眼光路失去；需重新转鞋反光';return false;
  }
  advancePull(drive,t){
   const c=this.c,s=this.s,{id,action}=drive,h=c.hands[id];
   if(!c.can(id)||h?.action!==action||!c.probe(id,h.target,h.hand||'R')||!this.holds('chen','thirdHold')||!s.light||!s.pawAudit?.clear||!s.loop.seated){s.drive=null;if(h?.action===action)delete c.hands[id];c.message='牵引中断：须真实双手、挂环、光点与爪净空';return;}
   let limit=s.length*(s.pulses+1)/3,old=s.travel;s.travel=Math.min(limit,s.travel+.038*t);s.p=this.pathAt(s,s.travel);c.spool.spin+=(s.travel-old)/.003;s.pulseProgress=(s.travel-s.pulses*s.length/3)/(s.length/3);
   if(s.travel>=limit-1e-8){s.pulses++;s.pulseProgress=0;s.drive=null;delete c.hands[id];c.log('third-pull-complete',{pulse:s.pulses,p:s.p.slice()});if(s.pulses===3){if(!c.loadCargo(3))throw Error('duplicate cargo');s.stage='loaded';c.ok('真实第三芯已被连续三次牵引到轴旁平布袋，尚未计入','third-loaded')}else c.ok('第'+s.pulses+'次真实牵引完成；林序数下一次','third-pulse',{pulse:s.pulses})}
  }
  livePawRelevant(){const c=this.c,s=this.s;return s.catReady&&(['hidden','hauling'].includes(s.state)||s.drive?.action==='thirdPull'||c.spool.binding==='cat'||Object.keys(s.held).length>0||d(this.pos(),PAW)<.08);}
  syncReturnFit(){let f=this.returnFlow,s=this.s.shoe;if(!f)return;s.padReturn=f.state;s.padWorld=f.state.world?.slice()||s.padWorld;s.padOrientation=f.state.orientation?.slice()||s.padOrientation;}
  returnFitAfter(){
   let f=this.returnFlow,c=this.c,s=this.s.shoe,dt=this.returnDt;this.returnDt=0;if(!f)return;
   let st=f.state;if(['freeFall','bodyRest','bodySlide'].includes(st.phase)){let p=c.probes.returnFitMeasure?.();if(!p||p.phase!==st.phase||p.frame<=st.frame||p.blocked||p.footCrossings||p.bodyCrossings)return;st.frame=p.frame;st.world=p.eye.slice();st.orientation=p.orientation.slice();st.velocity=p.velocity||0;
    if(p.grounded){st.phase='landing';st.landingSupport='floor';}
    else if(p.bodySupported){st.phase='bodyRest';st.supportMesh=p.supportMesh;st.supportProof=p.supportProof;st.velocity=0;}else if(p.bodyContact){if(st.phase!=='bodySlide')c.message='左鞋接触实际腿部并未稳住，请让开支撑人物，鞋将继续按重力落地';st.phase='bodySlide';st.supportMesh=p.supportMesh;st.supportProof=p.supportProof;st.slideSpeed=p.slideSpeed||0;st.velocity=0;}
    else st.phase='freeFall';this.syncReturnFit();return;}
   if(st.phase==='landing'){let p=c.probes.returnFitLanded?.();if(p&&f.land(p.frame,p)){if(st.recoverFoot&&d(c.actors.ji.p,st.plan.foot)<.006){st.phase='recover';st.u=0;this.syncReturnFit();}else{this.syncReturnFit();s.padReturn=null;this.returnFlow=null;c.ok('左鞋实际重力落稳，尚未穿回','pad-return-landed');}}return;}
   if(st.phase==='recover'){
     let p=c.probes.returnFitMeasure?.();if(!p||p.phase!=='recover'||p.frame<=st.frame||p.u!==st.u||!p.supportStable||p.footCrossings!==0||p.bodyCrossings!==0||!Number.isFinite(p.floorGap)||p.floorGap<-.00025)return;
     st.frame=p.frame;if(st.u>=1&&p.stanceGrounded&&p.reached){s.padRecoveryStance={plan:st.plan,world:st.world.slice()};s.padReturn=null;this.returnFlow=null;c.ok('左鞋已实际落稳，纪衡真实退足到旁边地面','pad-return-landed');}else st.u=Math.min(1,st.u+dt/1.25);return;
   }
   if(st.phase==='unsettled'){let plan=c.probes.returnFitDrop?.();if(plan){st.owner='ji';f.release(plan);this.syncReturnFit();}return;}
   if(!st.owner||!dt)return;
   let proof=c.probes.returnFitMeasure?.();if(!proof||proof.phase!==st.phase||proof.u!==st.u)return;
   f.advance(proof.frame,proof,dt);this.syncReturnFit();
   if(st.phase==='interrupted'){f.release(c.probes.returnFitDrop?.());this.syncReturnFit();delete c.hands.ji;return;}
   if(st.worn){s.jiPad=false;s.padFitted=true;s.padRecoveryStance=null;s.padWorld=null;s.padPlan=null;s.padProof=null;s.padProofCurrent=false;s.padReturn=null;s.padOrientation=null;this.returnFlow=null;delete c.hands.ji;c.ok('真实左鞋套好且本人鞋底落地，归鞋完成','return-pad',{id:'ji'});}
   else if(st.world)c.hands.ji={kind:'floorPress',action:'returnPad',target:st.world.slice(),hand:'L'};
  }
  afterRender(){
   const c=this.c,s=this.s;if(!s.active)return;this.physicalSnagAfter();this.returnFitAfter();
   if(s.state==='held'&&s.owner){let h=c.probes.hand?.(s.owner,'R');if(h)s.world=h.slice()}
   if(s.shoe.holder&&!s.shoe.flight){let h=c.probes.hand?.(s.shoe.holder,s.shoe.holder==='aye'?'L':'R');if(h)s.shoe.world=h.slice()}
   const shoe=s.shoe;
   if(c.probes.padCurrent&&shoe.jiPad&&!shoe.padFlight){let current=c.probes.padCurrent();if(current){shoe.padProof=current;shoe.padProofCurrent=true;shoe.padProofScope='current actual rendered pad and sole';}else{shoe.padProofCurrent=false;shoe.padProofScope='last observed pad support; not a current contact claim';}}
   if(shoe.verifyPadLanding){shoe.verifyPadLanding=false;shoe.padProof=c.probes.padCurrent?.()||c.probes.padSupport?.(false)||null;shoe.padProofCurrent=!!shoe.padProof;shoe.padProofScope=shoe.padProofCurrent?'current actual rendered pad and sole':'not verified';if(c.probes.padSupport&&!shoe.padProof?.supported){c.message='垫脚鞋尚未真实承重，请程希走回垫脚处';c.log('pad-support-miss',{proof:shoe.padProof});}else{c.log('pad-seat',{p:shoe.padWorld,proof:shoe.padProof});}}
   if(shoe.unsettled&&!shoe.flight){let ground=c.probes.groundShoePlan?.('aye',shoe.world,shoe.orientation,shoe.droppedFromHazard?{legalOnly:true}:null);if(ground){shoe.unsettled=false;shoe.flight={from:shoe.world.slice(),to:ground.to.slice(),u:0,plan:null,duration:Math.max(.025,Math.sqrt(2*Math.max(0,shoe.world[1]-ground.to[1])/9.81)),gravity:9.81,fall:true};shoe.orientation=ground.orientation;}}
   if(shoe.verifyLanding){let plan=shoe.verifyLanding.plan,proof=plan&&c.can('aye')&&!c.actors.aye.moving?c.probes.footCatch?.('aye',shoe.world,plan):null;shoe.verifyLanding=null;shoe.footProof=proof||null;shoe.caught=!!proof&&(proof===true||proof.caught===true);
    if(shoe.caught){shoe.footPlan=plan;c.log('shoe-land',{point:shoe.world,foot:true,proof});c.message='实际鞋底在脚背三角面上，脚截鞋成功；保持不动伸左掌拾鞋';}
    else if(plan){let ground=c.probes.groundShoePlan?.('aye',shoe.world,shoe.orientation);if(ground){shoe.flight={from:shoe.world.slice(),to:ground.to.slice(),u:0,plan:null,duration:Math.max(.025,Math.sqrt(2*Math.max(0,shoe.world[1]-ground.to[1])/9.81)),gravity:9.81,fall:true};shoe.orientation=ground.orientation;c.message='未实际截住，鞋沿重力落到附近地面';}else{shoe.unsettled=true;c.message='鞋未实际接触脚背且附近落点受挡，先让开，不可空中拾取';}}
    else{let ground=c.probes.groundShoeContact?.(shoe.world);shoe.groundProof=ground||null;if(c.probes.groundShoeContact&&!ground?.grounded){shoe.unsettled=true;c.message='鞋底尚未真实接地，禁止拾取';}else{shoe.droppedFromHazard=false;c.log('shoe-land',{point:shoe.world,foot:false,ground});c.message='鞋实际落地，走近拾取';}}
   }
   if(shoe.caught&&!shoe.holder&&!shoe.flight&&c.pending?.action!=='catchShoe'){let proof=c.can('aye')&&!c.actors.aye.moving?c.probes.footCatch?.('aye',shoe.world,shoe.footPlan):null;if(!proof||proof!==true&&!proof.caught){shoe.caught=false;let ground=c.probes.groundShoePlan?.('aye',shoe.world,shoe.orientation);if(ground){shoe.flight={from:shoe.world.slice(),to:ground.to.slice(),u:0,plan:null,duration:Math.max(.025,Math.sqrt(2*Math.max(0,shoe.world[1]-ground.to[1])/9.81)),gravity:9.81,fall:true};shoe.orientation=ground.orientation;}else shoe.unsettled=true;c.log('shoe-foot-lost',{point:shoe.world});c.message='脚背支撑失去，鞋落地后再拾取';}}

   if(this.livePawRelevant()){
    if(s.drive?.action==='thirdPull'||!s.pawAudit||s.pawAuditCurrent===false||c.game.elapsed-(s.pawChecked||0)>.15){s.pawChecked=c.game.elapsed;s.pawAudit=c.probes.thirdPaw?.(this.pos(),s.paw,PAW)||null;s.pawAuditCurrent=!!s.pawAudit;s.pawAuditScope='actual current linked/nearby disc';}
   }else if(s.pawAudit){s.pawAuditCurrent=false;s.pawAuditScope='last actual linked disc; not a current contact claim';}
   if(s.lightCandidate){const p=s.lightCandidate;s.lightCandidate=null;const actual=c.probes.shoeLightActual?.('aye',s,p);if(actual?.actualAfterRotation&&actual.cosine>=.998){s.light=actual;s.lightEver=true;s.lightChecked=c.game.elapsed;s.stage=s.hook.released?'paw-lifting':'half-paw';c.ok('鞋眼实际金属面反射到木件，猫自行察觉光点','shoe-light',{optical:actual});}else{s.light=null;c.message='真实鞋眼转动后光路仍不成立，继续调整';}}
   if(s.light&&c.probes.shoeLightActual)this.validateLight();else if(s.light&&c.game.elapsed-(s.lightChecked||0)>.25){s.lightChecked=c.game.elapsed;let trace=c.probes.shoeLight?.('aye',s);if(trace&&trace.cosine>=.998)s.light=trace;else{s.light=null;c.message='鞋眼光路被挡，猫自行落爪；重新找实际光点';}}

   if(s.loop.verifySeat){
    s.loop.verifySeat=false;
    if(c.probes.loopSeated?.(s.loop.p,LOOP_SEAT)){s.loop.seated=true;s.stage='loop-seated';c.ok('布环已套稳木刺，手可离开','loop-seated');}
    else{s.stage='loop-loose';s.loop.seated=false;s.loop.fall=true;c.message='未套稳，待布环落下后重新握住';}
   }
   if(s.loop.seated&&!c.probes.loopSeated?.(s.loop.p,LOOP_SEAT)){s.loop.seated=false;s.loop.fall=true;s.stage='loop-loose';}
   if(!this.physicalSnagEnabled()&&c.probes.shoeLightActual&&s.drive?.action==='thirdPull'&&s.drive.opticalDt>0){const drive=s.drive,t=drive.opticalDt;drive.opticalDt=0;this.advancePull(drive,t);}
  }
  pathAt(s,x){for(let i=1;i<s.path.length;i++){let a=s.path[i-1],b=s.path[i],l=d(a,b);if(x<=l)return mix(a,b,x/(l||1));x-=l}return s.path.at(-1).slice()}
  tick(t){
   const c=this.c,s=this.s;if(!s.active||c.game.phase!=='running')return;this.physicalSnagTick();
   const catBusy=!!(c.reflect||c.catLeaving||c.catRoute.length);
   if(catBusy){s.catReady=false;s.light=null;s.lightCandidate=null;s.paw=0;}
   else {
    if(d(c.cat.p,PAW)>.025)s.catReady=false;
    // Actual cat transfer is independent of the already-flying shoe and
    // the physical cloth ring. A different fixture cannot freeze gravity.
    if(!s.catReady&&(d(c.cat.p,PAW)<.025||d(c.cat.p,A.chip3)<.08)){let q=mix(c.cat.p,PAW,Math.min(1,.08*t/(d(c.cat.p,PAW)||1)));c.cat.p=q;if(d(q,PAW)<.0001){s.catReady=true;c.cat.yaw=-Math.PI/2;c.cat.moving=false}}
    if(s.catReady&&!s.light)c.cat.yaw=-Math.PI/2;
   }
   let loop=s.loop;
   if(loop.moving){
    const grip=c.hands.ji,held=grip?.action==='loopAbility'&&c.skill?.kind==='loop'&&c.can('ji')&&c.probe('ji',D.ringGrip(loop.p));
    if(held){
     const target=loop.path[loop.pathIndex],len=d(loop.p,target);
     loop.p=mix(loop.p,target,Math.min(1,.023*t/(len||1)));
     grip.target=D.ringGrip(loop.p);c.skill.target=grip.target.slice();
     if(d(loop.p,target)<.0001)loop.pathIndex++;
    }
    if(!held||loop.pathIndex>=loop.path.length){
     loop.moving=false;loop.fall=d(xz(loop.p),BARB)<.002&&loop.p[1]>=LOOP_SEAT[1]-.001?'seat':true;loop.fallVelocity=0;
     if(grip?.action==='loopAbility')delete c.hands.ji;
     if(c.skill?.kind==='loop')c.skill=null;
     c.log('loop-grip-end',{id:'ji',completed:!!held});
    }
   }
   if(loop.fall){
    let target=loop.fall==='seat'?LOOP_SEAT[1]:LOOP_START[1];
    const v=loop.fallVelocity||0;loop.p[1]=Math.max(target,loop.p[1]+v*t-.5*9.81*t*t);loop.fallVelocity=v-9.81*t;
    if(Math.abs(loop.p[1]-target)<.0001){if(loop.fall==='seat'){loop.verifySeat=true;}else{s.stage='loop-loose';loop.seated=false}loop.fall=false;loop.fallVelocity=0;}
   }
   let shoe=s.shoe;if(shoe.padRecoveryStance&&c.actors.ji.moving)shoe.padRecoveryStance=null;
   if(this.returnFlow){this.returnDt=t;this.returnFlow.state.fallDt=t;if(this.returnFlow.state.phase==='fall'){this.returnFlow.fall(t);this.syncReturnFit();}}
   if(shoe.padAlign){let a=c.actors.cheng,p=shoe.padPlan;if(!c.can('cheng')||!p){shoe.padAlign=false;}else if(!a.path.length&&!a.moving){if(d(a.p,p.plannedFoot)>.002){shoe.padAlign=false;}else{let dy=Math.atan2(Math.sin(p.plannedYaw-a.yaw),Math.cos(p.plannedYaw-a.yaw));if(Math.abs(dy)<=.01){a.yaw=p.plannedYaw;shoe.padAlign=false;c.routeFinish?.('cheng');}else{a.yaw+=Math.max(-2*t,Math.min(2*t,dy));c.routeStatus?.('cheng','waiting','转身对齐实际垫脚鞋');}}}}
   if(shoe.padFlight){let f=shoe.padFlight,T=f.duration||.125;f.u=Math.min(1,f.u+t/T);shoe.padWorld=mix(f.from,f.to,f.u);shoe.padWorld[1]+=.5*(f.gravity||9.81)*T*T*f.u*(1-f.u);if(f.orientationTo)shoe.padOrientation=qmix(f.orientationFrom,f.orientationTo,f.u);if(f.u===1){shoe.padFlight=null;shoe.verifyPadLanding=true;}}
   if(shoe.flight){let f=shoe.flight,T=f.duration||.125;f.u=Math.min(1,f.u+t/T);shoe.world=mix(f.from,f.to,f.u);
    // Metres/seconds with real gravitational acceleration. The flight and
    // slipping fall share the same ballistic curve; no tween arches by fiat.
    if(f.fall)shoe.world[1]=f.from[1]+(f.to[1]-f.from[1])*f.u*f.u;else shoe.world[1]+=.5*(f.gravity||9.81)*T*T*f.u*(1-f.u);if(f.orientationTo)shoe.orientation=qmix(f.orientationFrom,f.orientationTo,f.u);
    if(f.u===1){shoe.flight=null;shoe.verifyLanding={plan:f.plan||null};}}
   // Optical stimulus ceases when the player leaves its measured orientation.
   if(s.light&&(shoe.holder!=='aye'||d(c.actors.aye.p,s.lightAt)>.025)){s.light=null;s.lightAt=null}
   const wanted=s.light?(s.hook.released?.66:.04):0;
   s.paw+=Math.max(-.22*t,Math.min(.35*t,wanted-s.paw));
   let drive=s.drive;if(!drive)return;let {id,action}=drive,h=c.hands[id];
   if(this.physicalSnagEnabled()&&['laceUnlock','thirdPull'].includes(action)){s.drive=null;if(c.hands[id]?.action===action)delete c.hands[id];return;}
   if(!c.can(id)||!h||h.action!==action||!c.probe(id,h.target,h.hand||'R')){s.drive=null;if(c.hands[id]?.action===action)delete c.hands[id];if(drive.to&&c.hands[drive.to]?.action===action)delete c.hands[drive.to];c.message='第三芯实际接触中断，保留实物位置';return}
   if(action==='returnShoe'){if(!c.can(drive.to)||c.hands[drive.to]?.action!=='returnShoe'||c.actors[drive.to].moving||c.actors[drive.to].path.length||!c.probe(drive.to,drive.target)){s.drive=null;if(c.hands[id]?.action===action)delete c.hands[id];if(c.hands[drive.to]?.action===action)delete c.hands[drive.to];return}if((drive.time-=t)<=0){shoe.holder=drive.to;shoe.world=drive.target.slice();s.drive=null;delete c.hands[id];delete c.hands[drive.to];c.ok('两掌实体交回原鞋','return-shoe')}}
   if(action==='laceUnlock'){
    if(!c.probes.hookLace?.(shoe.world,HOOK,s.hook.open)){s.drive=null;delete c.hands[id];c.message='长带没有实际套住释放扣，需重新接触';return}
    s.hook.open=Math.min(1,s.hook.open+t/.65);
    if(s.hook.open===1){s.hook.caught=false;s.hook.released=true;s.drive=null;delete c.hands[id];s.stage='lace-released';c.ok('长带拨开真实扣，陈默鞋带已脱钩','lace-released')}
   }else if(action==='thirdPull'){
    if(c.probes.shoeLightActual){if(!s.light){s.drive=null;delete c.hands[id];return;}drive.opticalDt=t;return;}
    this.advancePull(drive,t);
   }
  }
  data(){const s=this.s,c=this.c,p=this.pos();return{...s,p,chipY:F(p)+(s.state==='onAxle'?c.support(p)+.0008:s.state==='hauling'?.0009:0),barb:LOOP_SEAT.slice(),shoe:{...s.shoe},loop:{...s.loop,p:s.loop.p.slice()},hook:{...s.hook},paw:s.paw}}
  belt(){
   const s=this.s,c=this.c;if(!s.active||(['onAxle','held','slotted','returning'].includes(s.state)||s.state==='dropped'&&c.probes.chipSafetyPlan)||!s.loop.seated)return null;
   let pts=[c.spool.p.slice(),[1.02,1.612],[1.11,1.643],s.p.slice()];
   if(d(c.spool.p,A.cat)>.16)return null;
   return pts.map((p,i)=>[p[0],p[1],F(p)+(i===0?c.support(p)+.0058:.0011)])
  }
 }
 return{ThirdMechanism,actions,moves,roles,PAW,BARB,LOOP_SEAT,ZONE,PULL,HOOK};
});
