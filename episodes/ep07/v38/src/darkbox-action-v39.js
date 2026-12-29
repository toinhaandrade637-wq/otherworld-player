/* Director-only S2 Zhou physical action coupon. Existing rig, lever, slot and
 * K2 asset. The observed current replay selection drives the lever; there is
 * no correct-route lookup, state mutation, score or simulated receipt. */
(function(G){'use strict';function create(T,{ship,rooms,cast,actors,keys}){
 const root=ship.group||ship,V=(...p)=>new T.Vector3(...p),clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,p)=>a.clone().lerp(b,ease(p));
 const actor=actors.find(a=>a.name==='orig:zhou'),key=keys.find(k=>k.name==='ship.key_2'),room=rooms[0],lever=room.parts.selector,knob=room.anchors.selector,slot=room.anchors.keySlot;let saved=null,leftStart=null,status={active:false,certified:false};
 const contacts=[[0,.072],[-.05,.072],[-.10,.075],[-.15,.082],[-.20,.082],[-.25,.082],[-.29,.082]];
 function offset(a){let n=contacts.findIndex(([x])=>a>=x);if(n<=0)return contacts[0][1];let [A,o]=contacts[n-1],[B,p]=contacts[n];return o+(p-o)*(a-A)/(B-A);}
 function restore(){if(saved){const h=saved;saved=null;h.parent.add(key);key.position.copy(h.position);key.quaternion.copy(h.quaternion);key.scale.copy(h.scale);for(let [o,v] of h.visibleChildren)o.visible=v;key.visible=h.visible;key.updateWorldMatrix(true,true);}leftStart=null;status={active:false,certified:false};return status;}
 function showNativeKey(grip){if(!key||!key.getObjectByName('key.grip'))return false;if(!saved){saved={parent:key.parent,position:key.position.clone(),quaternion:key.quaternion.clone(),scale:key.scale.clone(),visible:key.visible,visibleChildren:new Map()};
  // The rack's original display lanyard stays with its rack in this held-key
  // director insert. Never clone or replace the actual cut key geometry.
  key.traverse(o=>{if(o.isMesh&&!o.name.startsWith('Key.')){saved.visibleChildren.set(o,o.visible);o.visible=false;}});root.add(key);}
 key.scale.copy(saved.scale);key.rotation.set(0,room.group.rotation.y,0);const ring=key.getObjectByName('key.grip');key.position.copy(root.worldToLocal(grip.clone())).sub(ring.position.clone().multiply(key.scale).applyQuaternion(key.quaternion));key.visible=true;key.updateWorldMatrix(true,true);return ring.getWorldPosition(V()).distanceTo(grip)<.001;}
 function sample({state:s,track,enabled,physicalFace}={}){const t=Number(s?.elapsed)-189,choice=s?.selections?.original,held=s?.keys?.find(k=>k.id==='K2');
  // V46 director preparation precedes the selection. At 191.65 the
  // physically animated detent reaches its end. This still is a scripted
  // insert, not formal player input or a way of proving identity.
  if(!enabled||!actor||!key||track?.shot!=='send'||track.station!==2||track.visit!==1||s.station!==2||s.visit!==1||!s.docked||t<0||t>=5||physicalFace!=='upper'||(choice&&(choice.route!=='up'||choice.actor!=='zhou'||choice.station!==2||choice.visit!==1))||(t>=2.651&&!choice)||held?.holder!=='zhou'||held?.status!=='held')return restore();
  const W=p=>room.group.localToWorld(V(...p));const p0=room.group.worldToLocal(actor.getWorldPosition(V())),f0=V(0,0,.67),dFoot=V(-.12,0,-.07),f01=f0.clone().addScaledVector(dFoot,T.MathUtils.clamp(p0.clone().sub(f0).dot(dFoot)/dFoot.lengthSq(),0,1));if(p0.distanceTo(f01)>.035)return restore();
  const turn=ease((t-1.65)/1.0),a=-.29*turn;lever.rotation.x=a;room.group.updateWorldMatrix(true,true);
  const K=room.group.worldToLocal(knob.getWorldPosition(V())),contact=K.clone().add(V(0,0,offset(a))),retreat=V(-.045,1.18,.31),front=room.parts.handles[1].getObjectByName('physical_grip_knob_1'),leftCoupon=G.EP07NativeGraspV41?.cylinder(T,front),leftSlot=leftCoupon?room.group.worldToLocal(leftCoupon.point.clone()):V(.06,1.066,.25),rightHold=V(.27,1.20,.31),rightSlot=room.group.worldToLocal(slot.getWorldPosition(V())).add(V(0,.117,0));
  leftStart??=room.group.worldToLocal(cast.handWorld(actor,'L'));let left=t<1.10?mix(leftStart,contact,t/1.10):contact,release=0,phase=t<1.65?'reach':'turn';
  if(t>=2.65&&t<2.82){left=contact;phase='grasp-hold';}
  else if(t>=2.82&&t<3.36){left=mix(contact,retreat,(t-2.82)/.54);phase='release';release=ease((t-2.82)/.54);}
  else if(t>=3.36){left=mix(retreat,leftSlot,(t-3.36)/.88);phase='approach-keyslot';release=1;}
  const right=mix(rightHold,rightSlot,(t-3.26)/1.20),step=ease((t-3.36)/.72),foot=W([-.12*step,0,.67-.07*step]),oldFoot=W([0,0,.67]),aim=W([0,0,0]),yaw=Math.atan2(aim.x-oldFoot.x,aim.z-oldFoot.z),A=ease(t/1.10);
  const walking=t>3.36&&t<4.08,opt={position:foot,yaw,layer:'upper',motionPosition:root.worldToLocal(foot.clone()),motionFrame:'ship',kind:walking?'walk':'hold',hand:'L',handTargetsWorld:{L:W(left.toArray()),R:W(right.toArray())},time:walking?191+step*.14/1.1:191,amount:walking?Math.min(1,Math.sin(Math.PI*step)*2):A,force:true,visible:true};cast.update(actor,opt);
  const pilot=W(right.toArray()),show=showNativeKey(pilot);
  if(show&&G.EP07NativeGraspV41){const R=EP07NativeGraspV41.plate(T,key),nr=cast.native(actor),baseL={worldQ:nr.handL.parent.getWorldQuaternion(new T.Quaternion()),curl:nr.foldL.rotation.x},L=t>=3.5&&leftCoupon?{...leftCoupon,blend:ease((t-3.5)/.75)}:baseL;opt.handTargetsWorld.R=R.point;if(t>=4.24&&leftCoupon)opt.handTargetsWorld.L=leftCoupon.point;EP07NativeGraspV41.solve(T,cast,actor,opt,{R,L});}
  const l=cast.handWorld(actor,'L'),r=cast.handWorld(actor,'R'),rig=cast.native(actor),palm=rig.handL.parent.children.find(o=>o.isMesh&&o.name.endsWith(' palm'));let surface=Infinity,deskClear=Infinity;
  // Actual palm triangles' vertices: a measured skin-to-sphere distance and
  // actual desk footprint clearance, separate from the abstract IK marker.
  const center=knob.getWorldPosition(V());for(let m of [palm,rig.handL.parent.children.find(o=>o.isMesh&&o.name.endsWith(' fingers'))]){if(!m)continue;const p=m.geometry.attributes.position;for(let j=0;j<p.count;j++){const w=m.localToWorld(V().fromBufferAttribute(p,j));if(m===palm)surface=Math.min(surface,w.distanceTo(center)-.029);const q=room.group.worldToLocal(w.clone());if(Math.abs(q.x)<=1.17&&Math.abs(q.z)<=.36)deskClear=Math.min(deskClear,q.y-.82);}}
  status={active:true,certified:false,phase,elapsed:s.elapsed,angle:a,markerError:l.distanceTo(W(left.toArray())),surfaceGap:surface,deskClear,left:l.toArray(),right:r.toArray(),keyUUID:show?key.uuid:null,keyGripError:show?key.getObjectByName('key.grip').getWorldPosition(V()).distanceTo(r):null,foot:foot.toArray(),release,sourceStance:[-.12*step,0,.67-.07*step],source:'director existing replay selection'};return status;
 }
 // Transfer the current native K2 and its *original rack* restore record
 // without moving it or restoring its hidden storage cord. Caller must
 // validate actual seat continuity before claiming custody.
 function surrender(){if(!saved||!status.active||status.phase!=='approach-keyslot'||status.keyUUID!==key.uuid)return null;
  const ticket={key,home:saved,status:{...status}};saved=null;leftStart=null;status={active:false,certified:false};return ticket;}
 return{sample,restore,surrender,status:()=>({...status})};
}
G.EP07DarkboxActionV39={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07DarkboxActionV39;
})(typeof window!=='undefined'?window:globalThis);
