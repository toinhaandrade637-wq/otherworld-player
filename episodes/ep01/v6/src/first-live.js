/* EP01-07/08 first chip: independent interactive rehearsal, NOT the story clock.
 * All lengths in metres. Game rules are reused; real scene palm/ray probes
 * must approve contact. No delivery by a timeline or by a director button.
 * Quasi-static constrained mechanism, not a force/cloth solver. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./story.js'):root.EP01Story,typeof module==='object'&&module.exports?require('./space.js'):root.EP01Space,typeof module==='object'&&module.exports?require('./layout.js'):root.EP01Layout,typeof module==='object'&&module.exports?require('./state.js'):root.EP01Game,typeof module==='object'&&module.exports?require('./third-mechanism.js'):root.EP01ThirdLive);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01FirstLive=api;
})(globalThis,function(D,S,L,Game,Third){
 'use strict';
 const ids=D.ids,A=D.anchors,F=D.floorHeight,MOUTH=[-3.82,.35],INNER=A.chip1.slice(),PAW=[-3.790,.386],CAT_WAIT=[-3.59,.63];
 const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 const xz=v=>[v[0],v[2]],add=(a,b)=>a.map((v,i)=>v+b[i]),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const holders={chen:[-3.855,.010,.389],zhou:[-3.775,.010,.308],ji:[-3.776,.010,.35]};
 const POD=L.POD, EXIT=[POD.x-.09,POD.z+.028], LEVER_ANGLE=Math.asin(.0016/.017);
 // The 5mm wooden lever base and its entry ramp are physical walk support,
 // not the apartment floor. Same dimensions as stage-view.js.
 const actorGround=p=>Math.abs(p[1]-A.lever[1])<=.012&&p[0]>=A.lever[0]-.028&&p[0]<=A.lever[0]+.0255?Math.max(F(p),.005*clamp((p[0]-(A.lever[0]-.028))/.0125,0,1)):F(p);
 const DESK_GUIDES=[[4.08,1.535],[4.16,1.385],[4.39,1.37]],DESK_RISK=[3.47,1.307],DESK_SAFE=[3.47,1.339];
 const SECOND_ROLES={deskHold:'zhou',deskTighten:'ji',deskPush:'aye',deskUnwind:'ji',deskFlip:'chen',deskHaul:'aye',deskGuide:'ji'};
 const labels={idle:'等待开始',prep:'准备期',gap:'空一秒',running:'进行中',failed:'任务失败'};
 const actions=[
 ['lift','阿野：试抬沙发'],['flip','程希：握住翻板开启'],['sight','程希：远看可见齿口（一次能力）'],['skillStop','提前收回能力'],['hold','陈默/周之之/纪衡：固定各自布带'],['light','程希：调整包装反光片'],['probeIn','阿野：推空轴进入'],['probeBack','阿野：收回空轴'],['loadIn','阿野：再次送轴至芯片'],['loadBack','阿野：卷布收轴'],['gripAxle','阿野：接触轴端并控制运输'],['takeChip','拾取轴上的第一芯'],['passChip','递给相邻队友'],['deposit','将持有的第一芯压入第一槽'],['deskHold','周之之：抓住书桌导带'],['deskTighten','纪衡：收紧带端，观察实际斜缝滑轴'],['deskPush','阿野：掌抵轴身，向安全侧推'],['deskUnwind','纪衡：握轴倒转两整圈'],['deskFlip','陈默：翻扣至外侧'],['deskGuide','纪衡：握导带重新展平'],['deskHaul','阿野：接触轴端卷带拖回第二芯'],['takeSecond','拾取轴上的第二芯'],['passSecond','第二芯真实双掌交接'],['depositSecond','将持有的第二芯压入第二槽'],['pressRescue','按住实体救援杆（连续45秒）'],['exitPod','避险者：挡板完全开启后步行出仓'],['release','松开所持布/翻板/轴/救援杆'],...Third.moves,...Third.actions]
 const ERR={'not-running':'准备期/停钟时不可操作','not-eligible':'该人物已出局或不在场','wrong-role':'这一分场动作属于另一名人物','too-far':'身体未走到可触及范围','blocked':'实体/人物遮挡了目标','no-palm':'当前姿态的手没有真正碰到目标','busy':'前一接触动作尚未完成','need-lift':'先完成无法抬起沙发的尝试','need-flap':'翻板尚未开启','need-sight':'未完成齿口实际观察','need-tension':'三名布带持握者必须接触在位','need-paw':'反光未引来猫爪或爪尚未压实','bad-probe':'空轴未完整进入及回到口外','wrong-axle':'轴未处于对应位置或正在移动','chip-not-loaded':'芯片尚未被卷布带上轴','not-held':'手上没有这枚芯片','slot-contact':'芯片尚未真实到达第一槽','ability-empty':'本局两次能力已用完','ability-busy':'另一次能力正在使用','forbidden-target':'技能不能操纵活物、时钟、记录或身份','not-visible':'齿口未在实际视线内','moving':'须停稳才能操作','route-blocked':'通路被家具、危险区或队友阻挡','wrong-handoff':'接收人不可达、出局或不是另一人','not-at-green':'运输轴尚未返回绿垫','not-transporting':'先接触轴端获得运输控制','need-release':'载芯已在轴侧布袋，三名布带持握者须先释放才能离沙发','reflection-blocked':'光源到反光片或反光片到衬布被实体遮挡'};
 class FirstLive{
  constructor(probes={}){this.probes=probes;this.game=new Game();this.reset('local')}
  reset(mode='local'){
   this.mode=mode;this.game.reset();this.game.startPrep();if(mode!=='full')this.game.tick(11);
   this.actors=Object.fromEntries(ids.map(id=>[id,{p:(mode==='third'?Third.ZONE[id]:D.at(id,mode==='desk'?630:mode==='local'?71:-11).p).slice(),yaw:-Math.PI/2,path:[],moving:false,walkDistance:0}]));
   if(mode==='local')this.actors.lin.p=[-3.825,.438];
   for(let id of ids)this.actors[id].lastSafe=this.actors[id].p.slice();
   this.pod={door:.065,green:false,openAt:null,occupants:{},exitPaths:{}};this.rescueContact=null;this.lastHazard=null;
   this.hands={};this.charges=Object.fromEntries(ids.map(id=>[id,2]));this.skill=null;this.sightDone=false;this.knowledge=null;
   this.liftTried=false;this.flip=0;this.holdingFlap=false;this.cloth={};this.reflect=false;this.reflection=null;this.cat={p:(mode==='third'?Third.PAW:mode==='local'?CAT_WAIT:D.catAt(0).p).slice(),yaw:mode==='third'?-Math.PI/2:0,moving:false};this.catRoute=[];this.catLeaving=false;this.pawPressed=false;
   this.spool={p:(mode==='third'?[.944,1.583]:mode==='desk'?[4.032,1.558]:mode==='local'?MOUTH:add(this.actors.aye.p,[.004,.029])).slice(),yaw:mode==='desk'?Math.PI/2:0,spin:0,motion:null,holder:null};
   this.second={state:'hidden',active:false,stage:'waiting',p:A.chip2.slice(),owner:null,world:null,turns:0,flip:0,attached:false,held:{},drive:null,chipY:F(A.chip2)};
   this.first={state:'hidden',p:INNER.slice(),owner:null};
   this.thirdMechanism=new Third.ThirdMechanism(this);this.thirdMechanism.reset(mode);this.third=this.thirdMechanism.s;this.probeIn=false;this.probeDone=false;
   this.pending=null;this.transfer=null;this.depositing=null;this.message=mode==='third'?'第三芯独立实体试演：不赠前两芯，需真实杯影、挂环、借鞋反光与解扣。':mode==='desk'?'书桌/避险仓独立试演：首芯未计分；须实际越线、按杆、出仓。':mode==='local'?'沙发口独立试演：主钟从零开始，首芯未获得。':'绿垫真实起跑：先等10秒准备＋1秒空拍。';
   this.events=[];this.log('reset',{mode});return this.snapshot();
  }
  log(type,data={}){this.events.push({t:+this.game.elapsed.toFixed(3),type,...data});if(this.events.length>250)this.events.shift()}
  reject(reason,id,action){this.message=ERR[reason]||reason;this.log('rejected',{reason,id,action});return {ok:false,reason}}
  ok(msg,type,data={}){this.message=msg;this.log(type,data);return{ok:true}}
  can(id){return this.game.phase==='running'&&ids.includes(id)&&!this.game.out[id]&&!this.pod.occupants[id]}
  check(id,action){if(this.game.phase!=='running')return this.reject('not-running',id,action);if(!this.can(id))return this.reject('not-eligible',id,action);return null}
  handTarget(id){return this.hands[id]?.target||null}
  probe(id,target,hand='R'){return !!(this.probes.contact&&this.probes.contact(id,target,hand)<=.002)}
  los(id,target,tag=''){return !!this.probes.visible?.(id,target,tag)}
  near(id,target,r=.035){let a=this.actors[id];return a&&d([a.p[0],actorGround(a.p)+.012,a.p[1]],target)<=r}
  available(id,p,permitDanger=false){
   if(S.obstacleClearance(p)<S.personRadius-1e-6)return false;
   if(!permitDanger&&S.inDanger(p))return false;
   // The cup and planted third paw have actual occupied envelopes.
   if(d(p,A.cups)<.047+S.personRadius)return false;
   // Actual grounded hook footprint; route around the fixture, never through it.
   if(Math.hypot(Math.max(A.hook[0]-.016-p[0],0,p[0]-(A.hook[0]+.0065)),Math.max(A.hook[1]-.004-p[1],0,p[1]-(A.hook[1]+.004)))<S.personRadius-1e-6)return false;
   if(this.third?.active&&this.third.catReady&&this.third.paw<.55&&d(p,Third.PAW)<.040+S.personRadius)return false;
   // New screen is physical: preserve a real pass around the far edge.
   if(Math.hypot(Math.max(Math.abs(p[0]-4.405)-.0025,0),Math.max(Math.abs(p[1]-1.30)-.036,0))<S.personRadius)return false;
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
   if(this.game.rescue.holder===id){this.game.releaseRescue();this.rescueContact=null;this.log('rescue-reset',{id,reason:'release'});}
   if(this.transfer&&(this.transfer.to===id||this.transfer.from===id)){delete this.hands[this.transfer.from];delete this.hands[this.transfer.to];this.log('handoff-cancel',{id});this.transfer=null;}
   if(this.depositing?.id===id){this.depositing=null;this.log('deposit-cancel',{id});}
   this.thirdMechanism?.release(id);delete this.second.held[id];if(this.second.drive?.id===id){this.second.drive=null;this.log('desk-pause',{id,stage:this.second.stage});}
   delete this.cloth[id];if(this.holdingFlap&&id==='cheng')this.holdingFlap=false;
   delete this.hands[id];if(this.spool.holder===id)this.spool.holder=null;
  }
  walk(id,path,allowDanger=false){
   let err=this.check(id,'walk');if(err)return err;
   if(this.thirdMechanism?.blockedWalk(id))return this.reject('鞋带仍实际挂住，不能拉着走',id,'walk');
   if(this.pending||this.transfer&&(this.transfer.from===id||this.transfer.to===id)||this.depositing?.id===id)return this.reject('busy',id,'walk');
   if(!Array.isArray(path)||!path.length||path.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v))))return this.reject('route-blocked',id,'walk');
   this.release(id);this.actors[id].path=path.map(p=>p.slice());this.actors[id].allowDanger=allowDanger;return this.ok(D.names[id]+'开始独立步行','walk',{id,path});
  }
  moveTo(id,where){
   const a=this.actors[id];if(!a)return this.reject('not-eligible',id,'walk');
   if(Third.moves.some(x=>x[0]===where))return this.thirdMechanism.moveTo(id,where);
   if(this.thirdMechanism?.blockedWalk(id))return this.reject('鞋带仍实际挂住，不能拉着走',id,'walk');
   let path=[];
   if(where==='sofa'){
    const foot=id==='lin'?[-3.825,.438]:D.at(id,71).p;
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
    else if(this.third?.active&&a.p[0]>-1&&a.p[0]<2){path=this.thirdMechanism.closestPath(id,foot,true);if(!path?.length)return this.reject('route-blocked',id,'walk')}
    else if(a.p[0]>-2.8){let route=D.routeToDesk.slice().reverse().map(p=>add(p,D.offsets[id]));for(let c of route.map((p,i)=>({p,i})).sort((x,y)=>d(a.p,x.p)-d(a.p,y.p))){if(d(a.p,c.p)>1.3)continue;let pre=this.localPath(id,a.p,c.p);if(pre){path=[...pre,...route.slice(c.i+1)];break}}if(!path?.length)return this.reject('route-blocked',id,'walk')}
    else {const start=[-3.62,.35+D.offsets[id][1]];const pre=this.localPath(id,a.p,start);if(!pre)return this.reject('route-blocked',id,'walk');path=[...pre,...D.routeToSofa.slice(0,-1).reverse().map(p=>add(p,D.offsets[id]))]}
   }else if(where==='desk'){
    const foot=D.at(id,630).p;if(d(a.p,foot)<.4){path=this.localPath(id,a.p,foot)}
    else {let route=D.routeToDesk.map(p=>add(p,D.offsets[id]));let candidates=route.map((p,i)=>({p,i})).sort((x,y)=>d(a.p,x.p)-d(a.p,y.p));for(let c of candidates){if(d(a.p,c.p)>1.3)continue;let pre=this.localPath(id,a.p,c.p);if(pre){path=[...pre,...route.slice(c.i+1)];break}}}
    if(!path?.length)return this.reject('route-blocked',id,'walk');
   }else if(where==='lever'){
    path=this.localPath(id,a.p,A.leverFoot);if(!path)return this.reject('route-blocked',id,'walk');
   }else if(where==='safeToe'){
    path=this.localPath(id,a.p,A.safeToe);if(!path)return this.reject('route-blocked',id,'walk');
   }else if(where==='dangerToe'){
    if(d(a.p,A.safeToe)>.009)return this.reject('too-far',id,'walk');
    return this.walk(id,[S.P.dangerToe],true);
   }else if(where==='axle'){
    let p=this.spool.p,axis=[Math.sin(this.spool.yaw),Math.cos(this.spool.yaw)],candidates=[];
    for(let r of [.020,.025,.030,.035,.039])for(let i=0;i<24;i++){let a=[p[0]+r*Math.cos(i*Math.PI/12),p[1]+r*Math.sin(i*Math.PI/12)],u=clamp((a[0]-p[0])*axis[0]+(a[1]-p[1])*axis[1],-.0205,.0205),grip=[p[0]+axis[0]*u,p[1]+axis[1]*u],g=d(a,grip);if(g>=.014&&g<=.0185&&this.available(id,a))candidates.push(a)}
    candidates.sort((a,b)=>d(a,this.actors[id].p)-d(b,this.actors[id].p));for(let p of candidates){path=this.localPath(id,a.p,p);if(path)break}if(!path?.length)return this.reject('route-blocked',id,'walk');
   }else if(where==='catSafe'){
    const foot=id==='lin'?[-3.825,.438]:[-3.65,.50];path=this.localPath(id,a.p,foot);if(!path)return this.reject('route-blocked',id,'walk');
   }else if(where==='reflector'){const foot=[-3.547,.35];path=this.localPath(id,a.p,foot);if(!path)return this.reject('route-blocked',id,'walk');
   }else if(['deskTail','deskDrive','deskBuckle','secondChip','secondSlot'].includes(where)){
    // The same actual Ji grasp point that was verified on initial tension
    // must be used when he returns after the rescue, not a nearer 23mm stance.
    if(where==='deskTail'&&id==='ji'){
     const foot=[4.098,1.58];if(this.available(id,foot)){const route=this.localPath(id,a.p,foot);if(route)return this.walk(id,route);}
    }
    if(where==='secondSlot'){const foot=[A.slot[1][0],A.slot[1][1]+.013];path=this.localPath(id,a.p,foot);}
    else {let target=where==='deskTail'?this.secondTarget(id,id==='ji'?'deskGuide':'deskHold'):where==='deskDrive'?this.secondTarget(id,id==='ji'?'deskUnwind':'deskPush'):where==='deskBuckle'?this.secondTarget(id,'deskFlip'):this.secondTarget(id,'takeSecond');
     let c=xz(target),candidates=[];for(let r of where==='deskDrive'||where==='deskTail'&&id==='ji'?[.014,.017]:where==='deskBuckle'?[.012,.014,.016,.017]:[.014,.017,.020,.023])for(let i=0;i<24;i++){let p=[c[0]+r*Math.cos(i*Math.PI/12),c[1]+r*Math.sin(i*Math.PI/12)];if(this.available(id,p)&&(where!=='deskBuckle'||d(p,[this.spool.p[0]-.0065*Math.cos(this.spool.yaw),this.spool.p[1]+.0065*Math.sin(this.spool.yaw)])<.017))candidates.push(p)}
     candidates.sort((u,v)=>d(u,a.p)-d(v,a.p));for(let c of candidates){path=this.localPath(id,a.p,c);if(path)break}
    }
    if(!path?.length)return this.reject('route-blocked',id,'walk');
   }else if(where==='chip'){
    if(!['onAxle','dropped'].includes(this.first.state))return this.reject('chip-not-loaded',id,'walk');
    let c=this.first.state==='dropped'?this.first.p:this.chipPosition(),candidates=Array.from({length:16},(_,i)=>[c[0]+.018*Math.cos(i*Math.PI/8),c[1]+.018*Math.sin(i*Math.PI/8)]).filter(p=>this.available(id,p)).sort((a,b)=>d(a,this.actors[id].p)-d(b,this.actors[id].p));
    for(let p of candidates){path=this.localPath(id,a.p,p);if(path)break}if(!path?.length)return this.reject('route-blocked',id,'walk');
   }else if(where==='slot'){
    const foot=[A.slot[0][0],A.slot[0][1]+.013];path=this.localPath(id,a.p,foot);if(!path)return this.reject('route-blocked',id,'walk');
   }else return this.reject('route-blocked',id,'walk');
   // Moving with the axis is a special physical state; keep the grip, not a detached hand.
   if(this.spool.holder===id&&['green','sofa','desk','safeToe'].includes(where)){if((this.spool.gripU||0)<1)return this.reject('busy',id,'grip-raising');if(!this.can(id))return this.reject('not-eligible',id,'walk');this.actors[id].path=path;this.actors[id].allowDanger=false;return this.ok('握持布环，沿真实通道'+({green:'返回绿垫',sofa:'前往沙发口',desk:'前往书桌',safeToe:'将运输轴移回棕线安全侧'}[where]),'transport-route',{id,path})}
   return this.walk(id,path);
  }
  // A selected actor can click on the physical floor. Deliberate crossings
  // are adjudicated before any interaction, not auto-corrected to success.
  clickWalk(id,p){
   if(this.thirdMechanism?.blockedWalk(id))return this.reject('鞋带仍实际挂住，不能拉着走',id,'walk');
   if(this.spool.holder===id){let err=this.check(id,'walk');if(err)return err;if((this.spool.gripU||0)<1)return this.reject('busy',id,'grip-raising');
    if(!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v)))return this.reject('route-blocked',id,'walk');this.actors[id].path=[p.slice()];this.actors[id].allowDanger=true;return this.ok('继续握布环，按实际点击点移动','transport-click',{id,p});}
   return this.walk(id,[p],true)
  }
  flapTarget(){let a=this.flip;return[-3.87+.022*Math.cos(a),.015+.022*Math.sin(a),.35]}
  spindleGrip(id){let p=this.spool.p,axis=[Math.sin(this.spool.yaw),Math.cos(this.spool.yaw)],a=this.actors[id].p;let u=clamp((a[0]-p[0])*axis[0]+(a[1]-p[1])*axis[1],-.0205,.0205);return[p[0]+axis[0]*u,F(p)+this.support(p)+.0045,p[1]+axis[1]*u]}
  transportGrip(id){
   let a=this.actors[id].p,p=this.spool.p,dx=p[0]-a[0],dz=p[1]-a[1],l=Math.hypot(dx,dz)||1;
   const high=[a[0]+dx/l*.009,F(a)+.021,a[1]+dz/l*.009];
   return mix(this.spindleGrip(id),high,this.spool.gripU||0);
  }
  support(p){if(this.second?.active&&['slipping','risk','pushing','safe','unwinding','marked','flipping','flipped','hauling','loaded'].includes(this.second.stage)&&p[0]>=3.625&&p[0]<=3.656&&Math.abs(p[1]-(1.307+(p[0]-3.47)*(.251/.562)))<.035){let y=.006*clamp((3.656-p[0])/.031,0,1);return Math.max(.0007,y-F(p)+.0007)}if(this.pawPressed&&d(p,MOUTH)<.15&&Math.abs(p[1]-.35)<.008){let x=p[0];return x>=-3.865?.0013+Math.min(.08,x+3.865)*.055:x>=-3.870?.00065+.00065*(x+3.870)/.005:.00065}return .0007}
  chipPosition(){
   let a=this.spool.yaw,trail=[-.009*Math.cos(a),.009*Math.sin(a)],p=add(this.spool.p,trail);
   if(this.first.state==='winding')return mix(INNER,p,this.first.wind||0);
   return p;
  }
  deskBeltPath(){return [this.spool.p.slice(),...DESK_GUIDES.map(p=>p.slice()),A.chip2.slice()]}
  secondPos(){
   const s=this.second;if(s.state==='onAxle')return this.chipPosition();
   if(s.state==='held')return s.world?xz(s.world):this.actors[s.owner].p.slice();
   return s.p.slice();
  }
  secondTarget(id,action){
   let s=this.second,p=this.spool.p,base=F(p)+this.support(p);
   if(action==='deskHold')return[DESK_GUIDES[0][0],F(DESK_GUIDES[0])+.004,DESK_GUIDES[0][1]];
   if(action==='deskTighten'||action==='deskGuide')return[4.115,F([4.115,1.58])+.005,1.58];
   if(action==='deskPush'||action==='deskHaul'){
    const axis=[Math.sin(this.spool.yaw),Math.cos(this.spool.yaw)],a=this.actors[id].p,side=(a[0]-p[0])*axis[0]+(a[1]-p[1])*axis[1]>=0?1:-1,u=.01975*side;
    return[p[0]+u*axis[0],base+.006,p[1]+u*axis[1]];
   }
   if(action==='deskUnwind'){
    const axis=[Math.sin(this.spool.yaw),Math.cos(this.spool.yaw)],a=this.actors[id].p,side=(a[0]-p[0])*axis[0]+(a[1]-p[1])*axis[1]>=0?1:-1,u=.022*side,theta=this.spool.spin,r=.0023;
    return[p[0]+u*axis[0]+r*Math.cos(theta)*axis[1],base+.003+r*Math.sin(theta),p[1]+u*axis[1]-r*Math.cos(theta)*axis[0]];
   }
   if(action==='deskFlip'){let a=this.spool.yaw,angle=Math.PI*s.flip,u=.0065*Math.cos(angle)-.00045*Math.sin(angle),v=.0065*Math.sin(angle)+.00045*Math.cos(angle),dx=u*Math.cos(a),dz=-u*Math.sin(a);return[p[0]+dx,base+.005+v,p[1]+dz]}
   if(action==='takeSecond'){let c=this.secondPos();return[c[0],F(c)+(s.state==='onAxle'?this.support(c):0)+.0025,c[1]]}
   if(action==='depositSecond')return[A.slot[1][0],F(A.slot[1])+.0018,A.slot[1][1]];
  }
  deskRequest(id,action,opts){
   const s=this.second;
   if(SECOND_ROLES[action]&&SECOND_ROLES[action]!==id)return this.reject('wrong-role',id,action);
   if(action==='deskHold'){
    if(!(this.mode==='desk'||this.first.state==='slotted')||(!s.active&&(d(this.spool.p,A.desk)>.14||this.spool.holder)))return this.reject('先将真实运输轴送至书桌并松手',id,action);
    if(s.active&&!['waiting','slipping','risk'].includes(s.stage))return this.reject('斜缝段已处理',id,action);
   }else if(action==='deskTighten'){
    if(!s.active||!['waiting','slipping'].includes(s.stage)||!this.deskHeld('zhou','deskHold'))return this.reject('周之之需保持导带接触',id,action);
   }else if(action==='deskPush'){
    if(!s.active||!['risk','pushing'].includes(s.stage)||s.drive||this.spool.holder)return this.reject('等待轴滑至斜缝危险端，先松开带端',id,action);
    if(Object.keys(s.held).length)return this.reject('先松开其余带端，阿野才能推回轴',id,action);
   }else if(action==='deskUnwind'){
    if(!s.active||!['safe','unwinding'].includes(s.stage)||!this.pod.occupants.aye||this.game.out.aye!==true||s.drive)return this.reject('阿野实际越线后才可解反绕扣',id,action);
   }else if(action==='deskFlip'){
    if(!s.active||!['marked','flipping'].includes(s.stage)||s.turns<2||!this.pod.green||this.game.getState().outCount||this.pod.occupants.aye||s.drive)return this.reject('先实际倒转两圈露标、救援并走出避险仓',id,action);
   }else if(action==='deskGuide'){
    if(!s.active||!['flipped','hauling'].includes(s.stage))return this.reject('先将带扣翻向外侧',id,action);
   }else if(action==='deskHaul'){
    if(!s.active||!['flipped','hauling'].includes(s.stage)||!this.deskHeld('ji','deskGuide')||s.drive||this.spool.holder)return this.reject('先翻扣，纪衡在导带接触处展平',id,action);
   }else if(action==='takeSecond'){
    if(this.spool.holder||!(s.state==='onAxle'&&d(this.spool.p,A.green)<.22||s.state==='dropped'))return this.reject('not-at-green',id,action);
   }else if(action==='depositSecond'){
    if(s.state!=='held'||s.owner!==id)return this.reject('not-held',id,action);
   }else if(action==='passSecond'){
    let to=opts.to;if(s.state!=='held'||s.owner!==id||to===id||!this.can(to))return this.reject('wrong-handoff',id,action);
    let a=this.actors[id].p,b=this.actors[to].p;if(d(a,b)>.044||this.actors[to].path.length)return this.reject('wrong-handoff',id,action);
    let p=mix(a,b,.5),target=[p[0],Math.max(F(a),F(b))+.017,p[1]];
    this.hands[id]={kind:'reach',target,action};this.hands[to]={kind:'reach',target,action};this.pending={id,action,target,to};return{ok:true,pending:true};
   }
   let target=this.secondTarget(id,action);if(!target)return this.reject('unknown-action',id,action);
   if(!this.near(id,target))return this.reject('too-far',id,action);
   this.hands[id]={kind:target[1]-actorGround(this.actors[id].p)>.012?'kneelPress':'floorPress',target,action};this.pending={id,action,target};return{ok:true,pending:true};
  }
  deskHeld(id,action){let h=this.hands[id];return this.second.held[id]===action&&h?.action===action&&this.can(id)&&this.probe(id,h.target)}
  deskAfter(id,action,target,to){
   const s=this.second;
   if(action==='deskHold'){if(!s.active){s.active=true;s.attached=true;s.stage='waiting';s.slipStart=this.spool.p.slice();s.seamAligned=d(this.spool.p,[4.032,1.558])<.001}s.held[id]=action;return this.ok('导带与手接触，等纪衡收紧','desk-hold',{id});}
   if(action==='deskTighten'){s.held[id]=action;s.stage='slipping';return this.ok('两带端张紧，轴沿斜缝实际滑向棕线','desk-slip',{id})}
   if(action==='deskGuide'){s.held[id]=action;return this.ok('导带已被手展平，准备卷带','desk-guide',{id})}
   if(['deskPush','deskUnwind','deskFlip','deskHaul'].includes(action)){s.drive={id,action};s.stage=({deskPush:'pushing',deskUnwind:'unwinding',deskFlip:'flipping',deskHaul:'hauling'})[action];if(action==='deskHaul'){s.state='hauling';if(!s.haulPath){s.haulPath=this.deskBeltPath().reverse();s.haulPath.push(this.chipPosition());s.haulIndex=1;}}return this.ok('已接触真实机构，松手或接触失效即暂停','desk-drive',{id,action});}
   if(action==='takeSecond'){this.spool.holder=null;s.state='held';s.owner=id;s.world=target.slice();delete this.hands[id];return this.ok('已拾取第二芯，尚未计分','chip-pick',{id,chip:2})}
   if(action==='passSecond'){this.transfer={from:id,to,target:target.slice(),remaining:.35,chip:2};return this.ok('双方真实手掌接触后交接第二芯','handoff-contact',{id,to,chip:2})}
   if(action==='depositSecond'){let slot=this.secondTarget(id,action);if(s.owner!==id||!s.world||d(s.world,slot)>.002||!this.probe(id,slot))return this.reject('slot-contact',id,action);this.depositing={id,target:slot,remaining:.30,chip:2};return this.ok('第二芯对应实体槽，保持接触才计分','socket-contact',{id,chip:2})}
  }
  deskTick(t){
   const s=this.second;if(!s.active)return;
   if(s.stage==='slipping'&&this.deskHeld('zhou','deskHold')&&this.deskHeld('ji','deskTighten')){
    let p=this.spool.p,target=s.seamAligned?DESK_RISK:[4.032,1.558],l=d(p,target),n=mix(p,target,Math.min(1,.065*t/(l||1))),delta=n.map((v,i)=>v-p[i]);if(l>1e-8)this.spool.yaw=Math.atan2(-delta[1],delta[0]);
    if(S.beltClearance(n)<.023||S.obstacleClearance(n)<.023)return;this.spool.p=n;this.spool.spin-=d(p,n)/.003;
    if(!s.seamAligned&&d(n,[4.032,1.558])<1e-6){s.seamAligned=true;return;}
    if(d(n,DESK_RISK)<1e-6){s.stage='risk';this.message='轴滚至棕线边，松开导带，由阿野推回合法侧';this.log('desk-risk',{p:n});}
   }
   let drive=s.drive;if(!drive)return;let {id,action}=drive,h=this.hands[id];if(!this.can(id)||h?.action!==action||!this.probe(id,h.target)||action==='deskHaul'&&!this.deskHeld('ji','deskGuide')){s.drive=null;delete this.hands[id];this.message='书桌机构接触中断，保持原位置，重新握持继续';this.log('desk-pause',{id,action});return}
   if(action==='deskPush'){
    let p=this.spool.p,l=d(p,DESK_SAFE),n=mix(p,DESK_SAFE,Math.min(1,.022*t/(l||1))),delta=n.map((v,i)=>v-p[i]),a=this.actors[id],next=add(a.p,delta);
    if(!this.available(id,next)||S.beltClearance(n)<.023){s.drive=null;delete this.hands[id];this.message='推轴时合法包络受阻，重新走位';return}
    a.p=next;a.lastSafe=next.slice();this.spool.p=n;this.spool.spin-=d(p,n)/.003;h.target=this.secondTarget(id,action);
    if(d(n,DESK_SAFE)<1e-6){s.stage='safe';s.drive=null;delete this.hands[id];this.ok('轴回安全侧；阿野需走向棕线安全点，实际越线才触发救援','desk-pushed',{p:n})}
   }else if(action==='deskUnwind'){
    let u=Math.min(2,s.turns+t*.65),delta=u-s.turns;s.turns=u;this.spool.spin+=delta*Math.PI*2;h.target=this.secondTarget(id,action);
    if(u===2){s.stage='marked';s.drive=null;delete this.hands[id];this.ok('确实倒转两整圈，救援标志从布绕下露出','desk-mark',{turns:2})}
   }else if(action==='deskFlip'){
    let u=Math.min(1,s.flip+t/.95);s.flip=u;h.target=this.secondTarget(id,action);h.kind=h.target[1]-actorGround(this.actors[id].p)>.012?'kneelPress':'floorPress';
    if(u===1){s.stage='flipped';s.drive=null;delete this.hands[id];this.ok('带扣绕真实铰轴翻至外侧','desk-flipped')}
   }else if(action==='deskHaul'){
    let p=s.p,goal=s.haulPath[s.haulIndex],l=d(p,goal),n=mix(p,goal,Math.min(1,.045*t/(l||1)));s.p=n;this.spool.spin+=d(p,n)/.003;
    if(d(n,goal)<1e-6){s.haulIndex++;if(s.haulIndex>=s.haulPath.length){s.stage='loaded';s.state='onAxle';s.attached=false;s.drive=null;delete this.hands[id];this.ok('第二芯在实体平布袋上，尚未计分；松开导带再携轴返垫','desk-loaded')}}
   }
  }
  targetFor(id,action){
   if(action==='pressRescue')return this.rescueTarget(false);
   if(action==='lift')return[-3.824,.024,.329];
   if(action==='flip')return this.flapTarget();
   if(action==='hold')return holders[id];
   if(action==='light')return[-3.56,.019,.35];
   if(['probeBack','loadBack'].includes(action)||this.spool.paused?.action===action)return[-3.820,.010,.329];
   if(['probeIn','loadIn','gripAxle','takeChip'].includes(action))return action==='takeChip'?(()=>{let p=this.first.state==='dropped'?this.first.p:this.chipPosition();return[p[0],F(p)+(this.first.state==='dropped'?.0025:this.support(p)+.0025),p[1]]})():this.spindleGrip(id);
   if(action==='deposit')return[A.slot[0][0],F(A.slot[0])+.0018,A.slot[0][1]];
  }
  rescueTarget(down){let ang=down?LEVER_ANGLE:0;return[A.lever[0]+.017-.017*Math.cos(ang)-.00365*Math.sin(ang),.0141-.017*Math.sin(ang)+.00365*Math.cos(ang),A.lever[1]]}
  request(id,action,opts={}){
   if(action==='exitPod'){
    if(this.game.phase!=='running')return this.reject('not-running',id,action);
    if(!this.pod.occupants[id]||this.game.out[id]||this.pod.door<.06499||!this.pod.green||this.pod.exitPaths[id])return this.reject('挡板尚未完全开启，或该人物不在仓内',id,action);
    if(ids.some(k=>k!==id&&!this.pod.occupants[k]&&d(this.actors[k].p,EXIT)<.027))return this.reject('仓外通道被人物占用，请先让开',id,action);
    if(Object.keys(this.pod.exitPaths).length)return this.reject('请等待上一人完全出仓',id,action);
    let a=this.actors[id];this.pod.exitPaths[id]=[[POD.x-.027,EXIT[1]],EXIT.slice(),[EXIT[0]-.025,EXIT[1]]];return this.ok(D.names[id]+'沿开口步行出仓','pod-exit-start',{id});
   }
   const err=this.check(id,action);if(err)return err;if(this.pending||((this.transfer||this.depositing)&&action!=='release'))return this.reject('busy',id,action);
   if(action==='pressRescue'){
    if(this.second.active&&this.second.turns<2)return this.reject('倒转两整圈露出救援标志后才可按杆',id,action);
    if(!this.game.getState().outCount||this.pod.door>.00501)return this.reject('需要有人出局且挡板关闭后才可按杆',id,action);
    if(this.game.rescue.active)return this.reject('已有队友握杆，先松手再换人',id,action);
   }
   if(action==='release'){this.release(id);return this.ok('已松手，持握丧失时机关会停止','release',{id})}
   if(this.rescueContact?.id===id&&action!=='release')return this.reject('按杆中的手不能同时操作其他道具',id,action);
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
   if(Third.actions.some(x=>x[0]===action))return this.thirdMechanism.request(id,action,opts);
   if(SECOND_ROLES[action]||['takeSecond','passSecond','depositSecond'].includes(action))return this.deskRequest(id,action,opts);
   if(action==='gripAxle'&&(this.first.owner===id||this.second.owner===id||this.third.owner===id||this.third.shoe.holder===id))return this.reject('手上有芯片，先交接或放入对应槽',id,action);
   if(action==='gripAxle'&&this.third.active&&this.third.seen&&d(this.spool.p,A.cat)<.16&&!['loaded','slotted'].includes(this.third.stage))return this.reject('先完成第三芯真实牵引',id,action);
   if(action==='gripAxle'&&this.third.state==='onAxle'&&(this.third.shoe.detached||this.third.shoe.jiPad))return this.reject('第三芯装轴后先归还程希右鞋与纪衡垫脚鞋',id,action);
   if(action==='gripAxle'&&this.third.state==='onAxle'&&Object.keys(this.third.held).length)return this.reject('先松开第三芯牵引带',id,action);
   if(action==='gripAxle'&&this.second.active&&!['loaded','slotted'].includes(this.second.stage))return this.reject('先完成书桌斜缝与带扣机构',id,action);
   if(action==='gripAxle'&&this.second.state==='onAxle'&&Object.keys(this.second.held).length)return this.reject('先松开书桌导带',id,action);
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
   if(action==='gripAxle'&&(this.spool.motion||!(this.first.state==='onAxle'&&d(this.spool.p,MOUTH)<.002||this.first.state==='hidden'&&d(this.spool.p,A.green)<.15||this.first.state==='slotted'||this.mode==='desk'||this.mode==='third')))return this.reject('chip-not-loaded',id,action);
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
   this.hands[id]={kind:action==='light'?'crouch':action==='flip'&&this.flip>.38?'reach':target[1]-actorGround(this.actors[id].p)>.012?'kneelPress':'floorPress',target,action};
   this.pending={id,action,target};return {ok:true,pending:true};
  }
  enterHazard(id,point,foot=null){
   const a=this.actors[id],last=a.lastSafe.slice();this.release(id);if(this.skill?.id===id){this.skill=null;this.log('skill-end',{id,reason:'out'});}a.path=[];a.allowDanger=false;this.game.crossLine(id);
   this.pod.green=false;this.pod.openAt=null;this.pod.occupants[id]=true;
   const cells=[[-.025,0],[.006,-.031],[.006,.031],[-.025,-.031],[-.025,.031],[.006,0]],occupied=Object.keys(this.pod.occupants).filter(k=>k!==id).map(k=>this.actors[k].p);
   let cell=cells.map(p=>add(A.pod,p)).find(p=>occupied.every(q=>d(p,q)>.0259));a.p=cell||add(A.pod,cells[0]);a.moving=false;
   this.lastHazard={id,attempt:point.slice(),lastSafe:last,spool:this.spool.p.slice(),foot};this.message='越棕线：'+D.names[id]+'暂时出局，不能继续操作';this.log('hazard',{id,p:point,foot});
   if(this.third.owner===id){this.third.owner=null;this.third.state='dropped';this.third.p=last.slice();this.third.world=null;}
   if(this.third.shoe.holder===id){this.third.shoe.holder=null;this.third.shoe.world=[last[0],F(last)+.0015,last[1]];}
   if(this.second.owner===id){this.second.owner=null;this.second.state='dropped';this.second.p=last.slice();this.second.world=null;}
   if(this.first.owner===id){this.first.owner=null;this.first.state='dropped';this.first.p=last;this.first.world=null;}
  }
  afterRender(){
   // A real rendered planted sole is tested before ordinary interactions.
   // No proxy radius is used to score a deliberate browser crossing.
   if(this.probes.footCrossing)for(let id of ids){const a=this.actors[id];if(this.can(id)&&a.allowDanger&&S.beltClearance(a.p)<.035){let foot=this.probes.footCrossing(id,a.p);if(foot)this.enterHazard(id,a.p,foot);}}
   // Cat's toe is checked against the actual model, not inferred from elapsed time.
   this.pawPressed=this.reflect&&d(this.cat.p,PAW)<.001&&!!this.probes.pawContact?.();
   if(this.first.state==='held'&&this.first.owner){const hand=this.probes.hand?.(this.first.owner,'R');if(hand)this.first.world=hand.slice()}
   if(this.second.state==='held'&&this.second.owner){const hand=this.probes.hand?.(this.second.owner,'R');if(hand)this.second.world=hand.slice()}
   this.thirdMechanism.afterRender();
   if(!this.pending)return null;
   const p=this.pending;this.pending=null;const {id,action,target,to,hand,toHand}=p;
   if(!this.can(id)){delete this.hands[id];return this.reject('not-eligible',id,action)}
   if(!this.probe(id,target,hand||'R')||to&&!this.probe(to,target,toHand||'R')){
    delete this.hands[id];if(to)delete this.hands[to];return this.reject('no-palm',id,action);
   }
   // The low operation points are outside the furniture shell; ray checks
   // protect actual opaque obstructions, including the unopened panel.
   if(!this.los(id,target,action)){delete this.hands[id];if(to)delete this.hands[to];return this.reject('blocked',id,action)}
   if(Third.actions.some(x=>x[0]===action))return this.thirdMechanism.after(id,action,target,to);
   if(SECOND_ROLES[action]||['takeSecond','passSecond','depositSecond'].includes(action))return this.deskAfter(id,action,target,to);
   if(action==='pressRescue'){
    let r=this.game.pressRescue(id);if(!r.ok){delete this.hands[id];return this.reject(r.reason,id,action)}
    this.rescueContact={id,down:0};this.hands[id]={kind:'kneelPress',action,target:this.rescueTarget(false)};return this.ok('手掌接触实际杆面，按到底后才开始连续45秒','rescue-contact',{id});
   }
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
   if(!(dt>0)||!Number.isFinite(dt))return;let t=Math.min(dt,.075);
   // Unobserved frame gaps never count as continuous pressure. Prep/master
   // clock still use real elapsed time; short renderer jitter while the same
   // verified hand remains pinned does not lengthen the 45 real seconds.
   const r=this.rescueContact,prior=this.game.rescue.completed;
   if(r&&(dt>.75||!this.can(r.id)||!this.probe(r.id,this.hands[r.id]?.target||this.rescueTarget(true)))){this.release(r.id);this.message='按杆接触中断，45秒清零';}
   const held=this.rescueContact,wasDown=held?.down>=1;
   if(held&&held.down<1){held.down=Math.min(1,held.down+t/.18);this.hands[held.id].target=mix(this.rescueTarget(false),this.rescueTarget(true),held.down);}
   const active=this.game.rescue.active,qualified=held&&wasDown&&this.probe(held.id,this.rescueTarget(true));
   if(active&&!qualified)this.game.rescue.active=false;
   this.game.tick(dt);if(active&&!qualified&&this.rescueContact)this.game.rescue.active=true;
   if(this.game.rescue.completed>prior){let id=held.id;delete this.hands[id];this.rescueContact=null;this.pod.green=true;this.pod.openAt=(this.game.rescue.lastCompletedAt??this.game.elapsed)+.25;this.ok('同一队友真实持续按压45秒，绿灯确认；等待挡板升起','rescue-complete',{id});}
   if(this.game.getState().outCount)this.pod.door=Math.max(.005,this.pod.door-.06*t/.75);
   else if(this.pod.green&&this.game.elapsed>=this.pod.openAt)this.pod.door=Math.min(.065,this.pod.door+.06*t/1.5);
   for(let [id,path] of Object.entries(this.pod.exitPaths)){
    let a=this.actors[id],dst=path[0],len=d(a.p,dst),n=mix(a.p,dst,Math.min(1,.065*t/(len||1)));
    if(this.pod.door<.06499||ids.some(k=>k!==id&&d(this.actors[k].p,n)<.0259)){a.moving=false;this.message='出仓通路有人占用，先让开';continue}
    a.moving=true;a.yaw=Math.atan2(n[0]-a.p[0],n[1]-a.p[1]);a.walkDistance=(a.walkDistance||0)+d(a.p,n);a.p=n;
    if(d(n,dst)<1e-8)path.shift();if(!path.length){a.lastSafe=n.slice();delete this.pod.occupants[id];delete this.pod.exitPaths[id];this.log('pod-exited',{id,p:n});this.message=D.names[id]+'已通过实体开口返回合法区域';}
   }
   if(this.skill){let sk=this.skill,p=this.actors[sk.id].p,eye=[p[0],F(p)+.027,p[1]],end=this.game.elapsed>=sk.until;
    if(!end&&this.game.elapsed-(sk.lastCheck||0)>.2){sk.lastCheck=this.game.elapsed;end=sk.kind?!this.thirdMechanism.skillValid(sk):!this.can(sk.id)||d(eye,sk.target)>.5||!this.los(sk.id,sk.target,'notch');}
    if(end){this.skill=null;this.log('skill-end',{id:sk.id,reason:this.game.elapsed>=sk.until?'10s':'lost-target'});}
   }
   if(this.game.phase!=='running')return;
   for(let id of ids){let a=this.actors[id];if(this.pod.exitPaths[id])continue;a.moving=false;if(!this.can(id)||!a.path.length)continue;
    let dest=a.path[0],len=d(a.p,dest);if(len<1e-9){a.path.shift();continue}
    let n=mix(a.p,dest,Math.min(1,.095*t/len));
    if(!this.available(id,n,a.allowDanger)){
     const movingBlock=ids.some(k=>k!==id&&!this.game.out[k]&&d(n,this.actors[k].p)<.0259&&(this.actors[k].moving||this.actors[k].path.length));
     if(movingBlock&&(a.waitForActor||0)<2.5){a.waitForActor=(a.waitForActor||0)+t;continue;}
     a.waitForActor=0;a.path=[];this.message=D.names[id]+'：通路被挡，停在最后合法点';this.log('walk-stop',{id,p:a.p});continue}
    const nextYaw=Math.atan2(n[0]-a.p[0],n[1]-a.p[1]);
    if(a.allowDanger&&!this.probes.footCrossing&&S.inDanger(n)){this.enterHazard(id,n);continue;}
    if(this.spool.holder===id){
     let grip=this.transportGrip(id);if(!this.probe(id,grip)){a.path=[];this.message='轴端接触丢失：运输停止';this.log('transport-stop',{reason:'contact'});continue}
     let delta=n.map((v,i)=>v-a.p[i]),next=add(this.spool.p,delta);if(S.obstacleClearance(next)<.023||S.beltClearance(next)<.023){a.path=[];this.message='运输轴包络被挡，停止';this.log('transport-stop',{reason:'envelope'});continue}
     const desired=Math.atan2(-delta[1],delta[0]);let diff=Math.atan2(Math.sin(desired-this.spool.yaw),Math.cos(desired-this.spool.yaw));
     this.spool.yaw+=clamp(diff,-1.6*t,1.6*t);this.spool.p=next;this.spool.spin-=(delta[0]*Math.cos(this.spool.yaw)-delta[1]*Math.sin(this.spool.yaw))/.003;
    }
    a.waitForActor=0;a.yaw=nextYaw;a.walkDistance=(a.walkDistance||0)+d(a.p,n);a.p=n;if(!S.inDanger(n))a.lastSafe=n.slice();a.moving=true;if(d(n,dest)<1e-8)a.path.shift();
   }
   if(this.spool.holder&&(this.spool.gripU||0)<1){
    let id=this.spool.holder,g=this.transportGrip(id);if(this.probe(id,g)){this.spool.gripU=Math.min(1,this.spool.gripU+t/.65);if(this.spool.gripU===1)this.message='布环已提稳；可以沿通道运输。'}
    else{this.message='布环接触不稳，停止提起；松手再试';}
   }
   if(this.transfer){let h=this.transfer;
    if(!this.can(h.from)||!this.can(h.to)||!this.probe(h.from,h.target)||!this.probe(h.to,h.target)){delete this.hands[h.from];delete this.hands[h.to];this.transfer=null;this.log('handoff-cancel',{reason:'contact'});}
    else if((h.remaining-=t)<=0){let c=h.chip===3?this.third:h.chip===2?this.second:this.first;c.owner=h.to;c.world=h.target.slice();delete this.hands[h.from];delete this.hands[h.to];this.transfer=null;this.ok('双方手掌同位接触后完成交接，尚未计分。','chip-handoff',{id:h.from,to:h.to});}
   }
   if(this.depositing){let h=this.depositing;
    let c=h.chip===3?this.third:h.chip===2?this.second:this.first;
    if(c.owner!==h.id||!this.can(h.id)||!this.probe(h.id,h.target)||!c.world||d(c.world,h.target)>.002){delete this.hands[h.id];this.depositing=null;this.log('deposit-cancel',{reason:'lost-contact'});}
    else if((h.remaining-=t)<=0){let i=h.chip===3?3:h.chip===2?2:1,r=this.game.deliverChip(i,h.id);this.depositing=null;if(r.ok){c.state='slotted';if(i!==1)c.stage='slotted';c.owner=null;c.p=A.slot[i-1].slice();c.world=null;delete this.hands[h.id];this.ok('第'+(i===1?'一':i===2?'二':'三')+'芯真正进入对应槽位，芯片计数 '+this.game.getState().chipsIn+'/3。','socket-entry',{id:h.id,chip:i});}}
   }
   this.deskTick(t);this.thirdMechanism.tick(t);
   if(this.holdingFlap){let target=this.flapTarget();if(this.probe('cheng',target)){this.flip=Math.min(.95,this.flip+t*.40);let next=this.flapTarget();this.hands.cheng={kind:this.flip>.38?'reach':next[1]-F(this.actors.cheng.p)>.012?'kneelPress':'floorPress',target:next,action:'flip'};if(this.flip===.95){this.holdingFlap=false;delete this.hands.cheng;this.log('flap-open')}}else{this.holdingFlap=false;delete this.hands.cheng;this.message='翻板手掌接触丢失，停止开启'}}
   if(this.reflect&&this.first.state==='slotted'&&d(this.cat.p,PAW)<.002&&ids.every(id=>this.game.out[id]||d(this.actors[id].p,PAW)>.18)){
     this.reflect=false;this.catLeaving=true;this.catRoute=[CAT_WAIT.slice(),[-3.55,1.10],[-3.56,2.15],...D.catRoute.slice().reverse()];this.log('cat-release-light');
   }
   this.cat.moving=false;if((this.reflect||this.catLeaving)&&this.catRoute.length){let p=this.catRoute[0],len=d(this.cat.p,p),n=mix(this.cat.p,p,Math.min(1,.22*t/(len||1)));if(len>1e-6){this.cat.yaw=Math.atan2(n[1]-this.cat.p[1],this.cat.p[0]-n[0]);this.cat.moving=true}this.cat.p=n;if(d(n,p)<1e-8)this.catRoute.shift();if(!this.catRoute.length){this.cat.yaw=-Math.PI/2;this.cat.moving=false;this.catLeaving=false}}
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
    if(this.spool.holder===id){target=this.transportGrip(id);let u=this.spool.gripU||0;kind=a.moving?'walk':u<.38?'floorPress':u<.66?'crouch':u<.80?'kneelPress':'hold'}
    if((this.first.owner===id&&this.first.state==='held'||this.second.owner===id&&this.second.state==='held'||this.third.owner===id&&this.third.state==='held'||this.third.shoe.holder===id)&&!h)kind=a.moving?'walk':'hold';
    players[id]={p:a.p.slice(),y:this.pod.occupants[id]?Math.max(0,.005*clamp((a.p[0]-EXIT[0])/(POD.x-.060-EXIT[0]),0,1)):actorGround(a.p),yaw:a.yaw,moving:a.moving,walkDistance:a.walkDistance||0,dangerWalk:!!a.allowDanger,kind,target:target||null,hand:target?h?.hand||'R':null,charges:this.charges[id],out:!!rule.out[id]};
   }
   let chip=['onAxle','winding'].includes(this.first.state)?this.chipPosition():this.first.state==='held'?this.first.world?xz(this.first.world):this.actors[this.first.owner].p:this.first.p;
   let belt=this.flip>.02&&d(this.spool.p,MOUTH)<.20&&!this.spool.holder?[[...this.spool.p,F(this.spool.p)+this.support(this.spool.p)+.002],[-3.861,.35,.0073],[-3.849,.371,.0115],[-3.845,.386,.013],[-3.855,.389,holders.chen[1]-.0005],[-3.818,.365,.0095],[holders.zhou[0],holders.zhou[2],holders.zhou[1]-.0005],[holders.ji[0],holders.ji[2],holders.ji[1]-.0005]]:null;
   const second=this.second,chip2=this.secondPos(),chip2Y=F(chip2)+(second.state==='onAxle'?this.support(chip2)+.0008:second.state==='hauling'?.0009:0);
   if(second.active&&second.attached){
    let path=second.state==='hauling'&&second.haulPath?[this.spool.p.slice(),...second.haulPath.slice(second.haulIndex,4).reverse(),second.p.slice()]:this.deskBeltPath();
    let anchors=path.map((p,i)=>[...p,F(p)+(i===0?this.support(p)+.0058:i===path.length-1?.0010:.004)]),slack=second.stage==='risk'||second.stage==='safe'||second.stage==='marked'||second.stage==='flipped'||!Object.keys(second.held).length;
    // Cloth bridge runs over the guides, sinks to the actual floor profile
    // if a holder releases, and preserves a little sag even under tension.
    belt=[anchors[0]];for(let i=1;i<anchors.length;i++){let a=anchors[i-1],b=anchors[i],len=d(a.slice(0,2),b.slice(0,2)),n=Math.min(64,Math.max(1,Math.ceil(len/.014)));for(let j=1;j<=n;j++){let u=j/n,p=mix(a,b,u);if(j<n)p[2]=Math.max(F(p.slice(0,2))+.00065,p[2]-(slack?.008:.0025)*Math.sin(Math.PI*u));belt.push(p)}}
   }
   const third=this.thirdMechanism.data(),thirdBelt=this.thirdMechanism.belt();if(thirdBelt)belt=thirdBelt;
   return{t:rule.elapsed,beat:{id:'live',label:'实体互动 · 三芯／救援'},players,rule,cat:{...this.cat,pressRise:this.reflect&&d(this.cat.p,PAW)<.001?.0042:0,...(third.active&&third.catReady?{thirdPressY:.0173,attention:!!third.light}: {})},props:{spool:this.spool.p.slice(),chips:[chip.slice(),chip2.slice(),third.p.slice()]},chips:rule.chips,key:'hidden',rescue:this.pod.green?0:Math.max(0,45-rule.rescue.progress),rescueActive:!!this.rescueContact,podState:this.pod.green?'green-open':rule.outCount?'closed':'open',palms:D.order.map(()=>false),phase:rule.phase,flip:this.flip/.95,paw:third.active?third.paw:0,shoe:{chengR:'owner',jiL:'owner',chenL:third.hook.caught?'caught':'owner'},live:{third,second:{active:second.active,stage:second.stage,state:second.state,turns:second.turns,flip:second.flip,attached:second.attached,owner:second.owner,world:second.world,chipY:chip2Y,buckle:[this.spool.p[0],F(this.spool.p)+this.support(this.spool.p)+.005,this.spool.p[1]]},mode:this.mode,door:this.pod.door,rescueDown:this.rescueContact?.down||0,spin:this.spool.spin,yaw:this.spool.yaw,support:this.support(this.spool.p),beltPath:belt,reflect:this.reflect,reflection:this.reflection,pawPressed:this.pawPressed,skill:this.skill,chipState:this.first.state,chipOwner:this.first.owner,chipWorld:this.first.world,wind:this.first.wind||0,chipSupport:this.support(chip),gripTarget:this.spool.holder?this.transportGrip(this.spool.holder):null,shaftAnchor:this.spool.holder?this.spindleGrip(this.spool.holder):null,spoolHolder:this.spool.holder}};
  }
  snapshot(){return{mode:this.mode,rule:this.game.getState(),players:Object.fromEntries(ids.map(id=>[id,{p:this.actors[id].p.slice(),moving:this.actors[id].moving,queued:this.actors[id].path.length,charges:this.charges[id]}])),flip:this.flip,liftTried:this.liftTried,sightDone:this.sightDone,skill:this.skill,knowledge:this.knowledge,cloth:{...this.cloth},reflect:this.reflect,reflection:this.reflection,pawPressed:this.pawPressed,cat:this.cat,spool:{...this.spool,p:this.spool.p.slice()},probeIn:this.probeIn,probeDone:this.probeDone,first:{...this.first},second:{...this.second,held:{...this.second.held}},third:this.thirdMechanism.data(),pod:{...this.pod,occupants:{...this.pod.occupants}},rescueContact:this.rescueContact,lastHazard:this.lastHazard,pending:!!this.pending,transfer:this.transfer,depositing:this.depositing,message:this.message,events:this.events.slice(-30)}}
 }
 return{FirstLive,actions,ERR,holders,MOUTH,INNER,PAW};
});
