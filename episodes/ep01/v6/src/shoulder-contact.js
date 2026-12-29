/* Native two-person relationship lean; no score. Torso and arm shells
 * rotate around measured pelvis. Legs/feet remain their actual native pose. */
(function(root){const api={apply};if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ShoulderContact=api;
function apply(T,q,id,cast,actor){const amount=q.players[id]?.shoulderLean;if(q.live||!amount)return null;
 const rig=cast.native(actor),model=rig.footL.parent,chest=rig.head.parent,l=model.getObjectByName('thigh.L'),r=model.getObjectByName('thigh.R');if(!chest||!l||!r)return null;
 const V=(...p)=>new T.Vector3(...p),pivot=l.position.clone().add(r.position).multiplyScalar(.5),rot=new T.Quaternion().setFromUnitVectors(V(0,1,0),V(amount,1,0).normalize());
 const move=o=>{o.position.sub(pivot).applyQuaternion(rot).add(pivot);o.quaternion.premultiply(rot)};
 move(chest);rig.head.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),Math.atan(amount)*.55));for(const side of ['L','R'])for(const n of ['upper arm.','forearm.','hand.']){let o=model.getObjectByName(n+side);if(o)move(o)}
 for(let o of model.children){if(!o.isMesh||!o.userData?.jointShell||!o.name.includes('articulated sleeve'))continue;const pos=o.geometry.attributes.position,v=V();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).sub(pivot).applyQuaternion(rot).add(pivot);pos.setXYZ(i,v.x,v.y,v.z)}pos.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()}
 model.updateWorldMatrix(true,true);return {amount,hip:model.localToWorld(pivot.clone()).toArray(),chest:chest.getWorldPosition(V()).toArray()};
}})(globalThis);
