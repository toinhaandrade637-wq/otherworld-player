/* Rebuilt from recovered unique physical sign + physical inspection carrier.
 * Independent source geometry only, no scoring, no actor/timer manipulation.
 * Provisional installation coordinates are not proof of a navigable pier. */
'use strict';
function planSource(T,{stage,carrier,nearSign=false}){
 const sign=stage.stationSign;
 if(!sign?.group||!sign?.panel||!sign?.paintEdge||!carrier?.dimensions)throw Error('physical source absent');
 if(sign.state.stamped||sign.state.realPigment||sign.state.paintedHand)throw Error('source setup only before live actions');
 const r=sign.group.parent;if(!r?.isObject3D)throw Error('source missing parent');
 if(nearSign)sign.group.position.set(-3.48,-2.45,9.85);
 sign.group.updateWorldMatrix(true,true);
 // Compute the paint-edge world position at the full-turn transform using
 // original sign/panel hierarchy, without touching sign state or actual pose.
 const q=sign.paintEdge.position.clone();if(sign.paintEdge.parent!==sign.panel)throw Error('unexpected source geometry');
 const panelAfter=new T.Matrix4().compose(sign.panel.position.clone(),new T.Quaternion().setFromEuler(new T.Euler(0,2*Math.PI,0)),sign.panel.scale.clone());
 q.applyMatrix4(panelAfter);q.applyMatrix4(sign.group.matrixWorld);
 const railParent=new T.Group();railParent.position.y=-2.45;railParent.rotation.z=Math.PI;
 railParent.updateMatrix();r.updateWorldMatrix(true,false);
 const inverse=new T.Matrix4().multiplyMatrices(r.matrixWorld,railParent.matrix).invert();
 const contactLocal=q.clone().applyMatrix4(inverse);
 const {bottomY,lipZ}=carrier.dimensions;
 if(Math.abs(contactLocal.y-bottomY)>1e-5)throw Error('actual paint height mismatches unchanged bucket toe');
 // Tangent +X at entrance: same carrier contact is +Z, not a second paint patch.
 const start=contactLocal.clone().sub(new T.Vector3(0,bottomY,lipZ));
 // Provisional branch ends at exact same previous recovered shore dock seam.
 // All points are in the inverted lower frame. Final tangent +X.
 const end=new T.Vector3(9.1,0,12);
 const pts=[start.toArray(),[start.x+1.0,0,start.z],[7.1,0,12],[8.1,0,12],end.toArray()];
 if(!nearSign)throw Error('legacy remote sign cannot use this near-pier branch');
 return{sign,signUUID:sign.group.uuid,paintEdgeUUID:sign.paintEdge.uuid,carrierUUID:carrier.body.uuid,contactWorld:q.toArray(),contactLocal:contactLocal.toArray(),points:pts,railParentMatrix:railParent.matrix.clone(),requiresPierAndSweep:true};
}
module.exports={planSource};
