/* Observer-only native posed cat clearance. No gameplay route/score/skill
 * changes. A conservative influence-bound broadphase skips all skin vertex
 * work away from the cat; near queries use the actual posed closed skin. */
(function(root){
'use strict';
class ObserverCatSpace{
 constructor(T,rig,story,physical){
  this.T=T;this.rig=rig;this.story=story;this.physical=physical;this.skin=null;this.last=null;this.stats={boundsBuilds:0,posedBuilds:0,posedVertices:0,queries:0,broadMiss:0,parityTests:0};this.cell=.045;this.pose=null;this.posedToken=null;this.box=new T.Box3();this.boneBoxes=[];this.ready=false;
  rig?.group?.traverse(m=>{if(m.isSkinnedMesh&&m.geometry?.attributes?.position?.count===83336)this.skin=m;});
  if(this.skin)this.prepare();
 }
 prepare(){
  const T=this.T,m=this.skin,g=m.geometry,a=g.attributes.position,j=g.attributes.skinIndex,w=g.attributes.skinWeight,mo=g.morphAttributes.position||[],boxes=m.skeleton.bones.map(()=>new T.Box3()),v=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3(),p=new T.Vector3();let dev=0;
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i);lo.copy(v);hi.copy(v);
   for(const b of mo){p.fromBufferAttribute(b,i);if(!g.morphTargetsRelative)p.sub(v);lo.x-=Math.abs(p.x);lo.y-=Math.abs(p.y);lo.z-=Math.abs(p.z);hi.x+=Math.abs(p.x);hi.y+=Math.abs(p.y);hi.z+=Math.abs(p.z);}
   const ix=[j.getX(i),j.getY(i),j.getZ(i),j.getW(i)],wt=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];dev=Math.max(dev,Math.abs(1-wt.reduce((n,x)=>n+x,0)));
   for(let k=0;k<4;k++)if(wt[k]>0&&boxes[ix[k]]){boxes[ix[k]].expandByPoint(lo);boxes[ix[k]].expandByPoint(hi);}
  }
  this.boneBoxes=boxes;this.weightDeviation=dev;this.ready=true;
 }
 bounds(token){
  if(this.pose===token&&this.boundsReady)return this.box;
  const T=this.T,m=this.skin;m.updateWorldMatrix(true,true);m.skeleton.update();this.box.makeEmpty();
  const morphSafe=(m.morphTargetInfluences||[]).every(v=>Number.isFinite(v)&&Math.abs(v)<=1.000001);
  if(!morphSafe||this.weightDeviation>.01){this.box.setFromObject(m,true);}
  else{
   const mat=new T.Matrix4(),temp=new T.Box3(),bone=m.skeleton.bones,inv=m.skeleton.boneInverses;
   for(let k=0;k<bone.length;k++)if(!this.boneBoxes[k].isEmpty()){
    mat.copy(m.matrixWorld).multiply(m.bindMatrixInverse).multiply(bone[k].matrixWorld).multiply(inv[k]).multiply(m.bindMatrix);
    temp.copy(this.boneBoxes[k]).applyMatrix4(mat);this.box.union(temp);
   }
   // Exact normalised weights are convex. Float weight deviations have
   // an explicitly conservative world-coordinate expansion, not a collider.
   const mx=Math.max(...this.box.min.toArray().map(Math.abs),...this.box.max.toArray().map(Math.abs),1);
   this.box.expandByScalar(.001+this.weightDeviation*(mx+5));
  }
  this.pose=token;this.boundsReady=true;this.stats.boundsBuilds++;return this.box;
 }
 poseSkin(token){
  if(this.posedToken===token&&this.xyz)return;
  const T=this.T,m=this.skin,g=m.geometry,v=new T.Vector3(),idx=g.index,n=g.attributes.position.count,xyz=new Float32Array(n*3),cell=this.cell,grid=new Map(),key=(x,z)=>x+','+z,actual=new T.Box3();
  m.updateWorldMatrix(true,true);m.skeleton.update();
  for(let i=0;i<n;i++){m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);xyz[3*i]=v.x;xyz[3*i+1]=v.y;xyz[3*i+2]=v.z;actual.expandByPoint(v);}
  // Broadphase correctness is auditable against every actual posed vertex.
  if(!this.box.containsBox(actual)){this.box.union(actual).expandByScalar(.001);this.stats.boundsExpansion=(this.stats.boundsExpansion||0)+1;}
  for(let i=0;i<idx.count;i+=3){const a=idx.getX(i)*3,b=idx.getX(i+1)*3,c=idx.getX(i+2)*3,minX=Math.min(xyz[a],xyz[b],xyz[c])-.015,maxX=Math.max(xyz[a],xyz[b],xyz[c])+.015,minZ=Math.min(xyz[a+2],xyz[b+2],xyz[c+2])-.015,maxZ=Math.max(xyz[a+2],xyz[b+2],xyz[c+2])+.015;
   for(let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)for(let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++){let k=key(x,z),list=grid.get(k);if(!list){list=[];grid.set(k,list)}list.push(i)}
  }
  this.xyz=xyz;this.index=idx;this.grid=grid;this.actual=actual;this.posedToken=token;this.stats.posedBuilds++;this.stats.posedVertices+=n;
 }
 candidates(x,z){return this.grid.get(Math.floor(x/this.cell)+','+Math.floor(z/this.cell))||[];}
 column(x,y,z){
  const pos=this.xyz,ind=this.index,rows=[];
  for(const i of this.candidates(x,z)){let a=3*ind.getX(i),b=3*ind.getX(i+1),c=3*ind.getX(i+2),ax=pos[a],az=pos[a+2],bx=pos[b],bz=pos[b+2],cx=pos[c],cz=pos[c+2],det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(det)<1e-15)continue;
   let u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det,t=1-u-v;if(Math.min(u,v,t)<-1e-8)continue;rows.push(u*pos[a+1]+v*pos[b+1]+t*pos[c+1]);}
  rows.sort((a,b)=>a-b);let distinct=[];for(let h of rows)if(!distinct.length||Math.abs(h-distinct.at(-1))>1e-6)distinct.push(h);
  return{up:distinct.filter(h=>h>y+1e-6).length,down:distinct.filter(h=>h<y-1e-6).length,contact:distinct.some(h=>Math.abs(h-y)<=1e-6)};
 }
 test(p,r,h,token){
  this.stats.queries++;this.last=null;if(!this.ready)return true;const floor=this.story.floorHeight(p),low=floor+.001,high=floor+h+.005,eye=floor+h,box=this.bounds(token),x=p[0],z=p[1];
  if(x+r<box.min.x||x-r>box.max.x||z+r<box.min.z||z-r>box.max.z||high<box.min.y||low>box.max.y){this.stats.broadMiss++;return true;}
  this.poseSkin(token);const a=this.xyz,idx=this.index,triDist=this.physical.triDist,clip=this.physical.clip,r2=r*r;
  const vertex=i=>[a[3*i],a[3*i+1],a[3*i+2]];
  // Exact posed triangles clipped to physical observer cylinder height.
  // Existing observer radius is preserved. No floor or game routes altered.
  for(const i of this.candidates(x,z)){let v=vertex(idx.getX(i)),w=vertex(idx.getX(i+1)),q=vertex(idx.getX(i+2));if(Math.max(v[1],w[1],q[1])<low||Math.min(v[1],w[1],q[1])>high)continue;
   let poly=[v,w,q];if(Math.min(v[1],w[1],q[1])<low)poly=clip(poly,low,true);if(poly.length<3)continue;if(Math.max(v[1],w[1],q[1])>high)poly=clip(poly,high,false);if(poly.length<3)continue;
   for(let k=1;k+1<poly.length;k++){let [u,b,c]=[poly[0],poly[k],poly[k+1]],d=triDist(x,z,[u[0],u[2],b[0],b[2],c[0],c[2]]);if(d<r2-1e-10){this.last={kind:'native-skin-cylinder',triangle:i/3,distance:Math.sqrt(Math.max(0,d)),p:p.slice()};return false}}
  }
  this.stats.parityTests++;const parity=[[0,0],[.000011,.000019],[-.000017,.000013]].map(([dx,dz])=>this.column(x+dx,eye,z+dz));
  // Interior points can have no surface within the radius. A closed skin
  // odd ray both directions detects those; ambiguous seam parity is not
  // silently admitted as free space.
  if(parity.some(c=>c.contact||c.up%2||c.down%2)){this.last={kind:parity.some(c=>c.up%2&&c.down%2)?'native-skin-interior':'native-skin-ambiguous',parity,p:p.slice()};return false;}
  return true;
 }
 info(){return{ready:this.ready,scope:'native posed V37 observer-only cat skin; XZ cylinder slice + closed surface parity; conservative source influence bound only for broadphase',stats:{...this.stats},weightDeviation:this.weightDeviation,last:this.last,actual:this.actual?{min:this.actual.min.toArray(),max:this.actual.max.toArray()}:null,broad:this.boundsReady?{min:this.box.min.toArray(),max:this.box.max.toArray()}:null};}
}
const api={ObserverCatSpace};if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ObserverCatSpace=api;
})(typeof globalThis!=='undefined'?globalThis:this);
