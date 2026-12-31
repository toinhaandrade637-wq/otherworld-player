/* Observer-only native posed cat clearance. No gameplay route/score/skill
 * changes. A conservative influence-bound broadphase skips all skin vertex
 * work away from the cat; near queries use the actual posed closed skin. */
(function(root){
'use strict';
class ObserverCatSpace{
 constructor(T,rig,story,physical){
  this.T=T;this.rig=rig;this.story=story;this.physical=physical;this.skin=null;this.last=null;this.stats={boundsBuilds:0,posedBuilds:0,posedVertices:0,queries:0,broadMiss:0,parityTests:0};this.cell=.045;this.pose=null;this.posedToken=null;this.box=new T.Box3();this.boneBoxes=[];this.ready=false;this.groups=[];this.serial=0;this.stats.groupBuilds=0;this.stats.posedGroups=0;
  rig?.group?.traverse(m=>{if(m.isSkinnedMesh&&m.geometry?.attributes?.position?.count===83336)this.skin=m;});
  this.available=!!this.skin;this.coarseBox=new T.Box3();this.stats.coarseBuilds=0;this.stats.coarseMisses=0;
 }
 // Cheap initial miss-only bound. One source box (including all active
 // morph displacements) transformed by every actual bone encloses the
 // convex skin blend, even before detailed influence clusters are built.
 // It is intentionally loose and is NEVER accepted as a collision.
 coarseBounds(token){
  if(this.coarseToken===token&&this.coarseReady)return this.coarseBox;const T=this.T,m=this.skin,g=m.geometry;
  if(!this.coarseSource){const a=g.attributes.position,w=g.attributes.skinWeight;this.coarseSource=new T.Box3().setFromBufferAttribute(a);this.coarseMorph=(g.morphAttributes.position||[]).map(v=>{let b=new T.Box3().setFromBufferAttribute(v),lo=b.min.clone(),hi=b.max.clone();if(!g.morphTargetsRelative){lo.sub(this.coarseSource.max);hi.sub(this.coarseSource.min);}return new T.Vector3(Math.max(Math.abs(lo.x),Math.abs(hi.x)),Math.max(Math.abs(lo.y),Math.abs(hi.y)),Math.max(Math.abs(lo.z),Math.abs(hi.z)));});let d=0;for(let i=0;i<w.count;i++)d=Math.max(d,Math.abs(1-w.getX(i)-w.getY(i)-w.getZ(i)-w.getW(i)));this.coarseWeightDeviation=d;}
  m.updateWorldMatrix(true,true);m.skeleton.update();const ext=new T.Vector3(),influences=m.morphTargetInfluences||[];for(let i=0;i<this.coarseMorph.length;i++)ext.addScaledVector(this.coarseMorph[i],Math.abs(influences[i]||0));
  const source=this.coarseSource.clone();source.min.sub(ext);source.max.add(ext);this.coarseBox.makeEmpty();const mat=new T.Matrix4(),b=new T.Box3();
  if(this.coarseWeightDeviation>.01){this.coarseBox.setFromObject(m,true);}else{for(let i=0;i<m.skeleton.bones.length;i++){mat.copy(m.matrixWorld).multiply(m.bindMatrixInverse).multiply(m.skeleton.bones[i].matrixWorld).multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix);b.copy(source).applyMatrix4(mat);this.coarseBox.union(b)}const mx=Math.max(...this.coarseBox.min.toArray().map(Math.abs),...this.coarseBox.max.toArray().map(Math.abs),1);this.coarseBox.expandByScalar(.001+this.coarseWeightDeviation*(mx+5));}
  this.coarseToken=token;this.coarseReady=true;this.stats.coarseBuilds++;return this.coarseBox;
 }
 prepare(){
  const T=this.T,m=this.skin,g=m.geometry,a=g.attributes.position,j=g.attributes.skinIndex,w=g.attributes.skinWeight,mo=g.morphAttributes.position||[],boxes=m.skeleton.bones.map(()=>new T.Box3()),v=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3(),p=new T.Vector3(),lows=new Float32Array(a.count*3),highs=new Float32Array(a.count*3),basePos=new Float64Array(a.count*3),deltas=mo.map(()=>new Float64Array(a.count*3)),indices=new Uint16Array(a.count*4),weights=new Float64Array(a.count*4);let dev=0;
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i);v.toArray(basePos,i*3);lo.copy(v);hi.copy(v);
   for(let k=0;k<mo.length;k++){p.fromBufferAttribute(mo[k],i);if(!g.morphTargetsRelative)p.sub(v);p.toArray(deltas[k],i*3);lo.x-=Math.abs(p.x);lo.y-=Math.abs(p.y);lo.z-=Math.abs(p.z);hi.x+=Math.abs(p.x);hi.y+=Math.abs(p.y);hi.z+=Math.abs(p.z);}
   lo.toArray(lows,i*3);hi.toArray(highs,i*3);
   const ix=[j.getX(i),j.getY(i),j.getZ(i),j.getW(i)],wt=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];dev=Math.max(dev,Math.abs(1-wt.reduce((n,x)=>n+x,0)));indices.set(ix,i*4);weights.set(wt,i*4);
   for(let k=0;k<4;k++)if(wt[k]>0&&boxes[ix[k]]){boxes[ix[k]].expandByPoint(lo);boxes[ix[k]].expandByPoint(hi);}
  }
  // Bind-space clustering is not a collider. Each cluster's actual
  // triangles are sampled exactly later and each vertex influence is
  // enclosed by its own conservative source bound.
  const groups=new Map(),idx=g.index,cell=.065;
  for(let k=0;k<idx.count;k+=3){let vs=[idx.getX(k),idx.getX(k+1),idx.getX(k+2)],cx=0,cy=0,cz=0;for(let i of vs){cx+=a.getX(i);cy+=a.getY(i);cz+=a.getZ(i)}let key=[cx,cy,cz].map(v=>Math.floor(v/(3*cell))).join(',');let q=groups.get(key);if(!q){q={triangles:[],vertices:new Set(),bones:new Map(),box:new T.Box3(),serial:0};groups.set(key,q)}q.triangles.push(k);for(let i of vs)q.vertices.add(i);}
  for(let q of groups.values()){for(let i of q.vertices){lo.fromArray(lows,i*3);hi.fromArray(highs,i*3);const ix=[j.getX(i),j.getY(i),j.getZ(i),j.getW(i)],wt=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];for(let k=0;k<4;k++)if(wt[k]>0){let box=q.bones.get(ix[k]);if(!box){box=new T.Box3();q.bones.set(ix[k],box)}box.expandByPoint(lo);box.expandByPoint(hi)}}q.vertices=[...q.vertices];q.bones=[...q.bones.entries()];}
  this.groups=[...groups.values()];this.boneBoxes=boxes;this.weightDeviation=dev;this.basePos=basePos;this.deltas=deltas;this.indices=indices;this.weights=weights;this.ready=true;
 }
 bounds(token){
  if(!this.ready)return this.coarseBounds(token);
  if(this.pose===token&&this.boundsReady)return this.box;
  const T=this.T,m=this.skin;m.updateWorldMatrix(true,true);m.skeleton.update();
  const signature=[...m.matrixWorld.elements,...m.bindMatrixInverse.elements,...m.bindMatrix.elements,...(m.morphTargetInfluences||[])];for(const b of m.skeleton.bones)signature.push(...b.matrixWorld.elements);
  const identical=this.poseSignature?.length===signature.length&&signature.every((v,i)=>v===this.poseSignature[i]);
  if(identical&&this.boundsReady){const old=this.pose;this.pose=token;if(this.posedToken===old)this.posedToken=token;this.stats.exactPoseReuse=(this.stats.exactPoseReuse||0)+1;return this.box;}
  this.poseSignature=signature;this.box.makeEmpty();this.skinWorldAfterBind=new T.Matrix4().copy(m.matrixWorld).multiply(m.bindMatrixInverse);
  this.skinMatrices=m.skeleton.bones.map((b,k)=>new T.Matrix4().copy(b.matrixWorld).multiply(m.skeleton.boneInverses[k]).multiply(m.bindMatrix));
  const affine=e=>Math.abs(e[3])+Math.abs(e[7])+Math.abs(e[11])<1e-12&&Math.abs(e[15]-1)<1e-12;
  this.linearSafe=affine(this.skinWorldAfterBind.elements)&&this.skinMatrices.every(a=>affine(a.elements));
  const morphSafe=(m.morphTargetInfluences||[]).every(v=>Number.isFinite(v)&&Math.abs(v)<=1.000001);
  this.forceFull=!morphSafe||this.weightDeviation>.01;
  if(this.forceFull){this.box.setFromObject(m,true);}
  else{
   const mat=new T.Matrix4(),temp=new T.Box3(),bone=m.skeleton.bones,inv=m.skeleton.boneInverses;this.matrices=bone.map(()=>new T.Matrix4());
   for(let k=0;k<bone.length;k++)if(!this.boneBoxes[k].isEmpty()){
    mat.copy(m.matrixWorld).multiply(m.bindMatrixInverse).multiply(bone[k].matrixWorld).multiply(inv[k]).multiply(m.bindMatrix);
    this.matrices[k].copy(mat);temp.copy(this.boneBoxes[k]).applyMatrix4(mat);this.box.union(temp);
   }
   // Exact normalised weights are convex. Float weight deviations have
   // an explicitly conservative world-coordinate expansion, not a collider.
   const mx=Math.max(...this.box.min.toArray().map(Math.abs),...this.box.max.toArray().map(Math.abs),1);
   this.margin=.001+this.weightDeviation*(mx+5);this.box.expandByScalar(this.margin);
  }
  this.pose=token;this.queryCache=new Map();this.boundsReady=true;this.stats.boundsBuilds++;return this.box;
 }
 // Same native Three affine blend: morph source position in bind space,
 // accumulate weighted bone transforms, then apply bind inverse and mesh
 // world once. Per-pose matrices replace per-vertex Matrix4 copying.
 // Precision verified independently against getVertexPosition.
 poseVertex(i,out){
  if(!this.linearSafe){this.skin.getVertexPosition(i,out);return out.applyMatrix4(this.skin.matrixWorld);}
  const a=this.basePos,d=this.deltas,w=this.weights,j=this.indices,influences=this.skin.morphTargetInfluences||[],k=i*3,n=i*4;let x=a[k],y=a[k+1],z=a[k+2];
  for(let u=0;u<d.length;u++){let f=influences[u]||0;if(f){x+=d[u][k]*f;y+=d[u][k+1]*f;z+=d[u][k+2]*f;}}
  let sx=0,sy=0,sz=0;for(let u=0;u<4;u++){let f=w[n+u];if(!f)continue;let e=this.skinMatrices[j[n+u]].elements;sx+=f*(e[0]*x+e[4]*y+e[8]*z+e[12]);sy+=f*(e[1]*x+e[5]*y+e[9]*z+e[13]);sz+=f*(e[2]*x+e[6]*y+e[10]*z+e[14]);}
  return out.set(sx,sy,sz).applyMatrix4(this.skinWorldAfterBind);
 }
 fullPose(token){
  const T=this.T,m=this.skin,g=m.geometry,v=new T.Vector3(),idx=g.index,n=g.attributes.position.count,xyz=new Float32Array(n*3),cell=this.cell,grid=new Map(),key=(x,z)=>x+','+z,actual=new T.Box3();
  m.updateWorldMatrix(true,true);m.skeleton.update();
  for(let i=0;i<n;i++){this.poseVertex(i,v);xyz[3*i]=v.x;xyz[3*i+1]=v.y;xyz[3*i+2]=v.z;actual.expandByPoint(v);}
  // Broadphase correctness is auditable against every actual posed vertex.
  if(!this.box.containsBox(actual)){this.box.union(actual).expandByScalar(.001);this.stats.boundsExpansion=(this.stats.boundsExpansion||0)+1;}
  for(let i=0;i<idx.count;i+=3){const a=idx.getX(i)*3,b=idx.getX(i+1)*3,c=idx.getX(i+2)*3,minX=Math.min(xyz[a],xyz[b],xyz[c])-.015,maxX=Math.max(xyz[a],xyz[b],xyz[c])+.015,minZ=Math.min(xyz[a+2],xyz[b+2],xyz[c+2])-.015,maxZ=Math.max(xyz[a+2],xyz[b+2],xyz[c+2])+.015;
   for(let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)for(let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++){let k=key(x,z),list=grid.get(k);if(!list){list=[];grid.set(k,list)}list.push(i)}
  }
  this.xyz=xyz;this.index=idx;this.grid=grid;this.bandCache=new Map();this.actual=actual;this.posedToken=token;this.stats.posedBuilds++;this.stats.posedVertices+=n;this.full=true;
 }
 poseSkin(token){
  if(this.posedToken===token&&this.xyz)return;
  if(this.forceFull){this.fullPose(token);return;}
  const T=this.T,m=this.skin,n=m.geometry.attributes.position.count,cell=this.cell,temp=new T.Box3();
  if(!this.xyz||this.xyz.length!==n*3)this.xyz=new Float32Array(n*3);if(!this.marks||this.marks.length!==n)this.marks=new Uint32Array(n);
  this.serial++;if(this.serial>=4294967295){this.serial=1;this.marks.fill(0);for(let g of this.groups)g.serial=0;}this.index=m.geometry.index;this.grid=new Map();this.cellCache=new Map();this.bandCache=new Map();this.actual=new T.Box3();this.full=false;
  for(let i=0;i<this.groups.length;i++){const g=this.groups[i];g.box.makeEmpty();for(let [k,box] of g.bones){temp.copy(box).applyMatrix4(this.matrices[k]);g.box.union(temp)}g.box.expandByScalar(this.margin);
   // Exact surface queries use fine height-filtered cluster lists; no broad full-pose grid needed.
  }
  this.posedToken=token;this.stats.posedBuilds++;this.stats.groupBuilds+=this.groups.length;
 }
 ensureGroup(g){
  if(g.serial===this.serial)return true;
  const T=this.T,m=this.skin,v=new T.Vector3();
  for(let j of g.vertices){if(this.marks[j]!==this.serial){this.poseVertex(j,v);this.xyz[3*j]=v.x;this.xyz[3*j+1]=v.y;this.xyz[3*j+2]=v.z;this.marks[j]=this.serial;this.actual.expandByPoint(v);this.stats.posedVertices++}else v.fromArray(this.xyz,3*j);
   if(!g.box.containsPoint(v)){this.stats.clusterExpansion=(this.stats.clusterExpansion||0)+1;this.fullPose(this.posedToken);return false;}}
  g.serial=this.serial;this.stats.posedGroups++;return true;
 }
 candidates(x,z){return this.grid.get(Math.floor(x/this.cell)+','+Math.floor(z/this.cell))||[];}
 // Fine local query cells are conservative. Exact height band rejects
 // fur/torso clusters above a miniature observer before posing vertices.
 surfaceCandidates(x,z,low,high){
  if(this.full)return this.candidates(x,z);
  const c=.02,gx=Math.floor(x/c),gz=Math.floor(z/c),key='s:'+gx+','+gz+','+low.toFixed(6)+','+high.toFixed(6);if(this.cellCache.has(key))return this.cellCache.get(key);
  const x0=gx*c-.015,x1=(gx+1)*c+.015,z0=gz*c-.015,z1=(gz+1)*c+.015,list=[],n=this.xyz,index=this.index;
  for(let g of this.groups){const b=g.box;if(b.max.x<x0||b.min.x>x1||b.max.z<z0||b.min.z>z1||b.max.y<low||b.min.y>high)continue;
   if(!this.ensureGroup(g))return this.candidates(x,z);
   for(let i of g.triangles){const a=index.getX(i)*3,b=index.getX(i+1)*3,c=index.getX(i+2)*3;if(Math.max(n[a],n[b],n[c])<x0||Math.min(n[a],n[b],n[c])>x1||Math.max(n[a+2],n[b+2],n[c+2])<z0||Math.min(n[a+2],n[b+2],n[c+2])>z1||Math.max(n[a+1],n[b+1],n[c+1])<low||Math.min(n[a+1],n[b+1],n[c+1])>high)continue;list.push(i)}
  }
  if(this.cellCache.size>=512)this.cellCache.delete(this.cellCache.keys().next().value);this.cellCache.set(key,list);return list;
 }
 // Exact vertical parity uses only the native triangle clusters
 // whose transformed bounds cover a 4mm local XZ cell, with no body
 // height filter. It retains the original closed-skin parity rule.
 verticalCandidates(x,z){
  if(this.full)return this.candidates(x,z);
  const c=.004,gx=Math.floor(x/c),gz=Math.floor(z/c),key='v:'+gx+','+gz;if(this.cellCache.has(key))return this.cellCache.get(key);
  const x0=gx*c-.000001,x1=(gx+1)*c+.000001,z0=gz*c-.000001,z1=(gz+1)*c+.000001,list=[],n=this.xyz,index=this.index;
  for(let g of this.groups){const b=g.box;if(b.max.x<x0||b.min.x>x1||b.max.z<z0||b.min.z>z1)continue;if(!this.ensureGroup(g))return this.candidates(x,z);
   for(let i of g.triangles){let a=index.getX(i)*3,b=index.getX(i+1)*3,c=index.getX(i+2)*3;if(Math.max(n[a],n[b],n[c])<x0||Math.min(n[a],n[b],n[c])>x1||Math.max(n[a+2],n[b+2],n[c+2])<z0||Math.min(n[a+2],n[b+2],n[c+2])>z1)continue;list.push(i)}
  }
  if(this.cellCache.size>=512)this.cellCache.delete(this.cellCache.keys().next().value);this.cellCache.set(key,list);return list;
 }
 // Exact posed triangles clipped once per 20mm local band cell and
 // current floor height. Repeated swept/recovery queries reuse the
 // same physical projected surfaces, not a simplified proxy.
 surfaceSlices(x,z,low,high){
  const c=.02,key='b:'+Math.floor(x/c)+','+Math.floor(z/c)+','+low.toFixed(6)+','+high.toFixed(6);if(!this.bandCache)this.bandCache=new Map();if(this.bandCache.has(key))return this.bandCache.get(key);
  const ids=this.surfaceCandidates(x,z,low,high),a=this.xyz,idx=this.index,clip=this.physical.clip,vertex=i=>[a[3*i],a[3*i+1],a[3*i+2]],out=[];
  // Full-grid fall-back candidates depend on the 45mm bin; key on
  // that cell in full mode to avoid reusing an incomplete list.
  const fullKey=this.full?'full:'+Math.floor(x/this.cell)+','+Math.floor(z/this.cell)+','+low.toFixed(6)+','+high.toFixed(6):null;if(fullKey&&this.bandCache.has(fullKey))return this.bandCache.get(fullKey);
  for(let i of ids){let u=vertex(idx.getX(i)),v=vertex(idx.getX(i+1)),w=vertex(idx.getX(i+2));if(Math.max(u[1],v[1],w[1])<low||Math.min(u[1],v[1],w[1])>high)continue;let poly=[u,v,w];if(Math.min(u[1],v[1],w[1])<low)poly=clip(poly,low,true);if(poly.length<3)continue;if(Math.max(u[1],v[1],w[1])>high)poly=clip(poly,high,false);if(poly.length<3)continue;
   for(let k=1;k+1<poly.length;k++){let b=poly[0],c=poly[k],d=poly[k+1],tri=[b[0],b[2],c[0],c[2],d[0],d[2]];out.push({triangle:i/3,tri,minX:Math.min(tri[0],tri[2],tri[4]),maxX:Math.max(tri[0],tri[2],tri[4]),minZ:Math.min(tri[1],tri[3],tri[5]),maxZ:Math.max(tri[1],tri[3],tri[5])});}
  }
  if(this.bandCache.size>=128)this.bandCache.delete(this.bandCache.keys().next().value);this.bandCache.set(fullKey||key,out);return out;
 }
 column(x,y,z){
  const ids=this.verticalCandidates(x,z),pos=this.xyz,ind=this.index,rows=[];
  for(const i of ids){let a=3*ind.getX(i),b=3*ind.getX(i+1),c=3*ind.getX(i+2),ax=pos[a],az=pos[a+2],bx=pos[b],bz=pos[b+2],cx=pos[c],cz=pos[c+2],det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(det)<1e-15)continue;
   let u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det,t=1-u-v;if(Math.min(u,v,t)<-1e-8)continue;rows.push(u*pos[a+1]+v*pos[b+1]+t*pos[c+1]);}
  rows.sort((a,b)=>a-b);let distinct=[];for(let h of rows)if(!distinct.length||Math.abs(h-distinct.at(-1))>1e-6)distinct.push(h);
  return{up:distinct.filter(h=>h>y+1e-6).length,down:distinct.filter(h=>h<y-1e-6).length,contact:distinct.some(h=>Math.abs(h-y)<=1e-6)};
 }
 test(p,r,h,token){
  this.stats.queries++;const key=p[0]+','+p[1]+','+r+','+h;
  if(this.pose===token&&this.queryCache?.has(key)){const c=this.queryCache.get(key);this.last=c.last;this.stats.queryCacheHits=(this.stats.queryCacheHits||0)+1;return c.ok;}
  const ok=this.testExact(p,r,h,token);if(this.pose===token&&this.queryCache&&this.nearQuery){if(this.queryCache.size>=4096)this.queryCache.delete(this.queryCache.keys().next().value);this.queryCache.set(key,{ok,last:this.last});}return ok;
 }
 testExact(p,r,h,token){
  this.last=null;this.nearQuery=false;const floor=this.story.floorHeight(p),low=floor+.001,high=floor+h+.005,eye=floor+h,x=p[0],z=p[1],miss=box=>x+r<box.min.x||x-r>box.max.x||z+r<box.min.z||z-r>box.max.z||high<box.min.y||low>box.max.y;
  // R46's visible authored static mesh has no supported skinned topology.
  // Its conservative world AABB is a miss-only bound, not exact clearance.
  // Never allow an unverified potential overlap with the visible cat.
  if(!this.available){
   if(!this.rig?.group)return true;
   this.unknownBox??=new this.T.Box3();
   const unknown=this.unknownBox.setFromObject(this.rig.group);
   if(!unknown.isEmpty()&&miss(unknown))return true;
   this.last={kind:'unknown-cat-topology',p:p.slice()};return false;
  }
  if(!this.ready){if(miss(this.coarseBounds(token))){this.stats.coarseMisses++;this.stats.broadMiss++;return true;}this.prepare();}
  const box=this.bounds(token);
  if(x+r<box.min.x||x-r>box.max.x||z+r<box.min.z||z-r>box.max.z||high<box.min.y||low>box.max.y){this.stats.broadMiss++;return true;}
  this.nearQuery=true;this.poseSkin(token);const slices=this.surfaceSlices(x,z,low,high),triDist=this.physical.triDist,r2=r*r;
  for(const row of slices){if(row.maxX<x-r||row.minX>x+r||row.maxZ<z-r||row.minZ>z+r)continue;let d=triDist(x,z,row.tri);if(d<r2-1e-10){this.last={kind:'native-skin-cylinder',triangle:row.triangle,distance:Math.sqrt(Math.max(0,d)),p:p.slice()};return false}}
  this.stats.parityTests++;const parity=[[0,0],[.000011,.000019],[-.000017,.000013]].map(([dx,dz])=>this.column(x+dx,eye,z+dz));
  // Interior points can have no surface within the radius. A closed skin
  // odd ray both directions detects those; ambiguous seam parity is not
  // silently admitted as free space.
  if(parity.some(c=>c.contact||c.up%2||c.down%2)){this.last={kind:parity.some(c=>c.up%2&&c.down%2)?'native-skin-interior':'native-skin-ambiguous',parity,p:p.slice()};return false;}
  return true;
 }
 clearanceLowerBound(p,r,h,token){
  if(!this.last||this.last.kind!=='native-skin-cylinder'||!this.ready)return 0;this.bounds(token);this.poseSkin(token);const floor=this.story.floorHeight(p),x=p[0],z=p[1],slices=this.surfaceSlices(x,z,floor+.001,floor+h+.005),dist=this.physical.triDist;let min=r*r;
  for(let row of slices)if(row.maxX>=x-r&&row.minX<=x+r&&row.maxZ>=z-r&&row.minZ<=z+r)min=Math.min(min,dist(x,z,row.tri));
  // Distance to any fixed clipped triangle is 1-Lipschitz for XZ translation
  // on the same support level. No legal equal-height point can be closer.
  return Math.max(0,r-Math.sqrt(Math.max(0,min))-.000002);
 }
 info(){return{available:this.available,ready:this.ready,scope:this.available?'native posed V37 observer-only cat skin; exact cached clipped XZ band triangles + original vertical closed-surface parity with fine posed clusters; conservative bounds only for broadphase':'unknown visible cat topology; conservative world bounds miss-only, potential overlap refused',stats:{...this.stats},weightDeviation:this.weightDeviation,last:this.last,sampledActualBounds:this.actual&&!this.actual.isEmpty()?{min:this.actual.min.toArray(),max:this.actual.max.toArray()}:null,clusterCount:this.groups.length,broad:this.boundsReady?{min:this.box.min.toArray(),max:this.box.max.toArray()}:this.coarseReady?{min:this.coarseBox.min.toArray(),max:this.coarseBox.max.toArray()}:null};}
}
const api={ObserverCatSpace};if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ObserverCatSpace=api;
})(typeof globalThis!=='undefined'?globalThis:this);
