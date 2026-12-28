/* Candidate physical original-Ji bridge card, QA/director only. No score calls.
   Require actual live actor factory and orig:ji node; do not manufacture a
   duplicate performer or simulate button presses as contact. */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07S6BoardDirector=api;})(globalThis,function(){'use strict';
function create(T,{ship,darkbox,castFactory,ji,readContext,relay,deployment,legalFoot,footOverride,slitOffset=.30}){
 if(ji.name!=='orig:ji'||ji.userData.characterId!=='ji'||!castFactory.native(ji))throw Error('actual original Ji native actor required');
 const slit=darkbox.parts.wall.getObjectByName('observation_window_1'),curtain=slit.getObjectByName('roll_down_curtain');if(!slit||!curtain)throw Error('original physical slit required');
 const mat=new T.MeshStandardMaterial({color:0x36484b,roughness:.67,metalness:.7}),bronze=new T.MeshStandardMaterial({color:0x92744c,roughness:.48,metalness:.63}),V=(...a)=>new T.Vector3(...a),footLocal=footOverride?.clone()||V(-2.50,1.25,5.28);
 const pivot=new T.Group();pivot.name='experimental upper observation bridge card vertical hinge';pivot.position.set(-.075+slitOffset,0,.033);slit.add(pivot);const plate=new T.Mesh(new T.BoxGeometry(.15,.085,.012),mat);plate.name="bridge card plate";plate.position.x=.075;pivot.add(plate);
 const hinge=new T.Mesh(new T.CylinderGeometry(.009,.009,.09,20),bronze);hinge.name="vertical hinge shaft";pivot.add(hinge);
 const grip=new T.Object3D();grip.position.set(.125,0,.18);pivot.add(grip);const knobCenter=grip.position.clone().add(V(.313506483,.573462344,-.756871604).multiplyScalar(.015)),knob=new T.Mesh(new T.SphereGeometry(.0095,24,16),bronze);knob.name="contact knob";knob.position.copy(knobCenter);pivot.add(knob);
 const start=V(.125,0,.006),d=knobCenter.clone().sub(start),rod=new T.Mesh(new T.CylinderGeometry(.006,.006,d.length(),16),bronze);rod.name="grip arm";rod.position.copy(start).lerp(knobCenter,.5);rod.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());pivot.add(rod);
 let phase='idle',angle=0,deploy=0,key=null,saved=null,contacts=0,lastError=null,allowedRT=false;
 function geomContext(c=readContext()){return !!(c&&c.scope==='director'&&!c.formal&&!c.walking&&!c.playing&&c.station===6&&c.docked&&c.visit===1&&c.elapsed>=905&&c.elapsed<908&&c.originalSender==='ji'&&c.originalLayer==='upper'&&c.windowAvailable&&c.carrierFinished&&c.carrierOwner===6&&c.pigment&&curtain.scale.y<.1);}
 function nativeDistance(point){const actor=castFactory.native(ji),a=V(),b=V(),c=V(),tmp=V(),tri=new T.Triangle();let min=Infinity;actor.handR.parent.updateWorldMatrix(true,true);actor.handR.parent.traverse(o=>{if(!o.isMesh)return;let p=o.geometry.attributes.position,I=o.geometry.index,N=I?I.count:p.count;for(let i=0;i<N;i+=3){a.fromBufferAttribute(p,I?I.getX(i):i).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,I?I.getX(i+1):i+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(p,I?I.getX(i+2):i+2).applyMatrix4(o.matrixWorld);min=Math.min(min,tri.set(a,b,c).closestPointToPoint(point,tmp).distanceTo(point));}});return min}
 function contact(next){const previous=pivot.rotation.y; // provisional pose to obtain its actual moving contact; revert if not physically in reach
 pivot.rotation.y=-next;pivot.updateWorldMatrix(true,true);const target=grip.getWorldPosition(V()),foot=ship.localToWorld(footLocal.clone());
 if(!legalFoot(footLocal)){pivot.rotation.y=previous;return false;}
 castFactory.update(ji,{position:foot,layer:'upper',kind:'hold',hand:'R',handTargetWorld:target,faceTarget:true,force:true,time:readContext().elapsed,visible:true});
 const error=castFactory.contactError(ji,target,'R'),distance=nativeDistance(knob.getWorldPosition(V()));lastError={error,knobSurfaceGap:distance-.0095};
 if(error>.006||distance<.0075||distance>.0145){pivot.rotation.y=previous;pivot.updateWorldMatrix(true,true);return false;}
 angle=next;contacts++;return true;}
 function begin(){const c=readContext();if(phase!=='idle'||!geomContext(c)||!legalFoot(footLocal))return false;key=c.sessionToken+'|'+c.visit+'|'+c.elapsed;saved={pos:ji.position.clone(),rot:ji.quaternion.clone(),visible:ji.visible};phase='opening';contacts=0;return true;}
 function release(){allowedRT=false;relay.blank();phase='retracting';}
 function tick(dt){const c=readContext(),same=geomContext(c)&&key===c.sessionToken+'|'+c.visit+'|'+c.elapsed;if(!same&&phase!=='idle'&&phase!=='retracting')release();
 if(phase==='opening'){const next=Math.min(Math.PI/2,angle+Math.min(.05,dt)*Math.PI/2);if(!contact(next)){release();return false;}if(next===Math.PI/2)phase='deploying';}
 if(phase==='deploying'){deploy=Math.min(1,deploy+Math.min(.05,dt)*.8);deployment.pose(deploy);if(deploy===1){phase='viewing';allowedRT=true;}}
 if(phase==='viewing'&&allowedRT){if(!relay.render()){release();return false;}}
 if(phase==='retracting'){relay.blank();deploy=Math.max(0,deploy-Math.min(.05,dt)*1.5);deployment.pose(deploy);if(deploy===0){angle=Math.max(0,angle-Math.min(.05,dt)*Math.PI/2);pivot.rotation.y=-angle;if(angle===0){phase='idle';if(saved){ji.position.copy(saved.pos);ji.quaternion.copy(saved.rot);ji.visible=saved.visible;ji.updateMatrixWorld(true);}saved=null;key=null;}}}
 return true;}
 return {begin,tick,release,contact,pivot,plate,knob,grip,geomContext,rtAuthorized:()=>allowedRT&&phase==='viewing'&&geomContext(),inspect:()=>({phase,angle,deploy,contacts,lastError,allowedRT}),dispose(){relay.blank();deployment.pose(0);if(saved){ji.position.copy(saved.pos);ji.quaternion.copy(saved.rot);ji.visible=saved.visible;}pivot.removeFromParent();pivot.traverse(o=>o.geometry?.dispose());mat.dispose();bronze.dispose();phase='idle';allowedRT=false;}}
}
return{create};
});
