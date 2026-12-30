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
const keyOrigin=[A.key[0],G.h+.004,A.key[1]],keyPos=[A.key[0]-.004,G.h+.005,A.key[1]],
      lockSeat=[A.lock[0]-.001,G.h+.0125,A.lock[1]],lockPos=[A.lock[0],G.h+.0165,A.lock[1]];
const clamp=(x)=>Math.max(0,Math.min(1,x));
const palmTarget=id=>[D.palms[id][0],G.h+.0026,D.palms[id][1]];
const actions=[['takePhysicalKey','取实体钥匙（须三芯齐）'],['handoffPhysicalKey','把钥匙交给相邻队友'],['insertPhysicalKey','持钥者插入锁芯'],['pressOwnPalm','本人按实自己的掌印']];
const moves=[['finalKey','走近钥匙'],['finalLock','走近锁芯'],['finalPalm','走到本人掌印边'],['finalMeet','走近钥匙交接对象']];
class FinalStage{
 constructor(ctrl,probes={}){this.c=ctrl;this.probes=probes;this.reset()}
 reset(){this.op=null;this.keyWorld=null;this.dropped=null;this.state='hidden';this.readyAt=null;this.lastResult=null}
 get holder(){return this.c.game.keyTakenBy}
 can(id){return this.c.can(id)&&!this.c.actors[id]?.path.length&&!this.c.actors[id]?.moving}
 reject(reason,id,action){return this.c.reject(reason,id,action)}
 release(id){if(this.op&&(this.op.id===id||this.op.to===id)){this.cancel('主动松手，实体动作中断');return true}
  if(this.holder===id&&!this.c.game.keyInserted&&this.c.can(id)){
   const p=this.c.actors[id].p;this.dropped=[p[0],D.floorHeight(p)+.0007,p[1]];this.keyWorld=null;
   if(this.c.game.dropKey(id,true).ok){this.c.ok('钥匙已放回实际脚边，尚未插入','final-key-drop',{id});return true;}
  }return false
 }
 occupied(id){const c=this.c;return c.spool.holder===id||c.rescueContact?.id===id||!!c.hands[id]||c.first?.state==='held'&&c.first.owner===id||c.second?.state==='held'&&c.second.owner===id||c.third?.state==='held'&&c.third.owner===id||c.third?.shoe?.holder===id}
 cancel(reason){const o=this.op;if(o){delete this.c.hands[o.id];if(o.to)delete this.c.hands[o.to];}this.op=null;this.c.message=reason;this.c.log('final-contact-cancel',{reason});return null}
 moveTo(id,where,receiver){
  if(!this.c.can(id))return this.reject('not-eligible',id,where);
  if(this.op)return this.reject('busy',id,where);
  if(where==='finalMeet'){
   if(receiver===id||!this.c.can(receiver))return this.reject('wrong-handoff',id,where);
   let a=this.c.actors[id].p,b=this.c.actors[receiver].p,choices=[];
   for(let j=0;j<16;j++){let phi=j*Math.PI/8;choices.push([b[0]+.033*Math.cos(phi),b[1]+.033*Math.sin(phi)])}
   choices=choices.filter(p=>this.c.available(id,p)).sort((x,y)=>dist(a,x)-dist(a,y));
   for(let goal of choices){let path=this.c.localPath(id,a,goal);if(path?.length)return this.c.walk(id,path)}
   return this.reject('route-blocked',id,where);
  }
  let point=where==='finalKey'?(this.dropped?[this.dropped[0]-.004,this.dropped[1]+.001,this.dropped[2]]:keyPos):where==='finalLock'?lockPos:where==='finalPalm'?palmTarget(id):null;if(!point)return this.reject('unknown-action',id,where);
  if(where==='finalKey'&&(!this.c.game.keyReady||this.holder||this.c.game.keyInserted))return this.reject('钥匙尚未弹出或已被其他人持有',id,where);
  const xz=[point[0],point[2]],a=this.c.actors[id].p;
  const prefer=where==='finalPalm'?D.palmFeet[id]:where==='finalLock'?[xz[0],xz[1]+.013]:[xz[0],xz[1]-.014];
  let choices=[prefer];for(let n=0;n<12;n++){let phi=n*Math.PI/6;choices.push([xz[0]+Math.cos(phi)*.018,xz[1]+Math.sin(phi)*.018]);}
  choices=choices.filter(p=>this.c.available(id,p));
  for(let goal of choices){let path=this.c.localPath(id,a,goal);if(path?.length)return this.c.walk(id,path);}
  return this.reject('route-blocked',id,where);
 }
 request(id,action,to){
  if(!this.c.can(id))return this.reject('not-eligible',id,action);
  if(!this.can(id))return this.reject('moving',id,action);
  if(this.op||this.c.pending||this.c.transfer||this.c.depositing||this.occupied(id))return this.reject('busy',id,action);
  const game=this.c.game;let target,t=0.30,other=null;
  if(action==='takePhysicalKey'){
   if(!game.keyReady||this.readyAt===null||game.elapsed-this.readyAt<.65||game.keyInserted||this.holder)return this.reject('三枚不同芯片都归槽后才弹出钥匙，且不可重复拾取',id,action);
   target=(this.dropped?[this.dropped[0]-.004,this.dropped[1]+.001,this.dropped[2]]:keyPos).slice();t=.28;
  }else if(action==='handoffPhysicalKey'){
   if(this.holder!==id||game.keyInserted||to===id||!this.can(to)||this.occupied(to))return this.reject('交接者未持钥或接收者不可操作',id,action);
   let p=this.c.actors[id].p,q=this.c.actors[to].p;
   if(dist(p,q)>.044)return this.reject('wrong-handoff',id,action);
   const mid=p.map((x,i)=>(x+q[i])/2);target=[mid[0],Math.max(D.floorHeight(p),D.floorHeight(q))+.017,mid[1]];t=.35;other=to;
  }else if(action==='insertPhysicalKey'){
   if(!game.keyReady||this.holder!==id||game.keyInserted)return this.reject('钥匙未持有或锁芯已插入',id,action);
   target=lockPos.slice();t=.4;
  }else if(action==='pressOwnPalm'){
   if(!game.keyInserted)return this.reject('先插入实体钥匙，提前按掌不补记',id,action);
   if(game.palms[id]!=null)return this.reject('本人掌印已有效，不重复计分',id,action);
   target=palmTarget(id);t=.30;
   if(this.probes.palmBlocked?.(id,target))return this.reject('别人的鞋底挡住本人感应位，先让开',id,action);
  }else return this.reject('unknown-action',id,action);
  if(!this.c.near(id,target)||other&&!this.c.near(other,target))return this.reject('too-far',id,action);
  const hold=(who)=>{this.c.release(who);this.c.hands[who]={kind:['handoffPhysicalKey','insertPhysicalKey'].includes(action)?'reach':'floorPress',target:target.slice(),action};};
  hold(id);if(other)hold(other);
  this.op={id,to:other,action,target,duration:t,elapsed:0,verified:false};this.lastResult=null;
  this.c.message='先让真实手掌接触实体部件';return {ok:true,pending:true};
 }
 /** Before motion advances, invalidated contacts cannot accumulate. */
 beforeTick(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  let o=this.op;if(!o||!o.verified)return;
  if(!this.c.can(o.id)||!this.c.hands[o.id]||!this.c.probe(o.id,o.target)||o.to&&(!this.c.can(o.to)||!this.c.hands[o.to]||!this.c.probe(o.to,o.target)))return this.cancel('真实接触丢失，实体动作归零');
  if(dt>.75)return this.cancel('观察中断，必须重新接触');
  if(o.action==='pressOwnPalm'&&this.probes.palmBlocked?.(o.id,o.target))return this.cancel('其他鞋底挡住掌印，未计分');
  o.elapsed+=dt;
 }
 afterRender(){
  const game=this.c.game;
  if(this.holder&&!game.keyInserted&&game.out[this.holder]){
   const id=this.holder,p=this.c.actors[id].lastSafe||A.key;this.dropped=[p[0],D.floorHeight(p)+.0007,p[1]];game.dropKey(id);this.keyWorld=null;this.cancel('越线：钥匙留在最后合法位置');
  }
  if(this.holder&&!game.keyInserted){const h=this.c.probes.hand?.(this.holder,'R');if(h)this.keyWorld=h.slice();}
  const o=this.op;if(!o)return null;
  // Current rendered geometry (not only prior frame) drives adjudication.
  const checks={eligible:this.c.can(o.id),palm:this.c.probe(o.id,o.target),ray:this.c.los(o.id,o.target,o.action),
   receiver:!o.to||this.c.can(o.to)&&this.c.probe(o.to,o.target)&&this.c.los(o.to,o.target,o.action),
   free:o.action!=='pressOwnPalm'||!this.probes.palmBlocked?.(o.id,o.target),
   seat:o.action!=='insertPhysicalKey'||!!this.probes.keySeated?.()};
  if(Object.values(checks).some(v=>!v)){const failed=Object.keys(checks).filter(k=>!checks[k]);this.cancel('未真实接触或被遮挡，不生效（'+failed.join('、')+'）');return this.lastResult={ok:false,reason:'final-contact',checks};}
  if(!o.verified){o.verified=true;this.c.message='实体接触确认，继续保持';return this.lastResult={ok:true,pending:true}}
  if(o.elapsed+1e-9<o.duration)return null;
  let r;if(o.action==='takePhysicalKey')r=game.takeKey(o.id);
  if(o.action==='handoffPhysicalKey')r=game.transferKey(o.id,o.to);
  if(o.action==='insertPhysicalKey')r=game.insertKey(o.id);
  if(o.action==='pressOwnPalm')r=game.pressPalm(o.id);
  delete this.c.hands[o.id];if(o.to)delete this.c.hands[o.to];this.op=null;
  if(!r?.ok)return this.lastResult=this.c.reject(r?.reason||'final-rule-failed',o.id,o.action);
  if(o.action==='takePhysicalKey'){this.dropped=null;this.keyWorld=o.target.slice();this.c.ok('实体钥匙已拾取；须本人交接、插入锁芯','final-key-take',{id:o.id})}
  if(o.action==='handoffPhysicalKey'){this.keyWorld=o.target.slice();this.c.ok('双方实际手掌接触，钥匙已交给'+D.names[o.to],'final-key-handoff',{from:o.id,to:o.to})}
  if(o.action==='insertPhysicalKey'){this.keyWorld=lockSeat.slice();this.c.ok('实体钥匙已插锁芯，六个白边等待本人掌印','final-key-insert',{id:o.id})}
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
  if(held&&!inserted&&!this.c.hands[held]&&q.players[held])q.players[held].kind=q.players[held].moving?'walk':'hold';
  q.live.final={holder:held,inserted,seat:lockSeat.slice(),grip:lockPos.slice(),reveal:held||inserted||this.dropped?1:reveal,hatch,world:inserted?lockSeat.slice():held?this.keyWorld:this.dropped||[keyOrigin[0],keyOrigin[1]-.00394*(1-reveal),keyOrigin[2]],active:this.op?{...this.op}:null};
  return q;
 }
 snapshot(){return {keyHolder:this.holder,keyWorld:this.keyWorld,dropped:this.dropped,operation:this.op&&{...this.op}}}
}
root.EP01FinalLive={FinalStage,actions,moves,keyPos,lockPos,lockSeat,palmTarget};
})(window);
