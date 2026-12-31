/* EP01 final interaction. Uses the same physical actor controller and rule
 * clock as three-chip play. No premiere/director event can grant a result.
 * All positions are metres, and every operation requires rendered hand
 * contact to the actual prop. */
(function(root){
'use strict';
const D=root.EP01Story,L=root.EP01Layout,A=D.anchors,G=L.GREEN_MAT;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
// Key model's ring is at local (-4,1,0) mm; blade tip at (9.5,1,0).
// Insertion rotates the key on its long axis into the actual vertical lock.
const rims=[[-.004,.001,.004],[-.004,.001,-.004]],keyOrigin=[A.key[0],G.h+.004,A.key[1]],keyPos=[A.key[0]-.004,G.h+.005,A.key[1]+.004],
      lockSeat=[A.lock[0]-.001,G.h+.0125,A.lock[1]],lockPos=[A.lock[0],G.h+.0165,A.lock[1]+.004];
const clamp=(x)=>Math.max(0,Math.min(1,x));
const palmTarget=id=>[D.palms[id][0],G.h+.0026,D.palms[id][1]];
const actions=[['takePhysicalKey','取实体钥匙（须三芯齐）'],['handoffPhysicalKey','把钥匙交给相邻队友'],['insertPhysicalKey','持钥者插入锁芯'],['pressOwnPalm','本人按实自己的掌印']];
const moves=[['finalKey','走近钥匙'],['finalLock','走近锁芯'],['finalPalm','走到本人掌印边'],['finalMeet','接收者走近持钥者（选定双方）']];
class FinalStage{
 constructor(ctrl,probes={}){this.c=ctrl;this.probes=probes;this.reset()}
 reset(){this.op=null;this.keyWorld=null;this.dropped=null;this.drop=null;this.lastHeldPose=null;this.holdInvalid=false;this.meetPlan=null;this.meetFailures=[];this.gripSide=0;this.heldRotation=null;this.gripResidual=null;this.carry=null;this.state='hidden';this.readyAt=null;this.lastResult=null}
 get holder(){return this.c.game.keyTakenBy}
 can(id){return this.c.can(id)&&!this.c.actors[id]?.path.length&&!this.c.actors[id]?.moving}
 reject(reason,id,action){return this.c.reject(reason,id,action)}
 keyPose(){return this.probes.keyPhysics?.capture()||null}
 grip(pose,side=0){return this.probes.keyPhysics?.grip(pose,side)||null}
 supported(pose){if(!this.probes.keyPhysics||!pose)return false;const a=this.probes.keyPhysics.audit(pose);return a.stable&&Number.isFinite(a.gap)&&a.gap>=-.00002&&a.gap<=.00025;}
 gripTarget(){return this.drop?this.grip(this.drop.pose,0):keyPos.slice()}
 lockTarget(){return [lockPos[0],lockPos[1],A.lock[1]+rims[this.gripSide][2]]}
 beginDrop(id,voluntary,reason,pose){
  const physics=this.probes.keyPhysics;pose=pose||this.lastHeldPose;
  if(!physics||!pose||!this.c.game.dropKey(id,voluntary).ok)return false;
  this.drop=physics.begin(pose,reason);physics.applyPose(pose);this.dropped=pose.position.slice();this.keyWorld=null;this.lastHeldPose=null;this.holdInvalid=false;this.gripResidual=null;this.carry=null;this.cancel(reason);
  this.c.ok('同一实体钥匙已释放，真实重力落稳后才可拾取','final-key-drop',{id,reason,uuid:pose.uuid,releasePose:pose});return true;
 }
 release(id){const o=this.op;if(this.holder===id&&this.holdInvalid){this.reject('钥匙与人物实体发生冲突，先走位清开再松手',id,'release');return false;}
  if(o&&(o.id===id||o.to===id)){
   if(this.holder===id&&!this.c.game.keyInserted&&this.c.can(id))return this.beginDrop(id,true,'持钥者主动松手',this.keyPose()||this.lastHeldPose);
   this.cancel('接收者或未持钥者退出，本次实体动作中断');return true;
  }
  if(this.holder===id&&!this.c.game.keyInserted&&this.c.can(id))return this.beginDrop(id,true,'持钥者主动松手',this.keyPose()||this.lastHeldPose);
  return false;
 }
 noteMeetFailure(donor,to){const m=this.meetPlan,p=this.keyPose(),target=p&&this.grip(p,1-this.gripSide);if(m&&target&&m.donor===donor&&m.to===to&&dist(m.target,target)<.004&&dist(m.goal,this.c.actors[to].p)<.002){this.meetFailures.push({...m});if(this.meetFailures.length>24)this.meetFailures.shift();}}
 occupied(id){const c=this.c;return c.spool.holder===id||c.rescueContact?.id===id||!!c.hands[id]||c.first?.state==='held'&&c.first.owner===id||c.second?.state==='held'&&c.second.owner===id||c.third?.state==='held'&&c.third.owner===id||c.third?.shoe?.holder===id}
 cancel(reason){const o=this.op;if(o?.action==='insertPhysicalKey'&&o.approach&&this.holder===o.id){const p=o.approach.safePose||this.keyPose(),h=o.approach.safeHand||this.c.probes.hand?.(o.id,'R'),a=this.c.actors[o.id],g=p&&this.grip(p,this.gripSide);if(p&&h&&g){let dx=g[0]-a.p[0],dz=g[2]-a.p[1],l=Math.hypot(dx,dz)||1,yaw=o.approach.safeYaw??o.approach.yaw;this.heldRotation=p.quaternion.slice();this.lastHeldPose=p;this.probes.keyPhysics.applyPose(p);this.gripResidual=g.map((v,i)=>v-h[i]);this.carry={id:o.id,elapsed:0,duration:0,startRotation:p.quaternion.slice(),start:g.slice(),baseY:D.floorHeight(a.p),actorP:a.p.slice(),yaw,poseYaw:yaw,dx:dx/l,dz:dz/l,kind:'reach',amount:1};}}if(o){delete this.c.hands[o.id];if(o.to)delete this.c.hands[o.to];}this.op=null;this.c.message=reason;this.c.log('final-contact-cancel',{reason});return null}
 moveTo(id,where,receiver){
  if(!this.c.can(id))return this.reject('not-eligible',id,where);
  if(this.op||this.holder===id&&this.carry&&this.carry.elapsed<this.carry.duration-1e-6)return this.reject('先完成真实提钥动作',id,where);
  if(where==='finalMeet'){
   const donor=this.holder,to=id===donor?receiver:id;
   if(!donor||this.c.game.keyInserted||id!==donor&&receiver!==donor||to===donor||!this.can(donor)||!this.c.can(to)||this.occupied(to))return this.reject('请选择持钥者与可操作接收者，持钥者先停稳',id,where);
   if(this.carry&&this.carry.elapsed<this.carry.duration-1e-6)return this.reject('持钥者先完成实际提钥动作',id,where);
   const pose=this.keyPose(),target=pose&&this.grip(pose,1-this.gripSide);if(!target)return this.reject('无实际备用金属环缘',id,where);
   const d=this.c.actors[donor].p,a=this.c.actors[to].p,ang=Math.atan2(target[2]-d[1],target[0]-d[0]),choices=[];
   // Optional receiver routing around the current held key's actual mesh
   // envelope and raised open hatch. Preserve the original person radius
   // at the hatch; the key uses that radius plus the existing 2mm plan margin.
   // Keep the donor still and retain every existing contact gate.
   let keyRects=[];
   if(this.probes.keyMeetBounds){
    const b=this.probes.keyMeetBounds(),r=root.EP01Space?.personRadius;
    if(!b?.min?.every(Number.isFinite)||!b?.max?.every(Number.isFinite)||!Number.isFinite(r))return this.reject('无实际钥匙包络，先停止交接走位',id,where);
    const margin=r+.002;keyRects.push([b.min[0]-margin,b.min[2]-margin,b.max[0]+margin,b.max[2]+margin]);
    const h=b.hatch;if(h?.min?.every(Number.isFinite)&&h?.max?.every(Number.isFinite)){const m=r;keyRects.push([h.min[0]-m,h.min[2]-m,h.max[0]+m,h.max[2]+m]);}else return this.reject('无真实开启舱盖包络',id,where);
   }
   const intersectsRect=(p,q,keyRect)=>{
    let enter=0,exit=1;
    for(let i=0;i<2;i++){const v=q[i]-p[i],lo=keyRect[i],hi=keyRect[i+2];
     if(Math.abs(v)<1e-12){if(p[i]<lo||p[i]>hi)return false;}else{const s=(lo-p[i])/v,t=(hi-p[i])/v;enter=Math.max(enter,Math.min(s,t));exit=Math.min(exit,Math.max(s,t));if(exit<enter)return false;}
    }return exit>=enter;
   };
   const intersectsKey=(p,q)=>keyRects.some(rect=>intersectsRect(p,q,rect));
   const pathOutsideKey=(from,path)=>{let last=from;for(const p of path){if(intersectsKey(last,p))return false;last=p;}return true;};
   const originalPath=p=>dist(a,p)>1.2?this.c.routePath(to,p):this.c.localPath(to,a,p);
   const meetPath=p=>{
    if(!keyRects.length)return originalPath(p);
    if(intersectsKey(a,a)||intersectsKey(p,p))return null;
    const direct=originalPath(p);if(direct?.length&&pathOutsideKey(a,direct))return direct;
    const b=.003,corners=keyRects.flatMap(([x,z,X,Z])=>[[x-b,z-b],[X+b,z-b],[X+b,Z+b],[x-b,Z+b]]).filter(p=>!intersectsKey(p,p)),ways=[];
    for(let i=0;i<corners.length;i++){ways.push([corners[i]]);for(let j=0;j<corners.length;j++)if(i!==j&&!intersectsKey(corners[i],corners[j])){ways.push([corners[i],corners[j]]);for(let k=0;k<corners.length;k++)if(k!==i&&k!==j&&!intersectsKey(corners[j],corners[k]))ways.push([corners[i],corners[j],corners[k]]);}}
    const len=ws=>ws.reduce((n,w,i)=>n+dist(i?ws[i-1]:a,w),0)+dist(ws.at(-1),p);
    ways.sort((x,y)=>len(x)-len(y));
    for(const ws of ways){const targets=[...ws,p];if(intersectsKey(a,targets[0])||targets.some((q,i)=>i&&intersectsKey(targets[i-1],q)))continue;
     let path=[],from=a,ok=true;for(let i=0;i<targets.length;i++){const q=targets[i],part=i===0&&dist(from,q)>1.2?this.c.routePath(to,q):this.c.localPath(to,from,q);if(!part?.length||!pathOutsideKey(from,part)){ok=false;break;}path.push(...part);from=q;}if(ok)return path;
    }return null;
   };
   const same=f=>f.donor===donor&&f.to===to&&f.uuid===pose.uuid&&dist(f.target,target)<.004;
   this.meetFailures=this.meetFailures.filter(same);
   // Receiver approaches the exposed metal rim, not a fixed 33mm circle
   // around the donor's root. Favor the outward radial stance; actual native
   // palm/mesh/visibility gates still determine acceptance after arrival.
   const offsets=[-Math.PI/24,0,Math.PI/24,-Math.PI/12,Math.PI/12,-Math.PI/6,Math.PI/6,-Math.PI/4,Math.PI/4,-Math.PI/3,Math.PI/3,-Math.PI/2,Math.PI/2];
   for(let r of [.010,.012,.014,.016,.018,.020,.022,.024])for(let j=0;j<offsets.length;j++){let ph=ang+offsets[j],p=[target[0]+r*Math.cos(ph),target[2]+r*Math.sin(ph)],sep=dist(p,d),reach=dist([p[0],D.floorHeight(p)+.012,p[1]],target);
    if(sep<.0259||sep>.0439||reach>.034||intersectsKey(p,p)||!this.c.available(to,p)||this.meetFailures.some(f=>dist(f.goal,p)<.0015))continue;
    choices.push({p,score:r*1.6+j*.00035+dist(a,p)*.02});}
   choices.sort((x,y)=>x.score-y.score);
   for(let {p:goal} of choices.slice(0,48)){let path=meetPath(goal);if(path?.length){let r=this.c.walk(to,path);if(!r.ok)return r;this.meetPlan={donor,to,uuid:pose.uuid,target:target.slice(),goal:goal.slice()};this.c.message=D.names[to]+'走近'+D.names[donor]+'手上另一侧金属环缘；持钥者保持不动';this.c.log('final-meet-rim-route',{donor,to,target:target.slice(),goal:goal.slice()});return r;}}
   return this.reject('备用金属环缘附近没有可达真实站位；请先让开队友',id,where);
  }
  let point=where==='finalKey'?this.gripTarget():where==='finalLock'?this.lockTarget():where==='finalPalm'?palmTarget(id):null;if(!point)return this.reject('unknown-action',id,where);
  if(where==='finalKey'&&(!this.c.game.keyReady||this.holder||this.c.game.keyInserted||this.drop&&this.drop.state!=='settled'))return this.reject('钥匙尚未弹出或已被其他人持有',id,where);
  const xz=[point[0],point[2]],a=this.c.actors[id].p;
  const approach=this.drop&&this.probes.keyPhysics?.approach(this.drop.pose,0)||[0,0,1];const prefer=where==='finalPalm'?D.palmFeet[id]:where==='finalLock'?[xz[0],xz[1]+(this.gripSide?-.013:.013)]:[xz[0]+.016*approach[0],xz[1]+.016*approach[2]];
  let choices=[prefer];for(let n=0;n<12;n++){let phi=n*Math.PI/6;choices.push([xz[0]+Math.cos(phi)*.018,xz[1]+Math.sin(phi)*.018]);}
  choices=choices.filter(p=>this.c.available(id,p));
  for(let goal of choices){let path=this.c.localPath(id,a,goal);if(path?.length)return this.c.walk(id,path);}
  return this.reject('route-blocked',id,where);
 }
 request(id,action,to){
  if(!this.c.can(id))return this.reject('not-eligible',id,action);
  if(!this.can(id))return this.reject('moving',id,action);
  if(this.op||this.c.pending||this.c.transfer||this.c.depositing||this.occupied(id))return this.reject('busy',id,action);
  const game=this.c.game;if((action==='handoffPhysicalKey'||action==='insertPhysicalKey')&&this.holder===id&&this.holdInvalid){if(action==='handoffPhysicalKey'&&to)this.noteMeetFailure(id,to);return this.reject('钥匙与人物实体发生冲突，先走位清开',id,action);}if((action==='handoffPhysicalKey'||action==='insertPhysicalKey')&&this.holder===id&&this.carry&&this.carry.elapsed<this.carry.duration-1e-6)return this.reject('先完成真实提钥动作',id,action);let target,t=0.30,other=null,receiverTarget=null,pose=null;
  if(action==='takePhysicalKey'){
   if(!game.keyReady||this.readyAt===null||game.elapsed-this.readyAt<.65||game.keyInserted||this.holder)return this.reject('三枚不同芯片都归槽后才弹出钥匙，且不可重复拾取',id,action);
   if(this.drop&&this.drop.state!=='settled')return this.reject('钥匙仍在空中或实际支撑未稳定，不可拾取',id,action);
   pose=this.keyPose();target=this.gripTarget().slice();if(this.probes.keyPhysics&&(!this.supported(pose)))return this.reject('钥匙实际支撑未稳定',id,action);t=.28;
  }else if(action==='handoffPhysicalKey'){
   if(this.holder!==id||game.keyInserted||to===id||!this.can(to)||this.occupied(to))return this.reject('交接者未持钥或接收者不可操作',id,action);
   let p=this.c.actors[id].p,q=this.c.actors[to].p;
   if(dist(p,q)>.044)return this.reject('wrong-handoff',id,action);
   pose=this.keyPose();if(!pose)return this.reject('无实际持钥网格',id,action);
   target=this.grip(pose,this.gripSide);receiverTarget=this.grip(pose,1-this.gripSide);t=.35;other=to;
  }else if(action==='insertPhysicalKey'){
   if(!game.keyReady||this.holder!==id||game.keyInserted)return this.reject('钥匙未持有或锁芯已插入',id,action);
   target=this.lockTarget();pose=this.keyPose();if(!pose)return this.reject('无实际钥匙网格',id,action);t=.4;
  }else if(action==='pressOwnPalm'){
   if(!game.keyInserted)return this.reject('先插入实体钥匙，提前按掌不补记',id,action);
   if(game.palms[id]!=null)return this.reject('本人掌印已有效，不重复计分',id,action);
   target=palmTarget(id);t=.30;
   if(this.probes.palmBlocked?.(id,target))return this.reject('别人的鞋底挡住本人感应位，先让开',id,action);
  }else return this.reject('unknown-action',id,action);
  if(!this.c.near(id,target)||other&&!this.c.near(other,receiverTarget)){if(other)this.noteMeetFailure(id,other);return this.reject('too-far',id,action);}
  const hold=(who,p)=>{this.c.release(who);this.c.hands[who]={kind:['handoffPhysicalKey','insertPhysicalKey'].includes(action)?'reach':'floorPress',target:p.slice(),action};};
  // The donor already holds the original rendered key; do not drag the
  // donor through a fictitious shared centre. Receiver reaches the opposite
  // material edge while donor remains at the last measured hold.
  if(other)hold(other,receiverTarget);else hold(id,target);
  this.op={id,to:other,action,target,receiverTarget,pose,duration:t,elapsed:0,verified:false};
  if(action==='insertPhysicalKey'){const a=this.c.actors[id],g=this.grip(pose,this.gripSide),fromYaw=this.carry?.yaw??a.yaw,angle=Math.atan2(target[0]-a.p[0],target[2]-a.p[1])-Math.atan2(g[0]-a.p[0],g[2]-a.p[1]),turn=Math.atan2(Math.sin(angle),Math.cos(angle)),turnDuration=Math.max(.20,Math.abs(turn)/3.2);
   this.op.approach={elapsed:0,duration:turnDuration+.9,turnDuration,turn,foot:a.p.slice(),pivotPose:this.probes.keyPhysics.pivotPose(pose,a.p,turn),pose,fromYaw,yaw:fromYaw,safePose:pose,safeHand:this.c.probes.hand?.(id,'R'),safeYaw:fromYaw};this.op.target=g;this.c.hands[id].target=g.slice();}
  this.lastResult=null;
  this.c.message='先让真实手掌接触实体部件';return {ok:true,pending:true};
 }
 /** Before motion advances, invalidated contacts cannot accumulate. */
 beforeTick(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  if(this.drop&&this.probes.keyPhysics){this.probes.keyPhysics.step(this.drop,dt);this.dropped=this.drop.pose.position.slice();}
  if(this.carry&&!this.op){const c=this.carry;c.elapsed=Math.min(c.duration,c.elapsed+Math.min(.075,dt));
   const a=this.c.actors[c.id],goal=a.path[0];if(goal&&c.elapsed>=c.duration){let want=Math.atan2(goal[0]-a.p[0],goal[1]-a.p[1]),turn=Math.atan2(Math.sin(want-c.yaw),Math.cos(want-c.yaw));c.yaw+=clamp(Math.abs(turn)/(3.5*Math.min(.075,dt)||1))*Math.sign(turn)*3.5*Math.min(.075,dt);}}

  let o=this.op;if(o?.approach&&o.approach.elapsed<o.approach.duration){if(!this.c.can(o.id)||!this.c.hands[o.id]||dt>.75)return this.cancel('接触中断，保持最后实体钥匙姿态');const a=o.approach;a.elapsed=Math.min(a.duration,a.elapsed+Math.min(.075,dt));if(a.elapsed<a.turnDuration){const u=a.elapsed/a.turnDuration,w=u*u*(3-2*u),turn=a.turn*w;a.pose=this.probes.keyPhysics.pivotPose(o.pose,a.foot,turn);a.yaw=a.fromYaw+turn;}else{const u=(a.elapsed-a.turnDuration)/.9;a.pose=this.probes.keyPhysics.seatPath(a.pivotPose,lockSeat,u);const foot=this.c.actors[o.id].p,g=this.grip(a.pose,this.gripSide),want=Math.atan2(g[0]-foot[0],g[2]-foot[1]),turn=Math.atan2(Math.sin(want-a.yaw),Math.cos(want-a.yaw));a.yaw+=Math.max(-.10,Math.min(.10,turn));}o.target=this.grip(a.pose,this.gripSide);this.c.hands[o.id].target=o.target.slice();return;}
  if(!o||!o.verified)return;
  if(!this.c.can(o.id)||!o.to&&!this.c.hands[o.id]||!this.c.probe(o.id,o.target)||o.to&&(!this.c.can(o.to)||!this.c.hands[o.to]||!this.c.probe(o.to,o.receiverTarget)))return this.cancel('真实接触丢失，实体动作归零');
  if(dt>.75)return this.cancel('观察中断，必须重新接触');
  if(o.action==='pressOwnPalm'&&this.probes.palmBlocked?.(o.id,o.target))return this.cancel('其他鞋底挡住掌印，未计分');
  if(o.action==='pressOwnPalm'&&this.probes.palmSurface&&this.probes.palmSurface(o.id,o.target)?.ok!==true)return this.cancel('本人掌心与实际感应面接触中断，未计分');
  o.elapsed+=dt;
 }
 afterRender(){
  const game=this.c.game;
  if(this.holder&&!game.keyInserted&&game.out[this.holder]){
   const id=this.holder;this.beginDrop(id,false,'越线：保留最后合法实体钥匙姿态',this.lastHeldPose);
  }
  const o=this.op;
  if(this.holder&&!game.keyInserted&&!game.out[this.holder]){const id=this.holder,h=this.c.probes.hand?.(id,'R');if(h)this.keyWorld=h.slice();
   // Retain only a geometrically valid pose for a later hazard. An ordinary
   // carried collision is reported, never credited, and does not teleport
   // the key or actor. The player can move either participant clear.
   if(!o){const valid=!this.probes.keyBodyClear||this.probes.keyBodyClear([id]);if(valid){const p=this.keyPose();if(p)this.lastHeldPose=p;this.holdInvalid=false;}else{if(!this.holdInvalid){this.c.message='持钥与人物实体发生冲突，保留最后合法记录，先走位清开';this.c.log('final-held-body-block',{id});}this.holdInvalid=true;}}
  }
  if(!o)return null;
  // Current rendered geometry (not only prior frame) drives adjudication.
  const checks={eligible:this.c.can(o.id),palm:this.c.probe(o.id,o.target),ray:this.c.los(o.id,o.target,o.action),
   receiver:!o.to||this.c.can(o.to)&&this.c.probe(o.to,o.receiverTarget)&&this.c.los(o.to,o.receiverTarget,o.action),
   body:!['takePhysicalKey','handoffPhysicalKey','insertPhysicalKey'].includes(o.action)||!this.probes.keyBodyClear||this.probes.keyBodyClear([o.id,...(o.to?[o.to]:[])]),
   free:o.action!=='pressOwnPalm'||!this.probes.palmBlocked?.(o.id,o.target),
   custody:o.action==='takePhysicalKey'&&this.probes.keyPhysics?this.supported(this.keyPose()):o.action==='handoffPhysicalKey'?this.keyPose()?.uuid===o.pose.uuid&&dist(this.keyPose().position,o.pose.position)<.002:true,
   seat:o.action!=='insertPhysicalKey'||o.approach&&o.approach.elapsed<o.approach.duration||!!this.probes.keySeated?.()};
  if(o.action==='pressOwnPalm'&&this.probes.palmSurface)checks.surface=this.probes.palmSurface(o.id,o.target)?.ok===true;
  if(Object.values(checks).some(v=>!v)){if(o.action==='handoffPhysicalKey'&&o.to)this.noteMeetFailure(o.id,o.to);const failed=Object.keys(checks).filter(k=>!checks[k]);this.cancel('未真实接触或被遮挡，不生效（'+failed.join('、')+'）');return this.lastResult={ok:false,reason:'final-contact',checks};}
  if(this.holder&&!game.keyInserted&&!game.out[this.holder]){const p=this.keyPose();if(p)this.lastHeldPose=p;this.holdInvalid=false;}
  if(o.approach){o.approach.safePose=this.keyPose();o.approach.safeHand=this.c.probes.hand?.(o.id,'R');o.approach.safeYaw=o.approach.yaw;}
  if(o.approach&&o.approach.elapsed<o.approach.duration)return {ok:true,approaching:true};
  if(!o.verified){o.verified=true;this.c.message='实体接触确认，继续保持';return this.lastResult={ok:true,pending:true}}
  if(o.elapsed+1e-9<o.duration)return null;
  let r;if(o.action==='takePhysicalKey')r=game.takeKey(o.id);
  if(o.action==='handoffPhysicalKey')r=game.transferKey(o.id,o.to);
  if(o.action==='insertPhysicalKey')r=game.insertKey(o.id);
  if(o.action==='pressOwnPalm')r=game.pressPalm(o.id);
  delete this.c.hands[o.id];if(o.to)delete this.c.hands[o.to];this.op=null;
  if(!r?.ok)return this.lastResult=this.c.reject(r?.reason||'final-rule-failed',o.id,o.action);
  if(o.action==='takePhysicalKey'||o.action==='handoffPhysicalKey'){
   const p=this.keyPose(),next=o.to||o.id,side=o.to?1-this.gripSide:0,h=this.c.probes.hand?.(next,'R');
   this.gripSide=side;this.heldRotation=p?.quaternion.slice()||null;this.lastHeldPose=p;this.holdInvalid=false;
   // Preserve the exact rendered object transform at the ownership change.
   // A measured sub-2mm contact residual remains fixed rather than moving
   // metal to a hand in the same frame. The original physical ring edge
   // (never its empty hole centre) follows that hand subsequently.
   this.gripResidual=p&&h?p.position.map((v,i)=>this.grip(p,side)[i]-h[i]):null;
   this.drop=null;this.dropped=null;this.keyWorld=(o.to?o.receiverTarget:o.target).slice();
   const actor=this.c.actors[next],start=this.keyWorld.slice(),dx=start[0]-actor.p[0],dz=start[2]-actor.p[1],yaw=Math.atan2(dx,dz),l=Math.hypot(dx,dz)||1,baseY=D.floorHeight(actor.p);
   this.carry={id:next,elapsed:0,duration:o.to?0:1.65,startRotation:p?.quaternion.slice(),start: start.slice(),baseY,actorP:actor.p.slice(),yaw,poseYaw:yaw,dx:dx/l,dz:dz/l,kind:o.to?'reach':start[1]-baseY>.012?'kneelPress':'prone',amount:o.to||start[1]-baseY>.012?1:.95};
   if(o.to){this.meetPlan=null;this.meetFailures=[];}
   if(o.to)this.c.ok('双方实际手掌接触不同金属环缘，钥匙已交给'+D.names[o.to],'final-key-handoff',{from:o.id,to:o.to,uuid:p?.uuid});
   else this.c.ok('实体钥匙已拾取；须本人交接、插入锁芯','final-key-take',{id:o.id,uuid:p?.uuid});
  }
  if(o.action==='insertPhysicalKey'){this.carry=null;this.keyWorld=lockSeat.slice();this.c.ok('实体钥匙已插锁芯，六个白边等待本人掌印','final-key-insert',{id:o.id})}
  if(o.action==='pressOwnPalm')this.c.ok(game.phase==='success'?'六名本人掌印全部有效，主钟停，挑战成功':D.names[o.id]+'本人掌印已确认','final-palm',{id:o.id});
  return this.lastResult={ok:true};
 }
 decorate(q){
  const game=this.c.game,held=this.holder,inserted=game.keyInserted;
  if(game.keyReady&&this.readyAt===null)this.readyAt=game.elapsed;
  const reveal=this.readyAt===null?0:clamp((game.elapsed-this.readyAt-.4)/.25),hatch=this.readyAt===null?0:clamp((game.elapsed-this.readyAt)/.40);
  q.key=inserted?'inserted':held||game.keyReady?'ready':'hidden';
  if(held&&!inserted)q.key=held;
  q.palms=D.order.map(id=>game.palms[id]!=null);
  if(held&&!inserted&&!this.c.hands[held]&&q.players[held]){let p=q.players[held],c=this.carry;if(c&&c.id===held){const u=c.duration?clamp(c.elapsed/c.duration):1,w=c.kind==='reach'?0:u*u*(3-2*u),oldX=c.start[0]-c.actorP[0],oldZ=c.start[2]-c.actorP[1],moving=p.moving&&u>=1;
    const x=oldX*(1-w)+(c.dx*.009-c.dz*.011)*w,z=oldZ*(1-w)+(c.dz*.009+c.dx*.011)*w,ang=c.yaw-c.poseYaw,co=Math.cos(ang),si=Math.sin(ang);
    p.target=[p.p[0]+co*x+si*z,p.y+(c.start[1]-c.baseY)*(1-w)+.019*w,p.p[1]+co*z-si*x];
    p.hand='R';p.keyReceiver=c.kind==='reach';p.faceLocked=true;p.yaw=c.yaw;p.keyCarry=true;p.kind=moving?'walk':c.kind==='reach'?'reach':u<1?c.kind:'idle';p.amount=moving?1:c.amount*(1-w);if(c.startRotation&&this.probes.keyPhysics)this.heldRotation=this.probes.keyPhysics.turnQuaternion(this.probes.keyPhysics.carryQuaternion(c.startRotation,c.dx,c.dz,w),ang);
   }else p.kind=p.moving?'walk':'hold';}
  if(this.op?.to&&q.players[this.op.to])q.players[this.op.to].keyReceiver=true;
  if(this.op?.approach){const o=this.op,p=q.players[o.id];p.keyReceiver=true;p.faceLocked=true;p.yaw=o.approach.yaw;this.heldRotation=o.approach.pose.quaternion.slice();}
  q.live.final={holder:held,inserted,seat:lockSeat.slice(),grip:this.lockTarget(),gripSide:this.gripSide,gripLocal:rims[this.gripSide].slice(),heldRotation:this.heldRotation,gripResidual:this.gripResidual&&this.carry?(()=>{let a=this.carry.yaw-this.carry.poseYaw,r=this.gripResidual;return[Math.cos(a)*r[0]+Math.sin(a)*r[2],r[1],Math.cos(a)*r[2]-Math.sin(a)*r[0]]})():this.gripResidual,pose:this.drop?.pose||this.op?.approach?.pose||null,reveal:held||inserted||this.dropped?1:reveal,hatch,world:inserted?lockSeat.slice():held?this.keyWorld:this.dropped||[keyOrigin[0],keyOrigin[1]-.00394*(1-reveal),keyOrigin[2]],active:this.op?{...this.op}:null};
  return q;
 }
 snapshot(){return {keyHolder:this.holder,keyWorld:this.keyWorld,dropped:this.dropped,drop:this.drop&&JSON.parse(JSON.stringify(this.drop)),gripSide:this.gripSide,heldPose:this.lastHeldPose,holdInvalid:this.holdInvalid,operation:this.op&&{...this.op}}}
}
root.EP01FinalLive={FinalStage,actions,moves,keyPos,lockPos,lockSeat,palmTarget};
})(window);
