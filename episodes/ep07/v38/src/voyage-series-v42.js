/* V42 persistent same-roster director working track: actual dock/window
 * approaches, nine 150s voyage intervals, final genuine white boarding.
 * No formal API calls or score mutation. Layer placements beyond stated
 * scenes and the voyage choreography are explicitly production inference. */
(function(G){'use strict';
const IDS=['aye','zhou','cheng','ji','chen','lin'],other=f=>f==='upper'?'lower':'upper',clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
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
 function dockPath(s,id,r){const original=id.startsWith('orig:'),lower=r.face==='lower',logical=s.station===4&&s.visit===1?(lower?'mirror':'original'):(original?'original':'mirror'),circuit=logical==='original'?'Original':'Mirror',key=s.station+'-'+(lower?'B':'A')+'-'+circuit;
 const cached=dockRoutes.get(key);if(cached)return cached;const path=Dock[key];if(!path)return null;const route=RM.routeFromSamples(path),timing=RM.timing(route.length,1.25,.35),start=4.25,end=start+timing.duration,returnEnd=[1,5].includes(s.station)?28.70:26.0,back=returnEnd-timing.duration;const o={route,timing,start,end,back,returnEnd};dockRoutes.set(key,o);return o;}
 function cameraAt(stage,rows){const eye=ship.localToWorld(V(7.6,4.3,19.4)),aim=ship.localToWorld(V(0,-.5,5.6));camera.position.copy(eye);camera.up.set(0,1,0);camera.lookAt(aim);return{eye,aim,up:V(0,1,0),quaternion:camera.quaternion.clone(),fov:55};}
 function dockRows(stop,u){return marks(stop).map(r=>{
  let p=r.local,yaw=r.yaw,kind='idle',amount=1,gaitTime=0;
  if(r.stationRole==='receiver'){const m=dockPath(stop,r.id,r);if(!m)throw Error('actual station window route missing '+stop.station+'/'+r.id);
   let d=0,returning=false;if(u>m.start){if(u<m.end)d=m.timing.measure(u-m.start);else if(u<m.back)d=m.route.length;else if(u<m.returnEnd){d=m.route.length-m.timing.measure(u-m.back);returning=true;}}
   if(u>=m.returnEnd)d=0;
   if(u>m.start&&u<m.end||u>m.back&&u<m.returnEnd){const elapsed=returning?u-m.back:u-m.start;kind='walk';amount=ease(m.timing.velocity(elapsed)/.35);gaitTime=(returning?m.route.length-d:d)/1.1;}
   const q=RM.sample(m.route,d,returning);p=q.position;if(kind==='walk')yaw=q.yaw;
  }
  return {...r,local:p.slice(),foot:ship.localToWorld(V(...p)),frame:'blue',kind,amount,gaitTime,roll:r.face==='lower'?Math.PI:0};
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
