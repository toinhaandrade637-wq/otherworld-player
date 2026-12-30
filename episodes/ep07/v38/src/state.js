(function(root,factory){
  const Game=factory();
  if(typeof module==="object"&&module.exports)module.exports=Game;
  if(root)root.EP07Game=Game;
})(typeof window!=="undefined"?window:globalThis,function(){
"use strict";
/*
 EP07 V7.4.2 screenplay + locked rules; internal v3 compatibility alias
 Current authoritative art/rule variant requested for this build:
 02 first upper, 03 first lower; 04 09:00 lower, 27:00 upper.
 27:18 sixth key accepted physically, 27:24 sixth lamp confirmed.
 independent white boat; sixth original aboard at 29:42 in authored replay,
 all six may board any time before actual departure at 30:00.
 Earlier 12/26 script differs (02 lower,03 upper,27:22 lights,27:48 boundary).
 Do not mix that earlier timeline with this variant. A/B visual scene, camera,
 gravity rendering and player appearance are NEVER inputs to rule state.
 Unspecified individual confirmation times use 12/26 timings as demo staging
 only; manual gameplay is not forced to match the demo seconds.
*/
const STATION_SECONDS=180,DOCK_SECONDS=30,END=1800,BOARD_CUTOFF=END;
// First five cues are staged, not rule deadlines. Each is the first clock
// microsecond on the white side of the measured deck plane. The last crossing
// is the authored 29:42. Manual play remains free to use another order.
const BOARD_CUES=Object.freeze({lin:1702.735133,cheng:1717.407491,ji:1734.803987,zhou:1749.728918,aye:1776.465654,chen:1782});
// Unexported switch: observed physical transit is never resolved merely by elapsed time.
const OBSERVED_TRANSIT=Symbol("observed transit");
const ROUTES=["down","up","down","down","down","down"];
const TEXT_ROUTES=["down","down","up","down","down","down"];
const PLAYERS=[
 {id:"aye",name:"阿野"},{id:"zhou",name:"周之之"},{id:"cheng",name:"程希"},
 {id:"ji",name:"纪衡"},{id:"chen",name:"陈默"},{id:"lin",name:"林序"}
];
const PAIRS=[["chen","aye"],["zhou","cheng"],["aye","zhou"],["lin","chen"],["cheng","ji"],["ji","lin"]];
const byId=Object.fromEntries(PLAYERS.map(p=>[p.id,p]));
const aliases={aYe:"aye",Aye:"aye",ZhouZhizhi:"zhou",zhouzhizhi:"zhou",ChengXi:"cheng",chengxi:"cheng",JiHeng:"ji",jiheng:"ji",ChenMo:"chen",chenmo:"chen",LinXu:"lin",linxu:"lin"};
for(const p of PLAYERS){aliases[p.name]=p.id;aliases[p.id]=p.id;}
function ident(v){if(v&&typeof v==="object")v=v.id||v.name;return aliases[v]||v||null;}
function route(v){if(["up","upper","上","上桥","上窗","上层",1].includes(v))return "up";if(["down","lower","下","下桥","下窗","下层",-1].includes(v))return "down";return null;}
function side(v){return ["mirror","镜","镜舱","镜窗"].includes(v)?"mirror":"original";}
function validWindowIdentity(v){return v==null||["original","mirror","原","原舱","原窗","镜","镜舱","镜窗"].includes(v);}
function copy(v){return JSON.parse(JSON.stringify(v));}
function tRound(t){return Math.round(t*1000000)/1000000;}
function fmt(t){const s=Math.floor(Math.max(0,t));return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");}
function stationAt(t){const n=Math.min(9,Math.floor(Math.max(0,t)/STATION_SECONDS));return {stopIndex:n,station:n%6+1,visit:Math.floor(n/6)+1,dockStart:n*STATION_SECONDS,dockEnd:n*STATION_SECONDS+DOCK_SECONDS,docked:t<END&&t<n*STATION_SECONDS+DOCK_SECONDS};}
function variant(v){return ["text","legacy-text"].includes(String(v).toLowerCase())?"text":"v3";}
function correctAt(st,visit,v){return st===4&&visit===2?"up":(variant(v)==="text"?TEXT_ROUTES:ROUTES)[st-1];}
// Private authored blocking: senders are positioned before any selection.
 // Text station 2 uses the lower operator deck so the actual long mirror can
 // see the original Zhou's waist clip. This is a production layout decision
 // satisfying the written optics, not a rule that lower always means truth.
 function senderWindowLayer(st,visit,v,w){const flip=variant(v)==="text"&&Number(st)===2;return ((side(w)==="mirror")!==flip)?"lower":"upper";}
 function physicalWindowCircuit(st,visit,v,w){return senderWindowLayer(st,visit,v,w)==="lower"?"mirror":"original";}
function opposite(r){return r==="up"?"down":"up";}
function pos(v){return Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);}
function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);}
function playerId(a,s){return (s==="mirror"?"mirror:":"orig:")+a;}
function pointPlane(q,a,n){return q.reduce((sum,x,i)=>sum+(x-a[i])*n[i],0);}
function crossedPlane(o){return pos(o.position)&&pos(o.previousPosition)&&pos(o.boardingAnchor)&&pos(o.crossingNormal)&&Math.abs(Math.hypot(...o.crossingNormal)-1)<.02&&pointPlane(o.previousPosition,o.boardingAnchor,o.crossingNormal)<0&&pointPlane(o.position,o.boardingAnchor,o.crossingNormal)>=0&&dist(o.position,o.boardingAnchor)<=1.15&&dist(o.previousPosition,o.boardingAnchor)<=1.5;}

function stateRec(i){return {station:i+1,original:null,mirror:null,clearedAt:null};}
function retainedSegments(rec){if(!rec)return [];if(Array.isArray(rec.segments))return rec.segments.slice();const {segments,...segment}=rec;return [segment];}
function aggregateSegments(segments){if(!segments.length)return null;const last=segments.at(-1),samples=segments.flatMap(x=>Array.isArray(x.waveform)?x.waveform:[]);return {...last,waveform:samples.length?samples:null,segments};}
function removeVisitTail(record,windowSide,visit,legacy=false){const rec=record[windowSide];if(!rec)return false;if(legacy){if(rec.visit!==visit)return false;record[windowSide]=null;return true;}const segments=retainedSegments(rec),index=segments.findLastIndex(x=>x.visit===visit);if(index<0)return false;segments.splice(index,1);record[windowSide]=aggregateSegments(segments);return true;}
class EP07Game{
 constructor(options={}){this.reset(options);}
 reset(options={}){
  if(typeof options==="boolean")options={auto:options};
  this.auto=options.auto!==undefined?!!options.auto:!!this.auto; this._replay=false;
  this.variant=variant(options.variant||options.mode||this.variant);
  this.elapsed=0;this.complete=false;this.failed=false;this._deadlineBoundary=false;this.solved=Array(6).fill(false);
  this.keys=PAIRS.map(([owner,recipient],i)=>({id:"K"+(i+1),station:i+1,owner,ownerName:byId[owner].name,recipient,recipientName:byId[recipient].name,holder:owner,status:"held",deliveredAt:null,confirmedAt:null}));
  this.recordings=Array.from({length:6},(_,i)=>stateRec(i));
  this.locks=Array(6).fill(0);this.mirrorLocks=Array(6).fill(0);
  this.selected={original:null,mirror:null};this.pending=[];this._effectiveAttempts=new Set();this.boarded=[];this.crossed=[];this.gateOpensAt=null;this.successAt=null;
  this.events=[];this._scriptIndex=0;this._lastResults={original:null,mirror:null};this._seq=0;
  this._log("dock",{station:1,visit:1,dockEnd:30});
  return this.currentState();
 }
 static create(opts){return new EP07Game(opts);}
 setAuto(v){this.auto=!!v;return this.currentState();}
 setVariant(v){return this.reset({auto:this.auto,variant:v});}
 _log(type,data={}){const ev={id:++this._seq,time:tRound(this.elapsed),clock:fmt(this.elapsed),type,...data};this.events.push(ev);return ev;}
 _info(){return stationAt(this.elapsed);}
 _currentSideActor(windowSide){return PAIRS[this._info().station-1][0];}
 // Private renderer/controller projection. Not included in actor/public views.
 senderWindowLayer(windowSide="original",station=this._info().station,visit=this._info().visit){return senderWindowLayer(station,visit,this.variant,windowSide);}
 physicalWindowCircuit(windowSide="original",station=this._info().station,visit=this._info().visit){return physicalWindowCircuit(station,visit,this.variant,windowSide);}
 privateAssignment(station=this._info().station,visit=this._info().visit){const r=correctAt(station,visit,this.variant);return Object.fromEntries(["original","mirror"].map(w=>[w,{senderLayer:this.senderWindowLayer(w,station,visit),physicalCircuit:this.physicalWindowCircuit(w,station,visit),recipientLayer:(w==="original"?r:opposite(r))==="up"?"upper":"lower"}]));}
 // Internal controller query; never include the mirrored window's result in the public state snapshot.
 isPending(windowSide="original",station=this._info().station){return this.pending.some(p=>p.side===side(windowSide)&&p.station===station);}
 windowAttemptUsed(windowSide='original',station=this._info().station,visit=this._info().visit){return this._effectiveAttempts.has(station+'|'+visit+'|'+side(windowSide));}
 windowLockRemaining(windowSide="original",station=this._info().station){const locks=side(windowSide)==="mirror"?this.mirrorLocks:this.locks;return Math.max(0,(locks[station-1]||0)-this.elapsed);}

 _result(ok,code,message,extra={}){return {ok,code,message,...extra,state:this.currentState()};}
 // On a later visit a sealed berth has no handoff on either layer.
 // Do not expose the other booth's result during an active first visit.
 _sealed(w,i){
  const key=this.keys[i.station-1];
  return !!this.solved[i.station-1]&&(w==="original"||(this.variant==="v3"&&key.confirmedAt!=null&&key.confirmedAt<i.dockStart));
 }
 _availability(windowSide){
  const i=this._info(),idx=i.station-1;
  if(this.elapsed>=END||this.complete||this.failed)return ["finished","本局已结束。"];
  if(!i.docked)return ["not_docked","船已离岸，须等本站下一次靠泊。"];
  if(this._sealed(windowSide,i))return ["sealed","本站钥匙已签收，窗口封闭。"];
  if(this.pending.some(p=>p.station===i.station&&p.side===windowSide))return ["processing","提交正在结算，请等槽轮完成。"];
  if((windowSide==="original"?this.locks[idx]:this.mirrorLocks[idx])>this.elapsed)return ["locked","本站窗口尚在90秒锁定期。"];
  if(this.windowAttemptUsed(windowSide,i.station,i.visit))return ["attempt_used","本窗本班的唯一有效尝试已结算。"];
  return null;
 }
 select(value,actor,windowSide){
  if(value&&typeof value==="object"){const o=value;value=o.route;actor=o.actor;windowSide=o.side||o.windowSide;}
  if(!validWindowIdentity(windowSide))return this._result(false,"invalid_window_identity","物理上/下或A/B面不是原窗/镜窗身份。");
  const w=side(windowSide),a=ident(actor)||this._currentSideActor(w),r=route(value),i=this._info();
  const invalid=this._availability(w);
  if(invalid)return this._result(false,...invalid);
  if(!r)return this._result(false,"invalid_route","请选择上窗或下窗。");
  if(a!==this._currentSideActor(w))return this._result(false,"wrong_sender","本站只能由指定持钥交付人选窗。");
  this.selected[w]={route:r,actor:a,station:i.station,visit:i.visit,time:this.elapsed};
  this._log("select",{station:i.station,visit:i.visit,side:w,actor:a,route:r});
  return this._result(true,"selected","拨挡完成。未选握柄也会震动，收件端不显示结果。",{route:r});
 }
 record(value={},windowSide){
  let data=typeof value==="object"?value:{tag:String(value)};
  const which=data.side??data.windowSide??windowSide;if(!validWindowIdentity(which))return this._result(false,"invalid_window_identity","物理面不是窗身份。");
  const w=side(which),i=this._info();
  if(!i.docked||this.elapsed>=END)return this._result(false,"not_docked","只有靠泊候验时可写入本站录音。");
  if(this._sealed(w,i))return this._result(false,"sealed","已经签收的窗口不再写候验录音。");
  if((w==="original"?this.locks[i.station-1]:this.mirrorLocks[i.station-1])>this.elapsed)return this._result(false,"locked","本站正在锁定，不能重写被删录音。");
  if(this.windowAttemptUsed(w,i.station,i.visit))return this._result(false,"attempt_used","本窗本班已关闭，不能继续录音。");
  const rec={station:i.station,visit:i.visit,savedAt:this.elapsed,status:"retained",tag:data.tag||"候验片段",waveform:Array.isArray(data.waveform)?data.waveform.slice():null,description:data.description||"",durationSeconds:Number.isFinite(data.durationSeconds)&&data.durationSeconds>0?data.durationSeconds:null,segmentId:this._seq+1};
  const row=this.recordings[i.station-1],legacy=this.variant==="text";
  row[w]=legacy?rec:aggregateSegments([...retainedSegments(row[w]),rec]);
  this._log("record",{station:i.station,side:w,visit:i.visit,tag:rec.tag,segmentId:rec.segmentId});
  return this._result(true,"recorded",legacy?"仅保留本班最后一段，录音不能直接验人。":"候验片段已保存；错交只删除本站、本窗、本班的末段。录音不能直接验真。");
 }
 submit(opts={},actor,windowSide){
  if(typeof opts==="string"||typeof opts==="number")opts={route:opts,actor,side:windowSide};
  opts=opts||{};
  const which=opts.side??opts.windowSide??windowSide;if(!validWindowIdentity(which))return this._result(false,"invalid_window_identity","物理面不是窗身份。");
  const w=side(which),i=this._info(),idx=i.station-1;
  const invalid=this._availability(w);
  if(invalid)return this._result(false,...invalid);
  const strict=!this._replay;
  const a=strict?this._currentSideActor(w):(ident(opts.actor)||ident(actor)||this._currentSideActor(w));
  if(strict){
   const expectedKey=(w==="mirror"?"MK":"K")+i.station;
   if(opts.senderId!==playerId(PAIRS[idx][0],w))return this._result(false,"wrong_sender","必须是该窗口的原定持钥人实体。");
   if(opts.station!==i.station||opts.visit!==i.visit)return this._result(false,"wrong_visit","提交必须来自当前靠泊班次。");
   if(this.variant==="text"&&i.station===4&&i.visit===2&&this.elapsed<1628)return this._result(false,"route_reconfiguring","四岛本班轨道换接尚未完成（27:08后才可交接）。");
   if(opts.keyId!==expectedKey)return this._result(false,"wrong_key","必须亲手持有本站所属钥匙实体。");
   const r=route(opts.route),truth=correctAt(i.station,i.visit,this.variant),receiverSide=r===truth?"original":"mirror",observed=opts[OBSERVED_TRANSIT]===true;
   if(!r||(observed?!["original","mirror"].some(side=>opts.receiverId===playerId(PAIRS[idx][1],side)):opts.receiverId!==playerId(PAIRS[idx][1],receiverSide)))return this._result(false,"wrong_recipient","指定收件人实体必须在所选路线。");
   for(const k of ["senderPosition","receiverPosition","senderGrip","receiverGrip","senderAnchor","receiverAnchor"])if(!pos(opts[k]))return this._result(false,"missing_contact","缺少实际站位、手部或握柄的空间数据。");
   if(dist(opts.senderPosition,opts.senderAnchor)>1.20||dist(opts.receiverPosition,opts.receiverAnchor)>1.20||dist(opts.senderGrip,opts.senderAnchor)>.20||dist(opts.receiverGrip,opts.receiverAnchor)>.20||dist(opts.senderPosition,opts.senderGrip)>1.90||dist(opts.receiverPosition,opts.receiverGrip)>1.90)return this._result(false,"out_of_reach","双方尚未实际站到对应交接窗并握稳。");
   if(opts.senderHeld!==true||opts.receiverHeld!==true||opts.keyHeld!==true)return this._result(false,"not_held","双方与钥匙必须保持实际接触。");
   if(opts.pushedFully!==true)return this._result(false,"not_pushed_to_bottom","实际推到底才能触发验收；未完成不消耗尝试。");
  }
  if(a!==this._currentSideActor(w))return this._result(false,"wrong_sender","钥匙只能由本站原定交付人亲手送入。");
  let r=route(opts.route);
  if(opts.route!=null&&!r)return this._result(false,"invalid_route","无效的交付路线。");
  if(r){
   const sel=this.selected[w];
   if(!sel||sel.route!==r||sel.actor!==a||sel.station!==i.station||sel.visit!==i.visit){
    const selected=this.select(r,a,w);if(!selected.ok)return selected;
   }
  }else{
   const sel=this.selected[w];
   if(!sel||sel.station!==i.station||sel.visit!==i.visit||sel.actor!==a)return this._result(false,"not_selected","请先拨挡选择此班次窗口。");
   r=sel.route;
  }
  if(opts.receiver!=null&&ident(opts.receiver)!==PAIRS[idx][1])return this._result(false,"wrong_recipient","签收人姓名不可更改。");
  if(opts.bothPresent===false||opts.senderPresent===false||opts.receiverPresent===false)return this._result(false,"not_present","交付双方同时在位才验。");
  if(opts.held===false||opts.hold===false||opts.ringHeld===false||opts.grip===false||opts.receiverGrip===false){
   this._log("return_unheld",{station:i.station,side:w,route:r});
   return this._result(false,"not_held","双方没有握稳，钥匙弹回，不产生签收。");
  }
  const observed=opts[OBSERVED_TRANSIT]===true;
  if(observed&&this._replay)return this._result(false,"replay_not_observed","导演回放不能启动实体交付。");
  let delay=observed?0:opts.delay!==undefined?Number(opts.delay):opts.delaySeconds!==undefined?Number(opts.delaySeconds):0;
  if(!Number.isFinite(delay)||delay<0)return this._result(false,"invalid_delay","提交时长无效。");
  if(tRound(this.elapsed+delay)>=i.dockEnd)return this._result(false,"missed_dock","靠泊时间不足，不能跨离岸时刻结算签收。");
  const p={station:i.station,visit:i.visit,side:w,route:r,actor:a,acceptedAt:this.elapsed,confirmAt:tRound(this.elapsed+delay),correct:observed?opts.receiverId===playerId(PAIRS[idx][1],w):r===(w==="original"?correctAt(i.station,i.visit,this.variant):opposite(correctAt(i.station,i.visit,this.variant)))};
  if(observed){p.observed=true;p.confirmAt=null;p.custodyToken=opts.custodyToken;}
  this._log("submit",{station:i.station,visit:i.visit,side:w,actor:a,route:r,confirmAt:p.confirmAt,observed});
  if(!observed&&delay===0)return this._resolve(p);
  this.pending.push(p);
  if(w==="original"){this.keys[idx].status="processing";this.keys[idx].deliveredAt=p.acceptedAt;}
  return this._result(true,"processing","钥匙进入滑座，等待本班结算。",{confirmAt:p.confirmAt});
 }
 // A local physical-session adapter owns the observed key UUID and witness.
 // These methods deliberately do not bless a caller-provided screen coordinate
 // as geometry proof. They are state-transaction plumbing, not authentication.
 beginObservedSubmit(opts={}){
  if(this.auto||this._replay||typeof opts.custodyToken!=="string"||!opts.custodyToken)
   return this._result(false,"not_observed_session","仅实际操作状态可开始实体传送。");
  const w=side(opts.side),sel=this.selected[w],i=this._info();
  if(!sel||sel.station!==i.station||sel.visit!==i.visit||sel.route!==route(opts.route))
   return this._result(false,"not_selected","请由本窗本人先完成实际拨挡。");
  return this.submit({...opts,[OBSERVED_TRANSIT]:true});
 }
 confirmObservedSubmit(opts={}){
  if(this.auto||this._replay||!validWindowIdentity(opts.side))return this._result(false,"not_observed_session","不接受导演预置或错误窗身份。");
  const w=side(opts.side),i=this._info(),p=this.pending.find(q=>q.observed&&q.side===w&&q.station===opts.station&&q.visit===opts.visit&&q.custodyToken===opts.custodyToken);
  if(!p)return this._result(false,"no_observed_transfer","缺少同一实体钥匙的在途记录。");
  if(!i.docked||i.station!==p.station||i.visit!==p.visit||this.elapsed>=i.dockEnd)return this._result(false,"missed_dock","不能在离岸后签收。");
  p.confirmAt=this.elapsed;return this._resolve(p);
 }
 cancelPending(windowSide="original",reason="contact_lost"){
  const w=side(windowSide),i=this._info();const pending=this.pending.filter(p=>p.side===w&&p.station===i.station);
  if(!pending.length)return this._result(false,"no_pending","当前窗口没有待结算的钥匙。");
  this.pending=this.pending.filter(p=>!pending.includes(p));
  if(w==="original"){const k=this.keys[i.station-1];k.status="held";k.holder=k.owner;k.deliveredAt=null;k.confirmedAt=null;}
  this._log("return_unheld",{station:i.station,side:w,reason});return this._result(true,"returned","接触中断，钥匙退回原持有人；不计分、不误锁。");
 }
 _resolve(p){
  const idx=p.station-1,w=p.side;
  this.pending=this.pending.filter(q=>q!==p);
  if(this.windowAttemptUsed(w,p.station,p.visit))return this._result(false,"attempt_used","本窗本班的唯一有效尝试已经使用。");
  this._effectiveAttempts.add(p.station+'|'+p.visit+'|'+w);
  if(w==="mirror"){
   if(!p.correct){
    this.mirrorLocks[idx]=this.elapsed+90;removeVisitTail(this.recordings[idx],"mirror",p.visit,this.variant==="text");
   }
   this._lastResults.mirror={time:this.elapsed,station:p.station,code:"closed"};
   this._log("mirror_submit",{station:p.station,side:w,publicResult:"none"});
   return this._result(true,"mirror_closed","镜窗提交已结束，外侧不显示个人结果，也不计入六把真钥匙。");
  }
  if(!p.correct){
   this.locks[idx]=tRound(this.elapsed+90);this.keys[idx].holder=this.keys[idx].owner;
   this.keys[idx].status="held";this.keys[idx].deliveredAt=null;this.keys[idx].confirmedAt=null;
   const deleted=removeVisitTail(this.recordings[idx],"original",p.visit,this.variant==="text");if(deleted)this.recordings[idx].clearedAt=this.elapsed;
   this._lastResults.original={time:this.elapsed,station:p.station,code:"wrong",lockedUntil:this.locks[idx]};
   this._log("wrong",{station:p.station,route:p.route,lockUntil:this.locks[idx],recordingDeleted:deleted,receiverFeedback:false});
   return this._result(false,"wrong","错交退钥，本站锁定90秒，仅删除本岛本窗本班的最后一段录音（若有）。",{lockUntil:this.locks[idx]});
  }
  this.solved[idx]=true;this.keys[idx].holder=this.keys[idx].recipient;this.keys[idx].status="delivered";
  this.keys[idx].deliveredAt=p.acceptedAt;this.keys[idx].confirmedAt=this.elapsed;
  this._lastResults.original={time:this.elapsed,station:p.station,code:"accepted"};
  this._log("key_accepted",{station:p.station,route:p.route,receiver:this.keys[idx].recipient,count:this.solved.filter(Boolean).length,receiverFeedback:false});
  if(this.solved.every(Boolean)){
   if(this.variant==="text")this.gateOpensAt=stationAt(this.elapsed).dockEnd;
   this._log("six_keys",{count:6,complete:false,whiteShipReady:this.variant==="v3",gateOpensAt:this.gateOpensAt});
  }
  return this._result(true,"accepted",this.solved.every(Boolean)?(this.variant==="v3"?"六格全亮，但尚未离港。六名原玩家必须登上独立白船。":"六格全亮，尚未过关。归途舷门须等离岸才开，原六人必须亲自越界。"):"本站签收成功，总数增加。",{count:this.solved.filter(Boolean).length});
 }
 board(id,opts={}){
  if(this.variant==="text")return this.cross(id,opts);
  if(id&&typeof id==="object"){opts=id;id=opts.id||opts.actor;}
  if(!this._replay){if(typeof id!=="string"||!id.startsWith("orig:"))return this._result(false,"mirror_cannot_board","只有原玩家实体能完成终局。");if(!crossedPlane(opts))return this._result(false,"not_crossed_plane","必须实际越过终局通行平面。");id=id.slice(5);}
  const a=ident(id);
  if(!byId[a])return this._result(false,"unknown_player","未识别的玩家。");
  if(opts.mirror===true||side(opts.side||opts.windowSide)==="mirror")return this._result(false,"mirror_cannot_board","镜像走留岛路线，不计入白船六名真玩家。");
  if(this.elapsed>=BOARD_CUTOFF||this.failed)return this._result(false,"boarding_closed","白船已到离港时刻，不能再登船。");
  if(this.complete)return this._result(false,"finished","本局已结束。");
  if(!this._replay&&(opts.whiteConnected!==true||opts.boardingSupported!==true||opts.destinationFrame!=="white"))return this._result(false,"no_physical_boarding","必须沿已实际连接的跳板踏上白船甲板。");
  if(!this.solved.every(Boolean))return this._result(false,"keys_incomplete","六把真钥匙尚未全部签收。");
  if(opts.present===false)return this._result(false,"not_present","必须由该原玩家本人完成登船。");
  if(this.boarded.includes(a))return this._result(false,"already_boarded","该原玩家已经在白船上。");
  this.boarded.push(a);this._log("board",{actor:a,count:this.boarded.length});
  if(this.boarded.length===6){this.complete=true;this.successAt=this.elapsed;this._log("all_boarded",{count:6,complete:true});this._log("complete",{reason:"six_keys_six_originals_board_before_departure",keys:6,boarded:6});}
  return this._result(true,"boarded",this.complete?"六名原身已全部登上白船，挑战成功。":"已登独立白船，仍需等待其余原身。",{count:this.boarded.length});
 }
 cross(id,opts={}){
  if(this.variant!=="text")return this._result(false,"wrong_rule_variant","图册版必须登独立白船，不使用正文舷门越界判定。");
  if(id&&typeof id==="object"){opts=id;id=opts.id||opts.actor;}
  if(!this._replay){if(typeof id!=="string"||!id.startsWith("orig:"))return this._result(false,"mirror_cannot_board","只有原玩家实体能完成终局。");if(!crossedPlane(opts))return this._result(false,"not_crossed_plane","必须实际越过终局通行平面。");id=id.slice(5);}
  const a=ident(id);
  if(!byId[a])return this._result(false,"unknown_player","未识别的玩家。");
  if(opts.mirror===true||side(opts.side||opts.windowSide)==="mirror")return this._result(false,"mirror_cannot_cross","镜像走留岛路线。");
  if(this.elapsed>END||this.failed||(this.elapsed===END&&!this._deadlineBoundary))return this._result(false,"finished","本局已结束。");
  if(!this.solved.every(Boolean))return this._result(false,"keys_incomplete","尚未收齐六把真钥匙。");
  if(this.gateOpensAt==null||this.elapsed<this.gateOpensAt)return this._result(false,"gate_closed","归途舷门待离港后开启。");
  if(opts.present===false)return this._result(false,"not_present","必须由原玩家本人越界。");
  if(this.crossed.includes(a))return this._result(false,"already_crossed","该原玩家已经越界。");
  this.crossed.push(a);this._log("cross",{actor:a,count:this.crossed.length});
  if(this.crossed.length===6){this.complete=true;this._deadlineBoundary=false;this.successAt=this.elapsed;this._log("complete",{reason:"six_keys_six_originals_cross",keys:6,crossed:6});}
  return this._result(true,"crossed",this.complete?"全员离场，挑战成功。":"已越界，仍需等待所有原玩家。",{count:this.crossed.length});
 }
 _processMilestone(t){
  if(this.variant==="v3"&&t===BOARD_CUTOFF)this._log("boarding_deadline",{boarded:this.boarded.length,keys:this.solved.filter(Boolean).length});
  if(this.variant==="text"&&this.gateOpensAt===t)this._log("gate_open",{station:this._info().station});
  if(t===END){
   // Formal R07 endpoint is inclusive. Collect actual crossings with this
   // exact timestamp before declaring failure on the next positive tick.
   // AGY white-ship boarding cutoff/departure remains a separate rule.
   if(this.variant==="text"&&this.solved.every(Boolean)&&this.crossed.length<6){this._deadlineBoundary=true;return;}
   this._finalizeDeadline();return;
  }
  if(t>0&&t%STATION_SECONDS===0){
   const i=this._info();this.selected={original:null,mirror:null};this._lastResults={original:null,mirror:null};
   this._log("dock",{station:i.station,visit:i.visit,dockEnd:i.dockEnd,sealed:this.solved[i.station-1]});
   if(this.solved[i.station-1])this._log("sealed_visit",{station:i.station});
  }else if(t>0&&t%STATION_SECONDS===DOCK_SECONDS){
   const i=this._info();
   // An observed transfer may not settle because time elapsed. On exact
   // departure close it WITHOUT burning the attempt, waiting for physical
   // return confirmation in the external custody adapter.
   for(const w of ["original","mirror"])if(this.pending.some(p=>p.observed&&p.side===w&&p.station===i.station))this.cancelPending(w,"dock_closed");
   this._log("depart",{station:i.station,visit:i.visit,solved:this.solved[i.station-1],nextStation:i.station%6+1});
   this.selected={original:null,mirror:null};
  }
  for(let j=0;j<6;j++){
   if(this.locks[j]===t)this._log("unlock",{station:j+1,reachable:this._info().docked&&this._info().station===j+1});
  }
 }
 _finalizeDeadline(){
  if(this.complete||this.failed)return;
  this._deadlineBoundary=false;
  this.complete=this.solved.every(Boolean)&&(this.variant==="v3"?this.boarded.length===6:this.crossed.length===6);
  this.failed=!this.complete;if(this.complete)this.successAt=END;
  this._log(this.complete?"complete":"failed",{reason:this.complete?(this.variant==="v3"?"six_keys_six_originals_depart":"six_keys_six_originals_cross"):"deadline",keys:this.solved.filter(Boolean).length,boarded:this.boarded.length,crossed:this.crossed.length});
 }
 _autoevent(e){
  this._replay=true;try{switch(e.action){
   case "record":this.record(e.data);break;
   case "select":this.select(e.route,e.actor||null,e.side);break;
   case "submit":this.submit({route:e.route,delay:e.delay||0,actor:e.actor||null,side:e.side,bothPresent:true,held:true,grip:true});break;
   case "board":this.board(e.actor);break;
   case "cross":this.cross(e.actor);break;
   case "note":this._log("script_note",{label:e.label,station:this._info().station});break;
  }}finally{this._replay=false;}
 }
 advance(dt){
  const n=Number(dt);
  if(!Number.isFinite(n)||n<0)throw new RangeError("advance requires nonnegative seconds");
  const raw=tRound(this.elapsed+n);this._advanceTo(Math.min(END,raw),this.auto);if(raw>END&&this._deadlineBoundary)this._finalizeDeadline();return this.currentState();
 }
 seek(value,opts={}){
  const n=Number(value);if(!Number.isFinite(n))throw new RangeError("seek requires finite seconds");
  const target=tRound(Math.max(0,Math.min(END,n)));
  const replay=typeof opts==="boolean"?opts:opts.replay!==false;
  const mode=this.auto;
  this.reset({auto:mode,variant:this.variant});
  this._advanceTo(target,replay);if(n>END&&this._deadlineBoundary)this._finalizeDeadline();return this.currentState();
 }
 _advanceTo(target,runScript){
  if(target<this.elapsed)throw new RangeError("advance cannot seek backwards");
  const timeline=this.variant==="text"?AUTO_TEXT:AUTO_V742;
  while(this.elapsed<target&&!this.complete&&!this.failed){
   const cur=this.elapsed;
   const possible=[target];
   for(const t of MILESTONES){if(t>cur){possible.push(t);break;}}
   if(this.variant==="text"&&this.gateOpensAt!=null&&this.gateOpensAt>cur)possible.push(this.gateOpensAt);
   for(const lock of this.locks){if(lock>cur)possible.push(lock);}
   for(const p of this.pending){if(!p.observed&&p.confirmAt>cur)possible.push(p.confirmAt);}
   while(this._scriptIndex<timeline.length&&timeline[this._scriptIndex].time<=cur)this._scriptIndex++;
   if(runScript&&this._scriptIndex<timeline.length)possible.push(timeline[this._scriptIndex].time);
   this.elapsed=tRound(Math.min(...possible));
   this._processMilestone(this.elapsed);
   for(const p of this.pending.slice())if(!p.observed&&p.confirmAt<=this.elapsed)this._resolve(p);
   while(this._scriptIndex<timeline.length&&timeline[this._scriptIndex].time<=this.elapsed){
    const ev=timeline[this._scriptIndex++];if(runScript&&ev.time===this.elapsed&&this.elapsed<END)this._autoevent(ev);
   }
  }
  return this.currentState();
 }
 // Local UI view projection, not server authentication. Source and developer
 // console can see raw director data in a standalone offline HTML.
 directorState(){return this.currentState();}
 publicState(){
  const s=this.currentState();
  const names=["variant","elapsed","clock","remaining","station","visit","stopNumber","docked","dockStart","dockEnd","dockRemaining","nextStation","keysCount","totalCount","crossedCount","boardedCount","gateOpen","complete","failed"];
  const out=Object.fromEntries(names.map(k=>[k,s[k]]));
  out.phase=s.complete?"complete":s.failed?"failed":s.gateOpen?"crossing":s.docked?"docked":"sailing";
  return copy(out);
 }
 actorState(windowSide="original"){
  const w=side(windowSide),s=this.currentState(),i=s.station;
  return {...this.publicState(),sender:s.sender,senderName:s.senderName,recipient:s.recipient,recipientName:s.recipientName,
   selectedRoute:this.selected[w]?.route??null,
   lockRemaining:this.windowLockRemaining(w,i),attemptUsed:this.windowAttemptUsed(w,i,s.visit),
   pending:this.isPending(w,i),sealed:this._sealed(w,this._info()),
   recordings:this.recordings.map(rec=>({station:rec.station,sample:copy(rec[w])}))};
 }
 // Isolated director and formal history travel through this explicitly private
 // checkpoint only. A cloned Set prevents one preview from consuming attempts.
 checkpoint(){const raw={...this,_effectiveAttempts:[...this._effectiveAttempts]};return copy(raw);}
 restoreCheckpoint(raw){
  if(!raw||!Array.isArray(raw._effectiveAttempts)||!Array.isArray(raw.keys)||raw.keys.length!==6)throw Error("invalid local checkpoint");
  const p=copy(raw);p._effectiveAttempts=new Set(p._effectiveAttempts);for(const k of Object.keys(this))delete this[k];Object.assign(this,p);this._replay=false;return this.currentState();
 }
 // Scope-bearing results for a UI sender adapter. Engine results remain internal.
 actorResult(result,windowSide="original"){
  return {ok:!!result?.ok,code:result?.code,message:result?.message,state:this.actorState(windowSide)};
 }
 currentState(){
  const i=this._info(),idx=i.station-1,all=this.solved.every(Boolean),keysCount=this.solved.filter(Boolean).length;
  const lockedUntil=this.locks[idx];
  let phase="sailing";
  if(this.complete)phase="complete";else if(this.failed)phase="failed";
  else if(all)phase=this.variant==="text"?(this.gateOpensAt!=null&&this.elapsed>=this.gateOpensAt?"crossing":"await_gate"):this.elapsed>=BOARD_CUTOFF?"await_departure":this.boarded.length===6?"ready_departure":"boarding";
  else if(i.docked)phase=this.solved[idx]?"sealed":lockedUntil>this.elapsed?"locked":this.pending.some(p=>p.station===i.station&&p.side==="original")?"processing":"docked";
  const r=correctAt(i.station,i.visit,this.variant),sel=this.selected.original;
  const rec=this.recordings.map(x=>({station:x.station,original:copy(x.original),mirror:copy(x.mirror),clearedAt:x.clearedAt}));
  return {
   variant:this.variant,elapsed:this.elapsed,clock:fmt(this.elapsed),remaining:Math.max(0,END-this.elapsed),station:i.station,visit:i.visit,stopNumber:i.stopIndex+1,
   docked:i.docked,dockStart:i.dockStart,dockEnd:i.dockEnd,dockRemaining:i.docked?i.dockEnd-this.elapsed:0,nextStation:i.station%6+1,
   correctRoute:r,correctWindow:r==="up"?"上窗":"下窗",selectedRoute:sel?sel.route:null,selectedWindow:sel?(sel.route==="up"?"上窗":"下窗"):null,
   selections:copy(this.selected),lockedUntil,lockRemaining:Math.max(0,lockedUntil-this.elapsed),locks:this.locks.slice(),
   solved:this.solved.slice(),keysCount,totalCount:keysCount,keys:copy(this.keys),recordings:rec,boarded:this.boarded.slice(),
   boardedCount:this.boarded.length,boardingDeadline:this.variant==="v3"?BOARD_CUTOFF:null,whiteShipReady:this.variant==="v3"&&all,whiteShipDeparted:this.variant==="v3"&&this.elapsed>=END,
   crossed:this.crossed.slice(),crossedCount:this.crossed.length,gateOpensAt:this.gateOpensAt,gateOpen:this.variant==="text"&&this.gateOpensAt!=null&&this.elapsed>=this.gateOpensAt,successAt:this.successAt,
   complete:this.complete,failed:this.failed,events:copy(this.events),phase,auto:this.auto,
   sender:PAIRS[idx][0],senderName:byId[PAIRS[idx][0]].name,recipient:PAIRS[idx][1],recipientName:byId[PAIRS[idx][1]].name,
   pending:copy(this.pending.filter(p=>p.side==="original")),lastResult:copy(this._lastResults.original)
  };
 }
}
const MILESTONES=[BOARD_CUTOFF,END];
for(let i=0;i<10;i++){if(i>0)MILESTONES.push(i*180);MILESTONES.push(i*180+30);}
MILESTONES.sort((a,b)=>a-b);
const AUTO=[
 {time:29,action:"record",data:{tag:"一岛_尾音与轻刮",description:"首班不交；留最后录音。",waveform:[0.2,0.6,0.24,1,0.1]}},
 {time:184,action:"note",label:"二岛上扶手连续湿痕"},
 {time:188,action:"select",route:"up"},
 {time:194,action:"submit",route:"up",delay:6},
 {time:364,action:"note",label:"三岛碎冰残留线连向下桥"},
 {time:368,action:"select",route:"down"},
 {time:374,action:"submit",route:"down",delay:6},
 {time:548,action:"record",data:{tag:"四岛_两下敲击",waveform:[0,1,0,1,0]}},
 {time:551,action:"note",label:"看见熟悉让位，未低头验证断齿"},
 {time:553,action:"select",route:"up"},
 {time:561,action:"submit",route:"up"},
 {time:725,action:"note",label:"放低挡片，红漆轨迹 → 下扶手 → 掌心"},
 {time:728,action:"select",route:"down"},
 {time:734,action:"submit",route:"down",delay:6},
 {time:905,action:"note",label:"湿旗掀起，最后一梁接入下窗"},
 {time:908,action:"select",route:"down"},
 {time:914,action:"submit",route:"down",delay:6},
 {time:1085,action:"note",label:"重听首班：船底支架、干铁板接触差异；下窗"},
 {time:1091,action:"select",route:"down"},
 {time:1100,action:"submit",route:"down",delay:6},
 {time:1621,action:"note",label:"四岛重泊；新轨道接上窗，另放安全梯"},
 {time:1628,action:"select",route:"up"},
 {time:1638,action:"submit",route:"up",delay:6},
 {time:1771,action:"board",actor:"aye"},
 {time:1773,action:"board",actor:"zhou"},
 {time:1775,action:"board",actor:"cheng"},
 {time:1777,action:"board",actor:"ji"},
 {time:1779,action:"board",actor:"lin"},
 {time:1781,action:"board",actor:"chen"}
];
const AUTO_TEXT=AUTO.filter(e=>e.action!=="board").map(e=>{
 const q=copy(e);
 if(q.time===184)q.label="二岛双镜、倒向裂口、实心圆及夹子证据";
 if(q.time===188||q.time===194)q.route="down";
 if(q.time===364)q.label="三岛网结、黄铜线和从上往下的冰水";
 if(q.time===368||q.time===374)q.route="up";
 if(q.time===725)q.label="五岛油漆工翻牌后确认牌背楼梯和红掌";
 if(q.time===905)q.label="六岛翻观察窗桥牌、检修斗底红漆";
 if(q.time===1638){q.time=1636;q.delay=6;} // formal 27:16–27:22 signed phase, AGY 27:18–24 stays separate
 return q;
}).concat([{time:1656,action:"cross",actor:"aye"},{time:1658,action:"cross",actor:"zhou"},{time:1660,action:"cross",actor:"cheng"},{time:1662,action:"cross",actor:"ji"},{time:1665,action:"cross",actor:"lin"},{time:1668,action:"cross",actor:"chen"}]);
// Historical replay separate from the new authorial timeline.
const AUTO_V742=AUTO.filter(e=>e.action!=="board").map(e=>{
 const q=copy(e);
 // V46 director order: physical wet rail and sleeve drip precede the
 // left-hand detent action. The historical text path is unchanged.
 if(q.time===188)q.time=191.65;
 if(q.time===364){q.time=372.7;q.label="本班碎冰抵达窗端窄沟";}
 if(q.time===368)q.time=373.4;
 if(q.time===905)q.time=909;
 if(q.time===908)q.time=912;
 if(q.time===29){q.data={...q.data,tag:"一岛_首班尾音",waveform:null,durationSeconds:null,description:"首班不交；本项仅是导演剧本记录位。可复听的接触拟声须在实际连续过桥中留存，不生成虚构波形。"};}
 if(q.time===725){q.time=735;q.label="挡片落下，实心轨新漆沿背面楼梯接下窗";}
 if(q.time===728)q.time=741;
 if(q.time===734){q.time=744;q.delay=2;}
 if(q.time===1085)q.label="重听首班：船底支架、干木、船身回震；下窗";
 if(q.time===1621)q.label="四岛重泊：实心圆缺齿咬合上桥豁口";
 return q;
}).concat([{time:559,action:"record",data:{tag:"四岛_末段（导演拟音占位）",waveform:[0.12,0.08,0.05],durationSeconds:0.3}},...Object.entries(BOARD_CUES).map(([actor,time])=>({actor,time,action:"board"}))]).sort((a,b)=>a.time-b.time);
// Formal clock/motion scheduler: advance each bounded interval before any
// movement/scoring callback; split at the inclusive text endpoint. A stalled
// frame spends wall-clock time but does not grant hypothetical movement.
// Caller checks existing holds before time advances and handles UI/geometry.
EP07Game.stepFormalFrame=function(game,seconds,opts={}){
 if(game.auto)throw new Error("formal scheduler requires non-auto game");
 const n=Number(seconds);if(!Number.isFinite(n)||n<0)throw new RangeError("formal delta must be nonnegative");
 let left=tRound(n),ticks=0,walked=0;const motion=typeof opts.move==="function"&&left<=.25;
 if(left<=0)return {state:game.currentState(),ticks,walked};
 if(!motion){opts.beforeTick?.();const state=game.advance(left);return {state,ticks,walked};}
 while(left>0&&!game.complete&&!game.failed){
  const old=game.currentState(),remaining=tRound(END-old.elapsed);
  if(remaining<=0){game.advance(left);break;}
  const dt=tRound(Math.min(left,1/60,remaining));
  if(dt<=0)break;
  opts.beforeTick?.();const next=game.advance(dt);left=tRound(left-dt);
  // At departure no transfer motion can be applied retroactively. Terminal
  // endpoint is inclusive: integrate only the interval up to 30:00.
  const sameDock=old.docked&&next.docked&&old.station===next.station&&old.visit===next.visit;
  if(!next.complete&&!next.failed&&(sameDock||(old.gateOpen&&next.gateOpen)||(old.variant==="v3"&&next.variant==="v3"&&old.whiteShipReady&&next.whiteShipReady))){
   opts.move(dt,next,old);ticks++;walked+=dt;
  }
 }
 return {state:game.currentState(),ticks,walked};
};
EP07Game.PLAYERS=copy(PLAYERS);EP07Game.PAIRS=copy(PAIRS);
EP07Game.BOARD_CUES=BOARD_CUES;
EP07Game.RULES=Object.freeze({version:"V7.4.2 分场剧本与锁定规则（内部v3兼容名）",stationSeconds:STATION_SECONDS,dockSeconds:DOCK_SECONDS,roundSeconds:1080,end:END,boardingDeadline:BOARD_CUTOFF,initialRoutes:ROUTES.slice(),fourthReturnRoute:"up"});
EP07Game.AUTO=copy(AUTO_V742);EP07Game.AUTO_TEXT=copy(AUTO_TEXT);EP07Game.stationAt=stationAt;EP07Game.correctAt=correctAt;EP07Game.formatTime=fmt;
return EP07Game;
});
