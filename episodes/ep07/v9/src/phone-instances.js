/* Exact far-camera draw submission combining repeated static telephone meshes.
 * Near/on-foot use original nodes. No mesh/anchors/collision/geometry are removed.
 * Both gravity layers retain their own parent reflection parity: no negative instance matrices. */
(function(G){'use strict';G.installEP07PhoneInstances=function(T,shipObj){
 const root=shipObj.group,records=[],set=new Set(),inv=new T.Matrix4(),m=new T.Matrix4();
 for(const face of [shipObj.upper,shipObj.lower]){
  const layer=face.layer,buckets=new Map(),phones=[];layer.traverse(o=>{if(o.userData?.telephoneCollision)phones.push(o)});layer.updateWorldMatrix(true,true);inv.copy(layer.matrixWorld).invert();
  for(const phone of phones)phone.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material?.transparent||Array.isArray(o.material)||!o.geometry?.attributes?.position)return;
   let visible=true;for(let p=o;p&&p!==layer;p=p.parent)visible&&=p.visible;if(!visible)return;
   const k=[o.geometry.uuid,o.material.uuid,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask].join('|');
   let r=buckets.get(k);if(!r){r={nodes:[],matrices:[]};buckets.set(k,r)}
   m.multiplyMatrices(inv,o.matrixWorld);if(m.determinant()<=0)return;
   r.nodes.push(o);r.matrices.push(m.clone());
  });
  for(const r of buckets.values()){
   if(r.nodes.length<2)continue;const p=r.nodes[0],b=new T.InstancedMesh(p.geometry,p.material,r.nodes.length);
   b.name='EP07 exact far telephone instance batch';b.castShadow=p.castShadow;b.receiveShadow=p.receiveShadow;b.renderOrder=p.renderOrder;b.layers.mask=p.layers.mask;
   for(let i=0;i<r.nodes.length;i++)b.setMatrixAt(i,r.matrices[i]);b.instanceMatrix.needsUpdate=true;b.computeBoundingBox();b.computeBoundingSphere();b.visible=false;b.userData.visualOnly=true;layer.add(b);records.push({...r,b});for(let o of r.nodes)set.add(o);
  }
 }
 let enabled=false;
 function canBatch(){for(const r of records){if(r.nodes.some(o=>o.material!==r.b.material||o.geometry!==r.b.geometry))return false;}return true;}
 function setFar(far){far=!!far&&canBatch();if(far&&!enabled&&records.some(r=>r.nodes.some(o=>!o.visible)))far=false;if(far===enabled)return false;enabled=far;for(const r of records){r.b.visible=far;if(far){r.originalVisibility=r.nodes.map(o=>o.visible);for(let o of r.nodes)o.visible=false;}else{for(let i=0;i<r.nodes.length;i++)r.nodes[i].visible=r.originalVisibility?.[i]??true;}}return true;}
 const eye=new T.Vector3(),cen=new T.Vector3(...(shipObj.anchors.physicalCenterLocal||[0,0,0]));
 function update(camera,walk=false){root.updateWorldMatrix(true,false);root.worldToLocal(camera.getWorldPosition(eye));let distance=eye.distanceTo(cen);return setFar(!walk&&(enabled?distance>32:distance>38));}
 return {update,setFar,records,sourceNodes:set,stats(){return {enabled,sourceMeshes:set.size,batches:records.length,savedCalls:set.size-records.length}}};
};})(typeof window!=='undefined'?window:globalThis);
