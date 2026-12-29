/* Continuous, non-scoring 150-second voyage working blocking. Native rigs,
 * true ship-local measured paths, and one reusable physical paired watergate.
 * The placement schedule is a production inference, not quoted screenplay. */
(function(G){'use strict';
const IDS=['aye','zhou','cheng','ji','chen','lin'],other=f=>f==='upper'?'lower':'upper',clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);},angle=(a,b,x)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*ease(x),WING=2,turnTime=(a,b)=>Math.max(.24,1.5*Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))/2.85);
function create(T,opt){
 const {shipObj,actors,castFactory,poseAt,hardware,sharedSwap,fromFaces,previousRoles=[],nextRoles=[],swaps=[],startRows}=opt,ship=shipObj?.group,RM=G.EP07ActorRouteMotion,paths=G.EP07ActorRouteData;
 if(!ship||!RM||!paths||typeof poseAt!=='function'||!sharedSwap?.configureSubset||IDS.some(id=>!['upper','lower'].includes(fromFaces?.[id]))||!Array.isArray(swaps)||new Set(swaps).size!==swaps.length||swaps.some(id=>!IDS.includes(id)))return{ok:false,reason:'missing native voyage prerequisites'};
 for(const r of [previousRoles,nextRoles])if(r.length!==0&&(r.length!==2||r[0]===r[1]||r.some(id=>!IDS.includes(id))))return{ok:false,reason:'invalid actual previous/next roles'};
 const map=new Map(actors.map(r=>[r.name,r])),uuids=new Map([...map].map(([id,r])=>[id,r.uuid]));if(map.size!==12||new Set(uuids.values()).size!==12||IDS.some(id=>!map.has('orig:'+id)||!map.has('mirror:'+id)))return{ok:false,reason:'native roster mismatch'};
 const before={...fromFaces},after={...before};for(const role of swaps)after[role]=other(after[role]);
 const V=(...p)=>new T.Vector3(...p),faceOf=(id,faces)=>id.startsWith('orig:')?faces[id.split(':')[1]]:other(faces[id.split(':')[1]]),k=id=>IDS.indexOf(id.split(':')[1]),room=(id,face)=>shipObj.anchors[face==='upper'?'candidateUpper':'candidateLower'][k(id)];
 const roomYaw=(id,face)=>{const p=shipObj.anchors[face==='upper'?'candidatePathUpper':'candidatePathLower'][k(id)];return Math.atan2(p[1][0]-p[0][0],p[1][2]-p[0][2]);};
 function build(roles,faces,reverse){const M=new Map();for(let i=0;i<roles.length;i++)for(const side of ['orig','mirror']){
  const id=side+':'+roles[i],face=faceOf(id,faces),type=i===0?'sender':'receiver',raw=paths[type+'-'+(face==='upper'?'A':'B')+'-'+k(id)];if(!raw)throw Error('missing measured physical path '+id);
  const route=RM.routeFromSamples(raw),timing=RM.timing(route.length,1.38,.50),workYaw=type==='receiver'?-Math.PI/2:0,from=reverse?workYaw:roomYaw(id,face),to=reverse?roomYaw(id,face):workYaw,
   first=RM.sample(route,reverse?route.length:0,reverse).yaw,last=RM.sample(route,reverse?0:route.length,reverse).yaw,
   turnOut=turnTime(from,first),turnIn=turnTime(last,to),turnStart=0,start=turnOut,end=start+timing.duration,finish=end+turnIn;
  M.set(id,{id,face,type,route,timing,turnStart,start,end,finish,workYaw,reverse,turnOut,turnIn});
 }
 // Never send two separate crew members through the same narrow corridor
 // simultaneously. The two gravity counterparts of a role may move together.
 let offset=0;for(const type of (reverse?['receiver','sender']:['sender','receiver'])){const group=[...M.values()].filter(r=>r.type===type);if(!group.length)continue;
  for(const r of group){r.turnStart+=offset;r.start+=offset;r.end+=offset;r.finish+=offset;}
  offset=Math.max(...group.map(r=>r.finish))+.40;
 }return M;}
 const leaving=build(previousRoles,before,true),arriving=build(nextRoles,after,false),travel=M=>M.size?Math.max(...[...M.values()].map(r=>r.finish))+.35:0,oldTravel=travel(leaving),newTravel=travel(arriving);
 const expected=(roles,faces)=>[...map.keys()].map(id=>{const r=roles.get(id),f=faceOf(id,faces);return{id,face:f,local:(r?r.route.points.at(-1):room(id,f)).slice(),yaw:r?.workYaw??roomYaw(id,f),rigUUID:uuids.get(id)};});
 const initial=expected(leaving,before),final=expected(arriving,after);
 if(startRows){for(const r of initial){const s=startRows.find(x=>x.id===r.id);if(!s||s.face!==r.face||s.rigUUID&&s.rigUUID!==r.rigUUID||V(...s.local).distanceTo(V(...r.local))>.024)return{ok:false,reason:'previous station physical endpoint mismatch '+r.id};}}
 else if(!opt.explicitDirectorFixture)return{ok:false,reason:'actual prior actor endpoint required'};
 if(!sharedSwap.configureSubset(swaps,before))return{ok:false,reason:'watergate is active or identity setup invalid'};
 const swapDuration=swaps.length?sharedSwap.duration:0,cut={leaveStart:leaving.size?WING:0,leaveEnd:(leaving.size?WING:0)+oldTravel};
 cut.swapStart=cut.leaveEnd;cut.swapEnd=cut.swapStart+swapDuration;cut.arriveEnd=150-(arriving.size?WING:0);cut.arriveStart=cut.arriveEnd-newTravel;
 // Find actual walking times at the real passenger door. Keep mechanical
 // wings open only until the recipient has safely returned inside; deploy
 // immediately before the next recipient's actual passage, not all voyage.
 function inverse(profile,d){let a=0,b=profile.duration;for(let i=0;i<30;i++){let m=(a+b)/2;if(profile.measure(m)<d)a=m;else b=m;}return (a+b)/2;}
 function receiverDoorTimes(M,reverse){const arr=[];for(const r of M.values())if(r.type==='receiver'){
  let points=r.route.points,cum=r.route.cumulative,idx=reverse?points.length-1:0;
  if(reverse){while(idx>0&&points[idx][2]>6.45)idx--;}else{while(idx<points.length-1&&points[idx][2]<6.43)idx++;}
  const d=reverse?r.route.length-cum[idx]:cum[idx];arr.push(r.start+inverse(r.timing,d));
 }return arr;}
 const ltimes=receiverDoorTimes(leaving,true),atimes=receiverDoorTimes(arriving,false);
 cut.leaveWingClose=ltimes.length?cut.leaveStart+Math.max(...ltimes)+.25:0;
 cut.leaveWingStow=cut.leaveWingClose+(ltimes.length?WING:0);
 cut.arriveWingStart=atimes.length?Math.max(cut.arriveStart-WING,cut.arriveStart+Math.min(...atimes)-WING-.30):150;
 cut.arriveWingFull=cut.arriveWingStart+ (atimes.length?WING:0);
 cut.swapStart=Math.max(cut.swapStart,cut.leaveWingStow);cut.swapEnd=cut.swapStart+swapDuration;
 if(cut.arriveWingStart<cut.swapEnd+.6||cut.arriveStart<cut.swapEnd+.6)return{ok:false,reason:'150s actual movement envelope exceeded'};
 let active=false,swapStarted=false,swapRows=null,last=null;const camera=new T.PerspectiveCamera(55,1,.08,2600);
 const footRow=(id,p,face,yaw=roomYaw(id,face),kind='idle',amount=1,gaitTime=0)=>({id,rigUUID:uuids.get(id),local:p.slice(),foot:ship.localToWorld(V(...p)),face,frame:'blue',yaw,roll:face==='lower'?Math.PI:0,kind,amount,gaitTime});
 function stable(faces){return [...map.keys()].map(id=>{const f=faceOf(id,faces);return footRow(id,room(id,f),f);});}
 function roleRows(routes,faces,t,reverse){return [...map.keys()].map(id=>{
  const r=routes.get(id),f=faceOf(id,faces);if(!r)return footRow(id,room(id,f),f);
  const v=clamp(t-r.start,0,r.timing.duration),d=r.timing.measure(v),m=reverse?r.route.length-d:d,q=RM.sample(r.route,m,reverse),moving=t>r.start&&t<r.end,from=reverse?r.workYaw:roomYaw(id,f),to=reverse?roomYaw(id,f):r.workYaw;
  if(t<r.start)q.yaw=angle(from,RM.sample(r.route,reverse?r.route.length:0,reverse).yaw,(t-r.turnStart)/r.turnOut);
  else if(t>=r.end)q.yaw=angle(RM.sample(r.route,reverse?0:r.route.length,reverse).yaw,to,(t-r.end)/r.turnIn);
  return footRow(id,q.position,f,q.yaw,moving?'walk':'idle',moving?ease(r.timing.velocity(v)/.4):1,d/1.1);
 });}
 function wingAt(t,start,close){
  if(t<start||t>=close+WING)return{wing:0,door:0};
  if(t<start+WING)return{wing:ease((t-start)/(WING-.45)),door:ease((t-start-WING+.45)/.45)};
  if(t<close)return{wing:1,door:1};
  return{wing:1-ease((t-close-.45)/(WING-.45)),door:1-ease((t-close)/.45)};
 }
 function sample(t){if(!active)return null;t=clamp(t,0,150);if([...map].some(([id,r])=>r.uuid!==uuids.get(id)))throw Error('rig identity changed');
  const p=poseAt(t);ship.position.set(p.x,p.y??0,p.z);ship.rotation.y=p.yaw;ship.updateWorldMatrix(true,false);
  let stage,rows,swapCamera=null,hw={wing:0,door:0,cell:1,watergateOwnsDoor:false};
  if(t<cut.swapStart){stage=t<cut.leaveStart?'depart-wing':t<cut.leaveEnd?'leave-station':'depart-stow';rows=roleRows(leaving,before,Math.max(0,t-cut.leaveStart),true);if(ltimes.length)Object.assign(hw,wingAt(t,0,cut.leaveWingClose));if(leaving.size)hw.cell=ease(t/.6);}
  else if(swaps.length&&t<cut.swapEnd){stage='voyage-watergate';if(!swapStarted){if(!sharedSwap.start())throw Error('water gate busy');swapStarted=true;}const q=sharedSwap.sample(t-cut.swapStart);swapCamera=q;rows=q.rows.map(r=>({...r,rigUUID:uuids.get(r.id),frame:'blue'}));hw.watergateOwnsDoor=true;}
  else{
   if(swaps.length&&!swapRows){if(!swapStarted){if(!sharedSwap.start())throw Error('watergate start');swapStarted=true;}swapRows=sharedSwap.sample(sharedSwap.duration).rows;sharedSwap.finish();}
   if(t<cut.arriveStart){stage=t<cut.arriveWingStart?'rest-on-moving-hull':'arrival-wing';rows=stable(after);if(swapRows){rows=rows.map(r=>{const old=swapRows.find(x=>x.id===r.id),duration=turnTime(old.yaw,r.yaw);return {...r,yaw:angle(old.yaw,r.yaw,(t-cut.swapEnd)/duration)};});}}
   else {stage=t<cut.arriveEnd?'approach-next-window':'arrival-seal';rows=roleRows(arriving,after,Math.max(0,t-cut.arriveStart),false);}
   if(atimes.length)Object.assign(hw,wingAt(t,cut.arriveWingStart,cut.arriveEnd));
   if(arriving.size)hw.cell=t<cut.arriveEnd?1:1-ease((t-cut.arriveEnd)/.6);
  }
  const eye=swapCamera?.eye||ship.localToWorld(V(7.6,4.3,19.4)),aim=swapCamera?.aim||ship.localToWorld(V(0,-.5,5.6));camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);
  return last={t,stage,rows,hardware:hw,eye,aim,quaternion:swapCamera?.quaternion.clone()||camera.quaternion.clone(),up:swapCamera?.up||V(0,1,0),fov:swapCamera?70:55,mother:{x:p.x,z:p.z,yaw:p.yaw},sameRigs:true,scoring:false,certified:false};
 }
 function apply(q=last){if(!q)return false;hardware?.(q.hardware,q);for(const r of q.rows){const rig=map.get(r.id);if(r.quaternion)sharedSwap.applyActor(castFactory,rig,r,q.t,true);else castFactory.update(rig,{position:r.foot,layer:r.face,yaw:ship.rotation.y+r.yaw,kind:r.kind,time:r.gaitTime,amount:r.amount,visible:true,motionPosition:V(...r.local),motionFrame:ship.uuid});}return true;}
 return{ok:true,kind:'voyage-interval-v42',start(){if(active)return false;active=true;return true;},sample,apply,cuts:cut,duration:150,expectedStart:initial,expectedEnd:final,facesAfter:after,dispose(){active=false;if(sharedSwap.state().active)sharedSwap.cancel();sharedSwap.park();},state:()=>({stage:last?.stage||'unstarted',t:last?.t||0,sameRigs:[...map].every(([id,r])=>r.uuid===uuids.get(id)),scoring:false,certified:false})};
}
G.EP07VoyageIntervalV42={create};
if(typeof module==='object'&&module.exports)module.exports=G.EP07VoyageIntervalV42;
})(globalThis);
