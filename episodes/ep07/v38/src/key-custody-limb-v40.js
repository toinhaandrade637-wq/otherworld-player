/* Static and moving limb triangle intersections. Reuses real native meshes.
 * AABB spatial index followed by true edge/triangle crossing; no root capsule
 * or hand marker substitution.
 */
(function(G){'use strict';function create(T,{root,meshes,clip,step=.10}={}){
 const V=(...a)=>new T.Vector3(...a),inv=root.matrixWorld.clone().invert(),cells=new Map(),ray=new T.Ray(),out=V();let n=0;
 function range(b,fn){if(clip){if(!b.intersectsBox(clip))return;b=b.clone().intersect(clip);}for(let x=Math.floor(b.min.x/step);x<=Math.floor(b.max.x/step);x++)for(let y=Math.floor(b.min.y/step);y<=Math.floor(b.max.y/step);y++)for(let z=Math.floor(b.min.z/step);z<=Math.floor(b.max.z/step);z++)fn(x+'|'+y+'|'+z)}
 function tris(o,fn){o.updateWorldMatrix(true,false);const a=o.geometry.attributes.position,I=o.geometry.index,N=I?I.count:a.count,m=inv.clone().multiply(o.matrixWorld),v=i=>V().fromBufferAttribute(a,I?I.getX(i):i).applyMatrix4(m);for(let i=0;i<N;i+=3){let t=new T.Triangle(v(i),v(i+1),v(i+2)),b=new T.Box3().setFromPoints([t.a,t.b,t.c]);if(!clip||b.intersectsBox(clip))fn(t,b);}}
 for(const o of meshes)tris(o,(t,b)=>{let q={o,t,b,id:n++};range(b,k=>{let cell=cells.get(k);if(!cell)cells.set(k,cell=[]);cell.push(q);})});
 function edge(a,b,t){let d=b.clone().sub(a),len=d.length();if(len<1e-8)return false;ray.set(a,d.multiplyScalar(1/len));const q=ray.intersectTriangle(t.a,t.b,t.c,false,out);if(!q)return false;let dist=q.distanceTo(a);return dist>1e-5&&dist<len-1e-5;}
 function intersects(a,b){return edge(a.a,a.b,b)||edge(a.b,a.c,b)||edge(a.c,a.a,b)||edge(b.a,b.b,a)||edge(b.b,b.c,a)||edge(b.c,b.a,a)}
 function test(limb){let hits=new Map(),queries=0;tris(limb,(t,b)=>{let seen=new Set();range(b,k=>{for(let q of cells.get(k)||[]){if(seen.has(q.id)||!q.b.intersectsBox(b))continue;seen.add(q.id);queries++;if(intersects(t,q.t)){let r=hits.get(q.o.uuid)||{name:q.o.name,parent:q.o.parent?.name,uuid:q.o.uuid,n:0,point:out.toArray()};r.n++;hits.set(q.o.uuid,r)}}})});return{mesh:limb.name,hits:[...hits.values()],queries}}
 return{test,stats:()=>({triangles:n,cells:cells.size})};
}
G.EP07KeyLimbV40={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07KeyLimbV40})(typeof window!=='undefined'?window:globalThis);
