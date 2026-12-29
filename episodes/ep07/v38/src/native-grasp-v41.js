/* Actual control/key grasp poses, delivered through existing rigid bone IK.
 * No native key or character geometry scaling; caller must still verify
 * physical surface contact, reach, clearance and continuous samples.
 */
(function(G){'use strict';
function plate(T,key,{theta=Math.PI/2,curl=1.05,offset=[0,0,.006],flip=0}={}){const q=key.getWorldQuaternion(new T.Quaternion()),g=key.getObjectByName('key.grip');if(!g)return null;return {point:g.getWorldPosition(new T.Vector3()).add(new T.Vector3(...offset).applyQuaternion(q)),worldQ:q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),theta)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),flip)),curl};}
function cylinder(T,knob,{angle=150,rad=.026,along=.068,sx=-1,curl=1.35}={}){if(!knob?.isMesh)return null;const a=angle*Math.PI/180,Z=new T.Vector3(Math.cos(a),0,Math.sin(a)),X=new T.Vector3(0,sx,0),Y=Z.clone().cross(X);return{point:knob.localToWorld(new T.Vector3(Z.x*rad,along,Z.z*rad)),worldQ:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,Z)).premultiply(knob.getWorldQuaternion(new T.Quaternion())),curl};}
function solve(T,cast,actor,opt,targets={}){
 const n=cast.native(actor),poles={};
 // An optional finite elbow pole is expressed in the native body frame.
 // Solve it before deriving relative wrist orientation: moving the elbow
 // changes the forearm basis. This never changes the actual bone lengths.
 for(const [h,s] of Object.entries(targets)){const p=s?.elbowPole;if(p?.isVector3&&p.toArray().every(Number.isFinite)&&p.lengthSq()>.0001)poles[h]={elbowPole:p.clone().normalize()};}
 const pre=Object.keys(poles).length>0;
 try{
  if(pre)n.handPoseOverride=poles;cast.update(actor,opt);
  const overrides={};for(const [hand,s] of Object.entries(targets)){if(!s?.worldQ?.isQuaternion)continue;const mark=n[hand==='L'?'handL':'handR'],inv=mark.parent.parent.getWorldQuaternion(new T.Quaternion()).invert(),q=s.worldQ.clone().premultiply(inv),blend=Number.isFinite(s.blend)?Math.max(0,Math.min(1,s.blend)):1,base=mark.parent.quaternion.clone();base.slerp(q,blend);overrides[hand]={...poles[hand],quaternion:base,curl:s.curl};}
  n.handPoseOverride=overrides;cast.update(actor,opt);
 }finally{delete n.handPoseOverride;}
 actor.updateWorldMatrix(true,true);return n;
}
G.EP07NativeGraspV41={plate,cylinder,solve};if(typeof module==='object'&&module.exports)module.exports=G.EP07NativeGraspV41;
})(typeof window!=='undefined'?window:globalThis);
