/* Deterministic director-only shoe / wrist continuity.
 * Existing public actor meshes are reused. No rule or free-game state is
 * written. A detached shoe has one carrier and a true local contact anchor;
 * it never inherits world transform from an unrelated original ankle.
 */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01DirectorEvidence=api;
})(globalThis,function(){
 'use strict';
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},u=(t,a,b)=>smooth((t-a)/(b-a));
 const timeline=t=>({
  ch:t<1288||t>=1761?'owner':t<1290?'remove':t<1369.88?'chengR':t<1370?'flight':t<1370.70?'ayeFoot':t<1372?'ayeLift':t<1628?'ayeL':t<1630?'return':t<1759?'chengL':'dress',
  ji:t<1305||t>=1799.5?'owner':t<1307?'remove':t<1311?'lend':t<1758.3?'chengFoot':t<1759.4?'removePad':t<1764.8?'waiting':t<1767.2?'ayeLift':t<1796.5?'ayeL':t<1798.2?'staged':t<1799.1?'kick':'jiSeat',
  caught:t>=1496&&t<1539.8,wrist:t>=1503&&t<1518,release:t>=1518&&t<1539.8,
 });
 function flight(a,b,t,dt=.12,g=9.81){
  const x=clamp(t/dt),v0=(b[1]-a[1]+.5*g*dt*dt)/dt;
  return [a[0]+(b[0]-a[0])*x,a[1]+v0*x*dt-.5*g*(x*dt)**2,a[2]+(b[2]-a[2])*x];
 }
 // Carrying arm is directed through a short world-space turn envelope
 // before/after an authored action boundary; the actual native palm,
 // not the detached shoe, is the thing being retargeted.
 const carryBoundaries={aye:[1372,1410,1503,1518,1565,1608,1626],cheng:[1751.1,1751.8,1754.4,1759]};
 function carryYaw(D,id,t,fallback){const b=carryBoundaries[id]?.find(v=>Math.abs(t-v)<.22);if(b==null)return fallback;
   function angleAt(time){const a=D.sample(time).players[id];let y=a.yaw;if(a.target&&!a.faceLocked)y=Math.atan2(a.target[0]-a.p[0],a.target[2]-a.p[1]);if(id==='aye'&&time>=1368&&time<1372)y=0;
    if(a.moving&&a.transport&&a.target){const w=Number.isFinite(a.walkYaw)?a.walkYaw:a.yaw,d=(p,q)=>Math.atan2(Math.sin(p-q),Math.cos(p-q)),base=w+(Math.abs(d(y,w))>Math.PI*.5?Math.PI:0);y=base+clamp(d(y,base),-.42,.42);}return y;}
   const x=angleAt(b-.22),z=angleAt(b+.22);return x+Math.atan2(Math.sin(z-x),Math.cos(z-x))*u(t,b-.22,b+.22);
 }
 // The planned shoe is in a different left hand during the wrist pull.
 // Native dual-arm IK is used without replacing original right contact.
 function prepare(T,D,q,id,cast,a,pose){
  if(q.live)return pose;
  const t=q.t,s=timeline(t),p=q.players[id],P=new T.Vector3(...pose.position.toArray()),v=(x,y,z)=>new T.Vector3(x,y,z);
  const turn=(x,y,z)=>{const a=carryYaw(D,id,t,pose.yaw);return v(P.x+x*Math.cos(a)+z*Math.sin(a),P.y+y,P.z-x*Math.sin(a)+z*Math.cos(a));};
  let left=null,right=null;
  if(id==='cheng'&&t>=1311&&t<1410){cast.native(a).footLiftR=0;if(t<1369.88)pose={...pose,yaw:Math.atan2(.006,-.004)};}
  if(id==='aye'&&t>=1368&&t<1372)pose={...pose,yaw:0};
  if(t>=88&&t<403&&(pose.kind==='prone'||pose.kind==='floorPress'||p.kind==='floorPress'||p.bridge?.kind==='floorPress')&&p.hand!=='L'){
   let rest=turn(.004,.007,.009);rest.y=D.actorHeight(id,t,[rest.x,rest.z])+.0018;left=rest;
  }
  // The folded linen rises after tension is released at 380s. The
  // bridging palm clears its real newly lifted surface, not its former
  // flatter support plane.
  if(t>=88&&t<403&&pose._bridge?.kind==='floorPress'){
    const target=pose._bridge.target.slice();
    target[1]=Math.max(target[1],D.actorHeight(id,t,[target[0],target[2]])+.00145);
    pose={...pose,_bridge:{...pose._bridge,target}};
  }
  if(id==='aye'&&s.ch!=='owner'&&(['ayeLift','ayeFoot','ayeL','return'].includes(s.ch))){
   const lightLift=u(t,1608,1610)*(1-u(t,1618,1620)),carry=turn(.008+.002*lightLift,.016+.004*lightLift,.009+.003*lightLift);
   if(t>=1518&&t<1540.5){const at=v(D.anchors.hook[0]-.020,.014,D.anchors.hook[1]+.003);left=carry.clone().lerp(at,u(t,1518,1518.75)).lerp(carry,u(t,1539.0,1540.5));}
   else if(t>=1627.2){const handoff=v(D.at('aye',t).p[0]+.003,p.y+.020,D.at('aye',t).p[1]+.013);left=carry.lerp(handoff,u(t,1627.2,1628.2));}
   else if(t>=1370.22&&t<1372){const contact=v(.91861,.013103,1.55971);const hover=contact.clone().add(v(0,.003,0));left=t<1370.53?carry.clone().lerp(hover,u(t,1370.22,1370.53)):t<1370.70?hover.lerp(contact,u(t,1370.53,1370.70)):contact.lerp(v(.925,.018,1.562),u(t,1370.70,1372));}
   else if(t>=1372&&t<1372.65)left=v(p.p[0]+.003,p.y+.012,p.p[1]+.008).lerp(carry,u(t,1372,1372.65));
   else left=carry;
  }
  if(id==='cheng'&&(['return','chengL','dress'].includes(s.ch))){
   const carry=turn(.008,.016,.008),handoff=v(p.p[0]-.003,p.y+.020,p.p[1]-.013);
   if(t<1630.8)left=handoff.lerp(carry,u(t,1630,1630.8));
   else left=carry.clone().lerp(v(p.p[0]-.004,p.y+.005,p.p[1]-.008),u(t,1758.55,1760));
  }
  if(id==='aye'&&['ayeLift','ayeL','staged'].includes(s.ji)){
   if(t<1767.2){left=pose.handTargetWorld||v(-3.73529,D.floorHeight([-3.7355,2.934])+.00162,2.93351);pose={...pose,kind:'prone',amount:1-u(t,1765.25,1766.3)};}
   else if(t<1767.8)left=turn(.0039+.0041*u(t,1767.2,1767.8),.0139+.0011*u(t,1767.2,1767.8),.0027+.0053*u(t,1767.2,1767.8));
   else if(t>=1796.25&&t<1796.9)left=turn(.008,.006,.009);else if(t<1796.5)left=turn(.008,.015,.008);
  }
  // Receive on Aye's natural left side: keep the exact right pressure
  // point and turn only slightly from the pressure-facing prone pose.
  if(id==='aye'&&t>=1626.9&&t<1630){
   const meet=v(.9274489023671459,.013987884176221165,1.5407461259819955),from=turn(.008,.016,.009),rest=v(.9362159051531433,.0073977311926404585,1.5491079547798297),
     enter=u(t,1627.05,1628.6),leave=u(t,1629.3,1630),w=enter*(1-leave);
   left=t<1628.6?from.lerp(meet,enter):t<1629.3?meet:meet.lerp(rest,leave);
   pose={...pose,yaw:pose.yaw+Math.atan2(Math.sin(1.7-pose.yaw),Math.cos(1.7-pose.yaw))*w,kind:'prone',amount:.95+.05*w};
  }
  if(id==='cheng'&&t>=1620&&t<1634){
   pose={...pose,_ep01ShoeHandoffCal:u(t,1629.3,1630.35)};
   const meet=v(.9276731371749968,.014881439276325646,1.5382077020506364),
    angle=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k,
    tangent=time=>{const a=D.at(id,time-.16).p,b=D.at(id,time+.16).p;return Math.atan2(b[0]-a[0],b[1]-a[1]);},
    handAt=(yy,x=.006,y=.014,z=.002)=>v(P.x+x*Math.cos(yy)+z*Math.sin(yy),P.y+y,P.z-x*Math.sin(yy)+z*Math.cos(yy));
   if(t<1627.7){
    const first=Math.atan2(-.030,-.014),last=Math.atan2(.026,-.0015),yy=t<1620.35?angle(pose.yaw,first,u(t,1620,1620.35)):angle(tangent(t),last,u(t,1627.35,1627.7));
    pose={...pose,yaw:yy};
    if(t>=1620.35){pose={...pose,kind:'walk',amount:u(t,1620.35,1620.6)*(1-u(t,1627.45,1627.7))};left=handAt(yy);right=handAt(yy,-.006,.014,.002);}
   }else if(t<1630.1){
    const last=Math.atan2(.026,-.0015),first=Math.atan2(-.026,.0015),enter=u(t,1627.7,1628.6),leave=u(t,1629.7,1630.1),yy=t<1628.6?angle(last,0,enter):angle(0,first,leave);
    left=t<1628.6?handAt(yy).lerp(meet,enter):t<1629.7?meet:meet.clone().lerp(handAt(yy),leave);right=handAt(yy,-.006,.014,.002);
    pose={...pose,yaw:yy,kind:'crouch',amount:u(t,1627.7,1628.2)*(1-leave)};
   }else{
    const last=Math.atan2(.030,.014),yy=t<1633.5?angle(tangent(t),last,u(t,1633.15,1633.5)):angle(last,pose.yaw,u(t,1633.5,1634)),blend=u(t,1633.5,1634),oldLeft=left||turn(.008,.016,.008);
    left=handAt(yy).lerp(oldLeft,blend);if(t<1633.5)right=handAt(yy,-.006,.014,.002);pose={...pose,yaw:yy,kind:t<1633.5?'walk':'idle',amount:t<1633.5?u(t,1630.1,1630.35)*(1-u(t,1633.25,1633.5)):u(t,1633.5,1633.75)};
   }
  }
  if(left){
   const worlds={...(pose.handTargetsWorld||{}),L:left};
   if(pose.hand==='R'&&pose.handTargetWorld)worlds.R=pose.handTargetWorld;
   if(right)worlds.R=right;
   if(pose.hand==='L'&&pose.handTargetWorld&&!(id==='aye'&&t>=1370.22&&t<1372))worlds.L=pose.handTargetWorld;
   return {...pose,handTargetsWorld:worlds};
  }
  return pose;
 }
 function create(T,stage,D,cast,actors,shoes){
  const G=new T.Group();G.name='DirectorFootwearEvidence';stage.add(G);
  const flax=new T.MeshStandardMaterial({color:0x998570,roughness:.94});
  const hardware=new T.MeshStandardMaterial({color:0x988466,roughness:.41,metalness:.84});
  const mesh=(name,geom,mat,parent=G)=>{const o=new T.Mesh(geom,mat);o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);return o};
  const eyelet=mesh('ChengRightShoeReflectiveEyelet',new T.TorusGeometry(.00075,.00019,8,24),hardware);
  const pin=mesh('ChengLeftFootLocalTensionBight',new T.TorusGeometry(.0038,.00055,8,32),flax);pin.rotation.x=Math.PI/2;
  const tail=Array.from({length:16},(_,i)=>mesh('ChengRightLace_'+i,new T.CylinderGeometry(.00023,.00023,1,7),flax));
  const chenCord=Array.from({length:14},(_,i)=>mesh('ChenOwnLeftLace_'+i,new T.CylinderGeometry(.00023,.00023,1,7),flax));
  const pinLead=mesh('ChengPinnedBightLead',new T.CylinderGeometry(.00055,.00055,1,8),flax);
  const wristMarker=new T.Group();wristMarker.name='VisibleWristContactAudit';G.add(wristMarker);
  const V=(...a)=>new T.Vector3(...a),F=p=>D.floorHeight([p.x,p.z]),up=V(0,1,0);
  const h=(id,side)=>cast.handWorld(actors[id],side)||V(...D.at(id,0).p);
  const foot=(id,side)=>cast.native(actors[id])['foot'+side];
  function fingerCenter(id,side){const o=actors[id].getObjectByName(id+'/'+side+' fingers');return o?new T.Box3().setFromObject(o,true).getCenter(V()):h(id,side);}
 function footMesh(id,side){return foot(id,side).children.find(o=>o.isMesh&&o.visible&&(/ shoe$| sandal$/.test(o.name)||o.name==='')); }
  function bounds(o){o.geometry.computeBoundingBox();return o.geometry.boundingBox;}
  // Determine actual triangle surface marks by a local vertical ray,
  // not an AABB top corner which may contain no shoe material.
  const marks=new WeakMap(),probeMat=new T.MeshBasicMaterial({side:T.DoubleSide});
  const local=(o,type)=>{
    if(type?.isVector3)return type.clone();
    let m=marks.get(o.geometry);if(!m){m={};marks.set(o.geometry,m)}if(m[type])return m[type].clone();
    const b=bounds(o),x=(b.min.x+b.max.x)*.5,z=type==='heel'?b.min.z+.17*(b.max.z-b.min.z):(b.min.z+b.max.z)*.5+(type==='eye'?.12*(b.max.z-b.min.z):0),top=type!=='sole',y=top?b.max.y:b.min.y;
    const tmp=new T.Mesh(o.geometry,probeMat),dir=V(0,top?-1:1,0),origin=V(x,y+(top?1:-1),z);tmp.updateMatrixWorld(true);
    const r=new T.Raycaster(origin,dir,0,2+b.max.y-b.min.y),hit=r.intersectObject(tmp,false)[0],a=hit?.point||V(x,y,z);
    m[type]=a.clone();return a;
  };
  const mark=(o,type)=>{o.updateWorldMatrix(true,false);return o.localToWorld(local(o,type));};
  const clonePose=o=>{o.updateWorldMatrix(true,false);let p=V(),q=new T.Quaternion(),s=V();o.matrixWorld.decompose(p,q,s);return {p,q,s};};
  function anchor(s,key,pos,quat){
   s.prop.visible=true;s.original.visible=false;s.bare.visible=true;
   const op=clonePose(s.original);s.prop.scale.copy(op.s);s.prop.quaternion.copy(quat||op.q);s.prop.position.set(0,0,0);s.prop.updateMatrixWorld(true);s.prop.position.add(pos.clone().sub(mark(s.prop,key)));s.prop.updateMatrixWorld(true);
  }
  function original(s){const x=clonePose(s.original);s.prop.position.copy(x.p);s.prop.quaternion.copy(x.q);s.prop.scale.copy(x.s);s.prop.visible=true;s.original.visible=false;s.bare.visible=true;s.prop.updateMatrixWorld(true); }
  function follow(s,point,rot){anchor(s,'eye',point,rot);}
  function yaw(id,q){return new T.Quaternion().setFromAxisAngle(up,carryYaw(D,id,q.t,q.players[id].yaw||0));}
  function lerp(a,b,k){return a.clone().lerp(b,clamp(k));}
  function orientation(s,id,q,k=1){return clonePose(s.original).q.slerp(yaw(id,q),clamp(k));}
  function seg(mesh,a,b){const d=b.clone().sub(a);mesh.visible=d.length()>.00001;mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,d.clone().normalize());mesh.scale.set(1,d.length(),1);}
  function drawCord(meshes,points){for(let i=0;i<meshes.length;i++){meshes[i].visible=i<points.length-1;if(meshes[i].visible)seg(meshes[i],points[i],points[i+1]);}}
  function rope(points){drawCord(tail,points);}
  function slack(a,b,n=12,sag=.005){return Array.from({length:n+1},(_,i)=>{let x=i/n,p=lerp(a,b,x);p.y=Math.max(F(p)+.00042,p.y-Math.sin(Math.PI*x)*sag);return p;});}
  const retarget=(id,side,p,max=.005)=>globalThis.EP01ActorRealism?.retargetLeg?.(T,cast.native(actors[id]),side,p,max);
  function supportGap(o){
    o.updateWorldMatrix(true,false);const p=o.geometry.attributes.position,v=V();let low=Infinity;
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);low=Math.min(low,v.y-F(v));}return low;
  }
  // True surface separation: coarse box only selects likely candidates;
  // the final closest point lies on a real indexed/non-indexed triangle.
  function surfaceGap(a,b,limit=28){
    if(!a||!b)return {gap:Infinity};a.updateWorldMatrix(true,false);b.updateWorldMatrix(true,false);
    const box=new T.Box3().setFromObject(b,true),pa=a.geometry.attributes.position,pb=b.geometry.attributes.position,ii=b.geometry.index,candidates=[],v=V(),cl=V(),aa=V(),bb=V(),cc=V(),p=V(),tri=new T.Triangle();
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(a.matrixWorld);const gap=box.distanceToPoint(v);candidates.push({at:v.clone(),gap});}
    candidates.sort((x,y)=>x.gap-y.gap);let best={gap:Infinity};
    for(const c of candidates.slice(0,limit)){const local=b.worldToLocal(c.at.clone()),triCount=(ii?ii.count:pb.count)/3;
      for(let k=0;k<triCount;k++){aa.fromBufferAttribute(pb,ii?ii.getX(k*3):k*3);bb.fromBufferAttribute(pb,ii?ii.getX(k*3+1):k*3+1);cc.fromBufferAttribute(pb,ii?ii.getX(k*3+2):k*3+2);tri.set(aa,bb,cc).closestPointToPoint(local,p);cl.copy(p).applyMatrix4(b.matrixWorld);const d=c.at.distanceTo(cl);if(d<best.gap)best={gap:d,at:c.at.clone(),near:cl.clone()};}
    }
    return best;
  }
  function placePad(s,q){
   const bare=shoes.chengR.bare;bare.visible=true;const f=foot('cheng','R'),rot=f.getWorldQuaternion(new T.Quaternion()),bottom=mark(bare,'sole');
   // Seat the loan's upper surface under the actual bare foot. Its actual
   // lower sole must not go below the room's real support plane.
   anchor(s,'eye',bottom,rot);let sole=mark(s.prop,'sole'),floor=F(sole),gap=supportGap(s.prop);
   if(gap<-.00012||q.t>=1311&&q.t<1410&&!q.players.cheng.moving&&gap>.00020){let desired=f.getWorldPosition(V()).add(V(0,-gap,0));retarget('cheng','R',desired,.0046);anchor(s,'eye',mark(bare,'sole'),f.getWorldQuaternion(new T.Quaternion()));}
   return {sole:mark(s.prop,'sole').toArray(),bare:mark(bare,'sole').toArray(),upper:mark(s.prop,'eye').toArray(),supportGap:supportGap(s.prop)};
  }
  // Rigid upper-body lean around the measured pelvis toward the planted
  // stance, preserving original leg length and all joint rotations. Used
  // only while the other foot is deliberately off support and neither arm
  // is performing a scored contact.
  function balance(id,support,weight=1){
    const rig=cast.native(actors[id]),model=rig.footL.parent,chest=rig.head.parent,thL=model.getObjectByName('thigh.L'),thR=model.getObjectByName('thigh.R');
    if(!chest||!thL||!thR)return null;const pivot=thL.position.clone().add(thR.position).multiplyScalar(.5),stance=rig['foot'+support].position.clone();
    const dir=stance.clone().sub(pivot);dir.y=0;if(dir.lengthSq()<1e-8)return null;dir.normalize();
    const old=chest.position.clone(),rot=new T.Quaternion().setFromUnitVectors(V(0,1,0),V(0,1,0).addScaledVector(dir,.15*weight).normalize());
    const move=o=>{o.position.sub(pivot).applyQuaternion(rot).add(pivot);o.quaternion.premultiply(rot);};
    move(chest);for(const side of ['L','R'])for(const n of ['upper arm.','forearm.','hand.']){let g=model.getObjectByName(n+side);if(g)move(g);}
    for(const o of model.children){if(!o.isMesh||!o.userData?.jointShell||!o.name.includes('articulated sleeve'))continue;const ps=o.geometry.attributes.position,p=V();for(let i=0;i<ps.count;i++){p.fromBufferAttribute(ps,i).sub(pivot).applyQuaternion(rot).add(pivot);ps.setXYZ(i,p.x,p.y,p.z);}ps.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();}
    model.updateWorldMatrix(true,true);return{support,angle:2*Math.acos(clamp(rot.w,-1,1)),hip: model.localToWorld(pivot.clone()).toArray(),chestBefore:model.localToWorld(old).toArray(),chestAfter:chest.getWorldPosition(V()).toArray(),foot:rig['foot'+support].getWorldPosition(V()).toArray()};
  }
  let audit=null,activeChengGrip=null;
  function supportOwnPalmBlock(q){if(q.live||q.t<1796.5||q.t>=1798.14)return null;const ring=stage.getObjectByName('palm_chen');if(!ring)return null;ring.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(ring,true),res={};
    for(const side of ['L','R']){const f=foot('aye',side),meshes=f.children.filter(o=>o.isMesh&&o.visible&&/shoe$|sandal$/.test(o.name));let worst=0;const measure=()=>{let deepest=0;for(const o of meshes){o.updateWorldMatrix(true,false);const ps=o.geometry.attributes.position,p=V();for(let i=0;i<ps.count;i++){p.fromBufferAttribute(ps,i).applyMatrix4(o.matrixWorld);if(p.x<b.min.x||p.x>b.max.x||p.z<b.min.z||p.z>b.max.z||p.y>b.max.y+.0003)continue;const hit=new T.Raycaster(V(p.x,b.max.y+.002,p.z),V(0,-1,0),0,.005).intersectObject(ring,true)[0];if(hit)deepest=Math.max(deepest,hit.point.y-p.y);}}return deepest;};
     const before=measure();let v=before;for(let j=0;j<3&&v>.00005;j++){worst=Math.max(worst,v);retarget('aye',side,f.getWorldPosition(V()).add(V(0,v+.00002,0)),.0012);v=measure();}res[side]={before,after:v,adjusted:worst};}
    return res;
  }
  function render(q){
   if(q.live){G.visible=false;return;}
   const t=q.t,S=timeline(t),ch=shoes.chengR,ji=shoes.jiL;if(!ch||!ji)return;
   G.visible=true;eyelet.visible=pin.visible=pinLead.visible=false;tail.forEach(o=>o.visible=false);chenCord.forEach(o=>o.visible=false);
   const oldLace=stage.getObjectByName('ChenLace');if(oldLace)oldLace.visible=false;
   activeChengGrip=null;audit={t,states:S,ch:null,ji:null,wrist:null,pin:null,balance:{}};
   if(t>=1311&&t<1410&&!q.players.ji.moving&&!q.players.ji.target)audit.balance.ji=balance('ji','R',u(t,1311,1312)*(1-u(t,1408.5,1410)));
   if(t>=1368&&t<1372){const k=u(t,1368,1369.2)*(1-u(t,1370.7,1372));const f=foot('aye','R'),point=f.getWorldPosition(V()).add(V(0,.0028*k,.0025*k));retarget('aye','R',point,.0042);if(!q.players.aye.target)audit.balance.aye=balance('aye','L',k);
     // Move the native ankle forward under the incoming shoe to keep the
     // knee/shin and trouser cuff behind the physical sandal support.
     retarget('aye','R',f.getWorldPosition(V()).add(V(0,.0004*k,.0023*k)),.0042);}
   const chOwner=S.ch==='owner',jiOwner=S.ji==='owner';
   for(const [s,owner] of [[ch,chOwner],[ji,jiOwner]]){s.original.visible=owner;s.bare.visible=!owner;s.prop.visible=!owner;}
   if(!chOwner){
    let p,rot;
    const Hc=h('cheng','R'),Ha=h('aye','L'),Hcl=h('cheng','L'),fore=foot('aye','R').children.find(o=>o.isMesh&&o.visible&&o.name.endsWith(' sandal')),dorsal=fore?mark(fore,'eye'):foot('aye','R').getWorldPosition(V());
    // R11: measured on the real outer sandal plus underlying shoe, not
    // the nominal shin-side inner shoe. The persistent prop pose is in
    // the receiving ankle's local world frame; eye is a real surface mark.
    const catchRot=new T.Quaternion().setFromEuler(new T.Euler(-.24,-Math.PI/2,-.25,'YXZ')),catchScale=clonePose(ch.original).s,
      catchOrigin=foot('aye','R').getWorldPosition(V()).add(V(.0007966832248218,.0013438942101209,.0022277726734124)),
      catchEye=catchOrigin.clone().add(local(ch.prop,'eye').multiply(catchScale).applyQuaternion(catchRot));
    switch(S.ch){
     case 'remove':{const k=u(t,1288,1290),j=u(t,1289.1,1290),r=u(t,1289,1289.7),f=fingerCenter('cheng','R').add(V(0,-.00025,0));p=lerp(lerp(mark(ch.original,'eye'),Hc,k),f,j);rot=orientation(ch,'cheng',q,k).slerp(new T.Quaternion().setFromAxisAngle(up,-.8),r);break;}
     case 'chengR':{
      const k=u(t,1369.15,1369.65),w=u(t,1367.3,1367.8)*(1-u(t,1369.05,1369.55)),f=fingerCenter('cheng','R');
      // Roll the sole away from the rising sleeve while keeping the
      // same real index-side finger contact. Both ends restore the
      // original carry/launch transform smoothly and absolutely.
      p=f.clone().add(V(0,-.00025+.00055*k,0)).lerp(f.clone().add(V(-.0003,-.00055,-.00025)),w);
      rot=new T.Quaternion().setFromAxisAngle(up,-.8*(1-k)).slerp(new T.Quaternion().setFromEuler(new T.Euler(0,-.8,-.65,'YXZ')),w);break;}
     case 'flight':{
      const launchEye=V(.92354952,.02371833,1.58170427),launchQ=new T.Quaternion();
      p=V(...flight(launchEye.toArray(),catchEye.toArray(),t-1369.88,.12));rot=launchQ.slerp(catchRot,u(t,1369.88,1370));break;}
     case 'ayeFoot':p=catchEye;rot=catchRot;break;
     case 'ayeLift':{
      const g=fingerCenter('aye','L').add(V(0,.0003,0));p=lerp(catchEye,g,u(t,1370.70,1370.86));rot=catchRot.slerp(new T.Quaternion().setFromAxisAngle(up,Math.PI),u(t,1370.7,1372));break;}
     case 'ayeL':{const k=1-u(t,1387.8,1389.8);p=lerp(Ha,fingerCenter('aye','L').add(V(0,.0003,0)),k);rot=yaw('aye',q).slerp(new T.Quaternion().setFromAxisAngle(up,Math.PI),k);break;}
     case 'return':p=lerp(Ha,Hcl,u(t,1628,1630));rot=yaw('aye',q).slerp(yaw('cheng',q),u(t,1628,1630));break;
     case 'chengL':p=Hcl;rot=yaw('cheng',q);break;
     case 'dress':p=lerp(Hcl,mark(ch.original,'eye'),u(t,1759,1761));rot=orientation(ch,'cheng',q,1-u(t,1759,1761));break;
    }
    // Catch on the foot's DORSAL surface with the incoming shoe's SOLE;
    // all held states use the eyelet-side grip rather than model origin.
    let transferGrip=null;
    if(t>=1620&&t<1759.6){
     const meetRot=new T.Quaternion(-.16883304053573062,.12479450282908422,.30232959414538796,.9297948983463972),
       eyeLocal=local(ch.prop,'eye'),ayeVertex=V(-.029739022254949177,.06400000303983688,.060717202723012065),heelVertex=V(-.0297184456139874,.1330000013113164,-.05992209538818815),
       f=fingerCenter('aye','L'),aGrip=f.clone().add(V(.0000394314951014,.0000782432727628,.0000886012972201)),
       palm=actors.cheng.getObjectByName('cheng/L palm'),palmPoint=palm.localToWorld(V(-.029269744629274903,-.14226184523899124,-.008971747240750007));
     if(t<1628.6){const k=u(t,1627.05,1628.6),carry=u(t,1620,1621);
      p=lerp(lerp(Ha,f.clone().add(V(0,.0003,0)),carry),aGrip,k);
      rot=yaw('aye',q).slerp(new T.Quaternion().setFromEuler(new T.Euler(.6,-.8,.6,'YXZ')),carry).slerp(meetRot,k);transferGrip=eyeLocal.lerp(ayeVertex,k);}
     else if(t<1629.3){const k=u(t,1629,1629.3);p=lerp(aGrip,palmPoint,k);rot=meetRot;transferGrip=ayeVertex.lerp(heelVertex,k);}
     else {const handRot=cast.native(actors.cheng).handL.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion(-.22489685209842208,-.620025272442634,.2275024295126039,.716402618654148)),gripMix=u(t,1629.3,1629.45),end=u(t,1759,1759.6),oldP=p.clone(),oldRot=rot.clone();
      p=lerp(palmPoint,oldP,end);rot=meetRot.slerp(handRot,gripMix).slerp(oldRot,end);transferGrip=heelVertex.lerp(eyeLocal,end);
     }
    }
    let grip=transferGrip||'eye';if(S.ch==='ayeL'&&!transferGrip){const shift=Math.max(u(t,1387.8,1389.8)*(1-u(t,1409.5,1411.0)),u(t,1606.8,1608)*(1-u(t,1618,1620)));if(shift>0){grip=local(ch.prop,'eye').lerp(local(ch.prop,'heel'),shift);activeChengGrip=grip.clone();}}
    anchor(ch,grip,p,rot);
    const e=mark(ch.prop,'eye');eyelet.position.copy(e);eyelet.quaternion.copy(ch.prop.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));eyelet.visible=true;
    let pts;
    if(t>=1518&&t<1539.8){const k=V(D.anchors.hook[0]-.012,.010,D.anchors.hook[1]-.0045),ring=Array.from({length:9},(_,i)=>{let a=i*Math.PI/4;return k.clone().add(V(.00145*Math.cos(a),.0002,.00145*Math.sin(a)));});pts=[e,...ring,e.clone().add(V(-.002,-.002,.004))];}
    else {const b=ch.prop.localToWorld(local(ch.prop,'eye').add(V(-.24,-.08,.14)));const v=b.clone().sub(e).normalize();pts=slack(e,e.clone().addScaledVector(v,.033),16,.0037);}
    rope(pts);
    audit.ch={eye:e.toArray(),sole:mark(ch.prop,'sole').toArray(),anchor:p.toArray(),holder:S.ch==='ayeL'?'aye:L':S.ch==='chengR'?'cheng:R':S.ch==='chengL'?'cheng:L':S.ch,laceStart:pts[0].toArray(),laceLength:pts.slice(1).reduce((n,b,i)=>n+b.distanceTo(pts[i]),0),footDorsal:dorsal.toArray(),gripAnchor:mark(ch.prop,grip).toArray(),gripType:activeChengGrip?'heel-blend':grip};
   }
   if(!jiOwner){
    let p,rot=yaw('ji',q),key='eye';
    const J=h('ji','R'),A=h('aye','L'),C=h('cheng','R'),pick=V(-3.7355,D.floorHeight([-3.7355,2.934]),2.934),stageP=V(-3.6595,D.floorHeight([-3.6595,2.949]),2.949);
    const padBottom=mark(shoes.chengR.bare,'sole'),waitQ=yaw('cheng',q),scale=clonePose(ji.original).s,
      pickEye=pick.clone().add(local(ji.prop,'eye').sub(local(ji.prop,'sole')).multiply(scale).applyQuaternion(waitQ));
    switch(S.ji){
     case 'remove':p=lerp(mark(ji.original,'eye'),J,u(t,1305,1307));rot=orientation(ji,'ji',q,u(t,1305,1307));break;
     case 'lend':p=lerp(J,padBottom,u(t,1307,1311));rot=yaw('ji',q).slerp(foot('cheng','R').getWorldQuaternion(new T.Quaternion()),u(t,1307,1311));break;
     case 'chengFoot':audit.ji=placePad(ji,q);break;
     case 'removePad':p=lerp(padBottom,pickEye,u(t,1758.3,1759.4));rot=foot('cheng','R').getWorldQuaternion(new T.Quaternion()).slerp(yaw('cheng',q),u(t,1758.3,1759.4));break;
     case 'waiting':p=pick;key='sole';rot=waitQ;break;
     case 'ayeLift':p=A;rot=waitQ.slerp(yaw('aye',q),u(t,1764.8,1767.2));break;
     case 'ayeL':p=A;rot=yaw('aye',q);break;
     case 'staged':{
      const k=u(t,1796.5,1796.9),held=yaw('aye',q),staged=new T.Quaternion().setFromAxisAngle(up,Math.PI*.5);
      const scale=clonePose(ji.original).s,soleOffset=local(ji.prop,'sole').sub(local(ji.prop,'eye')).multiply(scale).applyQuaternion(held);
      p=lerp(A.clone().add(soleOffset),stageP,k);key='sole';rot=held.slerp(staged,k);
      break;}
     case 'kick':{
      key='sole';const end=V(-3.697,D.floorHeight([-3.697,2.949]),2.949),x=clamp((t-1798.2)/.90),slide=1-(1-x)**2;
      p=lerp(stageP,end,slide);rot=new T.Quaternion().setFromAxisAngle(up,Math.PI*.5*(1-slide));break;}
     case 'jiSeat':key='sole';p=lerp(V(-3.697,D.floorHeight([-3.697,2.949]),2.949),mark(ji.original,'sole'),u(t,1799.1,1799.5));rot=new T.Quaternion().slerp(clonePose(ji.original).q,u(t,1799.1,1799.5));break;
    }
    if(S.ji!=='chengFoot'){anchor(ji,key,p,rot);audit.ji={anchor:p.toArray(),anchorKind:key,sole:mark(ji.prop,'sole').toArray(),eye:mark(ji.prop,'eye').toArray()};}
   }
   if(t>=1311&&t<1369.88){
    // A genuinely connected free cloth bight under Cheng's left foot,
    // separate from the far anchored eye at the chair support.
    const f=footMesh('cheng','L'),ank=foot('cheng','L');if(f){
     let b=mark(f,'sole'),g=F(b);pin.position.set(b.x,g+.00055,b.z);pin.visible=true;
     const desired=ank.getWorldPosition(V()).add(V(0,Math.max(0,g+.0011-b.y),0));retarget('cheng','L',desired,.0036);b=mark(f,'sole');
     const p=V(q.props.spool[0],g+.00058,q.props.spool[1]);seg(pinLead,p,pin.position);audit.pin={sole:b.toArray(),ring:pin.position.toArray(),error:Math.abs(b.y-(g+.0011))};
    }
   }
   if(t>=1496&&t<1565){
    const shoe=footMesh('chen','L'),keeper=stage.getObjectByName('ThirdLaceKeeper');
    if(shoe&&keeper){
      keeper.updateWorldMatrix(true,false);const end=keeper.localToWorld(V(0,-.0048,0)),eye0=mark(shoe,'eye'),base=eye0.distanceTo(end),pull=u(t,1503,1505)*(1-u(t,1517.1,1518)),held=t<1539.8;
      if(pull>0){const direction=eye0.clone().sub(end);direction.y=0;if(direction.lengthSq()>1e-8)retarget('chen','L',foot('chen','L').getWorldPosition(V()).add(direction.normalize().multiplyScalar(.00225*pull)),.003);}
      const eye=mark(shoe,'eye'),floor=F(eye),loose=eye.clone().add(V(-.012,-.004,.014));loose.y=Math.max(F(loose)+.00045,loose.y);
      const disengage=u(t,1538.1,1540.9),tip=held||disengage<1?lerp(end,loose,disengage):loose;
      const targetLength=base+.0023,dist=eye.distanceTo(tip);let low=0,high=.010;
      const length=pts=>pts.slice(1).reduce((n,v,i)=>n+v.distanceTo(pts[i]),0);
      for(let k=0;k<12;k++){let mid=(low+high)/2,pts=slack(eye,tip,12,mid);if(length(pts)<targetLength)low=mid;else high=mid;}
      let pts=slack(eye,tip,12,(low+high)/2);if(disengage<.01){pts.push(end.clone().add(V(.0010,-.0003,.0005)),end.clone().add(V(.00135,-.0012,.0010)));}
      drawCord(chenCord,pts);audit.chenLace={eye:eye.toArray(),keeper:end.toArray(),tip:tip.toArray(),length:length(pts),span:dist,tension:pull,rest:targetLength};
    }
   }
   if(S.wrist){const grip=cast.native(actors.aye).foldR;if(grip){grip.rotation.x+=.45;grip.updateWorldMatrix(true,true);}const a=h('aye','R'),b=h('chen','L');wristMarker.position.copy(b);audit.wrist={aye:a.toArray(),chen:b.toArray(),gap:a.distanceTo(b),ayeLeft:h('aye','L').toArray()};}
   if(t>=1798&&t<1798.4&&audit.ji){
    const box=new T.Box3().setFromObject(ji.prop,true),contact=x=>{if(!x)return {gap:Infinity};const coarse=new T.Box3().setFromObject(x,true);const d=Math.hypot(Math.max(0,coarse.min.x-box.max.x,box.min.x-coarse.max.x),Math.max(0,coarse.min.y-box.max.y,box.min.y-coarse.max.y),Math.max(0,coarse.min.z-box.max.z,box.min.z-coarse.max.z));return d>.008?{gap:d}:surfaceGap(x,ji.prop);};
    let a=footMesh('aye','L'),b=footMesh('aye','R'),ca=contact(a),cb=contact(b);const side=ca.gap<cb.gap?'L':'R',c=side==='L'?ca:cb;
    if(t>=1798.08&&t<=1798.25&&c.gap>.00035&&Number.isFinite(c.gap)&&c.near&&c.at){let v=c.near.clone().sub(c.at),k=1-Math.min(1,Math.abs(t-1798.2)/.12);retarget('aye',side,foot('aye',side).getWorldPosition(V()).add(v.multiplyScalar(k)),.0048);ca=contact(a);cb=contact(b);}
    audit.kick={scope:'actual vertex-to-triangle surface near contact, coarse distance only if >8mm',left:ca.gap,right:cb.gap,shoe:mark(ji.prop,'sole').toArray(),side};
   }
  }
  function reflectHeldShoe(normal,weight=1){const s=shoes.chengR;if(!s?.prop.visible||!eyelet.visible)return false;const n=V(...normal).normalize(),key=activeChengGrip||'eye',p=mark(s.prop,key),oldUp=V(0,1,0).applyQuaternion(s.prop.quaternion).normalize(),q=s.prop.quaternion.clone().premultiply(new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(oldUp,n),clamp(weight))),actualN=V(0,1,0).applyQuaternion(q).normalize();
   anchor(s,key,p,q);const e=mark(s.prop,'eye');eyelet.position.copy(e);eyelet.quaternion.setFromUnitVectors(V(0,0,1),actualN);eyelet.updateMatrixWorld(true);
   const b=s.prop.localToWorld(local(s.prop,'eye').add(V(-.24,-.08,.14))),v=b.clone().sub(e).normalize(),pts=slack(e,e.clone().addScaledVector(v,.033),16,.0037);rope(pts);
   if(audit?.ch){audit.ch.reflectionNormal=actualN.toArray();audit.ch.eye=e.toArray();audit.ch.laceStart=e.toArray();audit.ch.gripAnchor=mark(s.prop,key).toArray();}return true;
  }
  function wristSurface(){
   const a=cast.native(actors.aye).footL.parent,c=cast.native(actors.chen).footL.parent,
    A=a.getObjectByName('hand.R'),C=c.getObjectByName('hand.L'),F0=c.getObjectByName('forearm.L');
   if(!A||!C)return null;let best={gap:Infinity};
   for(const x of A.children.filter(o=>o.isMesh&&o.visible))for(const y of [...C.children,...(F0?.children||[])].filter(o=>o.isMesh&&o.visible)){
    const ab=surfaceGap(x,y,20),ba=surfaceGap(y,x,20),r=ab.gap<ba.gap?ab:ba;
    if(r.gap<best.gap)best={gap:r.gap,ayeMesh:x.name,chenMesh:y.name,points:[r.at?.toArray(),r.near?.toArray()]};
   }
   return best;
  }
  return {render,inspect:()=>audit,wristSurface,reflectHeldShoe,supportOwnPalmBlock,eyelet,group:G};
 }
 return {timeline,flight,prepare,create};
});
