// Local V6.1 director-only physical witness; no routing answer, score or actor teleport.
(function(root,factory){if(typeof module==='object')module.exports=factory();else root.EP07K5RealPalm=factory();})(globalThis,function(){
 function create(T,{m,cast,actor,nav,frame,permit,yaw=Math.PI,observeFrom=null}){
  const n=cast.native(actor),hand=n?.handR, V=(...x)=>new T.Vector3(...x),paint=m.anchors.v61RedRail,grip=paint.handContact;
  if(!hand||!nav||!frame||typeof permit!=='function')throw Error('actual actor/nav/permission required');
  const palm=hand.parent.children.find(x=>/ palm$/.test(x.name)),finger=hand.parent.children.find(x=>/ fingers$/.test(x.name)),originalGeometry=palm.geometry;
  let touched=false,closed=false,railPoint=null;
  function actualFoot(){const p=nav.position;if(!p||!nav.legal(...p).ok)throw Error('foot lacks true support');return frame.localToWorld(V(...p));}
  function contactError(mesh){let worst=Infinity,near=Infinity;const pos=mesh.geometry.attributes.position,rail=m.lower.pieces[2];
    const tube=rail.children.find(o=>o.geometry?.type==='CylinderGeometry'&&Math.abs(o.geometry.parameters.radiusTop-.039)<1e-6&&Math.abs(o.position.x-1.085)<.07&&Math.abs(o.position.y-.972)<.001&&o.position.x>0);
    if(!tube)throw Error('actual rail tube missing');
    for(let i=0;i<pos.count;i++){const q=rail.worldToLocal(mesh.localToWorld(V().fromBufferAttribute(pos,i)));let d=Math.hypot(q.x-tube.position.x,q.y-tube.position.y)-tube.geometry.parameters.radiusTop;worst=Math.min(worst,d);near=Math.min(near,Math.abs(d));}
    return {signed:worst,surface:near};
  }
  function touch(t){if(closed||touched||!permit(actor,t)||!m.stationSign.state.v61Exposed)return {ok:false,reason:'not_authorized_exposed_contact'};
    const p=actualFoot(),g=grip.getWorldPosition(V());let skin,digits,error,found=false;
    // Solve the final few millimeters using native IK at the actual actor time.
    // Do not move the rail, body root, or dye geometry to manufacture contact.
    for(let k=0;k<=80;k++){const target=g.clone().add(V(0,-.032+k*.0005,0));
      cast.update(actor,{position:p,layer:'lower',yaw,kind:'press',handTargetWorld:target,force:true,time:t});
      actor.updateWorldMatrix(true,true);skin=contactError(palm);digits=contactError(finger);error=hand.getWorldPosition(V()).distanceTo(g);
      if(error<=.035&&skin.surface<=.001&&skin.signed>=-.0002&&digits.signed>=-.0002){found=true;break;}
    }
    if(!found)return {ok:false,reason:'actual_skin_not_touching_or_penetration',skin,digits,error};
    if(!m.stationSign.touchV61Rail(hand))return{ok:false,reason:'actual_transfer_refused'};
    railPoint=hand.getWorldPosition(V());touched=true;return{ok:true,skin,digits,error,handUUID:hand.uuid,palmUUID:palm.uuid};
  }
  function show(t,amount=1){if(closed||!touched||!permit(actor,t)||m.stationSign.state.paintedHand!==hand)throw Error('same actual painted hand required');
    const p=actualFoot(),up=V(0,-1,0),target=p.clone().addScaledVector(up,1.37).add(V(-.20,0,-.37).applyAxisAngle(V(0,1,0),yaw-Math.PI));
    const lift=T.MathUtils.smoothstep(t,740.04,740.80);
    target.lerp(railPoint,1-lift);target.y-=.085*Math.sin(Math.PI*lift);
    cast.update(actor,{position:p,layer:'lower',yaw,kind:'wave',handTargetWorld:target,force:true,time:0});
    actor.updateWorldMatrix(true,true);
    const base=hand.parent.quaternion.clone();
    // turn native wrist about its actual longitudinal axis; wrist root and limb length remain invariant.
    const n0=V(0,0,-1).transformDirection(palm.matrixWorld),look=observeFrom?.(),view=look?.isVector3?look.clone().sub(palm.getWorldPosition(V())).normalize():V(0,0,-1).applyAxisAngle(V(0,1,0),yaw-Math.PI);
    const axis=V(0,1,0).transformDirection(hand.parent.matrixWorld),projected=view.clone().addScaledVector(axis,-view.dot(axis));
    if(projected.lengthSq()<1e-5)throw Error('hand longitudinal axis hides the physical palm from its observation point');
    projected.normalize();
    const frontAngle=Math.atan2(axis.dot(new T.Vector3().crossVectors(n0,projected)),n0.dot(projected)),theta=frontAngle-Math.PI*(1-Math.max(0,Math.min(1,amount)));
    hand.parent.quaternion.copy(base).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),theta));
    actor.updateWorldMatrix(true,true);
    return {handUUID:hand.uuid,palmUUID:palm.uuid,front:V(0,0,-1).transformDirection(palm.matrixWorld).dot(view),paintPreserved:palm.geometry!==originalGeometry,hand:hand.getWorldPosition(V()).toArray()};
  }
  function close(){if(closed)return;closed=true;m.stationSign.reset();}
  return{touch,show,close,hand,palm,originalGeometry,actualFoot};
 }
 return {create};
});
