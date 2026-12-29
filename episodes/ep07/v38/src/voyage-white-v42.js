/* Native blue->white boarding rehearsal after the six-key engineering
 * prerequisite is represented by the actual connected mechanism. No score,
 * Game.board, forced receipt, or formal authority is created here. */
(function(G){'use strict';
const IDS=['aye','zhou','cheng','ji','chen','lin'],ORDER=['lin','cheng','ji','zhou','aye','chen'],clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);},angle=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*ease(u),turnTime=(a,b)=>Math.max(.24,1.5*Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))/2.85);
function create(T,opt){
 const {shipObj,whiteObj,actors,castFactory,connected,startRows,grips}=opt,ship=shipObj?.group,white=whiteObj?.group,RM=G.EP07ActorRouteMotion,D=G.EP07VoyageWhiteRouteData;
 if(!ship||!white||!D||!RM||typeof connected!=='function'||!connected()||!Array.isArray(startRows)||typeof grips!=='function'||!G.EP07NativeGraspV41)return{ok:false,reason:'physical connection and actual prior roster required'};
 const headingSample=(route,d,back=false)=>RM.sample(route,d,back,.86);
 const map=new Map(actors.map(a=>[a.name,a])),uuids=new Map([...map].map(([id,a])=>[id,a.uuid])),V=(...p)=>new T.Vector3(...p);
 if(map.size!==12||new Set(uuids.values()).size!==12)return{ok:false,reason:'native 12 roster mismatch'};
 ship.updateWorldMatrix(true,false);white.updateWorldMatrix(true,false);
 const toWhite=p=>white.worldToLocal(ship.localToWorld(V(...p))),base=whiteObj.anchors.gangwayBase,crossing=base[2]-.19,expected=new Map(),plans=new Map();let cursor=.5,prep=null,dualHoldStart=0,chenRelease=0;const actualGrips=grips();if(actualGrips?.length!==2||actualGrips.some(g=>!g.getObjectByName('real_grasp_steel_bar')))return{ok:false,reason:'native two brace bars missing'};
 for(const [k,role] of IDS.entries())for(const side of ['orig','mirror']){const id=side+':'+role,face=side==='orig'?'upper':'lower',p=shipObj.anchors[face==='upper'?'candidateUpper':'candidateLower'][k],r=startRows.find(x=>x.id===id);if(!r||r.face!==face||r.rigUUID&&r.rigUUID!==uuids.get(id)||V(...p).distanceTo(V(...r.local))>.025)return{ok:false,reason:'same prior physical room/layer mismatched '+id};expected.set(id,{face,p:p.slice(),yaw:Number.isFinite(r.yaw)?r.yaw:0});}
 for(const role of ORDER){const id='orig:'+role,points=D[role],route=RM.routeFromSamples(points),timing=RM.timing(route.length,1.45,.50);
  if(role==='aye'){const path=RM.routeFromSamples(D.chenPrep),clock=RM.timing(path.length,1.45,.50),begin=expected.get('orig:chen').p;if(V(...path.points[0]).distanceTo(V(...begin))>.025||V(...path.points.at(-1)).distanceTo(V(.60,1.25,-1.75))>.025)return{ok:false,reason:'Chen actual room-to-brace path mismatch'};prep={route:path,timing:clock,start:cursor,end:cursor+clock.duration};cursor=prep.end+.60;}
  if(role==='chen'){if(!prep||V(...route.points[0]).distanceTo(V(...prep.route.points.at(-1)))>.025)return{ok:false,reason:'Chen must start final crossing from actual blue brace'};dualHoldStart=plans.get('orig:aye').end+.45;chenRelease=dualHoldStart+1.10;cursor=Math.max(cursor,chenRelease+.45+.35);}
  else if(V(...route.points[0]).distanceTo(V(...expected.get(id).p))>.025)return{ok:false,reason:'boarding path did not start in original room '+id};
  // Record the actual segment-plane crossing in the real white coordinate
  // system. Non-blue jumps, reverse recrossings, or out-of-frame entry reject.
  let crossings=[];for(let i=1;i<points.length;i++){const a=toWhite(points[i-1]),b=toWhite(points[i]);if(a.z>crossing&&b.z<=crossing&&b.z<a.z){const f=(a.z-crossing)/(a.z-b.z),x=a.x+(b.x-a.x)*f;if(Math.abs(x-base[0])<.56)crossings.push({distance:route.cumulative[i-1]+(route.cumulative[i]-route.cumulative[i-1])*f,previous:points[i-1],next:points[i],x,z:crossing});}}
  if(crossings.length!==1)return{ok:false,reason:'actual single white boarding-plane crossing missing '+id};
  const final=toWhite(points.at(-1));plans.set(id,{id,route,timing,start:cursor,end:cursor+timing.duration,crossing:crossings[0],whiteEnd:final.toArray()});cursor+=timing.duration+.35;
 }
 // Real 29:42 cue: delay the already physical movement sequence rather
 // than fake a last-frame teleport or slow down a walk. Final rest can
 // continue on white after crossing, still well before 30:00 departure.
 const deadline=98,chen=plans.get('orig:chen');let lo=0,hi=chen.timing.duration;for(let i=0;i<36;i++){const m=(lo+hi)/2;if(chen.timing.measure(m)<chen.crossing.distance)lo=m;else hi=m;}
 const finalCross=chen.start+(lo+hi)/2,delay=97.95-finalCross;if(delay<0)return{ok:false,reason:'actual last crossing misses 29:42'};
 for(const r of plans.values()){r.start+=delay;r.end+=delay;}prep.start+=delay;prep.end+=delay;dualHoldStart+=delay;chenRelease+=delay;cursor+=delay;
 const duration=cursor;if(duration>=116)return{ok:false,reason:'white deck rest exceeds 30:00'};
 let active=false,last=null;const camera=new T.PerspectiveCamera(52,1,.08,2600);
 function sample(t){if(!active)return null;t=clamp(t,0,Math.max(deadline,duration));if([...map].some(([id,r])=>r.uuid!==uuids.get(id)))throw Error('native rig changed');if(t<duration&&!connected())return{ok:false,blocked:'actual white bridge disconnected',scoring:false};
  ship.updateWorldMatrix(true,false);white.updateWorldMatrix(true,false);const rows=[];
  for(const [id] of map){const r=plans.get(id),e=expected.get(id);if(!r){const f=e.face;rows.push({id,rigUUID:uuids.get(id),face:f,frame:'blue',local:e.p.slice(),foot:ship.localToWorld(V(...e.p)),yaw:e.yaw,kind:'idle',amount:1,gaitTime:0});continue;}
   if(id==='orig:chen'&&t<r.start){const v=clamp(t-prep.start,0,prep.timing.duration),d=prep.timing.measure(v),s=headingSample(prep.route,d),walking=t>prep.start&&t<prep.end,brace=t>=prep.end,progress=brace?(t<chenRelease?ease((t-prep.end)/.45):1-ease((t-chenRelease)/.45)):0;
    const first=headingSample(prep.route,0).yaw,lastYaw=headingSample(prep.route,prep.route.length).yaw;
    let yaw=s.yaw;
    if(t<=prep.start)yaw=angle(e.yaw,first,(t-prep.start+turnTime(e.yaw,first))/turnTime(e.yaw,first));
    else if(t<prep.end)yaw=angle(s.yaw,Math.PI,1-(prep.end-t)/turnTime(lastYaw,Math.PI));
    else yaw=Math.PI;
    if(brace&&t>=chenRelease+.45){const target=headingSample(r.route,0).yaw;yaw=angle(Math.PI,target,(t-chenRelease-.45)/turnTime(Math.PI,target));}
    rows.push({id,rigUUID:uuids.get(id),face:'upper',frame:'blue',local:s.position.slice(),foot:ship.localToWorld(V(...s.position)),yaw,kind:walking?'walk':'idle',amount:walking?ease(prep.timing.velocity(v)/.4):1,gaitTime:d/1.1,brace:brace?'blue':null,braceProgress:progress,distance:d,physicalCrossing:false});continue;}
   const elapsed=clamp(t-r.start,0,r.timing.duration),d=r.timing.measure(elapsed),s=headingSample(r.route,d),walking=t>r.start&&t<r.end,onWhite=d>=r.crossing.distance;
   // Stable white-local coordinates after the physical crossing. A person
   // already aboard follows that hull, even if the mother ship later moves.
   const p=onWhite?toWhite(s.position):V(...s.position),final=t>=r.end;
   const local=onWhite&&final?V(...r.whiteEnd):p,owner=onWhite?white:ship,world=owner.localToWorld(local.clone());
   const brace=id==='orig:aye'&&final,progress=brace?ease((t-r.end)/.45):0,first=headingSample(r.route,0).yaw,lastYaw=headingSample(r.route,r.route.length).yaw;
   let yaw=s.yaw;
   if(id==='orig:chen')yaw=angle(Math.PI,s.yaw,(t-chenRelease-.45)/turnTime(Math.PI,first));
   else if(t<=r.start)yaw=angle(e.yaw,first,(t-r.start+turnTime(e.yaw,first))/turnTime(e.yaw,first));
   // Reach the actual brace with the torso already aligned. Do not increase
   // the old 0.45s palm contact time or move the biped foot after arrival.
   if(id==='orig:aye')yaw=angle(yaw,0,1-(r.end-t)/turnTime(lastYaw,0));
   rows.push({id,rigUUID:uuids.get(id),face:'upper',frame:onWhite?'white':'blue',local:local.toArray(),foot:world,yaw:yaw+ship.rotation.y-owner.rotation.y,kind:walking?'walk':'idle',amount:walking?ease(r.timing.velocity(elapsed)/.4):1,gaitTime:d/1.1,distance:d,physicalCrossing:onWhite,brace:brace?'white':null,braceProgress:progress});
  }
  const eye=ship.localToWorld(V(8.4,7.1,-5.9)),aim=ship.localToWorld(V(-.5,1.35,-3.3));camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);
  return last={ok:true,t,rows,stage:'white-native-walk',eye,aim,up:V(0,1,0),quaternion:camera.quaternion.clone(),fov:52,aboard:rows.filter(r=>r.frame==='white').map(r=>r.id),scoring:false,certified:false};
 }
 function apply(q=last){if(!q?.ok)return false;for(const r of q.rows){const owner=r.frame==='white'?white:ship,rig=map.get(r.id),base={position:r.foot,layer:r.face,yaw:owner.rotation.y+r.yaw,kind:r.kind,time:r.gaitTime,amount:r.amount,visible:true,motionPosition:V(...r.local),motionFrame:owner.uuid};castFactory.update(rig,base);
  if(r.brace&&r.braceProgress>0){const blue=r.brace==='blue',hand=blue?'L':'R',bar=actualGrips[blue?1:0].getObjectByName('real_grasp_steel_bar'),a=blue?Math.PI/2:Math.PI,Z=V(Math.cos(a),Math.sin(a),0),X=V(0,0,hand==='L'?-1:1),Y=Z.clone().cross(X),point=bar.localToWorld(Z.clone().multiplyScalar(.04)),worldQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)).premultiply(bar.getWorldQuaternion(new T.Quaternion())),native=castFactory.native(rig),mark=hand==='L'?native.handL:native.handR,progress=r.braceProgress,target=mark.getWorldPosition(V()).lerp(point,progress);
   G.EP07NativeGraspV41.solve(T,castFactory,rig,{...base,kind:'hold',hand,handTargetWorld:target,handTargetsWorld:{[hand]:target},force:true},{[hand]:{point:target,worldQ,curl:1.35,blend:progress}});
  }
 }return true;}
 return{ok:true,kind:'voyage-white-v42',start(){if(active)return false;active=true;return true;},sample,apply,duration,deadline,plans,braceSchedule:{prep,dualHoldStart,chenRelease},dispose(){active=false;},state:()=>({t:last?.t||0,aboard:last?.aboard||[],scoring:false,certified:false,sameRigs:[...map].every(([id,r])=>r.uuid===uuids.get(id))})};
}
G.EP07VoyageWhiteV42={create};
if(typeof module==='object'&&module.exports)module.exports=G.EP07VoyageWhiteV42;
})(globalThis);
