/* V40 continuous physical opening rehearsal. All 12 use the same native rigs;
 * the game clock and official keys are never modified. Actual geometry route
 * evidence is retained in opening-route-data.js / opening-route-data-check.cjs.
 * Formal certification remains closed: true key custody, player-controlled
 * water gates and the private observation mechanism are not joined yet.
 */
(function(G){'use strict';
const IDS=['aye','zhou','cheng','ji','chen','lin'],SIX=['chen','aye','zhou','cheng','ji','lin'],PREP=10,DEPLOY=2.5,RETRACT=2.5,WING=2,CELL=.60;
const sign=f=>f==='lower'?-1:1,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function create(T,{station,shipObj,actors,castFactory,centralTransfer,setSampleHardware}={}){
 const map=new Map(actors?.map(r=>[r.name,r])||[]),ship=shipObj?.group,pass=station?.m?.passenger,RM=G.EP07ActorRouteMotion,D=G.EP07OpeningRouteData;
 if(!ship||!pass||!RM||!D||map.size!==12||IDS.some(id=>!map.has('orig:'+id)||!map.has('mirror:'+id)))return {ok:false,reason:'开局连续调度缺少实际蓝船、跳板或12原生身份'};
 const V=(...a)=>new T.Vector3(...a),uuid=Object.fromEntries([...map].map(([id,r])=>[id,r.uuid]));
 const shore=G.EP07OpeningWaterGate.create(T,station.mg,actors);
 const swap=G.EP07ShipWaterSwap.create(T,shipObj,actors,{height:id=>castFactory.profile(id).height});
 if(!shore.ok||!swap.ok)return {ok:false,reason:'水门实体未构建'};
 let teaching=null,swapActivated=false,shoreActivated=false,shoreFinished=false,preflightSample=null,lastNow=null;
 const boardRoutes=new Map(),demoRoutes=new Map(),startRoomYaw=new Map();
 const roomFor=(id,face)=>shipObj.anchors[face==='upper'?'candidateUpper':'candidateLower'][IDS.indexOf(id.split(':')[1])];
 const rowsId=[...map.keys()];
 for(const id of rowsId){
  const data=D[id],route=RM.routeFromSamples(data.points),k=SIX.indexOf(id.split(':')[1]);
  const timing=RM.timing(route.length,1.38,.46),start=(5-k)*.95;
  boardRoutes.set(id,{face:data.face,route,timing,start,end:start+timing.duration});
  startRoomYaw.set(id,RM.sample(route,route.length).yaw);
 }
 // Verification scene: the same two senders occupy distinct real lightlock
 // booths, the two recipients pass along the verified receiver route to
 // the actual paired receiving balcony. No result or route answer inferred.
 for(const [role,type,delay] of [['chen','sender',0],['aye','receiver',1.70]]){
  const k=IDS.indexOf(role);
  for(const original of [true,false]){const id=(original?'orig:':'mirror:')+role,face=original?'lower':'upper',path=G.EP07ActorRouteData?.[type+'-'+(face==='upper'?'A':'B')+'-'+k];
   if(!path||path.length<2)return {ok:false,reason:'缺少真实候验样片角色路径'+id};
   const route=RM.routeFromSamples(path),timing=RM.timing(route.length,1.38,.50);demoRoutes.set(id,{route,timing,face,start:delay,end:delay+timing.duration,type});
  }
 }
 const boardDuration=Math.max(...[...boardRoutes.values()].map(r=>r.end))+.6;
 const demoTravel=Math.max(...[...demoRoutes.values()].map(r=>r.end))+.6;
 const cuts={shoreEnd:shore.duration};
 cuts.boardStart=cuts.shoreEnd+DEPLOY;
 cuts.boardEnd=cuts.boardStart+boardDuration;
 cuts.boardRetractEnd=cuts.boardEnd+RETRACT;
 cuts.demoStart=cuts.boardRetractEnd+WING;
 cuts.sampleStart=cuts.demoStart+demoTravel;
 cuts.sampleEnd=cuts.sampleStart+3;
 cuts.demoReturnStart=cuts.sampleEnd+CELL;
 cuts.demoBackEnd=cuts.demoReturnStart+demoTravel;
 cuts.swapStart=cuts.demoBackEnd+WING;
 cuts.swapEnd=cuts.swapStart+swap.duration;
 cuts.prepareEnd=cuts.swapEnd+PREP;
 const duration=cuts.prepareEnd+.01;
 let state={active:false,time:0,copied:false,completed:0,side:'upper',count:6,kind:'opening-sequence'},lastPose=null,actualSeam={};
 const camera=new T.PerspectiveCamera(52,1,.08,2600);
 // Actor pose construction is ship-local until presentation; no parent/body
 // changes and no teleported room initialization between stages.
 function base(id,p,face,yaw,walking=false,amount=0,gaitTime=0){
  return{id,local:p.slice(),foot:ship.localToWorld(V(...p)),face,yaw,roll:face==='lower'?Math.PI:0,kind:walking?'walk':'idle',amount:walking?amount:1,gaitTime,space:'blue',walking};
 }
 function routeRow(id,r,t,back=false){
  const elapsed=clamp(t-r.start,0,r.timing.duration),d=r.timing.measure(elapsed),m=back?r.route.length-d:d,s=RM.sample(r.route,m,back),velocity=r.timing.velocity(elapsed),moving=t>r.start&&t<r.end;
  return base(id,s.position,r.face,s.yaw,moving,ease(velocity/.40),d/1.1);
 }
 function boardRows(t){return rowsId.map(id=>{const r=routeRow(id,boardRoutes.get(id),t);
  const [x,,z]=r.local;r.frame=z>20.5||Math.abs(x-3.85)>.82&&z>7.0?'shore':z>6.70?'passenger-bridge':'blue';return r;});}
 function roomRow(id){const f=boardRoutes.get(id).face;return base(id,roomFor(id,f),f,startRoomYaw.get(id));}
 function demoRows(t,back=false){
  return rowsId.map(id=>{const r=demoRoutes.get(id);if(!r)return roomRow(id);
   const s=routeRow(id,r,t,back);
   // Smooth head/body turn in the real standing place before travel.
   if(!back&&t<r.start+.24){const yaw=startRoomYaw.get(id),d=Math.atan2(Math.sin(s.yaw-yaw),Math.cos(s.yaw-yaw));s.yaw=yaw+d*ease((t-r.start)/.24);}
   return s;
  });
 }
 function stageAt(t){
  if(t<cuts.shoreEnd)return'shore-watergate';
  if(t<cuts.boardStart)return'deploy-boardwalk';
  if(t<cuts.boardEnd)return'board-blue';
  if(t<cuts.boardRetractEnd)return'retract-boardwalk';
  if(t<cuts.demoStart)return'deploy-sample-wing';
  if(t<cuts.sampleStart)return'walk-to-sample';
  if(t<=cuts.sampleEnd+1e-7)return'three-second-instruction';
  if(t<cuts.demoReturnStart)return'open-sample-cells';
  if(t<cuts.demoBackEnd)return'return-to-candidate';
  if(t<cuts.swapStart)return'retract-sample-wing';
  if(t<cuts.swapEnd)return'blue-watergate';
  if(t<cuts.prepareEnd)return'prepare-ten-seconds';
  return'long-cue';
 }
 function poseCam(eye,aim,fov=52,roll=0){
  camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);camera.quaternion.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),roll));
  return {eye,aim,fov,quaternion:camera.quaternion.clone(),up:V(0,1,0).applyQuaternion(camera.quaternion)};
 }
 function boardCam(t,rows){
  // A clearly labelled director exterior overview from the real quay side.
  // Camera remains outside the hull instead of following an avatar through the roof.
  const f=clamp((t-cuts.boardStart)/boardDuration),eye=ship.localToWorld(V(-1,8.6,30-7*f)),aim=ship.localToWorld(V(-4.1,-.38,12.9));
  return poseCam(eye,aim,60);
 }
 function initTeaching(){
  if(teaching)return true;
  if(!G.EP07PreflightSample?.create)return false;
  teaching=G.EP07PreflightSample.create(T,{shipObj,centralTransfer});
  return teaching?.ok!==false&&typeof teaching?.sample==='function';
 }
 function syncHardware(q=lastPose){
  if(!q)return;
  const t=q.time,stage=q.preflightStage;
  // Stable physical bridge deployed and retracted independently of the main
  // game clock, which remains zero. No actors on span while moving.
  if(stage==='shore-watergate'){pass.update({authorized:false,docked:true,dockProgress:0});shipObj.animation.setPassengerGate(false);setSampleHardware?.(false);return;}
  if(t<cuts.swapStart){
   // The passenger bridge's left handrail physically occupies the later
   // receiver wing. Never deploy the wing until the passenger bridge has
   // fully retracted; all twelve are inside their candidate rooms first.
   const p=t<cuts.boardStart?ease((t-cuts.shoreEnd)/DEPLOY):t<cuts.boardEnd?1:t<cuts.boardRetractEnd?1-ease((t-cuts.boardEnd)/RETRACT):0;
   pass.update({authorized:true,docked:true,dockProgress:p});
   const wing=t>=cuts.boardRetractEnd&&t<cuts.swapStart;
   shipObj.animation.setPassengerGate(p>=.999||wing);
   if(wing){
    const u=t<cuts.demoStart?-15+2*clamp((t-cuts.boardRetractEnd)/WING):t>=cuts.demoBackEnd?-2.5+2*clamp((t-cuts.demoBackEnd)/WING):-7;
    // Both actual private cell leaves close only after the 4 performers have
    // reached their marks, and fully reopen before any returning movement.
    const cell=t<cuts.sampleStart-CELL?1:t<cuts.sampleStart?1-ease((t-cuts.sampleStart+CELL)/CELL):t<=cuts.sampleEnd?0:t<cuts.demoReturnStart?ease((t-cuts.sampleEnd)/CELL):1;
    setSampleHardware?.(true,u,cell);
   }else setSampleHardware?.(false,-7,1);
   return;
  }
  pass.update({authorized:false,docked:true,dockProgress:0});setSampleHardware?.(false);
  // During swap only the ship-side watergate controller owns its gate.
  if(t>=cuts.swapEnd)shipObj.animation.setPassengerGate(false);
 }
 function sample(t,view={}){
  if(!state.active)return null;
  t=clamp(t,0,duration);
  if(rowsId.some(id=>map.get(id)?.uuid!==uuid[id]))throw Error('opening roster changed');
  if(!shoreActivated){shore.start();shoreActivated=true;}
  let q,stage=stageAt(t),rows,cameraPose;
  if(t<cuts.shoreEnd){q=shore.sample(t);state.count=q.count;state.copied=q.copied;
   return lastPose={...q,space:'shore',preflightStage:stage,time:t,phase:q.phase,clock:0,physicalCertified:false,duration};}
  if(!shoreFinished){
   const end=shore.sample(shore.duration);shore.finish();shoreFinished=true;state.count=end.count;state.copied=end.copied;
   for(const r of end.rows){const expected=ship.localToWorld(V(...D[r.id].points[0]));actualSeam[r.id]=r.foot.distanceTo(expected);}
  }
  if(t<cuts.demoStart){rows=boardRows(Math.max(0,Math.min(boardDuration,t-cuts.boardStart)));cameraPose=boardCam(t,rows);}
  else if(t<=cuts.sampleEnd+1e-7){
   rows=demoRows(Math.min(demoTravel,t-cuts.demoStart));
   if(stage==='three-second-instruction'){
    if(initTeaching()){
     const p=teaching.sample(clamp(t-cuts.sampleStart,0,3));preflightSample=p?.status||p;
     if(p?.eye&&p?.aim&&p?.quaternion&&p?.up)cameraPose=p;
    }
    if(!cameraPose)cameraPose=poseCam(ship.localToWorld(V(4.0,3.5,11.4)),ship.localToWorld(V(-1.65,0,6.57)),50);
   }else cameraPose=boardCam(t,rows);
  }else if(t<cuts.swapStart){
   rows=t<cuts.demoBackEnd?demoRows(Math.max(0,t-cuts.demoReturnStart),true):rowsId.map(roomRow);
   cameraPose=boardCam(t,rows);
   if(teaching){const end=teaching.sample(3);preflightSample=end?.status||preflightSample;teaching.dispose?.();teaching=null;}
  }else{
   if(teaching){const end=teaching.sample(3);preflightSample=end?.status||preflightSample;teaching.dispose?.();teaching=null;}
   if(!swapActivated){syncHardware({time:cuts.swapStart,preflightStage:'blue-watergate'});swap.start();swapActivated=true;}
   if(t<cuts.swapEnd){
    q=swap.sample(t-cuts.swapStart,{focus:false});
    return lastPose={...q,preflightStage:stage,time:t,space:'ship',clock:0,physicalCertified:false,duration};
   }
   if(swap.state().active){q=swap.sample(swap.duration);swap.finish();lastPose={...q};}
   rows=lastPose?.rows||rowsId.map(roomRow);
   cameraPose=poseCam(ship.localToWorld(V(4.9,.38,15.2)),ship.localToWorld(V(4.65,-.60,8.1)),55);
   rows=rows.map(r=>({...r,kind:'idle',amount:1,walking:false}));
  }
  state.time=t;state.side=t>=cuts.swapEnd?'upper':'lower';
  return lastPose={...cameraPose,rows,count:12,first:false,copied:true,space:'ship',cameraMode:'section',phase:t>=duration?'complete':'approach',preflightStage:stage,time:t,clock:0,physicalCertified:false,prepareElapsed:Math.max(0,Math.min(PREP,t-cuts.swapEnd)),longCue:t>=cuts.prepareEnd,sampleStatus:preflightSample,duration};
 }
 function applyActors(q,visible=true){
  if(!q)return;
  syncHardware(q);
  // The normal dock renderer resets privacy/inspection geometry each frame.
  // Reapply the one real non-scoring teaching assembly AFTER that reset.
  if(q.preflightStage==='three-second-instruction'&&teaching){teaching.sample(clamp(q.time-cuts.sampleStart,0,3));}
  const rows=new Map(q.rows.map(r=>[r.id,r]));
  for(const [id,rig] of map){const r=rows.get(id);if(!r){rig.visible=false;continue;}
   if(q.space==='shore')G.EP07OpeningWaterGate.applyActor(T,castFactory,rig,r,q.time,station.yaw,visible);
   else if(r.quaternion)swap.applyActor(castFactory,rig,r,q.time,visible);
   else castFactory.update(rig,{position:r.foot,layer:r.face,yaw:ship.rotation.y+r.yaw,kind:r.kind,time:r.gaitTime||q.time,amount:r.amount,visible,motionPosition:V(...r.local),motionFrame:ship.uuid});
  }
 }
 function start(){if(state.active)return false;state={...state,active:true,time:0};lastNow=null;return true;}
 function advance(now){const dt=lastNow===null?0:clamp((now-lastNow)/1000,0,.25);lastNow=now;return sample(Math.min(duration,(lastPose?.time||0)+dt));}
 function finish(){if(!state.active||lastPose?.time<duration)return false;state.active=false;state.completed++;return true;}
 function cancel(){state.active=false;shore.cancel();swap.cancel();teaching?.dispose?.();teaching=null;pass.update({authorized:false,docked:true,dockProgress:0});shipObj.animation.setPassengerGate(false);setSampleHardware?.(false);}
 function dispose(){cancel();swap.dispose();}
 function status(){return {...state,time:lastPose?.time||0,preflightStage:lastPose?.preflightStage||'shore-watergate',cuts:{...cuts},physicalCertified:false,formalClockStarted:false,keyCustodyCertified:false,sampleStatus:preflightSample,actualSeams:{...actualSeam},sameRigs:rowsId.every(id=>map.get(id)?.uuid===uuid[id]),count:lastPose?.count||6,prepareElapsed:lastPose?.prepareElapsed||0,longCue:!!lastPose?.longCue};}
 return {ok:true,kind:'opening-sequence',start,sample,advance,finish,cancel,dispose,applyActors,syncHardware,state:status,duration,cuts,boardRoutes,demoRoutes,actor:id=>map.get(id),rowIDs:rowsId,actualSeam};
}
function duration(T,shipObj){
 const RM=G.EP07ActorRouteMotion,D=G.EP07OpeningRouteData;
 let board=0,demo=0;
 for(const [id,row] of Object.entries(D||{})){const n=RM.routeFromSamples(row.points).length,k=SIX.indexOf(id.split(':')[1]);board=Math.max(board,(5-k)*.95+RM.timing(n,1.38,.46).duration)}
 for(const [role,type,delay] of [['chen','sender',0],['aye','receiver',1.7]])for(const f of ['A','B']){const path=G.EP07ActorRouteData?.[type+'-'+f+'-'+IDS.indexOf(role)];if(path)demo=Math.max(demo,delay+RM.timing(RM.routeFromSamples(path).length,1.38,.50).duration)}
 return 18.4+DEPLOY+board+.6+RETRACT+WING+(demo+.6)*2+3+CELL+WING+G.EP07ShipWaterSwap.duration(T,shipObj)+PREP+.01;
}
G.EP07OpeningSequence={create,duration};if(typeof module==='object'&&module.exports)module.exports=G.EP07OpeningSequence;
})(typeof window!=='undefined'?window:globalThis);
