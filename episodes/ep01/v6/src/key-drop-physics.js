/* Same-object vertical gravity and actual-mesh bearing audit for the live key.
 * A support claim is valid only if gravity's projection of the key centroid
 * lies in the measured contact hull. No floor-height approximation/teleport. */
(function(root){
'use strict';
const rimA=[-.004,.001,.004],rimB=[-.004,.001,-.004],clear=.00012, g=9.81;
function hull(ps){const a=ps.map(p=>[p[0],p[1]]).sort((p,q)=>p[0]-q[0]||p[1]-q[1]),cross=(o,p,q)=>(p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]);let l=[],u=[];for(let p of a){while(l.length>1&&cross(l.at(-2),l.at(-1),p)<=1e-15)l.pop();l.push(p)}for(let p of a.slice().reverse()){while(u.length>1&&cross(u.at(-2),u.at(-1),p)<=1e-15)u.pop();u.push(p)}return l.slice(0,-1).concat(u.slice(0,-1));}
function inHull(h,c){if(h.length<3)return false;return h.every((p,i)=>{const q=h[(i+1)%h.length];return (q[0]-p[0])*(c[1]-p[1])-(q[1]-p[1])*(c[0]-p[0])>=-1e-12;});}
function nearestHullPoint(h,c){let best=null,d=Infinity;for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((c[0]-a[0])*dx+(c[1]-a[1])*dz)/(dx*dx+dz*dz||1))),q=[a[0]+dx*t,a[1]+dz*t],n=Math.hypot(c[0]-q[0],c[1]-q[1]);if(n<d){best=q;d=n}}return best;}
function create(T,key,surfaces){
 const vec=p=>new T.Vector3(...p),quat=p=>new T.Quaternion(...p),points=[],massCenter=new T.Vector3(),temp=new T.Vector3(),unique=new Set();let volume=0;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),cr=new T.Vector3();key.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(key.matrixWorld).invert();
 key.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;const p=o.geometry.attributes.position,m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<p.count;i++){temp.fromBufferAttribute(p,i).applyMatrix4(m);const k=temp.toArray().map(x=>Math.round(x*1e8)).join(',');if(!unique.has(k)){unique.add(k);points.push(temp.clone());}}
 const ix=o.geometry.index;const count=ix?ix.count:p.count;let vtot=0,center=new T.Vector3();for(let i=0;i+2<count;i+=3){const get=j=>ix?ix.getX(j):j;a.fromBufferAttribute(p,get(i)).applyMatrix4(m);b.fromBufferAttribute(p,get(i+1)).applyMatrix4(m);c.fromBufferAttribute(p,get(i+2)).applyMatrix4(m);const vol=a.dot(cr.crossVectors(b,c))/6;vtot+=vol;center.addScaledVector(a.clone().add(b).add(c),vol/4);}if(Math.abs(vtot)>1e-14){massCenter.addScaledVector(center.multiplyScalar(1/vtot),Math.abs(vtot));volume+=Math.abs(vtot);}});
 if(volume>0)massCenter.divideScalar(volume);else{for(let p of points)massCenter.add(p);massCenter.divideScalar(points.length||1);}
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,1),world=new T.Vector3();
 const supportRayParams=new URLSearchParams(root.location?.search||'').getAll('keySupportRay');
 const boundedSupportRay=supportRayParams.length===1&&supportRayParams[0]==='bounded';
 // Exact ordinary Mesh geometry only. Construct a fresh independent local
 // bound from actual current vertices, then transform with current matrix.
 // Unknown/posed/custom geometry keeps the original all-object ray.
 function verifiedUpperBound(m){
  const p=m.geometry?.attributes?.position;
  if(!p||p.count<1||m.isSkinnedMesh||m.isInstancedMesh||m.morphTargetInfluences?.length||m.raycast!==T.Mesh.prototype.raycast||!m.matrixWorld.elements.every(Number.isFinite))return null;
  const b=new T.Box3().setFromBufferAttribute(p).applyMatrix4(m.matrixWorld);
  if(![...b.min.toArray(),...b.max.toArray()].every(Number.isFinite))return null;
  // Conservative guard belongs only to the broad bound, not hit/contact
  // thresholds; a nearly equal/tied ray is always tested.
  return b.max.y+1e-9;
 }
 function boundedHit(local,ceilingY){
  // A single local mesh needs neither a new bound nor a sort; preserve
  // the exact direct object ray. Bounds are lazy, once per queried mesh.
  if(local.length<2)return local.length?ray.intersectObject(local[0].m,false).find(h=>h.point.y<=ceilingY+1e-9):undefined;
  for(const row of local)if(row.upper===undefined)row.upper=verifiedUpperBound(row.m);
  if(local.some(row=>row.upper===null))return ray.intersectObjects(local.map(row=>row.m),false).find(h=>h.point.y<=ceilingY+1e-9);
  let hit=null,ordinal=Infinity;
  for(const row of local.slice().sort((a,b)=>b.upper-a.upper||a.ordinal-b.ordinal)){
   if(hit&&row.upper<hit.point.y)break;
   const candidate=ray.intersectObject(row.m,false).find(h=>h.point.y<=ceilingY+1e-9);
   if(candidate&&(!hit||candidate.distance<hit.distance||candidate.distance===hit.distance&&row.ordinal<ordinal)){hit=candidate;ordinal=row.ordinal;}
  }
  return hit;
 }
 function capture(){key.updateWorldMatrix(true,false);return{position:key.getWorldPosition(new T.Vector3()).toArray(),quaternion:key.getWorldQuaternion(new T.Quaternion()).toArray(),uuid:key.uuid};}
 function grip(pose,side=0){return vec(side?rimB:rimA).applyQuaternion(quat(pose.quaternion)).add(vec(pose.position)).toArray();}
 function approach(pose,side=0){let d=new T.Vector3(0,0,side?-1:1).applyQuaternion(quat(pose.quaternion));d.y=0;if(d.length()<1e-6)d.set(0,0,1);return d.normalize().toArray();}
 function carryQuaternion(start,dx,dz,u){let target=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(-dx,-dz));return quat(start).slerp(target,u).toArray();}
 function turnQuaternion(q,ang){return new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ang).multiply(quat(q)).toArray();}
 function pivotPose(start,foot,angle){const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle),v=vec(start.position),center=new T.Vector3(foot[0],v.y,foot[1]);return{position:v.sub(center).applyQuaternion(q).add(center).toArray(),quaternion:q.multiply(quat(start.quaternion)).toArray(),uuid:start.uuid};}
 function seatPath(start,seat,u){const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},mid=seat.slice();mid[1]+=.003;const first=u<.68,w=smooth(first?u/.68:(u-.68)/.32),from=first?start.position:mid,to=first?mid:seat,finalQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.PI/2);return {position:from.map((v,i)=>v+(to[i]-v)*w),quaternion:first?quat(start.quaternion).slerp(finalQ,w).toArray():finalQ.toArray(),uuid:start.uuid};}
 function audit(pose,ceilingY=pose.position[1]+.03){const q=quat(pose.quaternion),origin=vec(pose.position),center=massCenter.clone().applyQuaternion(q).add(origin);let records=[],minGap=Infinity,contact=[],supportY=-Infinity;const obstacles=[];const visible=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true;};for(let o of surfaces().filter(Boolean)){o.updateWorldMatrix(true,true);o.traverse(m=>{if(!m.isMesh||!m.geometry||m.userData.nonSolidDecal||!visible(m))return;const box=new T.Box3().setFromObject(m);if(box.max.y>-.1&&box.min.y<ceilingY+.003)obstacles.push({m,box,...(boundedSupportRay?{upper:undefined,ordinal:obstacles.length}:{})});});}
  for(let p of points){world.copy(p).applyQuaternion(q).add(origin);ray.ray.origin.set(world.x,Math.max(ceilingY,world.y+.0004),world.z);ray.far=Math.max(.1,ray.ray.origin.y+.02);const local=obstacles.filter(({box})=>world.x>=box.min.x-1e-9&&world.x<=box.max.x+1e-9&&world.z>=box.min.z-1e-9&&world.z<=box.max.z+1e-9);const hit=boundedSupportRay?boundedHit(local,ceilingY):ray.intersectObjects(local.map(a=>a.m),false).find(h=>h.point.y<=ceilingY+1e-9);if(!hit)continue;const gap=world.y-hit.point.y;records.push({x:world.x,z:world.z,y:hit.point.y,gap,object:hit.object.name||hit.object.parent?.name||'surface'});if(gap<minGap){minGap=gap;supportY=hit.point.y;}}
  if(!Number.isFinite(minGap))return{stable:false,gap:null,contactCount:0,hull:[],center:center.toArray(),supportY:null};contact=records.filter(v=>v.gap<=minGap+.00018);let h=hull(contact.map(v=>[v.x,v.z]));return{stable:inHull(h,[center.x,center.z]),gap:minGap,contactCount:contact.length,hull:h,center:center.toArray(),supportY,surfaces:[...new Set(contact.map(v=>v.object))]};}
 function begin(pose,reason){return{state:'airborne',pose:{position:pose.position.slice(),quaternion:pose.quaternion.slice(),uuid:pose.uuid},releasePose:{position:pose.position.slice(),quaternion:pose.quaternion.slice(),uuid:pose.uuid},velocity:0,elapsed:0,reason,support:null};}
 function bearing(d,h){const p=d.pose,old=p.position.slice(),prevBottomY=old[1]+.012;let y=old[1]-d.velocity*h-.5*g*h*h;d.velocity+=g*h;d.elapsed+=h;let pose={...p,position:[old[0],y,old[2]]};let s=audit(pose,prevBottomY);if(s.gap!==null&&s.gap<=clear){pose.position[1]+=clear-s.gap;let a=audit(pose,prevBottomY);d.pose=pose;d.velocity=0;d.support=a;d.state=a.stable?'settled':'unstable';return;}d.pose=pose;d.support=s;}
 function tumble(d,h){const s=d.support;if(!s?.hull?.length)return;const c=s.center,pivot=nearestHullPoint(s.hull,[c[0],c[2]]);if(!pivot)return;const axis=new T.Vector3(c[2]-pivot[1],0,pivot[0]-c[0]);if(axis.length()<1e-7)return;axis.normalize();let old=vec(d.pose.position),base=quat(d.pose.quaternion),piv=new T.Vector3(pivot[0],s.supportY,pivot[1]),angle=Math.min(.06,Math.max(.003,h*4)),rotation=new T.Quaternion().setFromAxisAngle(axis,angle),newQ=rotation.clone().multiply(base),newPos=old.clone().sub(piv).applyQuaternion(rotation).add(piv),next={...d.pose,position:newPos.toArray(),quaternion:newQ.toArray()};let a=audit(next,old.y+.012);if(a.gap===null){d.pose=next;d.state='airborne';return;}next.position[1]+=clear-a.gap;a=audit(next,old.y+.012);if(a.center[1]>c[1]+1e-7)return;d.pose=next;d.support=a;d.elapsed+=h;if(a.stable)d.state='settled';}
 function step(d,dt){if(!d||dt<=0||d.state==='settled')return d;for(let left=dt;left>1e-8&&d.state!=='settled';){const h=Math.min(.008,left);left-=h;if(d.state==='airborne')bearing(d,h);else if(d.state==='unstable')tumble(d,h);}return d;}
 // Collision uses posed renderer vertices, including active morph targets
 // (and skinned vertices if a future native cast provides them). Bounds are
 // conservative even when several relative morphs add or weights are negative.
 const boundsCache=new WeakMap();
 function meshBounds(o){
  const g=o.geometry,p=g.attributes.position,morph=g.morphAttributes?.position||[],attrs=[p,...morph],old=boundsCache.get(g);
  let ranges=old?.ranges;if(!old||old.attrs.length!==attrs.length||attrs.some((a,i)=>a!==old.attrs[i]||a.version!==old.versions[i])){ranges=attrs.map(a=>new T.Box3().setFromBufferAttribute(a));boundsCache.set(g,{attrs:attrs.slice(),versions:attrs.map(a=>a.version),ranges});}
  const weights=o.morphTargetInfluences||[],base=ranges[0],out=new T.Box3();
  const coeff=g.morphTargetsRelative?1:1-morph.reduce((sum,_,i)=>sum+(weights[i]||0),0);
  for(const axis of ['x','y','z']){let lo=Math.min(base.min[axis]*coeff,base.max[axis]*coeff),hi=Math.max(base.min[axis]*coeff,base.max[axis]*coeff);for(let i=0;i<morph.length;i++){const w=weights[i]||0,range=ranges[i+1];lo+=Math.min(range.min[axis]*w,range.max[axis]*w);hi+=Math.max(range.min[axis]*w,range.max[axis]*w);}out.min[axis]=lo;out.max[axis]=hi;}
  return out.applyMatrix4(o.matrixWorld);
 }
 function posedVertices(o){const p=o.geometry.attributes.position,v=[];if(o.isSkinnedMesh)o.skeleton?.update();for(let i=0;i<p.count;i++){const x=new T.Vector3();if(typeof o.getVertexPosition==='function')o.getVertexPosition(i,x);else x.fromBufferAttribute(p,i);v.push(x.applyMatrix4(o.matrixWorld));}return v;}
 // Volume tests are deliberately restricted to closed, consistently
 // oriented edge-manifold components. Open cloth, coincident double faces,
 // torn posed seams and zero-volume components do not become solids.
 const topologyCache=new WeakMap(),seamEpsilon=1e-8;
 function closedTopology(g){
  const p=g.attributes.position,ix=g.index,old=topologyCache.get(g);if(old&&old.position===p&&old.positionVersion===p.version&&old.index===ix&&old.indexVersion===(ix?.version||0))return old;
  const bounds=new T.Box3().setFromBufferAttribute(p),size=bounds.getSize(new T.Vector3()),eps=Math.max(1e-10,Math.max(size.x,size.y,size.z)*1e-7),grid=new Map(),ids=[],members=[];
  for(let i=0;i<p.count;i++){const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v/eps)).join(',');let id=grid.get(key);if(id===undefined){id=members.length;grid.set(key,id);members.push([]);}ids.push(id);members[id].push(i);}
  const faces=[],edges=new Map(),parent=[];
  const find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
  const join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
  for(let i=0;i+2<(ix?.count||p.count);i+=3){const tri=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),w=tri.map(j=>ids[j]);if(new Set(w).size<3)continue;const f=faces.length;faces.push({tri,w});parent.push(f);for(let k=0;k<3;k++){const x=w[k],y=w[(k+1)%3],edge=x<y?x+':'+y:y+':'+x,rec=edges.get(edge)||[];if(rec.length)join(f,rec[0].f);rec.push({f,sign:x<y?1:-1});edges.set(edge,rec);}}
  const groups=new Map();for(let i=0;i<faces.length;i++){const r=find(i),c=groups.get(r)||{faces:[],valid:true,ids:new Set()};c.faces.push(faces[i].tri);for(let id of faces[i].w)c.ids.add(id);groups.set(r,c);}
  for(let e of edges.values())if(e.length!==2||e[0].sign===e[1].sign){const c=groups.get(find(e[0].f));if(c)c.valid=false;}
  const value={position:p,positionVersion:p.version,index:ix,indexVersion:ix?.version||0,components:[...groups.values()].filter(c=>c.valid).map(c=>({faces:c.faces,seams:[...c.ids].map(id=>members[id]).filter(a=>a.length>1)}))};topologyCache.set(g,value);return value;
 }
 function closedPosed(o,v){
  let components=[];const topo=closedTopology(o.geometry);
  for(let c of topo.components){
   if(c.seams.some(a=>a.some(i=>v[i].distanceToSquared(v[a[0]])>seamEpsilon*seamEpsilon)))continue;
   const box=new T.Box3(),origin=v[c.faces[0][0]],tri=[],u=new T.Vector3(),w=new T.Vector3(),z=new T.Vector3();let volume=0;
   for(let ids of c.faces){const t=ids.map(i=>v[i]);tri.push(t);for(let a of t)box.expandByPoint(a);u.subVectors(t[0],origin);w.subVectors(t[1],origin);z.subVectors(t[2],origin);volume+=u.dot(w.cross(z))/6;}
   const size=box.getSize(new T.Vector3());if(Math.abs(volume)<=Math.max(1e-20,size.x*size.y*size.z*1e-7))continue;
   components.push({tri,box});
  }return components;
 }
 function strictInside(point,components){
  // Signed winding over all closed components of this mesh preserves a real
  // cavity represented by opposite-oriented inner and outer shells.
  let angle=0,near=false;const t=new T.Triangle(),closest=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),cross=new T.Vector3(),eps=1e-8;
  for(let s of components){if(!s.box.clone().expandByScalar(eps).containsPoint(point))continue;for(let q of s.tri){t.set(...q);t.closestPointToPoint(point,closest);if(closest.distanceToSquared(point)<eps*eps){near=true;break;}a.subVectors(q[0],point);b.subVectors(q[1],point);c.subVectors(q[2],point);const den=a.length()*b.length()*c.length()+a.dot(b)*c.length()+b.dot(c)*a.length()+c.dot(a)*b.length();angle+=2*Math.atan2(a.dot(cross.crossVectors(b,c)),den);}if(near)return false;}
  const winding=angle/(4*Math.PI);return Number.isFinite(winding)&&Math.abs(winding)>.5&&Math.abs(winding-Math.round(winding))<1e-4;
 }
 function enclosed(source,target){
  if(!source.length||!target.length)return false;
  const b=new T.Box3();for(let c of target)b.union(c.box);
  for(let c of source){if(!b.clone().expandByScalar(seamEpsilon).containsBox(c.box))continue;let witnesses=[];const n=c.tri.length;for(let i of [...new Set([0,Math.floor(n/4),Math.floor(n/2),Math.floor(3*n/4),n-1])])for(let p of c.tri[i])witnesses.push(p);if(witnesses.some(p=>strictInside(p,target)))return true;}return false;
 }
 function bodyCrossings(actors,allowed=[]){const begun=typeof performance==='object'?performance.now():Date.now();key.updateWorldMatrix(true,true);const box=new T.Box3(),r=new T.Ray(),d=new T.Vector3(),h=new T.Vector3();let keyMeshes=[],byKeyMesh={},posedMorphMeshes=0,posedSkinnedMeshes=0,surfaceCount=0,containmentCount=0,containedByMesh={};
  const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
  function triangles(o,clip=null,v=null){let p=o.geometry.attributes.position,ix=o.geometry.index;v=v||posedVertices(o);if(o.morphTargetInfluences?.some(w=>w!==0))posedMorphMeshes++;if(o.isSkinnedMesh)posedSkinnedMeshes++;let ts=[];for(let i=0;i<(ix?.count||p.count);i+=3){let q=[0,1,2].map(j=>v[ix?ix.getX(i+j):i+j]);let b=new T.Box3().setFromPoints(q);if(!clip||b.intersectsBox(clip))ts.push({q,b});}return ts;}
  function crosses(a,b){for(let i=0;i<3;i++){const v=a[i],w=a[(i+1)%3];d.subVectors(w,v);const l=d.length();if(l<1e-10)continue;r.origin.copy(v);r.direction.copy(d).normalize();let hit=r.intersectTriangle(...b,false,h);if(hit&&h.distanceTo(v)<l-1e-8&&h.distanceTo(v)>1e-8)return true;}return false;}
  key.traverse(o=>{if(o.isMesh&&o.geometry?.attributes.position){const v=posedVertices(o);for(let x of v)box.expandByPoint(x);keyMeshes.push({o,v,tri:triangles(o,null,v),box:new T.Box3().setFromPoints(v),closed:null});}});let byMesh={},count=0;
  // No fixed actor-centre radius: each current mesh receives a conservative
  // world-space bound. Posed skin has no affine static bound, so use the
  // exact already-posed vertices for both broad phase and narrow phase.
  for(const [id,a] of Object.entries(actors)){a.updateWorldMatrix(true,true);a.traverse(o=>{if(!o.isMesh||!visible(o)||!o.geometry?.attributes.position||allowed.includes(id)&&new RegExp(id+'/R (palm|fingers)').test(o.name))return;let v=null,b;if(o.isSkinnedMesh){v=posedVertices(o);b=new T.Box3().setFromPoints(v);}else b=meshBounds(o);if(!b.intersectsBox(box))return;v=v||posedVertices(o);let B=triangles(o,box,v),n=0;for(let k of keyMeshes){if(!k.box.intersectsBox(b))continue;let hit=0;for(let u of k.tri)for(let v of B){if(!u.b.intersectsBox(v.b))continue;if(crosses(u.q,v.q)||crosses(v.q,u.q))hit++;}if(hit){n+=hit;const label=k.o.name||k.o.geometry?.type||'key mesh';byKeyMesh[label]=(byKeyMesh[label]||0)+hit;}}const name=id+':'+o.name;if(n){byMesh[name]=n;count+=n;surfaceCount+=n;return;}
   // With no crossed surfaces, look only for containment of closed actual
   // mesh components. AABB overlap alone never earns an overlap result.
   let A=null;for(let k of keyMeshes){if(!k.box.intersectsBox(b))continue;A=A||closedPosed(o,v);if(!A.length)break;k.closed=k.closed||closedPosed(k.o,k.v);if(enclosed(A,k.closed)||enclosed(k.closed,A)){containedByMesh[name]=(containedByMesh[name]||0)+1;byMesh[name]=(byMesh[name]||0)+1;count++;containmentCount++;}}
})}
  return{count,byMesh,byKeyMesh,surfaceCount,containmentCount,containedByMesh,posedMorphMeshes,posedSkinnedMeshes,elapsedMs:(typeof performance==='object'?performance.now():Date.now())-begun};
 }
 function applyPose(pose){key.position.copy(key.parent.worldToLocal(vec(pose.position)));const inv=key.parent.getWorldQuaternion(new T.Quaternion()).invert();key.quaternion.copy(inv.multiply(quat(pose.quaternion)));key.updateWorldMatrix(true,true);}
 return{capture,applyPose,grip,approach,carryQuaternion,turnQuaternion,pivotPose,seatPath,audit,begin,step,bodyCrossings,massCenter:massCenter.toArray(),vertexCount:points.length};
}
const api={create,rimA,rimB,hull,inHull};if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01KeyDropPhysics=api;
})(typeof globalThis==='undefined'?window:globalThis);
