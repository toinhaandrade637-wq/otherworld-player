/* EP07 V40: independent triangle broad-phase for actual key & native carrier.
 * Continuous bounded local swept boxes, not screenshots or sampled centre-rays.
 * Every interval is conservatively covered by the moving mesh local bounding
 * box of the previous pose expanded by endpoint displacement + rotation radius.
 * Caller supplies sufficiently short real route intervals and reports failures.
 */
(function(G){'use strict';function create(T,{root,obstacles,clip,step=.12}={}){
 const V=(...a)=>new T.Vector3(...a),inv=root.matrixWorld.clone().invert(),cells=new Map(),dynamic=[],point=V(),tri=new T.Triangle(),mat=new T.Matrix4(),scratch=new T.Box3(),uid=new Set();
 let triangleCount=0,queryCount=0;
 function cellRange(b,fn){if(clip){if(!clip.intersectsBox(b))return;b=b.clone().intersect(clip);}for(let x=Math.floor(b.min.x/step);x<=Math.floor(b.max.x/step);x++)for(let y=Math.floor(b.min.y/step);y<=Math.floor(b.max.y/step);y++)for(let z=Math.floor(b.min.z/step);z<=Math.floor(b.max.z/step);z++)fn(x+'|'+y+'|'+z)}
 function tris(o,fn){o.updateWorldMatrix(true,false);const g=o.geometry,a=g.attributes.position,I=g.index,N=I?I.count:a.count,world=inv.clone().multiply(o.matrixWorld);for(let i=0;i<N;i+=3){const t=new T.Triangle(...[0,1,2].map(j=>V().fromBufferAttribute(a,I?I.getX(i+j):i+j).applyMatrix4(world)));fn(t,o);}}
 function insert(o){if(!o.isMesh||o.isInstancedMesh||!o.geometry?.attributes?.position||uid.has(o.uuid))return;uid.add(o.uuid);
  if(o.name==='identical_privacy_flap'||o.name==='opaque_output_mouth_leaf'){dynamic.push(o);return;}
  tris(o,(t,o)=>{const b=new T.Box3().setFromPoints([t.a,t.b,t.c]),r={t,b,mesh:o,id:triangleCount++};cellRange(b,k=>{let c=cells.get(k);if(!c)cells.set(k,c=[]);c.push(r)})})
 }
 obstacles.forEach(insert);
 function pose(o){o.updateWorldMatrix(true,false);if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const transform=inv.clone().multiply(o.matrixWorld),box=o.geometry.boundingBox.clone();return{transform,box}}
 function query(o,previous=null,margin=.00025){const now=pose(o),m=previous?.transform||now.transform,b=previous?.box||now.box;const mInv=m.clone().invert(),end=now.transform.clone(),p0=V().setFromMatrixPosition(m),p1=V().setFromMatrixPosition(end),q0=new T.Quaternion().setFromRotationMatrix(m),q1=new T.Quaternion().setFromRotationMatrix(end),scale=m.getMaxScaleOnAxis();const radius=Math.max(b.min.length(),b.max.length());
  // For near-rigid moving component, max radius and full endpoint angle give
  // a conservative swept padding around previous pose. For non-monotonic
  // motion callers bound intermediate chord deviation separately as margin.
  const angle=q0.angleTo(q1),translation=p0.distanceTo(p1),bound=(translation+2*radius*scale*Math.sin(angle/2)+margin)/Math.max(.00001,scale);
  const B=b.clone().expandByScalar(bound),A=B.clone().applyMatrix4(m),seen=new Set(),hits=[],hitMeshes=new Set();
  function check(r){if(seen.has(r.id)||!r.b.intersectsBox(A))return;seen.add(r.id);queryCount++;tri.a.copy(r.t.a).applyMatrix4(mInv);tri.b.copy(r.t.b).applyMatrix4(mInv);tri.c.copy(r.t.c).applyMatrix4(mInv);
   if(B.intersectsTriangle(tri)&&!hitMeshes.has(r.mesh.uuid)){hitMeshes.add(r.mesh.uuid);hits.push({mesh:r.mesh.name,parent:r.mesh.parent?.name,meshUUID:r.mesh.uuid,triangle:r.id,bound});}}
  cellRange(A,k=>{for(let r of cells.get(k)||[])check(r)});
  // Moving flaps are recomputed at current position. Their independent motion
  // must be bounded/held over the same interval by caller; no fake static leaf.
  for(let o of dynamic){let id=triangleCount+o.id*100000;tris(o,(t,o)=>check({t,b:new T.Box3().setFromPoints([t.a,t.b,t.c]),mesh:o,id:id++}));}
  return{now,hits,bound,translation,angle};
 }
 return{query,pose,stats:()=>({triangleCount,queryCount,cells:cells.size,dynamic:dynamic.length})};
}
G.EP07KeyCustodySweepV40={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07KeyCustodySweepV40;
})(typeof window!=='undefined'?window:globalThis);
