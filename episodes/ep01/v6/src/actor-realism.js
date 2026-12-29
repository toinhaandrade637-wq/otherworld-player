/* EP01 director-only physical presentation layer.
 * Uses the existing public native cast; no copied mesh, texture, or
 * character-library source. Every contact stays at the original world target.
 * Deterministic from story distance/pose (absolute seeks have no history).
 */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ActorRealism=api;
})(globalThis,function(){
 'use strict';
 const cache=new WeakMap(),stats=new WeakMap();let enabled=true;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const walking=k=>k==='walk'||k==='run'||k==='push';
 const hz=k=>k==='run'?10.9:k==='push'?5.3:7.1;
 // In a half-step the planted foot moves from +stroke to -stroke in the
 // body's frame. Invert the measured sinusoidal stride so world translation
 // is cancelled by equal local stance displacement, instead of skating.
 function phaseFor(distance,half,reverse=false){
  const d=Math.max(0,distance),step=Math.floor(d/half+1e-10),u=clamp(d/half-step,0,1),phase=step*Math.PI+Math.asin(2*u-1);
  return {phase:reverse?-phase:phase,step,u,stance:step%2===0?'R':'L',half};
 }
 function descriptor(T,cast,actor,pose,kind){
  let map=cache.get(actor);if(!map){map={};cache.set(actor,map)}
  if(map[kind])return map[kind];
  const rig=cast.native(actor),model=rig.footL.parent,f=hz(kind),vals=[];
  // Sample the rendered native foot marks, rather than assuming actor-library
  // limb lengths or phase constants. The existing cast is restored below.
  for(let i=0;i<4;i++){
   cast.update(actor,{...pose,kind,amount:1,time:i*Math.PI/(2*f),hand:undefined,handTargetWorld:undefined,handTargetsWorld:undefined,force:true});
   vals.push(rig.footL.position.z-rig.footR.position.z);
  }
  const a=(vals[0]-vals[2])*.5,b=(vals[1]-vals[3])*.5,phase=Math.atan2(a,b),scale=model.getWorldScale(new T.Vector3()).z,half=clamp(Math.hypot(a,b)*scale,.0035,.014);
  return map[kind]={phase,half,hz:f,scale};
 }
 function nativeKind(kind,target,baseY){
  return kind==='floorPress'?(target&&target[1]-baseY>.012?'kneelPress':'prone'):kind;
 }
 function prepare(T,D,q,id,cast,actor,original){
  if(!enabled)return original;
  const p=q.players[id],o={...original};
  if(q.live){
   // Optional distance input from the real locomotion controller. Never
   // replace carrying/pressure/intentional hazard-crossing native poses.
   if(!p.moving||p.target||p.hand||p.transport||p.dangerWalk||!Number.isFinite(p.walkDistance)||!walking(o.kind))return original;
   const d=descriptor(T,cast,actor,o,o.kind),g=phaseFor(p.walkDistance,d.half,false);
   o.time=(g.phase-d.phase)/d.hz;o._realism={g,d,live:true,walkYaw:p.yaw,kind:o.kind};return o;
  }
  const fixed=id==='aye'&&(q.t>=688&&q.t<690||q.t>=1796.9&&q.t<=1798);
  if(fixed){o._realism={fixed:true};return o;}
  if(!p.target&&!p.moving&&p.bridge&&p.bridge.weight>0){
   // No discontinuity between two different deep gestures: the old pose
   // comes back through neutral before the next native pose is blended in.
   const w=p.bridge.weight;
   if(w>.40){o.kind=nativeKind(p.bridge.kind,p.bridge.target,p.y);o.amount=ease((w-.40)/.60)*(o.kind==='prone'?.95:1);}
   else o.amount=ease(1-w/.40)*(p.amount??1);
   o._bridge=p.bridge;
  }
  if(p.moving&&walking(o.kind)&&Number.isFinite(p.travel)&&D.atTravel){
   const d=descriptor(T,cast,actor,o,o.kind),travelYaw=Number.isFinite(p.walkYaw)?p.walkYaw:p.yaw,targetYaw=o.yaw;
   let reverse=false;
   if(p.transport&&p.target){
    // A puller may walk backwards. Align pelvis/feet with one of the two
    // actual route directions; the native hand solver reaches the loop.
    reverse=Math.abs(delta(targetYaw,travelYaw))>Math.PI*.5;
    const base=travelYaw+(reverse?Math.PI:0),twist=clamp(delta(targetYaw,base),-.42,.42);
    o.yaw=base+twist;
   }
   const origin=p.motionOrigin??0,distance=Math.max(0,p.travel-origin),g=phaseFor(distance,d.half,reverse);
   o.time=(g.phase-d.phase)/d.hz;
   o._realism={g,d,origin,limit:p.motionLimit??p.travel,walkYaw:travelYaw,baseYaw:targetYaw,reverse,kind:o.kind};
  }
  return o;
 }
 function visible(o){for(let a=o;a;a=a.parent)if(!a.visible)return false;return true}
 function shoeMeshes(foot){
  const found=[];
  for(const o of foot.children)if(o.isMesh&&(/ shoe$| sandal$/.test(o.name)||o.name==='')&&visible(o)&&o.geometry?.attributes?.position)found.push(o);
  return found;
 }
 function soleY(foot){
  foot.updateWorldMatrix(true,true);let low=Infinity;
  for(const mesh of shoeMeshes(foot)){const p=mesh.geometry.attributes.position,m=mesh.matrixWorld.elements;for(let i=0;i<p.count;i++)low=Math.min(low,m[1]*p.getX(i)+m[5]*p.getY(i)+m[9]*p.getZ(i)+m[13])}
  return low;
 }
 function field(T,v,lo,hi){return v.clone().sub(lo).dot(hi)}
 // Real two-bone retarget in the native rig's own coordinate system. The
 // existing joint lengths and original knee plane are constraints; we do
 // not scale limbs. The existing rendered trouser shell follows the small
 // correction via a local skin blend, not a detached shoe translation.
 function adjustLeg(T,rig,side,wantWorld,maxWorld=.004){
  const foot=side==='L'?rig.footL:rig.footR,model=foot.parent,upper=model.getObjectByName('thigh.'+side),lower=model.getObjectByName('calf.'+side);
  if(!upper||!lower||!foot)return {applied:false,reason:'missing-leg'};
  const oldWorld=foot.getWorldPosition(new T.Vector3()),shift=wantWorld.clone().sub(oldWorld);
  if(shift.length()<.000055)return {applied:false,reason:'already-seated',correction:shift.length()};
  if(shift.length()>maxWorld)shift.setLength(maxWorld);
  const want=model.worldToLocal(oldWorld.clone().add(shift)),H=upper.position.clone(),K=lower.position.clone(),F=foot.position.clone(),L1=H.distanceTo(K),L2=K.distanceTo(F),axis=want.clone().sub(H);
  if(L1<.05||L2<.05||axis.length()<.01)return {applied:false,reason:'invalid-native-length'};
  let reach=axis.length();axis.normalize();const d=clamp(reach,Math.abs(L1-L2)+.00025,L1+L2-.0003);
  const pole=K.clone().sub(H);pole.addScaledVector(axis,-pole.dot(axis));
  if(pole.lengthSq()<1e-7){pole.copy(F).sub(K);pole.addScaledVector(axis,-pole.dot(axis));}
  if(pole.lengthSq()<1e-7)pole.set(0,0,1).addScaledVector(axis,-axis.z);
  pole.normalize();const a=(L1*L1-L2*L2+d*d)/(2*d),bend=Math.sqrt(Math.max(0,L1*L1-a*a)),K2=H.clone().addScaledVector(axis,a).addScaledVector(pole,bend),F2=H.clone().addScaledVector(axis,d);
  const u0=K.clone().sub(H).normalize(),l0=F.clone().sub(K).normalize(),u1=K2.clone().sub(H).normalize(),l1=F2.clone().sub(K2).normalize(),du=new T.Quaternion().setFromUnitVectors(u0,u1),dl=new T.Quaternion().setFromUnitVectors(l0,l1);
  upper.quaternion.premultiply(du);lower.position.copy(K2);lower.quaternion.premultiply(dl);foot.position.copy(F2);
  // The native shell vertices are generated in model space each pose. Apply
  // the very same two limb deltas to the shell. Nearest knee blend avoids
  // trouser discontinuities and keeps the original painted material/maps.
  const shell=model.children.find(o=>o.isMesh&&o.userData?.jointShell&&o.name.includes('/'+side+' articulated trousers'));
  if(shell?.geometry?.attributes?.position){
   const ps=shell.geometry.attributes.position,v=new T.Vector3(),u=new T.Vector3(),l=new T.Vector3(),r=new T.Vector3(),avg=u0.clone().add(l0);
   if(avg.lengthSq()<1e-6)avg.copy(l0);avg.normalize();
   for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i);let k=clamp((r.subVectors(v,K).dot(avg)+.09)/.18,0,1),w=ease(k);
    u.subVectors(v,H).applyQuaternion(du).add(H);l.subVectors(v,K).applyQuaternion(dl).add(K2);u.lerp(l,w);ps.setXYZ(i,u.x,u.y,u.z);}
   ps.needsUpdate=true;shell.geometry.computeVertexNormals();shell.geometry.computeBoundingSphere();
  }
  model.updateWorldMatrix(true,true);
  return{applied:true,correction:shift.length(),reachLimited:Math.abs(reach-d)*model.getWorldScale(new T.Vector3()).y,upperLength: L1,lowerLength:L2,actualWorld:foot.getWorldPosition(new T.Vector3()).toArray()};
 }
 // Fatigue changes the pressing actor's shoulder/chest pose while the
 // hand group stays at the exact native contact. The arm is solved around
 // its fixed palm, not just animated by raising/lowering a wrist icon.
 function pressurePosture(T,rig,q,p){
  const model=rig.footL.parent,chest=rig.head.parent;if(!chest||!p.target)return false;
  const fatigue=(q.t-720)/45,pulse=(t,c,w)=>Math.max(0,1-Math.abs(t-c)/w),strain=.035*Math.sin(q.t*2.2)+.06*pulse(q.t,728,2.7)+.045*pulse(q.t,739,2.1)+.065*pulse(q.t,751,3.2);
  const rot=new T.Quaternion().setFromEuler(new T.Euler(-.12*fatigue*fatigue+strain,.014*Math.sin(q.t*3.5),.044*fatigue+.012*Math.sin(q.t*4),'YXZ'));
  const shift=new T.Vector3(-.016*fatigue,.009*Math.sin(q.t*2.3),-.014*fatigue),C=chest.position.clone(),N=C.clone().add(shift),plans=[];
  for(const side of ['L','R']){
   const U=model.getObjectByName('upper arm.'+side),L=model.getObjectByName('forearm.'+side),F=model.getObjectByName('hand.'+side);if(!U||!L||!F)return false;
   const h=U.position.clone(),k=L.position.clone(),f=F.position.clone(),h2=h.clone().sub(C).applyQuaternion(rot).add(N),len1=h.distanceTo(k),len2=k.distanceTo(f),axis=f.clone().sub(h2),dist=axis.length();
   if(dist>=len1+len2-.0002||dist<=Math.abs(len1-len2)+.0002)return false;
   axis.normalize();let pole=k.clone().sub(h);pole.addScaledVector(axis,-pole.dot(axis));if(pole.lengthSq()<1e-7)return false;pole.normalize();
   const a=(len1*len1-len2*len2+dist*dist)/(2*dist),k2=h2.clone().addScaledVector(axis,a).addScaledVector(pole,Math.sqrt(Math.max(0,len1*len1-a*a)));
   const u0=k.clone().sub(h).normalize(),l0=f.clone().sub(k).normalize(),du=new T.Quaternion().setFromUnitVectors(u0,k2.clone().sub(h2).normalize()),dl=new T.Quaternion().setFromUnitVectors(l0,f.clone().sub(k2).normalize());
   plans.push({side,U,L,h,k,h2,k2,du,dl,u0,l0});
  }
  chest.position.copy(N);chest.quaternion.premultiply(rot);
  for(const r of plans){const {side,U,L,h,k,h2,k2,du,dl,u0,l0}=r;U.position.copy(h2);U.quaternion.premultiply(du);L.position.copy(k2);L.quaternion.premultiply(dl);
   const shell=model.children.find(o=>o.isMesh&&o.userData?.jointShell&&o.name.includes('/'+side+' articulated sleeve'));
   if(shell?.geometry?.attributes?.position){const ps=shell.geometry.attributes.position,v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),avg=u0.clone().add(l0);if(avg.lengthSq()<1e-7)avg.copy(l0);avg.normalize();
    for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i);const w=ease(clamp((d.subVectors(v,k).dot(avg)+.065)/.13,0,1));a.subVectors(v,h).applyQuaternion(du).add(h2);b.subVectors(v,k).applyQuaternion(dl).add(k2);a.lerp(b,w);ps.setXYZ(i,a.x,a.y,a.z);}ps.needsUpdate=true;shell.geometry.computeVertexNormals();shell.geometry.computeBoundingSphere();}
  }
  model.updateWorldMatrix(true,true);return true;
 }
 function palmCorrect(T,cast,actor,pose,target,side){
  let command=target.clone();for(let i=0;i<2;i++){const h=cast.handWorld(actor,side);if(!h)break;let err=target.clone().sub(h);if(err.length()<=.0012||err.length()>.006)break;command.add(err);let off=command.clone().sub(target);if(off.length()>.004)command.copy(target).add(off.setLength(.004));cast.update(actor,{...pose,hand:side,handTargetWorld:command,force:true});}
 }
 function rampPenetration(T,D,q,id,rig,side){
  if(q.live||q.t<88||q.t>=403)return 0;
  const f=side==='L'?rig.footL:rig.footR,model=f.parent,calf=model.getObjectByName('calf.'+side),m=[...shoeMeshes(f)];
  if(calf)for(const o of calf.children)if(o.isMesh&&visible(o)&&o.geometry?.attributes?.position)m.push(o);
  let max=0,v=new T.Vector3();
  for(const o of m){o.updateWorldMatrix(true,false);const p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);if(v.x<-3.865||v.x>-3.785||Math.abs(v.z-.35)>.038)continue;
   const support=D.actorHeight(id,q.t,[v.x,v.z]);if(support>D.floorHeight([v.x,v.z])+.0003)max=Math.max(max,support-v.y);
  }}
  return max;
 }
 function finish(T,D,q,id,cast,actor,pose){
  if(!enabled){stats.set(actor,{scope:'native-reference'});return;}
  if(q.live&&!pose._realism?.live||pose._realism?.fixed){stats.set(actor,{scope:q.live?'native-live':'calibrated-boundary'});return;}
  const p=q.players[id],rig=cast.native(actor),g=pose._realism,result={stance:g?.g?.stance||null,phase:g?.g?.phase??null,feet:{},towFallback:false,bridge:!!pose._bridge};
  if(g&&p.transport&&p.target){
   const target=new T.Vector3(...p.target),h=cast.handWorld(actor,p.hand||'R');
   // Preserve real hand contact first. If this route corner cannot pull
   // with the preferred foot direction, recover the known target-facing
   // pose and avoid forcing an unreachable stance ankle.
   if(!h||h.distanceTo(target)>.00195){const fallback={...pose,yaw:g.baseYaw};cast.update(actor,fallback);palmCorrect(T,cast,actor,fallback,target,p.hand||'R');result.towFallback=true;}
  }
  if(pose._bridge&&!p.target&&!p.moving){
   const b=pose._bridge,side=b.hand||'R',h=cast.handWorld(actor,side);
   if(h&&b.weight>0){const target=h.clone().lerp(new T.Vector3(...b.target),b.weight);cast.update(actor,{...pose,hand:side,handTargetWorld:target,force:true});}
  }
  const model=rig.footL.parent,scale=model.getWorldScale(new T.Vector3()).x;
  for(const side of ['L','R']){
   const foot=side==='L'?rig.footL:rig.footR;let ankle=foot.getWorldPosition(new T.Vector3()),want=ankle.clone(),lo=soleY(foot),floor=q.live?p.y:D.actorHeight(id,q.t,[ankle.x,ankle.z]),plant=false;
   const barefoot=(id==='cheng'&&side==='R'&&q.shoe?.chengR==='loan')||(id==='ji'&&side==='L'&&q.shoe?.jiL==='loan');
   const specialLift=barefoot&&((id==='cheng'&&q.t>=1290&&q.t<1410&&!(globalThis.EP01DirectorEvidence&&q.t>=1311))||(id==='ji'&&q.t>=1311&&q.t<1410));
   if(g&&p.moving&&side===g.g.stance&&!result.towFallback){
    const bodyYaw=Number.isFinite(p.walkYaw)?p.walkYaw:g.walkYaw,lateral=foot.position.x*scale*(g.reverse?-1:1);
    if(g.live){const ahead=(.5-g.g.u)*g.g.half;want.x=p.p[0]+Math.sin(bodyYaw)*ahead+Math.cos(bodyYaw)*lateral;want.z=p.p[1]+Math.cos(bodyYaw)*ahead-Math.sin(bodyYaw)*lateral;floor=p.y;}
    else {const a=D.atTravel(id,Math.min(g.limit,g.origin+(g.g.step+.5)*g.g.half));want.x=a.p[0]+Math.cos(bodyYaw)*lateral;want.z=a.p[1]-Math.sin(bodyYaw)*lateral;floor=D.actorHeight(id,q.t,[want.x,want.z]);}
    plant=true;
   }else if(!p.moving&&!specialLift){
    // Standing/weight-bearing foot stays on its true support surface. A
    // raised kneeling toe or prone foot is not forced flat to the floor.
    plant=!['prone','sit','kneel','kneelPress','floorPress'].includes(pose.kind)||lo<floor+.0014;
   }
   if(specialLift){const amp=id==='ji'?.004:.0026*(globalThis.EP01DirectorEvidence?1-ease((q.t-1307)/4):1),pulse=id==='ji'?.0010*(.5+.5*Math.sin((q.t-1311)*Math.PI*3)):0;want.y=ankle.y+amp+pulse;plant=false;}
   else if(Number.isFinite(lo)){
    if(plant)want.y+=clamp(floor-lo,-.0025,.0025);
    else if(lo<floor-.00020)want.y+=clamp(floor-lo,0,.002);
   }
   let solve=null;if(plant||specialLift||want.y!==ankle.y)solve=adjustLeg(T,rig,side,want,specialLift?.005:.0036);
   const rampBefore=rampPenetration(T,D,q,id,rig,side);let rampAfter=rampBefore;
   if(rampBefore>.00018){for(let j=0;j<3&&rampAfter>.0002;j++){const up=foot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,Math.min(.0034,rampAfter+.0001),0));adjustLeg(T,rig,side,up,.0036);rampAfter=rampPenetration(T,D,q,id,rig,side);}}
   result.feet[side]={plant,floor,sole:soleY(foot),preSole:lo,ankle:foot.getWorldPosition(new T.Vector3()).toArray(),wanted:want.toArray(),solve,rampBefore,rampAfter};
  }
  if(!q.live&&id==='chen'&&q.t>=720&&q.t<=765&&p.target){result.pressureFatigue=pressurePosture(T,rig,q,p);}
  // The neck, not only the root, looks toward its actual subject. Limit
  // anatomical rotation; no target/hand or rule state is altered.
  const head=rig.head;
  if(head&&p.focus&&p.kind!=='prone'&&p.kind!=='floorPress'){
   const focus=head.parent.worldToLocal(new T.Vector3(...p.focus)),d=focus.sub(head.position),yaw=clamp(Math.atan2(d.x,d.z),-.48,.48),pitch=clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.34,.42),w=p.moving?.32:.58;
   head.rotation.y+=delta(yaw,head.rotation.y)*w;head.rotation.x+=delta(pitch,head.rotation.x)*w;
   head.updateWorldMatrix(true,true);
  }
  actor.updateWorldMatrix(true,true);stats.set(actor,result);
 }
 function inspect(actor){return stats.get(actor)||null;}
 return{prepare,finish,inspect,phaseFor,retargetLeg:adjustLeg,setEnabled(value){enabled=!!value;}};
});
