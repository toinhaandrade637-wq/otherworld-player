'use strict';
module.exports=function(T,{nav,cast,sender,receiver,receiverRig,baselineRig,ship,stationRoot,sign,mirror},kind='highfive'){
 const V=(...a)=>new T.Vector3(...a),native=cast.native(receiverRig),hand=native.handR,palm=hand.parent.children.find(o=>o.isMesh&&/ palm$/.test(o.name)&&o.geometry?.attributes?.color),basePalm=cast.native(baselineRig).handR.parent.children.find(o=>o.isMesh&&/ palm$/.test(o.name)&&o.geometry?.attributes?.color);
 if(!palm||!basePalm)return{ok:false,reason:'named native palm unavailable'};
 const w=nav.world(sender),eye=V(w.x,w.y+sender.eye,w.z),p=nav.world(receiver),delta=V(eye.x-p.x,0,eye.z-p.z).normalize(),target=V(p.x,p.y-1.2,p.z).addScaledVector(delta,.35);
 cast.update(receiverRig,{position:V(p.x,p.y,p.z),layer:receiver.layer,yaw:Math.atan2(delta.x,delta.z),kind,hand:'R',handTargetWorld:target,faceTarget:true,force:true,time:0});
 receiverRig.updateWorldMatrix(true,true);let pos=palm.geometry.attributes.position,col=palm.geometry.attributes.color,base=basePalm.geometry.attributes.color,changed=[];
 for(let i=0;i<pos.count;i++){if(pos.getZ(i)>-.003)continue;let c=[col.getX(i),col.getY(i),col.getZ(i)],b=[base.getX(i),base.getY(i),base.getZ(i)];if(c.some((v,k)=>Math.abs(v-b[k])>.08)&&c[0]>1.6*c[1]&&c[0]>1.65*c[2])changed.push({p:palm.localToWorld(V().fromBufferAttribute(pos,i)),rgb:c,baseline:b});}
 const optics=require('./palm-reflector-optics')(T,[ship,stationRoot,receiverRig],{ignore:[mirror.panel,palm]});let rows=[];
 for(let a of changed){let q=optics.reflect(eye,a.p,mirror.center(),mirror.normal()),h=V(...q.points[1]),v=h.clone().sub(eye),hit=new T.Raycaster(eye,v.normalize(),0,eye.distanceTo(h)+.001).intersectObject(mirror.panel,false)[0];rows.push({...q,physicalMirrorHit:hit?.object===mirror.panel,rgb:a.rgb,baseline:a.baseline});}
 const clear=rows.filter(q=>q.ok&&q.physicalMirrorHit).length;return{ok:clear>=3&&sign.state.paintedHand===hand,clear,total:rows.length,kind,handError:cast.contactError(receiverRig,target,'R'),actor:receiver.id,rig:receiverRig.uuid,sourcePalm:palm.uuid,reflectorUUID:mirror.panel.uuid,eye:eye.toArray(),rows};
};
