/* V42 persistent same-roster director working track: actual dock/window
 * approaches, nine 150s voyage intervals, final genuine white boarding.
 * No formal API calls or score mutation. Layer placements beyond stated
 * scenes and the voyage choreography are explicitly production inference. */
(function(G){'use strict';
const IDS=['aye','zhou','cheng','ji','chen','lin'],other=f=>f==='upper'?'lower':'upper',clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=x=>{x=clamp(x);return x*x*(3-2*x);},angle=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*ease(u),turnTime=(a,b)=>Math.max(.24,1.5*Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))/2.85);
const START={aye:'lower',zhou:'upper',cheng:'upper',ji:'lower',chen:'upper',lin:'upper'};
const PLAN=[
 [1,1,['chen','aye'],[]],[2,1,['zhou','cheng'],['aye','zhou']],[3,1,['aye','zhou'],['chen']],[4,1,['lin','chen'],[]],[5,1,['cheng','ji'],['ji','lin']],[6,1,['ji','lin'],['chen','aye']],
 [1,2,['chen','aye'],['aye','zhou','lin']],[2,2,[],[]],[3,2,[],[]],[4,2,['lin','chen'],[]]
];
function create(T,opt){
 const {shipObj,whiteObj,actors,castFactory,poseAt,hardware,whiteTick,whiteConnected,whiteGrips,startRows}=opt,ship=shipObj?.group,RM=G.EP07ActorRouteMotion,D=G.EP07ActorRouteData,Dock=G.EP07VoyageDockRouteData;
 if(!ship||!RM||!D||!Dock||!G.EP07VoyageIntervalV42||!G.EP07VoyageWhiteV42||typeof poseAt!=='function'||typeof whiteTick!=='function'||typeof whiteConnected!=='function')return {ok:false,reason:'native route / vessel / mechanism unavailable'};
 const map=new Map(actors.map(r=>[r.name,r])),uuids=new Map([...map].map(([id,r])=>[id,r.uuid])),V=(...a)=>new T.Vector3(...a);
 if(map.size!==12||new Set(uuids.values()).size!==12)return{ok:false,reason:'same twelve rigs required'};
 const face=(id,faces)=>id.startsWith('orig:')?faces[id.split(':')[1]]:other(faces[id.split(':')[1]]),k=id=>IDS.indexOf(id.split(':')[1]),room=(id,f)=>shipObj.anchors[f==='upper'?'candidateUpper':'candidateLower'][k(id)],roomYaw=(id,f)=>{const a=shipObj.anchors[f==='upper'?'candidatePathUpper':'candidatePathLower'][k(id)];return Math.atan2(a[1][0]-a[0][0],a[1][2]-a[0][2]);};
 const faces={...START},stops=PLAN.map(([station,visit,roles,swaps],i)=>{const f={...faces};for(const a of swaps)faces[a]=other(faces[a]);return{index:i,station,visit,roles,swaps,at:i*180,faces:f};});
 function marks(stop){return [...map.keys()].map(id=>{const name=id.split(':')[1],f=face(id,stop.faces),roleIndex=stop.roles.indexOf(name),type=roleIndex<0?'candidate':roleIndex===0?'sender':'receiver',path=roleIndex<0?null:D[type+'-'+(f==='upper'?'A':'B')+'-'+k(id)],p=path?.at(-1)||room(id,f);return{id,rigUUID:uuids.get(id),face:f,local:p.slice(),yaw:type==='sender'?0:type==='receiver'?-Math.PI/2:roomYaw(id,f),stationRole:type};});}
 const initial=marks(stops[0]);if(!Array.isArray(startRows)&&!opt.explicitDirectorFixture)return{ok:false,reason:'actual opening roster required'};
 if(startRows)for(const r of initial){const s=startRows.find(x=>x.id===r.id);if(!s||s.face!==r.face||s.rigUUID&&s.rigUUID!==r.rigUUID||V(...s.local).distanceTo(V(...r.local))>.024)return{ok:false,reason:'first station actual opening mismatch '+r.id};}
 // Persistent physical mechanism object for the entire 30-minute working
 // track; reconfiguration only while stationary and after previous pair end.
 const swap=G.EP07ShipWaterSwap.create(T,shipObj,actors,{height:id=>castFactory.profile(id).height,schedule:[],fromFaces:START});if(!swap.ok)return{ok:false,reason:swap.reason};swap.park();
 const camera=new T.PerspectiveCamera(55,1,.08,2600),dockRoutes=new Map();let active=false,current=null,whiteRun=null,last=null,lastT=-Infinity;
 function setShip(t){const p=poseAt(t);ship.position.set(p.x,p.y??0,p.z);ship.rotation.y=p.yaw;ship.updateWorldMatrix(true,false);return p;}
 const headingSample=(route,d,back=false)=>RM.sample(route,d,back,.86);
 function dockPath(s,id,r){const original=id.startsWith('orig:'),lower=r.face==='lower',logical=s.station===4&&s.visit===1?(lower?'mirror':'original'):(original?'original':'mirror'),circuit=logical==='original'?'Original':'Mirror',key=s.station+'-'+(lower?'B':'A')+'-'+circuit;
 const timedKey=key+'-visit'+s.visit,cached=dockRoutes.get(timedKey);if(cached)return cached;const path=Dock[key];if(!path)return null;
 // The static legacy station markers are not the actual grip assembly.
 // Refuse a new/changed active window until the same measured endpoint
 // has been verified against the real physical V41 receiver knob.
 const native=ship.getObjectByName('actual receiver grip anchor '+r.face+' '+circuit.toLowerCase());
 if(!native)throw Error('native receiving grip absent '+key);
 const G=ship.worldToLocal(native.getWorldPosition(V())),target=V(G.x,lower?-2.458:1.258,G.z+.44);
 if(V(...path.at(-1)).distanceTo(target)>.002)throw Error('unverified actual receiver endpoint '+key);

 // Exact receiving route and section opening window. Preserve the detailed
 // V6.1 retreat cues, never start walking before the key/evidence window.
 // Feet are still on the verified metre path; it is only heading that changes.
 const route=RM.routeFromSamples(path),timing=RM.timing(route.length,1.65,.25),start=4.25,end=start+timing.duration,short=[1,5].includes(s.station),
  back=short?(s.station===1&&s.visit===1?24.50:26.05):(s.station===4?(s.visit===2?24.05:23.30):22.80),returnEnd=short?28.85:26.14;
 if(!s.roles.length||timing.duration>returnEnd-back+1e-6)throw Error('recipient route cannot fit physical retract window '+key);
 const f0=headingSample(route,0).yaw,f1=headingSample(route,route.length).yaw,rev0=headingSample(route,route.length,true).yaw,rev1=headingSample(route,0,true).yaw,
  o={route,timing,start,end,back,returnEnd,f0,f1,rev0,rev1};dockRoutes.set(timedKey,o);return o;}

 function cameraAt(stage,rows){const eye=ship.localToWorld(V(7.6,4.3,19.4)),aim=ship.localToWorld(V(0,-.5,5.6));camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);return{eye,aim,up:V(0,1,0),quaternion:camera.quaternion.clone(),fov:55};}
 function dockRows(stop,u){return marks(stop).map(r=>{
  let p=r.local,yaw=r.yaw,kind='idle',amount=1,gaitTime=0;
  if(r.stationRole==='receiver'){const m=dockPath(stop,r.id,r);if(!m)throw Error('actual station window route missing '+stop.station+'/'+r.id);
   const workYaw=Math.PI,stageYaw=r.yaw;
   const {route,timing,start,end,back,returnEnd,f0,f1,rev0,rev1}=m;
   let d=0,returning=false;
   if(u<=start)yaw=angle(stageYaw,f0,(u-start+turnTime(stageYaw,f0))/turnTime(stageYaw,f0));
   else if(u<end){const e=u-start;d=timing.measure(e);kind='walk';amount=ease(timing.velocity(e)/.35);gaitTime=d/1.1;const q=headingSample(route,d);yaw=q.yaw;
    // Approach the real hatch facing the aperture, not along its tangent.
    yaw=angle(yaw,workYaw,1-(end-u)/Math.min(timing.duration,turnTime(f1,workYaw)));}
   else if(u<=back){d=route.length;yaw=workYaw;}
   else if(u<returnEnd){returning=true;const e=(u-back)/(returnEnd-back)*timing.duration,travel=timing.measure(e);d=route.length-travel;kind='walk';amount=ease(timing.velocity(e)*timing.duration/(returnEnd-back)/.35);gaitTime=travel/1.1;
    yaw=angle(workYaw,headingSample(route,d,true).yaw,(u-back)/turnTime(workYaw,rev0));}
   else{d=0;returning=true;const dur=Math.min(30-returnEnd,turnTime(rev1,stageYaw));yaw=angle(rev1,stageYaw,(u-returnEnd)/dur);}
   p=headingSample(route,d,returning).position;

  }
  return {...r,local:p.slice(),foot:ship.localToWorld(V(...p)),frame:'blue',yaw,kind,amount,gaitTime,roll:r.face==='lower'?Math.PI:0};
 });}
 function clearInterval(){current?.runner.dispose();current=null;}
 function interval(stop,index){if(current?.index===index)return current.runner;clearInterval();const next=stops[index+1],start=stop.at+30,runner=G.EP07VoyageIntervalV42.create(T,{shipObj,actors,castFactory,sharedSwap:swap,fromFaces:stop.faces,previousRoles:stop.roles,nextRoles:next?.roles||[],swaps:stop.swaps,startRows:marks(stop),poseAt:u=>poseAt(start+u),hardware:(h,q)=>hardware?.({...h,dock:false,station:stop.station,visit:stop.visit,elapsed:start+q.t},q)});if(!runner.ok)throw Error(runner.reason);runner.start();current={index,runner};return runner;}
 function sample(t){if(!active)return null;t=clamp(t,0,1782);if([...map].some(([id,r])=>r.uuid!==uuids.get(id)))throw Error('same native roster changed');
  if(t<lastT-1e-7){clearInterval();whiteRun?.dispose();whiteRun=null;swap.park();}lastT=t;
  const i=Math.min(9,Math.floor(t/180)),stop=stops[i],u=t-stop.at;
  if(t>=1684){const finalInterval=interval(stops[9],9);if(!whiteRun){const q=finalInterval.sample(34);if(!q||q.rows.some(r=>r.id.startsWith('orig:')&&r.face!=='upper'))return{ok:false,blocked:'all originals must actually stay on upper blue deck'};
    finalInterval.apply(q);whiteTick(1684);if(!whiteConnected())return{ok:false,blocked:'physical white connection absent'};
    whiteRun=G.EP07VoyageWhiteV42.create(T,{shipObj,whiteObj,actors,castFactory,connected:whiteConnected,startRows:q.rows,grips:whiteGrips});if(!whiteRun.ok){const reason=whiteRun.reason;whiteRun=null;return{ok:false,blocked:reason};}whiteRun.start();}
   setShip(1650);whiteTick(t);const q=whiteRun.sample(t-1684);return last={...q,elapsed:t,station:4,visit:2,stage:'white-native-walk',scoring:false,certified:false};
  }
  if(u>=30){const p=interval(stop,i).sample(u-30);return last={ok:true,...p,elapsed:t,station:stop.station,visit:stop.visit,fromStation:stop.station,nextStation:stops[i+1]?.station??null,scoring:false,certified:false};}
  clearInterval();setShip(t);swap.park();const rows=dockRows(stop,u),hw={dock:true,station:stop.station,visit:stop.visit,elapsed:t,local:u,wing:0,door:0,cell:0,watergateOwnsDoor:false};
  return last={ok:true,t:u,elapsed:t,station:stop.station,visit:stop.visit,stage:stop.roles.length?'native-window-waiting':'solved-dock-no-role-move',rows,hardware:hw,...cameraAt('dock',rows),sameRigs:true,scoring:false,certified:false};
 }
 function apply(q=last){if(!q?.ok)return false;if(q.stage==='white-native-walk'){hardware?.({dock:false,station:4,visit:2,elapsed:q.elapsed,wing:0,door:0,cell:1,watergateOwnsDoor:false},q);return whiteRun.apply(q);}
  if(q.hardware?.dock)hardware?.(q.hardware,q);else return current?.runner.apply(q)??false;
  for(const r of q.rows)castFactory.update(map.get(r.id),{position:r.foot,layer:r.face,yaw:ship.rotation.y+r.yaw,kind:r.kind,time:r.gaitTime,amount:r.amount,visible:true,motionPosition:V(...r.local),motionFrame:ship.uuid});return true;
 }
 return{ok:true,kind:'voyage-series-v42',duration:1782,stops,initial,watergateUUID:swap.group.uuid,start(){if(active)return false;active=true;return true;},sample,apply,dispose(){active=false;clearInterval();whiteRun?.dispose();swap.dispose();},state:()=>({elapsed:last?.elapsed||0,stage:last?.stage||'unstarted',station:last?.station||1,visit:last?.visit||1,aboard:last?.aboard||[],sameRigs:[...map].every(([id,r])=>r.uuid===uuids.get(id)),oneWatergate:swap.group.uuid,physicalCertified:false,scoring:false})};
}
G.EP07VoyageSeriesV42={create,PLAN,START};
if(typeof module==='object'&&module.exports)module.exports=G.EP07VoyageSeriesV42;
})(globalThis);
