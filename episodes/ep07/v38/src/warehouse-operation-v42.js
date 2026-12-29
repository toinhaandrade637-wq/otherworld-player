/* S6 real single hand crate from existing pallet through receiving,
 * neutral pack/dispatch and hand shelf. The original ship game is untouched.
 * All transforms are island-local metres, gravity +Y on BOTH faces. */
(function(global,f){const api=f();global.EP07WarehouseOperationV42=api;if(typeof module==='object'&&module.exports)module.exports=api;})(globalThis,function(){'use strict';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),e=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,L=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t)),delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),yawOf=(a,b)=>Math.atan2(b[0]-a[0],b[2]-a[2]);
function walkPlan(points,startYaw,endYaw,speed=.78){
 let t=0,yaw=startYaw,segments=[];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],d=Math.hypot(b[0]-a[0],b[2]-a[2]);if(d<.001)continue;
  const wanted=yawOf(a,b),turn=delta(yaw,wanted);
  if(Math.abs(turn)>.01){const len=.32+Math.abs(turn)/1.7;segments.push({kind:'turn',a,b:a,y0:yaw,y1:yaw+turn,t0:t,t1:t+len});t+=len;yaw+=turn;}
  const len=d/speed+.20;segments.push({kind:'walk',a,b,y0:yaw,y1:yaw,t0:t,t1:t+len,d,n:Math.ceil(d/.34)});t+=len;
 }
 const a=points.at(-1),turn=delta(yaw,endYaw);if(Math.abs(turn)>.01){const len=.32+Math.abs(turn)/1.7;segments.push({kind:'turn',a,b:a,y0:yaw,y1:yaw+turn,t0:t,t1:t+len});t+=len;yaw+=turn;}
 function sample(time){const q=segments.find(s=>time<=s.t1)||segments.at(-1);if(!q)return{foot:points[0],yaw:startYaw,kind:'idle'};const u=e((time-q.t0)/(q.t1-q.t0)),p=L(q.a,q.b,u);return{foot:p,yaw:mix(q.y0,q.y1,u),kind:q.kind,u,seg:q};}
 return{points,segments,duration:t,sample};
}
function attach(T,{demo,island,anchors,side,cast}){
 const sx=side,baseDuration=demo.duration,baseTimeline=demo.timeline.slice(),crate=demo.groups.crate,seal=demo.groups.seal,home=demo.mechanical.crateHome,recvX=anchors.cargoTerminal.receipt[0],
 Y=.24,packX=sx*13.20-.10,rp=[recvX+1.13,Y,65.90],entry=[recvX+1.30,Y,65.90],pack=[packX,Y,68.17],packWait=[packX,Y,67.75],shelf=[sx*19.80,Y,63.90],shelfWait=[sx*19.20,Y,63.90],
 // Actual top of packing worktable and empty slot in V41 hand shelf.
 bench=[packX,Y+.87,68.81],shelfBox=[sx*20.42,Y+.941,63.90],
 pickupYaw=-Math.PI*.5,packYaw=0,shelfYaw=sx*Math.PI*.5;
 const p1=walkPlan([rp,[recvX+1.30,Y,65.90],[recvX+1.30,Y,61.75],[sx*11.50,Y,61.75],[sx*11.50,Y,67.70],[sx*11.50,Y,67.75],packWait],pickupYaw,packYaw);
 const p2=walkPlan([packWait,[sx*11.50,Y,67.75],[sx*11.50,Y,65.30],[sx*17.14,Y,65.30],[sx*17.14,Y,63.90],[sx*19.0,Y,63.90],shelfWait],packYaw,shelfYaw);
 const phases=[['receiver_operator_approach',1.4],['receiving_inspection',1.1],['lift_unique_crate',2.4],['carry_to_pack',p1.duration],['set_on_packing_bench',2.0],['close_actual_band_buckle',1.9],['lift_packed_crate',2.0],['carry_to_storage',p2.duration],['set_on_storage_shelf',2.2],['warehouse_finished',1.2]];
 let dur=baseDuration;const timeline=baseTimeline.concat(phases.map(([name,len])=>{const t0=dur;dur+=len;return{name,len,t0,t1:dur}}));
 let rig=null,state=null,running=false,time=0,baseEnd=null,sourcePoint=null;
 const V=(...a)=>new T.Vector3(...a);
 function showActor(){if(!rig){rig=cast.makeWorkOperator(island);rig.userData.neutralWorkOnly=true;}rig.visible=true;return rig;}
 function homeCrate(){if(crate.parent!==demo.groups.payload)demo.groups.payload.add(crate);crate.position.set(...home);crate.rotation.set(0,0,0);seal.rotation.z=.86;crate.updateMatrixWorld(true);}
 function resting(){const p=demo.groups.payload.position;return[p.x+home[0],p.y+home[1],p.z+home[2]];}
 function carryAt(q){return[q.foot[0]+.45*Math.sin(q.yaw),q.foot[1]+.72,q.foot[2]+.45*Math.cos(q.yaw)];}
 // Planted foot centers are fixed along each physical straight floor route;
 // swinging feet clear floor by <8cm. Native leg IK uses actual shoe bounds.
 function feet(pose){
  if(pose.kind==='turn'&&pose.seg){
   const q=pose.seg,turn=q.y1-q.y0,n=Math.max(2,Math.ceil(Math.abs(turn)/.45)),v=clamp(pose.u)*n,k=Math.min(n-1,Math.floor(v)),f=clamp(v-k),stance=k%2===0?1:-1;
   const angle=j=>j<=0?q.y0:j>=n-1?q.y1:mix(q.y0,q.y1,(j+.5)/n);
   return ({side,scale,bounds})=>{
    const planted=side===stance,a=planted?angle(k):mix(angle(k-1),angle(k+1),e(f)),r=a-pose.yaw;
    const X=side*.108*Math.cos(r),Z=-side*.108*Math.sin(r),off=(bounds.min.z+bounds.max.z)*.5,rot=new T.Quaternion().setFromAxisAngle(V(0,1,0),r);
    return {position:V(X/scale-Math.sin(r)*off,(planted?0:.046*Math.sin(Math.PI*f))/scale-bounds.min.y,Z/scale-Math.cos(r)*off),rotation:rot};
   };
  }
  if(pose.kind!=='walk'||!pose.seg){
   return({side,scale,bounds})=>({position:V(side*.108/scale,-bounds.min.y,-(bounds.min.z+bounds.max.z)*.5),rotation:new T.Quaternion()});
  }
  let q=pose.seg,h=q.d/q.n,dist=pose.u*q.d,dir=Math.cos(yawOf(q.a,q.b)-pose.yaw)>=0?1:-1,k=Math.min(q.n-1,Math.floor(dist/h)),f=clamp(dist/h-k),stance=k%2===0?1:-1;
  const center=j=>j<=0?0:j>=q.n-1?q.d:(j+.5)*h;
  return ({side,goal,scale,bounds})=>{
   let planted=side===stance,start=center(k-1),end=center(k+1);
   const at=planted?center(k):mix(start,end,e(f)),lift=planted?0:.075*Math.sin(Math.PI*f);
   return {position:V(side*.108/scale,lift/scale-bounds.min.y,dir*(at-dist)/scale-(bounds.min.z+bounds.max.z)*.5),rotation:new T.Quaternion()};
  }
 }
 function placeCrate(p,yaw){if(crate.parent!==island)island.add(crate);crate.position.set(...p);crate.rotation.set(0,yaw,0);crate.updateWorldMatrix(true,true);}
 function grips(){return {L:demo.groups.gripL.getWorldPosition(V()),R:demo.groups.gripR.getWorldPosition(V())};}
 function placeBetween(a,b,u,lift){ // raise before leaving support, lower only after reaching platform
  let p=L(a,b,e(u));p[1]+=lift*Math.sin(Math.PI*clamp(u));return p;
 }
 // The receiving surfaces are elevated: crate must clear the lip
 // vertically BEFORE its leading edge advances over that physical table
 // or shelf. The porter takes the last measured half step in sync.
 function footStep(a,b,f,yaw){
  const d=Math.hypot(b[0]-a[0],b[2]-a[2]);return{foot:L(a,b,f),yaw,kind:'walk',u:f,seg:{a,b,d,n:Math.max(1,Math.ceil(d/.30))}};
 }
 function platformTransfer(a,b,footA,footB,u){
  const h=b[1]+.075,midA=[a[0],h,a[2]],midB=[b[0],h,b[2]];
  if(u<.28)return{p:L(a,midA,e(u/.28)),foot:footA};
  if(u<.80){let f=e((u-.28)/.52);return{p:L(midA,midB,f),foot:L(footA,footB,f),f,moving:true};}
  return{p:L(midB,b,e((u-.80)/.20)),foot:footB};
 }
 function seek(t){
  time=clamp(t,0,dur);
  if(time<baseDuration){
   baseEnd=null;sourcePoint=null;homeCrate();let s=demo.seek(time);
   // Existing worker waits at the real receiving staff position throughout
   // the mechanical operation, rather than appearing at the crate pickup.
   // Default parked scene (time=0) does not allocate a new person.
   if(time>.0001){
    const a=showActor(),na=cast.native(a);na.stairFootOverride=feet({kind:'idle'});try{cast.update(a,{position:V(...entry),yaw:pickupYaw,layer:'upper',kind:'idle',time,visible:true});}finally{na.stairFootOverride=null;}
   }else if(rig)rig.visible=false;
   state={...s,time,crateCount:1,crateIdentity:crate.userData.cargoIdentity,workStage:'mechanical',storyIndependent:true};return inspect();
  }
  if(!baseEnd){homeCrate();baseEnd=demo.seek(baseDuration);sourcePoint=resting();}const old=baseEnd,source=sourcePoint,phase=timeline.find(q=>q.t0>=baseDuration-1e-6&&time<q.t1)||timeline.at(-1),u=clamp((time-phase.t0)/phase.len),f=e(u);
  let pose={foot:rp,yaw:pickupYaw,kind:'crouch',amount:.98},p=source,yaw=0,holding=true,closed=false;
  const carry1=carryAt({foot:rp,yaw:pickupYaw}),carry2=carryAt({foot:packWait,yaw:packYaw}),carry3=carryAt({foot:shelfWait,yaw:shelfYaw});
  if(phase.name==='receiver_operator_approach'){pose=footStep(entry,rp,f,pickupYaw);holding=false;}
  else if(phase.name==='receiving_inspection'){pose={foot:rp,yaw:pickupYaw,kind:'crouch',amount:.98};}
  else if(phase.name==='lift_unique_crate'){const clear=[source[0],source[1]+.115,source[2]];p=u<.28?L(source,clear,e(u/.28)):L(clear,carry1,e((u-.28)/.72));pose.kind='crouch';pose.amount=mix(.98,.03,e(u));}
  else if(phase.name==='carry_to_pack'){pose=p1.sample(time-phase.t0);p=carryAt(pose);yaw=pose.yaw+Math.PI*.5;}
  else if(phase.name==='set_on_packing_bench'){
   const q=platformTransfer(carry2,bench,packWait,pack,u);pose=q.moving?footStep(packWait,pack,q.f,packYaw):{foot:q.foot,yaw:packYaw,kind:'hold'};p=q.p;yaw=Math.PI*.5;
  }
  else if(phase.name==='close_actual_band_buckle'){pose={foot:pack,yaw:packYaw,kind:'hold'};p=bench;yaw=Math.PI*.5;closed=f>=.999;}
  else if(phase.name==='lift_packed_crate'){
   const q=platformTransfer(carry2,bench,packWait,pack,1-u);pose=q.moving?footStep(pack,packWait,1-q.f,packYaw):{foot:q.foot,yaw:packYaw,kind:'hold'};p=q.p;yaw=Math.PI*.5;closed=true;
  }
  else if(phase.name==='carry_to_storage'){pose=p2.sample(time-phase.t0);p=carryAt(pose);yaw=pose.yaw+Math.PI*.5;closed=true;}
  else if(phase.name==='set_on_storage_shelf'){const q=platformTransfer(carry3,shelfBox,shelfWait,shelf,u);pose=q.moving?footStep(shelfWait,shelf,q.f,shelfYaw):{foot:q.foot,yaw:shelfYaw,kind:'hold'};p=q.p;yaw=shelfYaw+Math.PI*.5;closed=true;}
  else {pose={foot:shelf,yaw:shelfYaw,kind:'hold',amount:1-f};p=shelfBox;yaw=shelfYaw+Math.PI*.5;closed=true;holding=false;}
  // Fully lift from real bed before travel; same identity and exact matrix
  // at mechanical and hand boundaries. Buckle is articulated, not spawned.
  placeCrate(p,yaw);seal.rotation.z=phase.name==='close_actual_band_buckle'?mix(.86,0,f):closed?0:.86;crate.updateWorldMatrix(true,true);
  const actor=showActor(),native=cast.native(actor),G=grips();
  if(phase.name==='close_actual_band_buckle'){G.R=seal.localToWorld(V(.078,0,0));}
  native.stairFootOverride=feet(pose);native.handPoseOverride=holding?{L:{curl:.95},R:{curl:.95}}:null;
  try{cast.update(actor,{position:V(...pose.foot),yaw:pose.yaw,layer:'upper',kind:pose.kind==='turn'?'hold':pose.kind,time:time,amount:pose.amount??1,handTargetsWorld:holding||phase.name==='warehouse_finished'?G:{},force:true,visible:true});}
  finally{native.stairFootOverride=null;native.handPoseOverride=null;}
  const error=holding?{L:cast.contactError(actor,G.L,'L'),R:cast.contactError(actor,G.R,'R')}:null;
  const onReceiver=['receiver_operator_approach','receiving_inspection'].includes(phase.name)||(phase.name==='lift_unique_crate'&&p[1]-source[1]<.005),
   onBench=phase.name==='close_actual_band_buckle'||(phase.name==='set_on_packing_bench'&&u>=.999)||(phase.name==='lift_packed_crate'&&u<=.001),
   onShelf=phase.name==='warehouse_finished'||(phase.name==='set_on_storage_shelf'&&u>=.999);
  state={...old,t:time,time,duration:dur,phase:phase.name,progress:u,workStage:'warehouse',owner:onReceiver?'receiver':onBench?'bench':onShelf?'storage':'operator',support:onReceiver?'pallet':onBench?'table':onShelf?'rack':'both hands',crateLocal:p.slice(),crateYaw:yaw,crateCount:1,crateIdentity:crate.userData.cargoIdentity,foot:pose.foot.slice(),actorYaw:pose.yaw,gripError:error,holding,sealClosed:closed,actorPose:pose.kind,storyIndependent:true};
  return inspect();
 }
 function inspect(){return{...state,duration:dur,running,storyIndependent:true};}
 function cameraAt(){
  if(!state||state.workStage==='mechanical')return demo.cameraAt();
  const p=state.crateLocal,foot=state.foot,phase=state.phase;
  if(phase==='receiving_inspection'||phase==='lift_unique_crate'||phase==='receiver_operator_approach')return{eye:[recvX+1.9,2.22,63.55],target:[recvX+.65,1.05,65.90],fov:48};
  if(phase==='set_on_packing_bench'||phase==='close_actual_band_buckle'||phase==='lift_packed_crate')return{eye:[pack[0]-sx*2.6,2.7,66.5],target:[pack[0],1.15,68.72],fov:48};
  if(phase==='set_on_storage_shelf'||phase==='warehouse_finished')return{eye:[shelf[0]-sx*2.4,2.6,62.2],target:[shelfBox[0],1.2,shelfBox[2]],fov:50};
  return{eye:[foot[0]-2.2*Math.sin(state.actorYaw)+1.45*Math.cos(state.actorYaw),2.65,foot[2]-2.2*Math.cos(state.actorYaw)-1.45*Math.sin(state.actorYaw)],target:[foot[0],1.1,foot[2]],fov:50};
 }
 // Keep previous public machine interface; extended timeline appears in
 // existing machinery demonstration. Never a separate route/game page.
 seek(0);
 return {...demo,baseDuration,duration:dur,timeline,seek,inspect,cameraAt,play(){running=time<dur;return running;},pause(){running=false;return true;},reset(){running=false;return seek(0);},update(dt){if(running)seek(time+clamp(dt,0,.5));if(time>=dur)running=false;return inspect();},get active(){return running;},warehouseQA:{plans:[p1,p2],points:{entry,rp,pack,packWait,shelf,shelfWait,bench,shelfBox},getRig:()=>rig,source:()=>resting(),crate,seal,holdTargets:grips}};
}
return{attach,walkPlan};
});
