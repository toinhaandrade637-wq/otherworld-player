/* EP01-07/08 first chip: independent interactive rehearsal, NOT the story clock.
 * All lengths in metres. Game rules are reused; real scene palm/ray probes
 * must approve contact. No delivery by a timeline or by a director button.
 * Quasi-static constrained mechanism, not a force/cloth solver. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./story.js'):root.EP01Story,typeof module==='object'&&module.exports?require('./space.js'):root.EP01Space,typeof module==='object'&&module.exports?require('./layout.js'):root.EP01Layout,typeof module==='object'&&module.exports?require('./state.js'):root.EP01Game);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01FirstLive=api;
})(globalThis,function(D,S,L,Game){
 'use strict';
 const ids=D.ids,A=D.anchors,F=D.floorHeight,MOUTH=[-3.82,.35],INNER=A.chip1.slice(),PAW=[-3.790,.386],CAT_WAIT=[-3.59,.63];
 const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 const xz=v=>[v[0],v[2]],add=(a,b)=>a.map((v,i)=>v+b[i]),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const holders={chen:[-3.855,.010,.389],zhou:[-3.775,.010,.308],ji:[-3.776,.010,.35]};
 const labels={idle:'等待开始',prep:'准备期',gap:'空一秒',running:'进行中',failed:'任务失败'};
 const actions=[
 ['lift','阿野：试抬沙发'],['flip','程希：握住翻板开启'],['sight','程希：远看可见齿口（一次能力）'],['skillStop','提前收回能力'],['hold','陈默/周之之/纪衡：固定各自布带'],['light','程希：调整包装反光片'],['probeIn','阿野：推空轴进入'],['probeBack','阿野：收回空轴'],['loadIn','阿野：再次送轴至芯片'],['loadBack','阿野：卷布收轴'],['gripAxle','阿野：接触轴端并控制运输'],['takeChip','拾取轴上的第一芯'],['passChip','递给相邻队友'],['deposit','将持有的第一芯压入第一槽'],['release','松开所持布/翻板/轴']]
 const ERR={'not-running':'准备期/停钟时不可操作','not-eligible':'该人物已出局或不在场','wrong-role':'这一分场动作属于另一名人物','too-far':'身体未走到可触及范围','blocked':'实体/人物遮挡了目标','no-palm':'当前姿态的手没有真正碰到目标','busy':'前一接触动作尚未完成','need-lift':'先完成无法抬起沙发的尝试','need-flap':'翻板尚未开启','need-sight':'未完成齿口实际观察','need-tension':'三名布带持握者必须接触在位','need-paw':'反光未引来猫爪或爪尚未压实','bad-probe':'空轴未完整进入及回到口外','wrong-axle':'轴未处于对应位置或正在移动','chip-not-loaded':'芯片尚未被卷布带上轴','not-held':'手上没有这枚芯片','slot-contact':'芯片尚未真实到达第一槽','ability-empty':'本局两次能力已用完','ability-busy':'另一次能力正在使用','forbidden-target':'技能不能操纵活物、时钟、记录或身份','not-visible':'齿口未在实际视线内','moving':'须停稳才能操作','route-blocked':'通路被家具、危险区或队友阻挡','wrong-handoff':'接收人不可达、出局或不是另一人','not-at-green':'运输轴尚未返回绿垫','not-transporting':'先接触轴端获得运输控制','need-release':'载芯已在轴侧布袋，三名布带持握者须先释放才能离沙发','reflection-blocked':'光源到反光片或反光片到衬布被实体遮挡'};
 class FirstLive{
  constructor(probes={}){this.probes=probes;this.game=new Game();this.reset('local')}
  reset(mode='local'){
   this.mode=mode;this.game.reset();this.game.startPrep();if(mode==='local')this.game.tick(11);
   this.actors=Object.fromEntries(ids.map(id=>[id,{p:D.at(id,mode==='local'?71:-11).p.slice(),yaw:-Math.PI/2,path:[],moving:false}]));
   this.hands={};this.charges=Object.fromEntries(ids.map(id=>[id,2]));this.skill=null;this.sightDone=false;this.knowledge=null;
   this.liftTried=false;this.flip=0;this.holdingFlap=false;this.cloth={};this.reflect=false;this.reflection=null;this.cat={p:(mode==='local'?CAT_WAIT:D.catAt(0).p).slice(),yaw:0,moving:false};this.catRoute=[];this.pawPressed=false;
   this.spool={p:(mode==='local'?MOUTH:add(this.actors.aye.p,[.004,.029])).slice(),yaw:0,spin:0,motion:null,holder:null};
   this.first={state:'hidden',p:INNER.slice(),owner:null};this.probeIn=false;this.probeDone=false;
   this.pending=null;this.transfer=null;this.depositing=null;this.message=mode==='local'?'沙发口独立试演：主钟从零开始，首芯未获得。':'绿垫真实起跑：先等10秒准备＋1秒空拍。';
   this.events=[];this.log('reset',{mode});return this.snapshot();
  }
  log(type,data={}){this.events.push({t:+this.game.elapsed.toFixed(3),type,...data});if(this.events.length>250)this.events.shift()}
  reject(reason,id,action){this.message=ERR[reason]||reason;this.log('rejected',{reason,id,action});return {ok:false,reason}}
  ok(msg,type,data={}){this.message=msg;this.log(type,data);return{ok:true}}
  can(id){return this.game.phase==='running'&&ids.includes(id)&&!this.game.out[id]}
  check(id,action){if(this.game.phase!=='running')return this.reject('not-running',id,action);if(!this.can(id))return this.reject('not-eligible',id,action);return null}
  handTarget(id){return this.hands[id]?.target||null}
  probe(id,target,hand='R'){return !!(this.probes.contact&&this.probes.contact(id,target,hand)<=.002)}
  los(id,target,tag=''){return !!this.probes.visible?.(id,target,tag)}
  near(id,target,r=.035){let a=this.actors[id];return a&&d([a.p[0],F(a.p)+.012,a.p[1]],target)<=r}
  available(id,p,permitDanger=false){
   if(S.obstacleClearance(p)<S.personRadius-1e-6)return false;
   if(!permitDanger&&S.inDanger(p))return false;
   return ids.every(k=>k===id||this.game.out[k]||d(p,this.actors[k].p)>=.0259);
  }
  clearSegment(id,a,b,allowDanger=false){
   let n=Math.max(1,Math.ceil(d(a,b)/.003));for(let i=1;i<=n;i++)if(!this.available(id,mix(a,b,i/n),allowDanger))return false;return true;
  }
  localPath(id,start,end){
   if(this.clearSegment(id,start,end))return [end.slice()];
   const step=.005,ox=Math.min(start[0],end[0])-.10,oz=Math.min(start[1],end[1])-.10,W=Math.ceil((Math.abs(start[0]-end[0])+.20)/step)+1,H=Math.ceil((Math.abs(start[1]-end[1])+.20)/step)+1;
   if(W*H>250000)return null;
   const at=k=>[ox+(k%W)*step,oz+Math.floor(k/W)*step],queue=[],prev=new Map();
   for(let k=0;k<W*H;k++){let p=at(k);if(d(p,start)<.011&&this.clearSegment(id,start,p)){queue.push(k);prev.set(k,-1)}}
   let last=-1;for(let h=0;h<queue.length;h++){let k=queue[h],p=at(k);if(d(p,end)<.012&&this.clearSegment(id,p,end)){last=k;break}let x=k%W,z=Math.floor(k/W);for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz||x+dx<0||x+dx>=W||z+dz<0||z+dz>=H)continue;let n=(z+dz)*W+x+dx;if(!prev.has(n)&&this.clearSegment(id,p,at(n))){prev.set(n,k);queue.push(n)}}}
   if(last<0)return null;let path=[end.slice()];while(last>=0){path.push(at(last));last=prev.get(last)}path.push(start.slice());path.reverse();
   const compact=[];let i=0;while(i<path.length-1){let j=path.length-1;while(j>i+1&&!this.clearSegment(id,path[i],path[j]))j--;compact.push(path[j]);i=j}return compact;
  }
  release(id){
   if(this.transfer&&(this.transfer.to===id||this.transfer.from===id)){delete this.hands[this.transfer.from];delete this.hands[this.transfer.to];this.log('handoff-cancel',{id});this.transfer=null;}
   if(this.depositing?.id===id){this.depositing=null;this.log('deposit-cancel',{id});}
   delete this.cloth[id];if(this.holdingFlap&&id==='cheng')this.holdingFlap=false;
   delete this.hands[id];if(this.spool.holder===id)this.spool.holder=null;
  }
  walk(id,path,allowDanger=false){
   let err=this.check(id,'walk');if(err)return err;
   if(this.pending||this.transfer&&(this.transfer.from===id||this.transfer.to===id)||this.depositing?.id===id)return this.reject('busy',id,'walk');
   if(!Array.isArray(path)||!path.length||path.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v))))return this.reject('route-blocked',id,'walk');
   this.release(id);this.actors[id].path=path.map(p=>p.slice());this.actors[id].allowDanger=allowDanger;return this.ok(D.names[id]+'开始独立步行','walk',{id,path});
  }
  moveTo(id,where){
   const a=this.actors[id];if(!a)return this.reject('not-eligible',id,'walk');
   let path=[];
   if(where==='sofa'){
    const foot=D.at(id,71).p;
    if(d(a.p,foot)<.3){path=this.localPath(id,a.p,foot);if(!path)return this.reject('route-blocked',id,'walk')}
    else {
     const start=[-3.45,2.82+D.offsets[id][1]],arrival=[-3.62,.35+D.offsets[id][1]];
     const pre=this.localPath(id,a.p,start),post=this.localPath(id,arrival,foot);
     if(!pre||!post)return this.reject('route-blocked',id,'walk');
     path=[...pre,...D.routeToSofa.slice(1,-1).map(p=>add(p,D.offsets[id])),arrival,...post];
    }
   }else if(where==='green'){
    const foot=D.at(id,477).p;
    if(d(a.p,foot)<.4){path=this.localPath(id,a.p,foot);if(!path)return this.reject('route-blocked',id,'walk')}
    else {const start=[-3.62,.35+D.offsets[id][1]];const pre=this.localPath(id,a.p,start);if(!pre)return this.reject('route-blocked',id,'walk');path=[...pre,...D.routeToSofa.slice(0,-1).reverse().map(p=>add(p,D.offsets[id]))]}
   }else if(where==='reflector'){const foot=[-3.547,.35];path=this.localPath(id,a.p,foot);if(!path)return this.reject('route-blocked',id,'walk');
   }else if(where==='chip'){
    if(!['onAxle','dropped'].includes(this.first.state))return this.reject('chip-not-loaded',id,'walk');
    let c=this.first.state==='dropped'?this.first.p:this.chipPosition(),candidates=Array.from({length:16},(_,i)=>[c[0]+.018*Math.cos(i*Math.PI/8),c[1]+.018*Math.sin(i*Math.PI/8)]).filter(p=>this.available(id,p)).sort((a,b)=>d(a,this.actors[id].p)-d(b,this.actors[id].p));
    for(let p of candidates){path=this.localPath(id,a.p,p);if(path)break}if(!path?.length)return this.reject('route-blocked',id,'walk');
   }else if(where==='slot'){
    const foot=[A.slot[0][0],A.slot[0][1]+.013];path=this.localPath(id,a.p,foot);if(!path)return this.reject('route-blocked',id,'walk');
   }else return this.reject('route-blocked',id,'walk');
   // Moving with the axis is a special physical state; keep the grip, not a detached hand.
   if(this.spool.holder===id&&['green','sofa'].includes(where)){if((this.spool.gripU||0)<1)return this.reject('busy',id,'grip-raising');if(!this.can(id))return this.reject('not-eligible',id,'walk');this.actors[id].path=path;this.actors[id].allowDanger=false;return this.ok('握持布环，沿真实通道'+(where==='green'?'返回绿垫':'前往沙发口'),'transport-route',{id,path})}
   return this.walk(id,path);
  }
  // A selected actor can click on the physical floor. Deliberate crossings
  // are adjudicated before any interaction, not auto-corrected to success.
  clickWalk(id,p){return this.walk(id,[p],true)}
  flapTarget(){let a=this.flip;return[-3.87+.022*Math.cos(a),.015+.022*Math.sin(a),.35]}
  spindleGrip(id){let p=this.spool.p,axis=[Math.sin(this.spool.yaw),Math.cos(this.spool.yaw)],a=this.actors[id].p;let u=clamp((a[0]-p[0])*axis[0]+(a[1]-p[1])*axis[1],-.0205,.0205);return[p[0]+axis[0]*u,F(p)+this.support(p)+.0045,p[1]+axis[1]*u]}
  transportGrip(id){
   let a=this.actors[id].p,p=this.spool.p,dx=p[0]-a[0],dz=p[1]-a[1],l=Math.hypot(dx,dz)||1;
   const high=[a[0]+dx/l*.009,F(a)+.021,a[1]+dz/l*.009];
   return mix(this.spindleGrip(id),high,this.spool.gripU||0);
  }
  support(p){if(this.pawPressed&&d(p,MOUTH)<.15&&Math.abs(p[1]-.35)<.008){let x=p[0];return x>=-3.865?.0013+Math.min(.08,x+3.865)*.055:x>=-3.870?.00065+.00065*(x+3.870)/.005:.00065}return .0007}
  chipPosition(){
   let a=this.spool.yaw,trail=[-.009*Math.cos(a),.009*Math.sin(a)],p=add(this.spool.p,trail);
   if(this.first.state==='winding')return mix(INNER,p,this.first.wind||0);
   return p;
  }
  targetFor(id,action){
   if(action==='lift')return[-3.824,.024,.329];
   if(action==='flip')return this.flapTarget();
   if(action==='hold')return holders[id];
   if(action==='light')return[-3.56,.019,.35];
   if(['probeBack','loadBack'].includes(action)||this.spool.paused?.action===action)return[-3.820,.010,.329];
   if(['probeIn','loadIn','gripAxle','takeChip'].includes(action))return action==='takeChip'?(()=>{let p=this.first.state==='dropped'?this.first.p:this.chipPosition();return[p[0],F(p)+(this.first.state==='dropped'?.0025:this.support(p)+.0025),p[1]]})():this.spindleGrip(id);
   if(action==='deposit')return[A.slot[0][0],F(A.slot[0])+.0018,A.slot[0][1]];
  }
  request(id,action,opts={}){
   const err=this.check(id,action);if(err)return err;if(this.pending||((this.transfer||this.depositing)&&action!=='release'))return this.reject('busy',id,action);
   if(action==='release'){this.release(id);return this.ok('已松手，持握丧失时机关会停止','release',{id})}
   if(action==='skillStop'){if(!this.skill||this.skill.id!==id)return this.reject('ability-busy',id,action);this.skill=null;return this.ok('能力已停止（已消耗一次）','skill-end',{id})}
   if(action==='sight'){
    if(id!=='cheng')return this.reject('wrong-role',id,action);
    if(opts.target&&opts.target!=='notch')return this.reject('forbidden-target',id,action);
    if(this.skill)return this.reject('ability-busy',id,action);if(this.charges[id]<=0)return this.reject('ability-empty',id,action);
    const target=[-3.861,.015,.35],eye=[this.actors[id].p[0],F(this.actors[id].p)+.027,this.actors[id].p[1]];
    if(d(eye,target)>.5+1e-9)return this.reject('too-far',id,action);
    if(!this.los(id,target,'notch'))return this.reject('not-visible',id,action);
    this.charges[id]--;this.skill={id,target,until:this.game.elapsed+10};this.sightDone=true;this.knowledge={opening:[.050,.008],shaft:[.042,.006],person:.030};return this.ok('实际齿口可见：50×8mm；6mm轴可过，30mm人不能过。能力最多10秒。','skill-start',{id,target,charges:this.charges[id]});
   }
   if(this.actors[id].moving||this.actors[id].path.length)return this.reject('moving',id,action);
   if(action==='lift'&&id!=='aye'||['flip','light'].includes(action)&&id!=='cheng'||action==='hold'&&!holders[id]||['probeIn','probeBack','loadIn','loadBack','gripAxle'].includes(action)&&id!=='aye')return this.reject('wrong-role',id,action);
   if(action==='flip'&&!this.liftTried)return this.reject('need-lift',id,action);
   if(action==='light'&&this.flip<.94)return this.reject('need-flap',id,action);
   if(action==='hold'&&this.flip<.94)return this.reject('need-flap',id,action);
   if(['probeIn','probeBack','loadIn','loadBack'].includes(action)){
    if(this.flip<.94)return this.reject('need-flap',id,action);
    if(!this.sightDone)return this.reject('need-sight',id,action);
    if(!this.tension())return this.reject('need-tension',id,action);
    if(!this.pawPressed)return this.reject('need-paw',id,action);
    if(this.spool.motion||this.spool.paused&&this.spool.paused.action!==action)return this.reject('wrong-axle',id,action);
    if(!this.spool.paused&&(action==='probeIn'&&(this.probeIn||d(this.spool.p,MOUTH)>.002)||action==='loadIn'&&(!this.probeDone||d(this.spool.p,MOUTH)>.002)))return this.reject('bad-probe',id,action);
    // Return actuates the anchored belt, not a hand magically reaching down the 12cm cavity.
    if(action==='probeBack'||action==='loadBack'){
     if(!this.spool.paused&&(d(this.spool.p,INNER)>.002||action==='probeBack'&&!this.probeIn||action==='loadBack'&&this.first.state!=='onAxle'))return this.reject('wrong-axle',id,action);
     // Keep the requesting palm on the accessible belt end; cannot reach the hidden axle directly.
    }
   }
   if(action==='gripAxle'&&this.first.state==='onAxle'&&Object.keys(this.cloth).length)return this.reject('need-release',id,action);
   if(action==='gripAxle'&&(this.spool.motion||!(this.first.state==='onAxle'&&d(this.spool.p,MOUTH)<.002||this.first.state==='hidden'&&d(this.spool.p,A.green)<.15)))return this.reject('chip-not-loaded',id,action);
   if(action==='takeChip'&&!(this.first.state==='onAxle'&&d(this.spool.p,A.green)<.22||this.first.state==='dropped'))return this.reject('not-at-green',id,action);
   if(action==='deposit'&&(this.first.state!=='held'||this.first.owner!==id))return this.reject('not-held',id,action);
   if(action==='passChip'){
    let to=opts.to;if(this.first.state!=='held'||this.first.owner!==id||to===id||!this.can(to))return this.reject('wrong-handoff',id,action);
    let a=this.actors[id].p,b=this.actors[to].p;if(d(a,b)>.044||this.actors[to].path.length)return this.reject('wrong-handoff',id,action);
    let p=mix(a,b,.5),target=[p[0],Math.max(F(a),F(b))+.017,p[1]];
    this.hands[id]={kind:'reach',target,action};this.hands[to]={kind:'reach',target,action};this.pending={id,action,target,to};return {ok:true,pending:true};
   }
   let target=this.targetFor(id,action);if(!target)return this.reject('unknown-action',id,action);
   if(!this.near(id,target))return this.reject('too-far',id,action);
   // First frame moves the native hand to an assigned anchor. Second frame
   // must measure actual contact before mutating any game state.
   this.hands[id]={kind:action==='light'?'crouch':action==='flip'&&this.flip>.38?'reach':target[1]-F(this.actors[id].p)>.012?'kneelPress':'floorPress',target,action};
   this.pending={id,action,target};return {ok:true,pending:true};
  }
  afterRender(){
   // Cat's toe is checked against the actual model, not inferred from elapsed time.
   this.pawPressed=this.reflect&&d(this.cat.p,PAW)<.001&&!!this.probes.pawContact?.();
   if(this.first.state==='held'&&this.first.owner){const hand=this.probes.hand?.(this.first.owner,'R');if(hand)this.first.world=hand.slice()}
   if(!this.pending)return null;
   const p=this.pending;this.pending=null;const {id,action,target,to}=p;
   if(!this.can(id)){delete this.hands[id];return this.reject('not-eligible',id,action)}
   if(!this.probe(id,target)||to&&!this.probe(to,target)){
    delete this.hands[id];if(to)delete this.hands[to];return this.reject('no-palm',id,action);
   }
   // The low operation points are outside the furniture shell; ray checks
   // protect actual opaque obstructions, including the unopened panel.
   if(!this.los(id,target,action)){delete this.hands[id];if(to)delete this.hands[to];return this.reject('blocked',id,action)}
   if(action==='lift'){this.liftTried=true;delete this.hands[id];return this.ok('手确实碰到沙发支撑；远重于三厘米人物，沙发不动。','lift-failed',{id})}
   if(action==='flip'){this.holdingFlap=true;return this.ok('手掌握住活动边，随实际铰轴开启。','flap-grip',{id})}
   if(action==='hold'){this.cloth[id]=true;return this.ok(D.names[id]+'的手已固定布带','cloth-grip',{id})}
   if(action==='light'){const optical=this.probes.reflection?.();if(!optical){delete this.hands[id];return this.reject('reflection-blocked',id,action)}this.reflect=true;this.reflection=optical;delete this.hands[id];this.catRoute=this.mode==='local'?[PAW.slice()]:[...D.catRoute.slice(1),[-3.56,2.15],[-3.55,1.10],CAT_WAIT,PAW.slice()];return this.ok('反光片接收无遮挡顶光，入射与出射方向实际计算；猫循光斑接近。','reflect',{id,optical})}
   if(this.spool.paused?.action===action){this.spool.motion=this.spool.paused;this.spool.paused=null;return this.ok('恢复布端接触，轴从原停止位置继续','axis-resume',{id,action})}
   if(action==='probeBack'||action==='loadBack'){this.spool.motion={to:MOUTH.slice(),action};return this.ok('手碰布端，三端保持张力，轴沿卡口逆向滚回','axis-motion',{action,id})}
   if(action==='probeIn'||action==='loadIn'){delete this.hands[id];this.spool.motion={to:INNER.slice(),action};return this.ok('轴由接触推入斜坡，保持布带支点。','axis-motion',{id,action})}
   if(action==='gripAxle'){this.spool.holder=id;this.spool.gripU=0;return this.ok('已接触轴端；先将折叠布环提到手中，再沿实际通路运输。','axle-grip',{id})}
   if(action==='takeChip'){this.spool.holder=null;this.first.state='held';this.first.owner=id;this.first.world=target.slice();delete this.hands[id];return this.ok('已拾取第一芯，尚未计分。','chip-pick',{id})}
   if(action==='passChip'){this.transfer={from:id,to,target:target.slice(),remaining:.35};return this.ok('双方手掌同位，保持真实接触完成交接。','handoff-contact',{id,to})}
   if(action==='deposit'){
    // Verify actual supported location and holder identity at the correct recess.
    let slot=[A.slot[0][0],F(A.slot[0])+.0018,A.slot[0][1]];
    if(this.first.owner!==id||d(target,slot)>.0001||!this.first.world||d(this.first.world,slot)>.002||!this.probe(id,slot))return this.reject('slot-contact',id,action);
    this.depositing={id,target:slot,remaining:.30};return this.ok('芯片已对准实体槽，接触保持后才计分。','socket-contact',{id});
   }
   return null;
  }
  tension(){return Object.keys(holders).every(id=>this.cloth[id]&&this.can(id)&&this.probe(id,holders[id]))}
  tick(dt){
   if(!(dt>0))return;let t=Math.min(dt,.075);this.game.tick(dt);
   if(this.skill){let sk=this.skill,p=this.actors[sk.id].p,eye=[p[0],F(p)+.027,p[1]],end=this.game.elapsed>=sk.until;
    if(!end&&this.game.elapsed-(sk.lastCheck||0)>.2){sk.lastCheck=this.game.elapsed;end=!this.can(sk.id)||d(eye,sk.target)>.5||!this.los(sk.id,sk.target,'notch');}
    if(end){this.skill=null;this.log('skill-end',{id:sk.id,reason:this.game.elapsed>=sk.until?'10s':'lost-target'});}
   }
   if(this.game.phase!=='running')return;
   for(let id of ids){let a=this.actors[id];a.moving=false;if(!this.can(id)||!a.path.length)continue;
    let dest=a.path[0],len=d(a.p,dest);if(len<1e-9){a.path.shift();continue}
    let n=mix(a.p,dest,Math.min(1,.095*t/len));
    if(!this.available(id,n,a.allowDanger)){a.path=[];this.message=D.names[id]+'：通路被挡，停在最后合法点';this.log('walk-stop',{id,p:a.p});continue}
    if(S.inDanger(n)){
     this.release(id);a.path=[];this.game.crossLine(id);a.p=[A.pod[0]-.027,A.pod[1]];this.message='越棕线：'+D.names[id]+'暂时出局，不能继续操作';this.log('hazard',{id,p:n});
     if(this.first.owner===id){this.first.owner=null;this.first.state='dropped';this.first.p=a.lastSafe||n.slice();this.first.world=null;}
     continue;
    }
    if(this.spool.holder===id){
     let grip=this.transportGrip(id);if(!this.probe(id,grip)){a.path=[];this.message='轴端接触丢失：运输停止';this.log('transport-stop',{reason:'contact'});continue}
     let delta=n.map((v,i)=>v-a.p[i]),next=add(this.spool.p,delta);if(S.obstacleClearance(next)<.023||S.beltClearance(next)<.023){a.path=[];this.message='运输轴包络被挡，停止';this.log('transport-stop',{reason:'envelope'});continue}
     const desired=Math.atan2(-delta[1],delta[0]);let diff=Math.atan2(Math.sin(desired-this.spool.yaw),Math.cos(desired-this.spool.yaw));
     this.spool.yaw+=clamp(diff,-1.6*t,1.6*t);this.spool.p=next;this.spool.spin-=(delta[0]*Math.cos(this.spool.yaw)-delta[1]*Math.sin(this.spool.yaw))/.003;
    }
    a.yaw=Math.atan2(n[0]-a.p[0],n[1]-a.p[1]);a.p=n;a.lastSafe=n.slice();a.moving=true;if(d(n,dest)<1e-8)a.path.shift();
   }
   if(this.spool.holder&&(this.spool.gripU||0)<1){
    let id=this.spool.holder,g=this.transportGrip(id);if(this.probe(id,g)){this.spool.gripU=Math.min(1,this.spool.gripU+t/.65);if(this.spool.gripU===1)this.message='布环已提稳；可以选择返回绿垫。'}
    else{this.message='布环接触不稳，停止提起；松手再试';}
   }
   if(this.transfer){let h=this.transfer;
    if(!this.can(h.from)||!this.can(h.to)||!this.probe(h.from,h.target)||!this.probe(h.to,h.target)){delete this.hands[h.from];delete this.hands[h.to];this.transfer=null;this.log('handoff-cancel',{reason:'contact'});}
    else if((h.remaining-=t)<=0){this.first.owner=h.to;this.first.world=h.target.slice();delete this.hands[h.from];delete this.hands[h.to];this.transfer=null;this.ok('双方手掌同位接触后完成交接，尚未计分。','chip-handoff',{id:h.from,to:h.to});}
   }
   if(this.depositing){let h=this.depositing;
    if(this.first.owner!==h.id||!this.can(h.id)||!this.probe(h.id,h.target)||!this.first.world||d(this.first.world,h.target)>.002){delete this.hands[h.id];this.depositing=null;this.log('deposit-cancel',{reason:'lost-contact'});}
    else if((h.remaining-=t)<=0){let r=this.game.deliverChip(1,h.id);this.depositing=null;if(r.ok){this.first.state='slotted';this.first.owner=null;this.first.p=A.slot[0].slice();this.first.world=null;delete this.hands[h.id];this.ok('第一芯真正进入第一槽，芯片计数 1/3。','socket-entry',{id:h.id});}}
   }
   if(this.holdingFlap){let target=this.flapTarget();if(this.probe('cheng',target)){this.flip=Math.min(.95,this.flip+t*.40);let next=this.flapTarget();this.hands.cheng={kind:this.flip>.38?'reach':next[1]-F(this.actors.cheng.p)>.012?'kneelPress':'floorPress',target:next,action:'flip'};if(this.flip===.95){this.holdingFlap=false;delete this.hands.cheng;this.log('flap-open')}}else{this.holdingFlap=false;delete this.hands.cheng;this.message='翻板手掌接触丢失，停止开启'}}
   this.cat.moving=false;if(this.reflect&&this.catRoute.length){let p=this.catRoute[0],len=d(this.cat.p,p),n=mix(this.cat.p,p,Math.min(1,.22*t/(len||1)));if(len>1e-6){this.cat.yaw=Math.atan2(n[1]-this.cat.p[1],this.cat.p[0]-n[0]);this.cat.moving=true}this.cat.p=n;if(d(n,p)<1e-8)this.catRoute.shift();if(!this.catRoute.length){this.cat.yaw=-Math.PI/2;this.cat.moving=false}}
   if(this.first.state==='winding'){
    if(!this.tension()||!this.pawPressed){this.message='卷芯接触失效，芯片留在内侧';this.first.state='hidden';this.first.wind=0;}
    else{this.first.wind=Math.min(1,this.first.wind+t/.85);this.spool.spin-=t*1.5;if(this.first.wind===1){this.first.state='onAxle';this.message='芯片已卷到轴上，尚未归槽';this.log('chip-wound',{at:this.spool.p.slice()})}}
   }
   if(this.spool.motion){
    let m=this.spool.motion;if(!this.tension()||!this.pawPressed||['probeBack','loadBack'].includes(m.action)&&(!this.hands.aye||!this.probe('aye',[-3.820,.010,.329]))){this.message='布带张力、回卷手或猫爪支撑丢失：轴停止';this.spool.paused=m;this.spool.motion=null;this.log('axis-stop',{reason:'support',position:this.spool.p.slice()});}
    else {let a=this.spool.p,len=d(a,m.to),n=mix(a,m.to,Math.min(1,.045*t/(len||1)));this.spool.spin-=(n[0]-a[0])/.003;this.spool.p=n;this.spool.yaw=0;
      if(d(n,m.to)<1e-8){this.spool.motion=null;if(['probeBack','loadBack'].includes(m.action))delete this.hands.aye;
       if(m.action==='probeIn'){this.probeIn=true;this.message='空轴进入内侧；还需逆向通过同一窄缝';}
       if(m.action==='probeBack'){this.probeDone=true;this.message='空轴已完整正反通过，未获得芯片';}
       if(m.action==='loadIn'&&this.probeDone&&d(n,INNER)<.001){this.first.state='winding';this.first.wind=0;this.message='布带接触芯片，沿轴面逐步卷入';}
       if(m.action==='loadBack'){this.message='载芯轴已返回口外；须接触轴端运输';}
       this.log('axis-arrive',{action:m.action,position:n,chip:this.first.state});
      }
    }
   }
  }
  sample(){
   const rule=this.game.getState(),players={};
   for(let id of ids){let a=this.actors[id],h=this.hands[id],target=h?.target,kind='idle';
    if(h)kind=h.kind;else kind=a.moving?'walk':'idle';
    if(this.spool.holder===id){target=this.transportGrip(id);let u=this.spool.gripU||0;kind=a.moving?'walk':u<.45?'crouch':u<.75?'kneelPress':'hold'}
    if(this.first.owner===id&&!h&&this.first.state==='held')kind=a.moving?'walk':'hold';
    players[id]={p:a.p.slice(),y:F(a.p),yaw:a.yaw,moving:a.moving,kind,target:target||null,hand:target?'R':null,charges:this.charges[id],out:!!rule.out[id]};
   }
   let chip=['onAxle','winding'].includes(this.first.state)?this.chipPosition():this.first.state==='held'?this.first.world?xz(this.first.world):this.actors[this.first.owner].p:this.first.p;
   let belt=this.flip>.02&&d(this.spool.p,MOUTH)<.20&&!this.spool.holder?[[...this.spool.p,F(this.spool.p)+this.support(this.spool.p)+.002],[-3.861,.35,.0073],[-3.849,.371,.0115],[-3.845,.386,.013],[-3.855,.389,holders.chen[1]-.0005],[-3.818,.365,.0095],[holders.zhou[0],holders.zhou[2],holders.zhou[1]-.0005],[holders.ji[0],holders.ji[2],holders.ji[1]-.0005]]:null;
   return{t:rule.elapsed,beat:{id:'live',label:'第一芯实体互动'},players,rule,cat:{...this.cat,pressRise:this.reflect&&d(this.cat.p,PAW)<.001?.0042:0},props:{spool:this.spool.p.slice(),chips:[chip.slice(),A.chip2.slice(),A.chip3.slice()]},chips:rule.chips,key:'hidden',rescue:45,rescueActive:false,podState:rule.outCount?'closed':'open',palms:D.order.map(()=>false),phase:rule.phase,flip:this.flip/.95,paw:0,shoe:{chengR:'owner',jiL:'owner',chenL:'owner'},live:{mode:this.mode,spin:this.spool.spin,yaw:this.spool.yaw,support:this.support(this.spool.p),beltPath:belt,reflect:this.reflect,reflection:this.reflection,pawPressed:this.pawPressed,skill:this.skill,chipState:this.first.state,chipOwner:this.first.owner,chipWorld:this.first.world,wind:this.first.wind||0,chipSupport:this.support(chip),gripTarget:this.spool.holder?this.transportGrip(this.spool.holder):null,shaftAnchor:this.spool.holder?this.spindleGrip(this.spool.holder):null,spoolHolder:this.spool.holder}};
  }
  snapshot(){return{mode:this.mode,rule:this.game.getState(),players:Object.fromEntries(ids.map(id=>[id,{p:this.actors[id].p.slice(),moving:this.actors[id].moving,queued:this.actors[id].path.length,charges:this.charges[id]}])),flip:this.flip,liftTried:this.liftTried,sightDone:this.sightDone,skill:this.skill,knowledge:this.knowledge,cloth:{...this.cloth},reflect:this.reflect,reflection:this.reflection,pawPressed:this.pawPressed,cat:this.cat,spool:{...this.spool,p:this.spool.p.slice()},probeIn:this.probeIn,probeDone:this.probeDone,first:{...this.first},pending:!!this.pending,transfer:this.transfer,depositing:this.depositing,message:this.message,events:this.events.slice(-30)}}
 }
 return{FirstLive,actions,ERR,holders,MOUTH,INNER,PAW};
});
