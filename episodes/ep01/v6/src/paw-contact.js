/* Shared exact projected triangle contact for the live/director third chip.
 * The original skinned toe/foot mesh and actual rendered chip triangles are
 * the geometry here. No proxy circle, guessed node height, or 12mm radius
 * counts as pressing the 9.8mm disc. All distances are metres. */
(function(root){'use strict';
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
const area=p=>{if(p.length<3)return 0;let v=0;for(let i=1;i+1<p.length;i++)v+=cross(p[0],p[i],p[i+1]);return Math.abs(v)*.5;};
function clip(poly,f,eps=1e-13){if(!poly.length)return [];const out=[];let prev=poly.at(-1),a=f(prev);for(let p of poly){let b=f(p);if((a>=-eps)!==(b>=-eps)){let u=a/(a-b||1);u=Math.max(0,Math.min(1,u));out.push([prev[0]+(p[0]-prev[0])*u,prev[1]+(p[1]-prev[1])*u]);}if(b>=-eps)out.push(p);prev=p;a=b;}return out;}
function projected(a,b,c){const p=[a,b,c],q=p.map(v=>[v[0],v[2]]),den=cross(q[0],q[1],q[2]);if(Math.abs(den)<1e-14)return null;const sign=Math.sign(den),bounds=[Math.min(...q.map(v=>v[0])),Math.max(...q.map(v=>v[0])),Math.min(...q.map(v=>v[1])),Math.max(...q.map(v=>v[1]))];return{p,q,den,sign,bounds,y:(x,z)=>{let r=[x,z],u=cross(q[0],r,q[2])/den,v=cross(q[0],q[1],r)/den;return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);}};}
function intersect(a,b){let p=a.q;for(let i=0;i<3&&p.length;i++){const x=b.q[i],y=b.q[(i+1)%3];p=clip(p,v=>b.sign*cross(x,y,v));}return p;}
function closestProjected(t,x,z){const p=[x,z];if(t.q.every((a,i)=>t.sign*cross(a,t.q[(i+1)%3],p)>=-1e-13))return{distance:0,point:[x,t.y(x,z),z]};let best=null;for(let i=0;i<3;i++){let a=t.q[i],b=t.q[(i+1)%3],dx=b[0]-a[0],dz=b[1]-a[1],u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),X=a[0]+u*dx,Z=a[1]+u*dz,g=Math.hypot(X-x,Z-z);if(!best||g<best.distance)best={distance:g,point:[X,t.y(X,Z),Z]};}return best;}
function overlap(a,b){return a[0]<=b[1]&&b[0]<=a[1]&&a[2]<=b[3]&&b[2]<=a[3];}
function create(T,cat,chipGroup,options={}){
 if(!cat?.group||!cat?.toe||!chipGroup)return null;
 const equal=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);let rigs=[],rigKey=null;
 function refreshRigs(){let candidates=[],key=[];cat.group.traverse(mesh=>{if(!mesh.isSkinnedMesh||!mesh.skeleton||!mesh.geometry.attributes.skinIndex||!mesh.geometry.attributes.skinWeight)return;const toeBones=new Set(mesh.skeleton.bones.map((b,i)=>/frontToeL|frontFootL/.test(b.name)?i:-1).filter(i=>i>=0));if(!toeBones.size)return;const g=mesh.geometry,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,idx=g.index;candidates.push({mesh,toeBones});key.push(mesh,g,ix,ix.version,ix.count,w,w.version,w.count,idx,idx?.version??-1,idx?.count??0,g.attributes.position.count,...mesh.skeleton.bones,...mesh.skeleton.bones.map(b=>b.name));});if(equal(rigKey,key))return false;rigKey=key;rigs=[];
  for(let {mesh,toeBones} of candidates){const g=mesh.geometry,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,selected=new Uint8Array(ix.count),index=g.index,triangles=[],vertices=new Set();for(let i=0;i<ix.count;i++){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(toeBones.has(k)?b[j]:0),0)>.5)selected[i]=1;}
   const n=index?index.count:ix.count;for(let k=0;k+2<n;k+=3){let a=index?index.getX(k):k,b=index?index.getX(k+1):k+1,c=index?index.getX(k+2):k+2;if(!selected[a]&&!selected[b]&&!selected[c])continue;triangles.push([a,b,c]);vertices.add(a);vertices.add(b);vertices.add(c);}
   const used=new Set();for(let i of vertices){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];for(let j=0;j<4;j++)if(b[j]!==0)used.add(a[j]);}if(triangles.length)rigs.push({mesh,triangles,vertices:[...vertices],selected,usedBones:[...used].sort((a,b)=>a-b)});
  }return true;
 }
 refreshRigs();if(!rigs.length)return null;
 // The token is normally rigid, but a changed real local transform or
 // BufferAttribute version invalidates the projection rather than returning
 // stale geometry. Compare exact floats; no rounded pose key or elapsed-time
 // threshold enters a contact decision.
 let local=[],localKey=null,discCache=null,skinCache=null,geometryCache=null,scratch=new T.Vector3();const stats={calls:0,hits:0,misses:0,skinChanges:0,discBuilds:0};
 function tokenLocal(){const meshes=[],finger=[];function walk(o,rel){if(o.isMesh&&o.geometry?.attributes?.position&&!o.userData?.nonSolidDecal){let a=o.geometry.attributes.position,idx=o.geometry.index;meshes.push(o);finger.push(o,a,a.version,a.count,idx,idx?.version??-1,idx?.count??0,...rel.elements);}for(let child of o.children)walk(child,rel.clone().multiply(child.matrix));}if(chipGroup.isMesh)walk(chipGroup,new T.Matrix4());else for(let child of chipGroup.children)walk(child,child.matrix.clone());
  if(equal(localKey,finger))return;localKey=finger;local=[];discCache=null;let inv=chipGroup.matrixWorld.clone().invert();for(let m of meshes){const g=m.geometry,a=g.attributes.position,idx=g.index,M=inv.clone().multiply(m.matrixWorld),v=[];for(let i=0;i<a.count;i++){scratch.fromBufferAttribute(a,i).applyMatrix4(M);v.push(scratch.toArray());}for(let i=0,n=idx?idx.count:a.count;i+2<n;i+=3)local.push([v[idx?idx.getX(i):i],v[idx?idx.getX(i+1):i+1],v[idx?idx.getX(i+2):i+2]]);}
 }
 chipGroup.updateWorldMatrix(true,true);tokenLocal();if(!local.length)return null;
 function projectDisc(){tokenLocal();const matrix=chipGroup.matrixWorld,key=matrix.elements;if(discCache&&equal(key,discCache.key))return discCache;const disc=[],box=[Infinity,-Infinity,Infinity,-Infinity],grid=new Map(),cell=.0015;let top=-Infinity;stats.discBuilds++;
  for(let l of local){let q=l.map(v=>scratch.fromArray(v).applyMatrix4(matrix).toArray());for(let v of q){top=Math.max(top,v[1]);box[0]=Math.min(box[0],v[0]);box[1]=Math.max(box[1],v[0]);box[2]=Math.min(box[2],v[2]);box[3]=Math.max(box[3],v[2]);}let t=projected(...q);if(!t)continue;let n=disc.length;disc.push(t);for(let i=Math.floor(t.bounds[0]/cell);i<=Math.floor(t.bounds[1]/cell);i++)for(let j=Math.floor(t.bounds[2]/cell);j<=Math.floor(t.bounds[3]/cell);j++){let k=i+','+j,v=grid.get(k);if(!v)grid.set(k,v=[]);v.push(n);}}
  return discCache={key:key.slice(),disc,box,grid,cell,top};
 }
 function readSkin(toe){let structural=refreshRigs(),changed=structural||!skinCache||!equal(skinCache.toe,toe.toArray()),min=Infinity;for(let record of rigs){const {mesh,vertices,usedBones}=record;mesh.skeleton.update();const a=mesh.geometry.attributes.position,pose=[a,a.version,...mesh.matrixWorld.elements,...mesh.bindMatrix.elements,...mesh.bindMatrixInverse.elements,...(mesh.morphTargetInfluences||[])];for(let morph of mesh.geometry.morphAttributes?.position||[])pose.push(morph,morph.version);for(let j of usedBones){let b=mesh.skeleton.bones[j],i=mesh.skeleton.boneInverses[j];if(b&&i)pose.push(...b.matrixWorld.elements,...i.elements);}if(!equal(record.poseKey,pose)){record.poseKey=pose;changed=true;}if(!record.raw){record.raw=new Float64Array(vertices.length*3);record.raw.fill(NaN);record.next=new Float64Array(vertices.length*3);record.offset=new Map(vertices.map((v,i)=>[v,i*3]));}let same=true;
   // Read the actual skinned vertex world positions every call, even on a
   // prospective cache hit. Actual geometry equality, not animation time,
   // bone name, paw value or rounded coordinates, licenses reuse.
   for(let j=0;j<vertices.length;j++){mesh.getVertexPosition(vertices[j],scratch);scratch.applyMatrix4(mesh.matrixWorld);let i=j*3;record.next[i]=scratch.x;record.next[i+1]=scratch.y;record.next[i+2]=scratch.z;if(record.raw[i]!==scratch.x||record.raw[i+1]!==scratch.y||record.raw[i+2]!==scratch.z)same=false;if(scratch.distanceTo(toe)<.07)min=Math.min(min,scratch.y);}
   if(!same){let tmp=record.raw;record.raw=record.next;record.next=tmp;changed=true;}
  }if(changed){stats.skinChanges++;skinCache={toe:toe.toArray(),min};}return skinCache;
 }
 function result(g,chip,paw,groupPos){const {min,minGap,patch,totalOverlap,skinCount,pairs,closest,penetration,maxPairPatch,nearest,top,box,toe}=g,renderedError=chip?Math.hypot(groupPos.x-chip[0],groupPos.z-chip[1]):0,hasOverlap=skinCount>0&&Number.isFinite(minGap),gap=hasOverlap?minGap:null,clearance=hasOverlap?minGap:min-top,contact=renderedError<.001&&hasOverlap&&minGap>=-.00035&&minGap<=.00035&&patch>=1e-8&&maxPairPatch>=1e-10;
  // Return fresh nested arrays; public callers cannot mutate cached truth.
  return{scope:'actual skinned triangle × actual rendered disc triangle projected intersection',contact,clear:renderedError<.001&&Number.isFinite(clearance)&&clearance>.006&&paw>=.55,discGap:gap,minGap:gap,clearance,min:Number.isFinite(min)?min:null,groundMin:Number.isFinite(min)?min:null,nearMin:closest?.pawY??null,minSkinY:closest?.pawY??null,covered:hasOverlap,count:skinCount,nearestXZ:nearest?.distance??null,nearestPoint:nearest?.point?.slice()??null,point:closest?[closest.xz[0],closest.pawY,closest.xz[1]]:null,chipPoint:closest?[closest.xz[0],closest.discY,closest.xz[1]]:null,discTop:top,overlap:skinCount,overlapPairs:pairs,overlapArea:totalOverlap,contactPatchArea:maxPairPatch,summedContactPairsArea:patch,maxPairPatch,penetrationArea:penetration,closest:closest?{...closest,xz:closest.xz.slice()}:null,renderedError,discBounds:box.slice(),toe:toe.slice(),chip:chip?.slice()||[groupPos.x,groupPos.z],paw};
 }
 function measure(chip,paw=0){
  stats.calls++;cat.group.updateWorldMatrix(true,true);chipGroup.updateWorldMatrix(true,true);const toe=cat.toe.getWorldPosition(new T.Vector3()),groupPos=chipGroup.getWorldPosition(new T.Vector3()),project=projectDisc(),{disc,box,grid,cell,top}=project,skin=readSkin(toe);
  if(options.cache!==false&&geometryCache&&geometryCache.skin===skin&&geometryCache.disc===project){stats.hits++;return result(geometryCache.data,chip,paw,groupPos);}stats.misses++;
  let min=skin.min,minGap=Infinity,patch=0,totalOverlap=0,skinCount=0,pairs=0,closest=null,penetration=0,maxPairPatch=0,nearest=null;
  // A moving chip invalidates the pairwise contact result, not the paw's
  // projected triangles when their actual world vertices remain identical.
  if(!skin.projected){skin.projected=[];for(let record of rigs){const {triangles,vertices,raw,offset}=record;let v=new Map();for(let i of vertices){let j=offset.get(i);v.set(i,[raw[j],raw[j+1],raw[j+2]]);}for(let inds of triangles){let q=inds.map(i=>v.get(i));if(q.every(p=>Math.hypot(p[0]-toe.x,p[1]-toe.y,p[2]-toe.z)>.07))continue;let t=projected(...q);if(t)skin.projected.push(t);}}}
  for(let p of skin.projected){let bound=Math.hypot(Math.max(p.bounds[0]-groupPos.x,0,groupPos.x-p.bounds[1]),Math.max(p.bounds[2]-groupPos.z,0,groupPos.z-p.bounds[3]));if(!nearest||bound<nearest.distance+1e-10){let n=closestProjected(p,groupPos.x,groupPos.z);if(n&&(!nearest||n.distance<nearest.distance))nearest=n;}if(!overlap(p.bounds,box))continue;let candidates=new Set();for(let i=Math.floor(p.bounds[0]/cell);i<=Math.floor(p.bounds[1]/cell);i++)for(let j=Math.floor(p.bounds[2]/cell);j<=Math.floor(p.bounds[3]/cell);j++){for(let k of grid.get(i+','+j)||[])candidates.add(k);}let skinOver=false;
    for(let k of candidates){let d=disc[k];if(!overlap(p.bounds,d.bounds))continue;let polygon=intersect(p,d),a=area(polygon);if(a<=1e-13)continue;skinOver=true;pairs++;totalOverlap+=a;
     const gap=v=>p.y(...v)-d.y(...v);for(let c of polygon){let g=gap(c);if(g<minGap){minGap=g;closest={xz:c.slice(),pawY:p.y(...c),discY:d.y(...c)};}}
     let contact=clip(clip(polygon,v=>gap(v)+.00035),v=>.00035-gap(v)),ca=area(contact);patch+=ca;maxPairPatch=Math.max(maxPairPatch,ca);
     penetration+=area(clip(polygon,v=>-.00035-gap(v)));
    }if(skinOver)skinCount++;
  }
  const data={min,minGap,patch,totalOverlap,skinCount,pairs,closest,penetration,maxPairPatch,nearest,top,box,toe:toe.toArray()};geometryCache={skin,disc:project,data};return result(data,chip,paw,groupPos);
 }
 function ground(){cat.group.updateWorldMatrix(true,true);const toe=cat.toe.getWorldPosition(new T.Vector3()),skin=readSkin(toe);return{groundMin:Number.isFinite(skin.min)?skin.min:null,min:Number.isFinite(skin.min)?skin.min:null,toe:skin.toe.slice()};}
 return{measure,ground,stats:()=>({...stats})};
}
const api={create,projected,intersect,area};if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01PawContact=api;
})(globalThis);
