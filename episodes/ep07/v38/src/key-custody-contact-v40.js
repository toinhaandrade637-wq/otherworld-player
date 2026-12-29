/* Native hand and cut key surface witnesses in real metre transforms.
 * Both palm and individual-finger mesh are inspected against the same
 * existing key mesh; a matching IK marker alone never certifies contact.
 */
(function(G){'use strict';
function create(T,blade){const V=(...x)=>new T.Vector3(...x),a=blade.geometry.attributes.position,I=blade.geometry.index,N=I?I.count:a.count,tri=[];
 blade.geometry.computeBoundingBox();const B=blade.geometry.boundingBox.clone();
 for(let i=0;i<N;i+=3){const t=new T.Triangle(...[0,1,2].map(j=>V().fromBufferAttribute(a,I?I.getX(i+j):i+j)));tri.push({t,b:new T.Box3().setFromPoints([t.a,t.b,t.c])})}
 const ray=new T.Ray(V(),V(.925,.289,.238).normalize()),hit=V(),closest=V();
 function inside(p){if(!B.containsPoint(p))return false;ray.origin.copy(p);let hits=[];for(const q of tri){if(!ray.intersectsBox(q.b))continue;let h=ray.intersectTriangle(q.t.a,q.t.b,q.t.c,false,hit);if(h){let d=p.distanceTo(h);if(d>1e-7&&!hits.some(x=>Math.abs(x-d)<1e-6))hits.push(d)}}return hits.length%2===1;}
 function measure(mesh){mesh.updateWorldMatrix(true,false);blade.updateWorldMatrix(true,false);const m=blade.matrixWorld.clone().invert().multiply(mesh.matrixWorld),a=mesh.geometry.attributes.position;
  let gap=Infinity,maxPenetration=0,insideN=0,nearN=0,closestP=null;
  for(let i=0;i<a.count;i++){let p=V().fromBufferAttribute(a,i).applyMatrix4(m),dist=B.distanceToPoint(p);if(dist>Math.min(gap,.03))continue;
   let d=Infinity;for(const q of tri){if(q.b.distanceToPoint(p)>d)continue;q.t.closestPointToPoint(p,closest);d=Math.min(d,p.distanceTo(closest))}
   if(d<gap){gap=d;closestP=p.toArray();}if(d<.003)nearN++;
   if(d>1e-6&&inside(p)){insideN++;maxPenetration=Math.max(maxPenetration,d);}
  }
  // Dense surface check of actual blade vertices against the hand triangles
  // catches slender ring teeth near a large triangle's interior.
  const inv=m.clone().invert(),ha=mesh.geometry.attributes.position,H=mesh.geometry.index,HN=H?H.count:ha.count,ht=[];
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();const hb=mesh.geometry.boundingBox;
  for(let i=0;i<HN;i+=3){const t=new T.Triangle(...[0,1,2].map(j=>V().fromBufferAttribute(ha,H?H.getX(i+j):i+j)));ht.push({t,b:new T.Box3().setFromPoints([t.a,t.b,t.c])})}
  for(let i=0;i<a.count;i++){let p=V().fromBufferAttribute(a,i).applyMatrix4(inv);if(hb.distanceToPoint(p)>=gap)continue;for(const q of ht){if(q.b.distanceToPoint(p)>=gap)continue;q.t.closestPointToPoint(p,closest);let d=p.distanceTo(closest);if(d<gap)gap=d;}}
  return{gap,maxPenetration,insideN,nearN,closestP};
 }
 function hand(native,side='R'){const p=native[side==='L'?'handL':'handR'].parent;const meshes=p.children.filter(o=>o.isMesh);const palm=meshes.find(o=>/palm$/.test(o.name)),fingers=meshes.find(o=>/fingers$/.test(o.name));if(!palm||!fingers)return{ok:false};const A=measure(palm),B=measure(fingers);return {ok:A.gap<=.003&&B.gap<=.003&&Math.max(A.maxPenetration,B.maxPenetration)<=.0025,palm:A,fingers:B};}
 return{measure,hand};
}
G.EP07KeyContactV40={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07KeyContactV40})(typeof window!=='undefined'?window:globalThis);
