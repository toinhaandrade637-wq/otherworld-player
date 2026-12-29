/* Upper booth native REC control coupon (V43); contact measured on the
 * real button and original skin triangle geometry. No auto score, no role
 * displacement, no voice or key custody certification. Lower booth and
 * simultaneous true-key holding need separately verified poses. */
(function(G){'use strict';
function create(T,{room,actor,cast,physicalBody}={}){
 const button=room?.parts?.recordKey,rec=room?.parts?.recorder;
 if(!button?.isMesh||!rec||!actor?.isObject3D||!cast?.native||typeof physicalBody!=='function'||room.group.scale.y<0)return null;
 const V=(...a)=>new T.Vector3(...a),Q=(...a)=>new T.Quaternion(...a),world=o=>o.getWorldPosition(V());
 const native=cast.native(actor),palm=native?.handL?.parent?.children.find(o=>o.isMesh&&/palm$/.test(o.name));
 const contact=palm&&G.EP07KeyContactV40?.create(T,button);if(!contact)return null;
 const localFoot=V(.80,0,.64),relativeQ=Q(-Math.SQRT1_2,0,0,-Math.SQRT1_2),offset=V(-.0032217067200710145,-.08888652148329881,.015),home=button.position.z;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 let started=false,time=-1,initial=null,last=null;
 function stance(){room.group.updateWorldMatrix(true,true);return room.group.localToWorld(localFoot.clone());}
 function desiredYaw(p){const b=world(button);return Math.atan2(b.x-p.x,b.z-p.z);}
 function start(){if(started)return false;const p=world(actor),f=stance(),body=physicalBody(actor,p);if(!body?.supported||!body?.collisionFree||p.distanceTo(f)>.025||Math.abs(Math.atan2(Math.sin(actor.rotation.y-desiredYaw(p)),Math.cos(actor.rotation.y-desiredYaw(p))))>.15)return false;
  initial=p.clone();started=true;time=-1;return true;}
 function sample(t,{otherHand}={}){
  if(!started||!Number.isFinite(t)||t<time-1e-6||t<0||t>1.500001||time>=0&&t-time>.25)return null;
  const current=world(actor),body=physicalBody(actor,current);if(!body?.supported||!body?.collisionFree||current.distanceTo(initial)>.025)return null;
  const approach=.095*(1-smooth(t/.30))+.095*smooth((t-1.2)/.30),stroke=.006*smooth((t-.30)/.20)*(1-smooth((t-1.00)/.20));
  button.position.z=home-stroke;room.group.updateWorldMatrix(true,true);
  const bq=button.getWorldQuaternion(Q()),out=V(0,0,1).applyQuaternion(bq),q=bq.clone().multiply(relativeQ),tip=world(button).addScaledVector(out,.011+approach),mark=tip.clone().sub(offset.clone().applyQuaternion(q));
  const opts={position:current,layer:'upper',yaw:desiredYaw(current),kind:'hold',hand:'L',handTargetWorld:mark,faceTarget:false,time:t,force:true,visible:true};const targets={L:{point:mark,worldQ:q,curl:.6}};
  // Caller may hold an actual separate key using its own independently
  // verified target; this coupon alone never claims simultaneous custody.
  if(otherHand){if(!otherHand.point?.isVector3||!otherHand.worldQ?.isQuaternion)return null;targets.R=otherHand;opts.handTargetsWorld={L:mark,R:otherHand.point};}
  G.EP07NativeGraspV41.solve(T,cast,actor,opts,targets);
  const a=contact.measure(palm),markerError=world(native.handL).distanceTo(mark);
  const actualContact=a.gap<=.003&&Math.max(a.maxPenetration,a.reversePenetration)<=.0025&&markerError<=.003;
  time=t;last={elapsed:t,actualContact,actualStroke:actualContact&&button.position.z<=home-.0055,buttonUUID:button.uuid,rigUUID:actor.uuid,stroke,markerError,gap:a.gap,maxPenetration:Math.max(a.maxPenetration,a.reversePenetration),formalCertified:false};
  return {...last};
 }
 function stop(){started=false;button.position.z=home;room.group.updateMatrixWorld(true,true);}
 return{stance,desiredYaw,start,sample,stop,read:()=>last,physicallyCertified:false};
}
G.EP07RecorderPressV43={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07RecorderPressV43;
})(typeof window!=='undefined'?window:globalThis);
