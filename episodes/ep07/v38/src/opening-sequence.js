/* V40 continuous physical opening. All 12 use the same native rigs. The game
 * clock and official keys remain untouched until the completed opening is
 * consumed by the formal entry. The completion certificate is emitted only
 * after the live route has reached the ten-second long cue and finish() has
 * been called by the wall-clock frame loop.
 */
(function(G){'use strict';
const IDS=['aye','zhou','cheng','ji','chen','lin'],SIX=['chen','aye','zhou','cheng','ji','lin'],PREP=10,DEPLOY=2.5,RETRACT=2.5,WING=2,CELL=.60,SHORE_PULL=12.65,SWAP_CAM_LEAD=3.4;
const sign=f=>f==='lower'?-1:1,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function create(T,{station,shipObj,actors,castFactory,centralTransfer,setSampleHardware,carriages,formalCertification=false}={}){
 const map=new Map(actors?.map(r=>[r.name,r])||[]),ship=shipObj?.group,pass=station?.m?.passenger,RM=G.EP07ActorRouteMotion,D=G.EP07OpeningRouteData;
 if(!ship||!pass||!RM||!D||map.size!==12||IDS.some(id=>!map.has('orig:'+id)||!map.has('mirror:'+id)))return {ok:false,reason:'开局连续调度缺少实际蓝船、跳板或12原生身份'};
 const V=(...a)=>new T.Vector3(...a),uuid=Object.fromEntries([...map].map(([id,r])=>[id,r.uuid]));
 const shore=G.EP07OpeningWaterGate.create(T,station.mg,actors);
 const swap=G.EP07ShipWaterSwap.create(T,shipObj,actors,{height:id=>castFactory.profile(id).height});
 if(!shore.ok||!swap.ok)return {ok:false,reason:'水门实体未构建'};
 // The physically parked watergate remains present on the same hull.
 swap.park?.();
 let shoreCameraStart=null,teaching=null,swapActivated=false,shoreActivated=false,shoreFinished=false,preflightSample=null,lastNow=null,swapEndRows=null;
 const boardRoutes=new Map(),demoRoutes=new Map(),readyRoutes=new Map(),startRoomYaw=new Map();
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
  for(const original of [true,false]){const id=(original?'orig:':'mirror:')+role,face=D[id].face,path=G.EP07ActorRouteData?.[type+'-'+(face==='upper'?'A':'B')+'-'+k];
   if(!path||path.length<2)return {ok:false,reason:'缺少真实候验样片角色路径'+id};
   const route=RM.routeFromSamples(path),timing=RM.timing(route.length,1.38,.50);demoRoutes.set(id,{route,timing,face,start:delay,end:delay+timing.duration,type});
   const readyFace=face==='upper'?'lower':'upper',readyPath=G.EP07ActorRouteData?.[type+'-'+(readyFace==='upper'?'A':'B')+'-'+k];if(!readyPath)return{ok:false,reason:'缺少换面后真实就位路径'+id};const readyRoute=RM.routeFromSamples(readyPath),readyTime=RM.timing(readyRoute.length,1.38,.50);readyRoutes.set(id,{route:readyRoute,timing:readyTime,face:readyFace,start:delay,end:delay+readyTime.duration,type});
  }
 }
 const boardDuration=Math.max(...[...boardRoutes.values()].map(r=>r.end))+.6;
 const demoTravel=Math.max(...[...demoRoutes.values()].map(r=>r.end))+.6,readyTravel=Math.max(...[...readyRoutes.values()].map(r=>r.end))+.6;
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
 cuts.readyStart=cuts.swapEnd+WING;
 cuts.readyEnd=cuts.readyStart+readyTravel;
 cuts.prepareStart=cuts.readyEnd+WING;
 cuts.prepareEnd=cuts.prepareStart+PREP;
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
 function readyRows(t){
  // Use the exact final swap frame, not a newly instantiated role roster.
  return swapEndRows.map(r=>{const path=readyRoutes.get(r.id);if(!path)return r;const s=routeRow(r.id,path,t);if(t<path.start+.24){const d=Math.atan2(Math.sin(s.yaw-r.yaw),Math.cos(s.yaw-r.yaw));s.yaw=r.yaw+d*ease((t-path.start)/.24);}return s;});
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
  if(t<cuts.readyStart)return'deploy-ready-wing';
  if(t<cuts.readyEnd)return'walk-to-ready';
  if(t<cuts.prepareStart)return'seal-ready';
  if(t<cuts.prepareEnd)return'prepare-ten-seconds';
  return'long-cue';
 }
 function poseCam(eye,aim,fov=52,roll=0){
  camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);camera.quaternion.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),roll));
  return {eye,aim,fov,quaternion:camera.quaternion.clone(),up:V(0,1,0).applyQuaternion(camera.quaternion)};
 }
 function cameraMix(a,b,v){const u=ease(v),eye=a.eye.clone().lerp(b.eye,u),quaternion=a.quaternion.clone().slerp(b.quaternion,u),distance=a.eye.distanceTo(a.aim)*(1-u)+b.eye.distanceTo(b.aim)*u;return{eye,aim:eye.clone().add(V(0,0,-distance).applyQuaternion(quaternion)),fov:a.fov+(b.fov-a.fov)*u,quaternion,up:V(0,1,0).applyQuaternion(quaternion),distance};}
 // Same-world exterior track: after the character has reached dry shore,
 // pull back through the ocean OUTSIDE the quay before climbing over it.
 // Technical teaching cuts remain intentional, separately labelled.
 function shoreDepartureCam(t){if(!shoreCameraStart)return null;const start=shoreCameraStart,finish=boardCam(cuts.boardStart),u=ease((t-SHORE_PULL)/(cuts.boardStart-SHORE_PULL)),a=ship.worldToLocal(start.eye.clone()),b=ship.worldToLocal(finish.eye.clone()),
  curve=new T.CubicBezierCurve3(a,V(-20,-4.8,12),V(-2,10,14),b),eye=ship.localToWorld(curve.getPoint(u)),distance=start.eye.distanceTo(start.aim)*(1-u)+finish.eye.distanceTo(finish.aim)*u;
  const quaternion=start.quaternion.clone().slerp(finish.quaternion,u),aim=eye.clone().add(V(0,0,-distance).applyQuaternion(quaternion));return{eye,aim,fov:start.fov+(finish.fov-start.fov)*u,quaternion,up:V(0,1,0).applyQuaternion(quaternion)};}
 function approachSwapCam(t,rows){const start=cuts.demoBackEnd-SWAP_CAM_LEAD,span=WING+SWAP_CAM_LEAD,a=boardCam(start,rows),b=swapExteriorCam(),u=ease((t-start)/span),pa=ship.worldToLocal(a.eye.clone()),pb=ship.worldToLocal(b.eye.clone()),curve=new T.CubicBezierCurve3(pa,V(6.7,8.6,23),V(7.4,.38,15.2),pb),q=cameraMix(a,b,(t-start)/span);q.eye=ship.localToWorld(curve.getPoint(u));q.aim=q.eye.clone().add(V(0,0,-q.distance).applyQuaternion(q.quaternion));return q;}
 function swapExteriorCam(){return poseCam(ship.localToWorld(V(4.9,.38,15.2)),ship.localToWorld(V(4.65,-.60,8.1)),55);}
 function boardCam(t,rows){
  // A clearly labelled director exterior overview from the real quay side.
  // Camera remains outside the hull instead of following an avatar through the roof.
  const f=clamp((t-cuts.boardStart)/boardDuration),eye=ship.localToWorld(V(-1,8.6,30-7*f)),aim=ship.localToWorld(V(-4.1,-.38,12.9));
  return poseCam(eye,aim,60);
 }
 function initTeaching(){
  if(teaching)return true;
  if(!G.EP07PreflightSample?.create)return false;
  const fixture=G.EP07PreflightSample.create(T,{shipObj,centralTransfer,carriages:carriages?.()});
  if(!fixture?.ok||typeof fixture.sample!=='function'){
   preflightSample={active:false,error:fixture?.reason||'teaching rig unavailable'};return false;
  }
  teaching=fixture;return true;
 }
 function syncHardware(q=lastPose){
  if(!q)return;
  const t=q.time,stage=q.preflightStage;
  // Stable physical bridge deployed and retracted independently of the main
  // game clock, which remains zero. No actors on span while moving.
  if(stage==='shore-watergate'){pass.update({authorized:false,docked:true,dockProgress:0});shipObj.animation.setPassengerGate(false);setSampleHardware?.(true,-.5,1);return;}
  if(t<cuts.swapStart){
   // The passenger bridge's left handrail physically occupies the later
   // receiver wing. Never deploy the wing until the passenger bridge has
   // fully retracted; all twelve are inside their candidate rooms first.
   const p=t<cuts.boardStart?ease((t-cuts.shoreEnd)/DEPLOY):t<cuts.boardEnd?1:t<cuts.boardRetractEnd?1-ease((t-cuts.boardEnd)/RETRACT):0;
   pass.update({authorized:true,docked:true,dockProgress:p});
   const wing=t>=cuts.boardRetractEnd&&t<cuts.swapStart;
   const gateProgress=wing?(t<cuts.demoStart?ease((t-(cuts.demoStart-.45))/.45):t<cuts.demoBackEnd?1:1-ease((t-cuts.demoBackEnd)/.45)):(p>=.999?1:0);
   if(wing){
    const u=t<cuts.demoStart?-15+2*clamp((t-cuts.boardRetractEnd)/(WING-.45)):t>=cuts.demoBackEnd?-2.5+2*clamp((t-cuts.demoBackEnd-.45)/(WING-.45)):-7;
    // Both actual private cell leaves close only after the 4 performers have
    // reached their marks, and fully reopen before any returning movement.
    const cell=t<cuts.sampleStart-CELL?1:t<cuts.sampleStart?1-ease((t-cuts.sampleStart+CELL)/CELL):t<=cuts.sampleEnd?0:t<cuts.demoReturnStart?ease((t-cuts.sampleEnd)/CELL):1;
    setSampleHardware?.(true,u,cell);
   }else setSampleHardware?.(true,-.5,1);
   if(shipObj.animation.setPassengerGateProgress)shipObj.animation.setPassengerGateProgress(gateProgress);else shipObj.animation.setPassengerGate(gateProgress>=.999);
   return;
  }
  pass.update({authorized:false,docked:true,dockProgress:0});
  if(t<cuts.swapEnd){setSampleHardware?.(true,-.5,1);return;}
  // Following the second actual exchange, the same four actors approach
  // their real booths / fixed receiving balconies before the ten-second hold.
  // Never walk across a retracted passenger bridge or folding wing.
  const u=t<cuts.readyStart?-15+2*clamp((t-cuts.swapEnd)/(WING-.45)):t<cuts.readyEnd?-7:t<cuts.prepareStart?-2.5+2*clamp((t-cuts.readyEnd-.45)/(WING-.45)):-.5;
  setSampleHardware?.(true,u,t<cuts.readyEnd?1:1-ease((t-cuts.readyEnd)/CELL));
  const gp=t<cuts.readyStart?ease((t-(cuts.readyStart-.45))/.45):t<cuts.readyEnd?1:1-ease((t-cuts.readyEnd)/.45);
  if(shipObj.animation.setPassengerGateProgress)shipObj.animation.setPassengerGateProgress(gp);else shipObj.animation.setPassengerGate(gp>=.999);
 }
 function sample(t,view={}){
  if(!state.active)return null;
  t=clamp(t,0,duration);
  if(rowsId.some(id=>map.get(id)?.uuid!==uuid[id]))throw Error('opening roster changed');
  if(!shoreActivated){shore.start();shoreActivated=true;}
  let q,stage=stageAt(t),rows,cameraPose,cameraMode='world',cameraTransit=false;
  if(t>=SHORE_PULL&&!shoreCameraStart){shoreCameraStart=shore.sample(SHORE_PULL);}
  if(t<cuts.shoreEnd){q=shore.sample(t);state.count=q.count;state.copied=q.copied;
   const cam=t>=SHORE_PULL?shoreDepartureCam(t):q;
   return lastPose={...q,...cam,rows:q.rows,space:'shore',preflightStage:stage,time:t,phase:q.phase,cameraMode:q.cameraMode||'follow',cameraTransit:t>=SHORE_PULL||q.phase==='cross',clock:0,physicalCertified:false,duration};}
  if(!shoreFinished){
   const end=shore.sample(shore.duration);shore.finish();shoreFinished=true;state.count=end.count;state.copied=end.copied;
   for(const r of end.rows){const expected=ship.localToWorld(V(...D[r.id].points[0]));actualSeam[r.id]=r.foot.distanceTo(expected);}
  }
  if(t<cuts.demoStart){rows=boardRows(Math.max(0,Math.min(boardDuration,t-cuts.boardStart)));cameraPose=t<cuts.boardStart?shoreDepartureCam(t):boardCam(t,rows);if(t<cuts.boardStart){cameraMode='follow';cameraTransit=true;}}
  else if(t<=cuts.sampleEnd+1e-7){
   rows=demoRows(Math.min(demoTravel,t-cuts.demoStart));
   if(stage==='three-second-instruction'){
    if(initTeaching()){
     const p=teaching.sample(clamp(t-cuts.sampleStart,0,3));preflightSample=p?.status||p;
     if(p?.eye&&p?.aim&&p?.quaternion&&p?.up)cameraPose=p;
    }
    if(!cameraPose)cameraPose=poseCam(ship.localToWorld(V(4.0,3.5,11.4)),ship.localToWorld(V(-1.65,0,6.57)),50);cameraMode='section';
   }else cameraPose=boardCam(t,rows);
  }else if(t<cuts.swapStart){
   rows=t<cuts.demoBackEnd?demoRows(Math.max(0,t-cuts.demoReturnStart),true):rowsId.map(roomRow);
   cameraPose=t>=cuts.demoBackEnd-SWAP_CAM_LEAD?approachSwapCam(t,rows):boardCam(t,rows);
   if(teaching){const end=teaching.sample(3);preflightSample=end?.status||preflightSample;teaching.dispose?.();teaching=null;}
  }else{
   if(teaching){const end=teaching.sample(3);preflightSample=end?.status||preflightSample;teaching.dispose?.();teaching=null;}
   if(!swapActivated){syncHardware({time:cuts.swapStart,preflightStage:'blue-watergate'});swap.start();swapActivated=true;}
   if(t<cuts.swapEnd){
    if(!swap.state().active)swap.start();
    q=swap.sample(t-cuts.swapStart,{focus:false});
    return lastPose={...q,preflightStage:stage,time:t,space:'ship',cameraMode:q.phase==='cross'?'section':'world',clock:0,physicalCertified:false,duration};
   }
   if(swap.state().active){q=swap.sample(swap.duration);swap.finish();swapEndRows=q.rows.map(r=>({...r,kind:'idle',amount:1,walking:false}));}
   if(!swapEndRows)throw Error('second watergate final roster absent');
   rows=readyRows(Math.max(0,Math.min(readyTravel,t-cuts.readyStart)));
   const dest=poseCam(ship.localToWorld(V(4.9,.38,15.2)),ship.localToWorld(V(1.8,-.60,7.7)),55);cameraPose=t<cuts.readyStart?cameraMix(swapExteriorCam(),dest,(t-cuts.swapEnd)/WING):dest;
   if(t>=cuts.readyEnd)rows=rows.map(r=>({...r,kind:'idle',amount:1,walking:false}));
  }
  state.time=t;state.side=t>=cuts.swapEnd?'upper':'lower';
  return lastPose={...cameraPose,rows,count:12,first:false,copied:true,space:'ship',cameraMode,cameraTransit,phase:t>=duration?'complete':'approach',preflightStage:stage,time:t,clock:0,physicalCertified:false,prepareElapsed:Math.max(0,Math.min(PREP,t-cuts.prepareStart)),longCue:t>=cuts.prepareEnd,sampleStatus:preflightSample,duration};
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
 function status(){const sameRigs=rowsId.every(id=>map.get(id)?.uuid===uuid[id]);const longCue=!!lastPose?.longCue;const physicalCertified=formalCertification&&state.completed>0&&longCue&&sameRigs&&rowsId.length===12&&Object.values(actualSeam).every(v=>Number.isFinite(v)&&v<=.08);return {...state,time:lastPose?.time||0,preflightStage:lastPose?.preflightStage||'shore-watergate',cuts:{...cuts},physicalCertified,formalClockStarted:false,keyCustodyCertified:false,sampleStatus:preflightSample,actualSeams:{...actualSeam},sameRigs,count:lastPose?.count||6,prepareElapsed:lastPose?.prepareElapsed||0,longCue,t0Roster:longCue?lastPose.rows.map(r=>({id:r.id,rigUUID:uuid[r.id],face:r.face,frame:'blue',position:r.foot.toArray(),local:r.local,stationRole:readyRoutes.get(r.id)?.type||'candidate',supportedCandidate:true,certified:physicalCertified})):null,identityStaging:'上/下为物理位置，不是身份标记；正式钥匙在 opening 消费后由实体 custody 注册'};}
 return {ok:true,kind:'opening-sequence',start,sample,advance,finish,cancel,dispose,applyActors,syncHardware,state:status,duration,cuts,boardRoutes,demoRoutes,readyRoutes,actor:id=>map.get(id),rowIDs:rowsId,actualSeam};
}
function duration(T,shipObj){
 const RM=G.EP07ActorRouteMotion,D=G.EP07OpeningRouteData;
 let board=0,demo=0;
 for(const [id,row] of Object.entries(D||{})){const n=RM.routeFromSamples(row.points).length,k=SIX.indexOf(id.split(':')[1]);board=Math.max(board,(5-k)*.95+RM.timing(n,1.38,.46).duration)}
 for(const [role,type,delay] of [['chen','sender',0],['aye','receiver',1.7]])for(const f of ['A','B']){const path=G.EP07ActorRouteData?.[type+'-'+f+'-'+IDS.indexOf(role)];if(path)demo=Math.max(demo,delay+RM.timing(RM.routeFromSamples(path).length,1.38,.50).duration)}
 return 18.4+DEPLOY+board+.6+RETRACT+WING+(demo+.6)*2+3+CELL+WING+G.EP07ShipWaterSwap.duration(T,shipObj)+WING+(demo+.6)+WING+PREP+.01;
}
G.EP07OpeningSequence={create,duration};if(typeof module==='object'&&module.exports)module.exports=G.EP07OpeningSequence;
})(typeof window!=='undefined'?window:globalThis);
