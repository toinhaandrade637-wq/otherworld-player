import {createCatWalkSupport as createLegacySupport} from './cat-retarget-support-route-terrain.js?v=ee0ad6c3186a';
/* Native cat walk-only stance correction. Uses actual skinned adjacent
 * toe/foot triangles, independent floor heights at every paw vertex, and
 * the untouched native leg lengths. No root lift, scale, path or claim.
 */
// Deterministic director gait clock: sampled surveyed root route including
// continuous turns. Arc travel of the longest stance lever contributes to
// phase, so turning in place also takes actual steps. A stance placement is
// evaluated at its midpoint pose and then remains fixed in world space.
// This is isolated from live gameplay, whose moving path is stateful.
const STRIDE=.086,DUTY=.65,TURN_RADIUS=.23;
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
let routeCache=null,routeStory=null;
export function directorGait(q){
 const story=globalThis.EP01Story,at=story?.catAt;
 if(!at||q.live||!q.cat?.moving)return null;
 if(!routeCache||routeStory!==story){
  routeStory=story;
  routeCache=[[35,88],[403,478.5],[495,536]].map(([start,end])=>{
   const samples=[];let travel=0,prior=null,n=Math.ceil((end-start)/.05);
   for(let i=0;i<=n;i++){const t=start+(end-start)*i/n,c=at(t);if(prior)travel+=Math.hypot(c.p[0]-prior.p[0],c.p[1]-prior.p[1],TURN_RADIUS*angle(prior.yaw,c.yaw));samples.push({t,s:travel});prior=c;}
   return{start,end,samples,travel};
  });
 }
 const segment=routeCache.find(r=>q.t>=r.start&&q.t<r.end);if(!segment)return null;
 const state=at(q.t);
 if(!state.moving||Math.hypot(q.cat.p[0]-state.p[0],q.cat.p[1]-state.p[1])>1e-7||Math.abs(angle(state.yaw,q.cat.yaw))>1e-7)return null;
 const a=segment.samples,index=Math.min(a.length-2,Math.max(0,Math.floor((q.t-segment.start)/(segment.end-segment.start)*(a.length-1))));
 const s=a[index].s+(a[index+1].s-a[index].s)*(q.t-a[index].t)/(a[index+1].t-a[index].t);
 function poseAt(distance){
  distance=Math.max(0,Math.min(segment.travel,distance));let l=0,r=a.length-1;
  while(r-l>1){let m=(l+r)>>1;if(a[m].s<distance)l=m;else r=m;}
  const alpha=a[r].s===a[l].s?0:(distance-a[l].s)/(a[r].s-a[l].s);
  return at(a[l].t+(a[r].t-a[l].t)*alpha);
 }
 // Use a bounded transition window at exact script contacts. Legacy
 // contact poses/entry-exit remain unchanged; the new gait is an audit
 // candidate and is not a claim about live paths or actors' clearance.
 const boundary=Math.min(s,segment.travel-s),blend=Math.min(1,boundary/.075);
 return{distance:s,cycle:s/STRIDE,poseAt,blend:blend*blend*(3-2*blend)};
}
// Four actual low-stance poses sampled from the shipped V37 native mesh
// (walk clip indices 12/60/90/45 of 96). Neutral XZ is the low-phase
// ankle mean. These keep the true paw orientation and actual toe joint.
const stance={
 frontL:{offset:0,x:.0136,y:.0181551564,z:.0232,q:[.0125230413,-.7209199338,-.0434803747,.691539638],toe:[-.036670085,.0120960679,-.0003179017,.9992541671]},
 rearL:{offset:.25,x:.191,y:.0188812683,z:.033,q:[-.0181806926,-.7283131053,-.0208553027,.6846857233],toe:[-.0211899506,-.0012975989,.0044077617,.9997649194]},
 frontR:{offset:.50,x:.005,y:.0176356354,z:-.0317,q:[-.0314650559,-.6791571996,.0143006721,.7331786562],toe:[.0365934157,-.0148996926,.0017373263,.9992176293]},
 rearR:{offset:.75,x:.184,y:.0170255443,z:-.0412,q:[-.0345903042,-.6535799228,-.0345267949,.7552778932],toe:[-.0121275473,.0023682376,-.0038705245,.999916158]}
};
// Optional continuous vertical body route. Pose enters the same four
// planned footholds used by the actual skin IK: each stance maintains
// its terrain support level, and the next footprint is anticipated
// smoothly over swing. Fore/rear weighting gives the body a continuous
// support-plane height while the two ends traverse a raised surface.
// The pad footprint is surveyed from the real per-point terrain query,
// not a disappearing collider or altered stage floor; anchor XZ and
// director timing are untouched. No change on live or stationary q.
// Actual raised textile detail is separately modelled on the household
// mat. The gameplay story floor intentionally stays unchanged. Only the
// experimental walking rig queries the visible real knot triangles for
// physical upper support/edge clearance, with a cached XZ triangle grid.
// No proxy volume, arbitrary height, mesh edit or hidden raycast bypass.
const renderedTerrainCache=new WeakMap();
export function renderedTerrainFloor(T,group,floorAt){
 if(typeof floorAt!=='function')return floorAt;
 const mat=group?.parent?.getObjectByName?.('greenMat');if(!mat)return floorAt;
 const knots=[];mat.traverse(o=>{if(o.isMesh&&o.visible&&!o.userData?.nonSolidDecal&&o.name==='quilt_double_frog_knot'&&o.geometry?.attributes?.position)knots.push(o);});
 if(!knots.length)return floorAt;
 // The rendered support remains valid only for the actual physical
 // mesh/geometry/attribute versions and complete world transforms.
 const signature=knots.map(mesh=>{mesh.updateWorldMatrix(true,false);const g=mesh.geometry,p=g.attributes.position,i=g.index;return{mesh,g,p,i,pv:p.version??p.data?.version??0,iv:i?.version??i?.data?.version??0,pc:p.count,ic:i?.count??0,m:Array.from(mesh.matrixWorld.elements)};});
 const unchanged=(a,b)=>a&&b&&a.mesh===b.mesh&&a.g===b.g&&a.p===b.p&&a.i===b.i&&a.pv===b.pv&&a.iv===b.iv&&a.pc===b.pc&&a.ic===b.ic&&a.m.every((v,j)=>v===b.m[j]);
 let cache=renderedTerrainCache.get(mat);if(!cache||cache.signature.length!==signature.length||signature.some((s,i)=>!unchanged(s,cache.signature[i]))){
  const cell=.004,grid=new Map(),bounds=[],P=new T.Vector3(),key=(x,z)=>x+','+z;let tris=0,highest=-Infinity;
  for(const mesh of knots){mesh.updateWorldMatrix(true,false);const g=mesh.geometry,pa=g.attributes.position,ix=g.index,n=ix?ix.count:pa.count,pts=new Float64Array(pa.count*3);
   let box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let i=0;i<pa.count;i++){P.fromBufferAttribute(pa,i).applyMatrix4(mesh.matrixWorld).toArray(pts,i*3);highest=Math.max(highest,P.y);box[0]=Math.min(box[0],P.x);box[1]=Math.min(box[1],P.y);box[2]=Math.min(box[2],P.z);box[3]=Math.max(box[3],P.x);box[4]=Math.max(box[4],P.y);box[5]=Math.max(box[5],P.z);}bounds.push(box);
   for(let j=0;j<n;j+=3){const ids=[ix?ix.getX(j):j,ix?ix.getX(j+1):j+1,ix?ix.getX(j+2):j+2].map(i=>i*3),[a,b,c]=ids,ax=pts[a],ay=pts[a+1],az=pts[a+2],bx=pts[b],by=pts[b+1],bz=pts[b+2],cx=pts[c],cy=pts[c+1],cz=pts[c+2],den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(den)<1e-12)continue;const t=[ax,ay,az,bx,by,bz,cx,cy,cz,den,Math.min(ax,bx,cx),Math.max(ax,bx,cx),Math.min(az,bz,cz),Math.max(az,bz,cz),Math.max(ay,by,cy)];tris++;
    for(let x=Math.floor(Math.min(ax,bx,cx)/cell);x<=Math.floor(Math.max(ax,bx,cx)/cell);x++)for(let z=Math.floor(Math.min(az,bz,cz)/cell);z<=Math.floor(Math.max(az,bz,cz)/cell);z++){const k=key(x,z);let bin=grid.get(k);if(!bin)grid.set(k,bin=[]);bin.push(t);}
   }
  }
  cache={knots,signature,grid,cell,key,tris,highest,bounds};renderedTerrainCache.set(mat,cache);
 }
 const surface=p=>{let y=floorAt(p);if(!Number.isFinite(y))return y;const [x,z]=p,bin=cache.grid.get(cache.key(Math.floor(x/cache.cell),Math.floor(z/cache.cell)));if(!bin)return y;
  for(const t of bin){const [ax,ay,az,bx,by,bz,cx,cy,cz,den]=t,u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den,w=1-u-v;if(u>=-1e-8&&v>=-1e-8&&w>=-1e-8)y=Math.max(y,u*ay+v*by+w*cy);}
  return y;
 };
 // Exact height difference over projected intersection of the actual
 // skinned triangle and each actual knot triangle. Both heights are
 // affine on the convex clipped polygon; its vertices are sufficient
 // to find the minimum. This catches interiors/edge intersections missed
 // by checking only skin vertices. Vertical skin projections still
 // retain the original segment endpoints and interpolated skin height.
 surface.renderedKnotOverlapBounds=b=>cache.bounds.some(q=>b[0]<=q[3]+1e-12&&b[3]>=q[0]-1e-12&&b[2]<=q[5]+1e-12&&b[5]>=q[2]-1e-12&&b[1]<=q[4]+.00025);
 // Pose-local exact query scratch. Reusing the Set and two convex
 // polygon buffers preserves the same candidate insertion order, clipping
 // arithmetic and witness; it does not reduce intersecting triangles.
 const near=new Set(),poly0=new Float64Array(30),poly1=new Float64Array(30);
 surface.renderedTriangleGap=(a,b,c)=>{
  const minY=Math.min(a[1],b[1],c[1]),pad=.00025;if(minY>cache.highest+pad)return{gap:null,point:null,ground:null,overlaps:0};
  const minX=Math.min(a[0],b[0],c[0]),maxX=Math.max(a[0],b[0],c[0]),minZ=Math.min(a[2],b[2],c[2]),maxZ=Math.max(a[2],b[2],c[2]);
  if(!cache.bounds.some(q=>minX<=q[3]+1e-12&&maxX>=q[0]-1e-12&&minZ<=q[5]+1e-12&&maxZ>=q[2]-1e-12&&minY<=q[4]+pad))return{gap:null,point:null,ground:null,overlaps:0};
  near.clear();for(let x=Math.floor(minX/cache.cell);x<=Math.floor(maxX/cache.cell);x++)for(let z=Math.floor(minZ/cache.cell);z<=Math.floor(maxZ/cache.cell);z++)for(const t of cache.grid.get(cache.key(x,z))||[])near.add(t);
  let gap=Infinity,point=null,ground=null,overlaps=0;
  for(const t of near){const [ax,ay,az,bx,by,bz,cx,cy,cz,den,tx0,tx1,tz0,tz1,ty1]=t;
   if(tx1<minX-1e-12||tx0>maxX+1e-12||tz1<minZ-1e-12||tz0>maxZ+1e-12||minY>ty1+pad)continue;
   const s=Math.sign((bx-ax)*(cz-az)-(bz-az)*(cx-ax));let from=poly0,to=poly1,n=3;
   from[0]=a[0];from[1]=a[1];from[2]=a[2];from[3]=b[0];from[4]=b[1];from[5]=b[2];from[6]=c[0];from[7]=c[1];from[8]=c[2];
   for(let edge=0;edge<3;edge++){if(!n)break;const x0=edge===0?ax:edge===1?bx:cx,z0=edge===0?az:edge===1?bz:cz,x1=edge===0?bx:edge===1?cx:ax,z1=edge===0?bz:edge===1?cz:az;
    let j=0,px=from[(n-1)*3],py=from[(n-1)*3+1],pz=from[(n-1)*3+2],d=s*((x1-x0)*(pz-z0)-(z1-z0)*(px-x0));
    for(let k=0;k<n;k++){const qx=from[k*3],qy=from[k*3+1],qz=from[k*3+2],e=s*((x1-x0)*(qz-z0)-(z1-z0)*(qx-x0)),inside=d>=-1e-14,insideQ=e>=-1e-14;
     if(inside!==insideQ){const f=d/(d-e);to[j++]=px+(qx-px)*f;to[j++]=py+(qy-py)*f;to[j++]=pz+(qz-pz)*f;}if(insideQ){to[j++]=qx;to[j++]=qy;to[j++]=qz;}px=qx;py=qy;pz=qz;d=e;
    }n=j/3;const q=from;from=to;to=q;
   }
   if(!n)continue;overlaps++;
   for(let k=0;k<n;k++){const x=from[k*3],py=from[k*3+1],z=from[k*3+2],u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den,w=1-u-v,y=u*ay+v*by+w*cy,d=py-y;if(d<gap){gap=d;point=[x,py,z];ground=y;}}
  }
  near.clear();return{gap:Number.isFinite(gap)?gap:null,point,ground,overlaps};
 };

 surface.renderedSupport={scope:'actual visible quilt_double_frog_knot triangle upper support, cached 4mm XZ bins',meshes:knots.length,triangles:cache.tris,highest:cache.highest};return surface;
}
export function directorTerrainHeight(gait,cat,floorAt){
 if(!gait||typeof floorAt!=='function'||!cat?.p)return null;
 const center=floorAt(cat.p);if(!Number.isFinite(center))return null;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const footprint=(r,ref)=>{
  const c=Math.cos(r.yaw),s=Math.sin(r.yaw),x=r.p[0]+ref.x*c+ref.z*s,z=r.p[1]-ref.x*s+ref.z*c;
  let sum=0,weight=0,min=Infinity,max=-Infinity;
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const w=(5-Math.abs(i))*(5-Math.abs(j)),h=floorAt([x+i*.0045,z+j*.0045]);if(!Number.isFinite(h))continue;sum+=w*h;weight+=w;min=Math.min(min,h);max=Math.max(max,h);}
  return {x,z,y:weight?sum/weight:center,min:weight?min:center,max:weight?max:center};
 };
 let level=0,total=0,footprints={};
 for(const [id,ref] of Object.entries(stance)){
  const phase=gait.cycle+ref.offset,k=Math.floor(phase),local=phase-k,weight=.25;
  const a=footprint(gait.poseAt((k-ref.offset+DUTY*.5)*STRIDE),ref),b=footprint(gait.poseAt((k+1-ref.offset+DUTY*.5)*STRIDE),ref);
  // On a measured step-up a forepaw begins toe-off slightly earlier,
  // while the two/three other planned supports retain their usual phase.
  // Keep the exact surveyed stance anchor; anticipate the next high
  // surface over the slightly longer swing rather than clipping its edge.
  const duty=id.startsWith('front')?DUTY-.065*smooth((b.y-a.y)/.012):DUTY,swing=local>duty?(local-duty)/(1-duty):0,u=smooth(swing),y=a.y*(1-u)+b.y*u;
  level+=weight*y;total+=weight;footprints[id]={phase:local,duty,role:local<=duty?'stance':'swing',start:a,next:b,weight,y};
 }
 level/=total;const blend=gait.blend,height=center+(level-center)*blend;
 const front=(footprints.frontL.y+footprints.frontR.y)/2,rear=(footprints.rearL.y+footprints.rearR.y)/2,left=(footprints.frontL.y+footprints.rearL.y)/2,right=(footprints.frontR.y+footprints.rearR.y)/2;
 const levels=Object.values(footprints).map(f=>f.y),activity=smooth(Math.max(Math.max(...levels)-Math.min(...levels),Math.abs(level-center))/.006)*blend;
 const pitch=Math.max(-.08,Math.min(.08,Math.atan2(rear-front,.1782)))*blend,roll=Math.max(-.10,Math.min(.10,Math.atan2(right-left,.06455)))*blend;
 return {scope:'optional planned four-foot surveyed terrain support-plane height; not force simulation',center,level,blend,activity,pitch,roll,renderedSupport:floorAt.renderedSupport??null,supportPlane:{front,rear,left,right},height:Math.abs(height-center)<1e-10?center:height,delta:Math.abs(height-center)<1e-10?0:height-center,footprints};
}
function createCachedSupport(T,{group,root,bones}){
 const V=(...a)=>new T.Vector3(...a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const legs=['frontL','frontR','rearL','rearR'].map(id=>{
  const pre=id.slice(0,-1),tag=id.at(-1),toe=bones[pre+'Toe'+tag],foot=bones[pre+'Foot'+tag],chain=['Foot','Horselink','Lwr','Upr'].map(x=>bones[pre+x+tag]).filter(Boolean);
  return {id,toe,foot,chain,clearanceRecords:[],clearanceNames:[pre+'Foot'+tag,pre+'Toe'+tag,pre+'Horselink'+tag,pre+'Lwr'+tag],scapula:pre==='front'?bones['clavicle'+tag]:null,names:[pre+'Foot'+tag,pre+'Toe'+tag],records:[]};
 }).filter(x=>x.toe&&x.foot&&x.chain.length>=3);
 let initialized=false,previous=null,last=null,floor=null,exactTerrainGap=null,exactTerrainBounds=null,enabled=true;
 // Candidate-only exact pose-local cache. External animation/holder/root
 // writes are considered dirty on every solve. Every internal position
 // or quaternion write below bumps revision and updates the affected
 // actual bone subtree, without re-walking an unchanged whole rig.
 // Cached Float64 skin coordinates are the *same* actual getVertexPosition
 // results, invalidated on every pose write; terrain/edge measurements
 // still run in the original sequence over the real triangle geometry.
 let poseRevision=0,matricesValid=false;
 const skinRevision=new WeakMap(),vertexSamples=new WeakMap(),meshes=new Set();
 const counts={fullSync:0,subtreeSync:0,skinSync:0,vertexEvaluations:0,vertexReuse:0};
 function ensureMatrices(){if(!matricesValid){group.updateMatrixWorld(true);matricesValid=true;poseRevision++;counts.fullSync++;}}
 function changed(b){ensureMatrices();b.updateMatrixWorld(true);poseRevision++;counts.subtreeSync++;}
 function ensureSkin(mesh){ensureMatrices();if(skinRevision.get(mesh)!==poseRevision){mesh.skeleton.update();skinRevision.set(mesh,poseRevision);counts.skinSync++;}}
 function vertexBuffer(mesh){ensureSkin(mesh);let c=vertexSamples.get(mesh);const n=mesh.geometry.attributes.position.count;if(!c||c.n!==n){c={n,xyz:new Float64Array(n*3),stamps:new Uint32Array(n),revision:-1,stamp:0};vertexSamples.set(mesh,c);}
  if(c.revision!==poseRevision){c.revision=poseRevision;c.stamp=(c.stamp+1)>>>0;if(c.stamp===0){c.stamps.fill(0);c.stamp=1;}}return c;
 }
 function sampleVertex(mesh,c,i,p){
  if(c.stamps[i]===c.stamp){counts.vertexReuse++;return p.fromArray(c.xyz,i*3);}
  mesh.getVertexPosition(i,p);p.applyMatrix4(mesh.matrixWorld);p.toArray(c.xyz,i*3);c.stamps[i]=c.stamp;counts.vertexEvaluations++;return p;
 }
 const measurePoint=V(),aimAt=V(),aimCur=V(),aimDes=V(),aimPos=V(),aimScale=V(),aimRot=new T.Quaternion(),aimParent=new T.Quaternion(),aimInv=new T.Quaternion();
 function posIn(b,out){return out.setFromMatrixPosition(b.matrixWorld);}
 function quatIn(b,out){b.matrixWorld.decompose(aimPos,out,aimScale);return out;}

 function init(){
  if(initialized)return;initialized=true;
  root.traverse(mesh=>{if(!mesh.isSkinnedMesh||!mesh.skeleton)return;meshes.add(mesh);const g=mesh.geometry,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,index=g.index;if(!ix||!w)return;
   for(const leg of legs){const ids=new Set(mesh.skeleton.bones.map((b,i)=>leg.names.includes(b.name)?i:-1).filter(i=>i>=0));if(!ids.size)continue;
    const selected=new Uint8Array(ix.count),all=new Set();
    for(let i=0;i<ix.count;i++){const a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],u=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?u[j]:0),0)>.5)selected[i]=1;}
    for(let k=0,n=index?index.count:ix.count;k+2<n;k+=3){const a=index?index.getX(k):k,b=index?index.getX(k+1):k+1,c=index?index.getX(k+2):k+2;if(selected[a]||selected[b]||selected[c]){all.add(a);all.add(b);all.add(c);}}
    if(all.size)leg.records.push({mesh,vertices:[...all]});
    const clearIds=new Set(mesh.skeleton.bones.map((b,i)=>leg.clearanceNames.includes(b.name)?i:-1).filter(i=>i>=0)),clearSel=new Uint8Array(ix.count),clearAll=new Set(),clearTriangles=[];
    for(let i=0;i<ix.count;i++){const a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],u=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(clearIds.has(k)?u[j]:0),0)>.5)clearSel[i]=1;}
    for(let k=0,n=index?index.count:ix.count;k+2<n;k+=3){const a=index?index.getX(k):k,b=index?index.getX(k+1):k+1,c=index?index.getX(k+2):k+2;if(clearSel[a]||clearSel[b]||clearSel[c]){clearAll.add(a);clearAll.add(b);clearAll.add(c);clearTriangles.push([a,b,c]);}}
    if(clearAll.size){const seen=new Set(),edges=[];for(const tri of clearTriangles)for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3],key=Math.min(a,b)*ix.count+Math.max(a,b);if(!seen.has(key)){seen.add(key);edges.push([a,b]);}}const vertices=[...clearAll],slots=new Map(vertices.map((i,k)=>[i,k])),edgeSlots=edges.map(([a,b])=>[slots.get(a),slots.get(b)]);leg.clearanceRecords.push({mesh,vertices,edges:edgeSlots,triangles:clearTriangles.map(t=>t.map(i=>slots.get(i))),points:new Float64Array(vertices.length*4),scratch:Array.from({length:5},()=>[0,0,0,0])});}
   }
  });
 }
 function beforeFrame(){
  if(previous){for(const x of previous){x.b.quaternion.copy(x.q);x.b.position.copy(x.p);}group.updateMatrixWorld(true);previous=null;}
  last=null;matricesValid=false;
 }
 function prepareMatrices(){ensureMatrices();for(const mesh of meshes)ensureSkin(mesh);}
 function measure(leg,ready=false,clearance=false){
  let gap=Infinity,point=null,min=Infinity,count=0,ground=0,edgeSamples=0;const p=measurePoint;
  ensureMatrices();
  function witness(x,y,z,F){const d=y-F;if(d<gap){gap=d;point=[x,y,z];ground=F;}min=Math.min(min,y);}
  for(const r of (clearance?leg.clearanceRecords:leg.records)){const c=vertexBuffer(r.mesh),points=clearance?r.points:null;
   for(let k=0;k<r.vertices.length;k++){const i=r.vertices[k];sampleVertex(r.mesh,c,i,p);const F=floor([p.x,p.z]);count++;witness(p.x,p.y,p.z,F);if(points){const j=k*4;points[j]=p.x;points[j+1]=p.y;points[j+2]=p.z;points[j+3]=F;}}
   if(points&&r.edges){
    // Preserve every original actual triangle-edge midpoint and high-side
    // discontinuity query. Only scratch storage changes, not the witness.
    const [aa,bb,mm,bi,end]=r.scratch;
    function get(k,out){const i=k*4;out[0]=points[i];out[1]=points[i+1];out[2]=points[i+2];out[3]=points[i+3];}
    function lerp(a,b,u,out){const x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u,z=a[2]+(b[2]-a[2])*u;out[0]=x;out[1]=y;out[2]=z;out[3]=floor([x,z]);return out;}
    function cross(a,b){if(Math.abs(a[3]-b[3])<.0004)return;if(a[3]>b[3]){const q=a;a=b;b=q;}const threshold=(a[3]+b[3])*.5;let lo=0,hi=1;for(let j=0;j<12;j++){const u=(lo+hi)*.5,m=lerp(a,b,u,bi);if(m[3]<threshold)lo=u;else hi=u;}const z=lerp(a,b,Math.min(1,hi+1e-4),end);edgeSamples++;witness(z[0],z[1],z[2],z[3]);}
    for(const [i,k] of r.edges){get(i,aa);get(k,bb);lerp(aa,bb,.5,mm);cross(aa,mm);cross(mm,bb);}
   }
  }
  return{gap:Number.isFinite(gap)?gap:null,min:Number.isFinite(min)?min:null,point,ground,vertices:count,edgeSamples,toe:leg.toe.getWorldPosition(V()).toArray()};
 }
 function rearKnotWitness(leg){
  let knotGap=Infinity,knotPoint=null,knotGround=null,knotOverlaps=0,records=0;
  // This witness needs only the actual knot surfaces, not thousands of
  // duplicate base-floor and legacy edge samples. The full clipped
  // polygon test covers all selected native triangles and their edges.
  // Cull a whole limb record only if its actual transformed skin bounds
  // cannot touch any actual knot bounds within the same 0.25mm margin.
  for(const r of leg.clearanceRecords){const c=vertexBuffer(r.mesh),p=measurePoint,points=r.points,b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
   for(let k=0;k<r.vertices.length;k++){sampleVertex(r.mesh,c,r.vertices[k],p);const j=k*4;points[j]=p.x;points[j+1]=p.y;points[j+2]=p.z;b[0]=Math.min(b[0],p.x);b[1]=Math.min(b[1],p.y);b[2]=Math.min(b[2],p.z);b[3]=Math.max(b[3],p.x);b[4]=Math.max(b[4],p.y);b[5]=Math.max(b[5],p.z);}
   if(exactTerrainBounds&&!exactTerrainBounds(b))continue;records++;const [aa,bb,mm]=r.scratch;
   function get(k,out){const i=k*4;out[0]=points[i];out[1]=points[i+1];out[2]=points[i+2];}
   for(const [i,j,k] of r.triangles){get(i,aa);get(j,bb);get(k,mm);const q=exactTerrainGap(aa,bb,mm);knotOverlaps+=q.overlaps;if(q.gap!==null&&q.gap<knotGap){knotGap=q.gap;knotPoint=q.point;knotGround=q.ground;}}
  }
  return{knotGap:Number.isFinite(knotGap)?knotGap:null,knotPoint,knotGround,knotOverlaps,records};
 }
 function aim(leg,target,worldRotation,limit=16){
  ensureMatrices();
  for(let n=0;n<limit;n++){if(posIn(leg.foot,aimCur).distanceTo(target)<.00005)break;for(const b of leg.chain){if(b===leg.foot)continue;
   const at=posIn(b,aimAt),cur=posIn(leg.foot,aimCur).sub(at),des=aimDes.copy(target).sub(at);
   if(cur.lengthSq()<1e-10||des.lengthSq()<1e-10)continue;cur.normalize();des.normalize();if(cur.dot(des)>.9999995)continue;
   const rot=aimRot.setFromUnitVectors(cur,des),pq=quatIn(b.parent,aimParent);b.quaternion.premultiply(aimInv.copy(pq).invert().multiply(rot).multiply(pq)).normalize();changed(b);
  }}
  leg.foot.quaternion.copy(quatIn(leg.foot.parent,aimParent).invert().multiply(worldRotation)).normalize();changed(leg.foot);
 }
 function solveLeg(leg,raw,desired,idleSupport=false){
  const origin=leg.foot.getWorldPosition(V()),originToe=leg.toe.getWorldPosition(V()),worldRotation=leg.foot.getWorldQuaternion(new T.Quaternion()),p0=leg.foot.position.clone();let now=raw,attempts=0,offset=0;
  for(let i=0;i<8;i++){if(!Number.isFinite(now.gap)||Math.abs(now.gap-desired)<.00013)break;const e=desired-now.gap,at=leg.foot.getWorldPosition(V());at.y=clamp(at.y+e*.95,origin.y-.043,origin.y+.035);aim(leg,at,worldRotation);now=measure(leg);attempts++;}
  // The shoulder blade slides against a cat's thorax. The old idle
  // clip lifted the opposite forefoot by 15mm; pure ankle IK cannot
  // reach the floor without overextending the actual long limb bones.
  // Only a stationary support leg may use a bounded scapular glide.
  let scapulaSlide=0;
  if(idleSupport&&leg.scapula&&now.gap-desired>.00025){for(let j=0;j<5;j++){let step=clamp(desired-now.gap,-.009-scapulaSlide,.009-scapulaSlide);if(Math.abs(step)<.00003)break;const at=leg.scapula.getWorldPosition(V());at.y+=step;leg.scapula.position.copy(leg.scapula.parent.worldToLocal(at));scapulaSlide+=step;changed(leg.scapula);now=measure(leg);attempts++;}}
  // Residual soft-pad settling preserves the original long limb segments.
  // It is local to this foot and bounded, just like third-disc contact.
  if(Number.isFinite(now.gap)&&Math.abs(now.gap-desired)>.00020){
   for(let j=0;j<4;j++){const e=desired-now.gap;if(Math.abs(e)<.00015)break;let step=clamp(e*1.05,-.0015-offset,.0015-offset);if(Math.abs(step)<.00003)break;
    const at=leg.foot.getWorldPosition(V());at.y+=step;leg.foot.position.copy(leg.foot.parent.worldToLocal(at));offset+=step;changed(leg.foot);now=measure(leg);attempts++;}
  }
  return{desired,attempts,scapulaSlide,settle:offset,toeShift:originToe.distanceTo(leg.toe.getWorldPosition(V())),ankleShift:origin.distanceTo(leg.foot.getWorldPosition(V())),boneLocalTranslation:leg.foot.position.distanceTo(p0),result:now};
 }
 function lowerLimbPole(leg,maxA=.65){
  // A front ankle can remain at the exact existing anchor while its
  // lower link rotates around the lower-joint → ankle axis: the knee
  // lies on the intersection circle of the two unchanged limb lengths.
  // Choose the nearest upward anatomical plane that clears the *actual*
  // horselink/lower-leg skin. No translation or bone length change.
  const lower=leg.chain[2],horse=leg.chain[1],foot=leg.foot;if(!lower||!horse||!foot)return null;
  const L=lower.getWorldPosition(V()),H=horse.getWorldPosition(V()),F=foot.getWorldPosition(V()),a=H.distanceTo(L),b=F.distanceTo(H),d=F.distanceTo(L);if(d<1e-7||d>=a+b-1e-7)return null;
  const axis=F.clone().sub(L).normalize(),x=(a*a-b*b+d*d)/(2*d),center=L.clone().addScaledVector(axis,x),radial=H.clone().sub(center),r=radial.length();if(r<1e-6)return null;
  const current=radial.clone().normalize(),up=V(0,1,0).addScaledVector(axis,-axis.y);if(up.lengthSq()<1e-8)return null;up.normalize();
  const turn=Math.atan2(axis.dot(current.clone().cross(up)),clamp(current.dot(up),-1,1)),limit=clamp(turn,-maxA,maxA);if(Math.abs(limit)<1e-4)return null;
  const original=[lower,horse,foot].map(b=>({b,q:b.quaternion.clone()})),footQ=foot.getWorldQuaternion(new T.Quaternion());
  const rotate=(bone,from,to)=>{const rot=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()),pq=bone.parent.getWorldQuaternion(new T.Quaternion());bone.quaternion.premultiply(pq.clone().invert().multiply(rot).multiply(pq)).normalize();changed(bone);};
  function apply(t){for(const {b,q} of original)b.quaternion.copy(q);changed(lower);const at=center.clone().add(radial.clone().applyAxisAngle(axis,t));rotate(lower,horse.getWorldPosition(V()).sub(L),at.clone().sub(L));const actualH=horse.getWorldPosition(V());rotate(horse,foot.getWorldPosition(V()).sub(actualH),F.clone().sub(actualH));foot.quaternion.copy(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(footQ)).normalize();changed(foot);return measure(leg,false,true);}
  const before=measure(leg,false,true),test=apply(limit);if(test.gap<=before.gap){apply(0);return null;}
  let best=limit,after=test;if(test.gap>-.00012){let lo=0,hi=1;for(let j=0;j<6;j++){const u=(lo+hi)/2,m=apply(limit*u);if(m.gap<-.00012)lo=u;else hi=u;}best=limit*hi;after=apply(best);}
  return{angle:best,before:before.gap,after:after.gap,ankleError:foot.getWorldPosition(V()).distanceTo(F)};
 }
 function solveGaitLeg(leg,gait,raw){
  const ref=stance[leg.id],phase=gait.cycle+ref.offset,k=Math.floor(phase),local=phase-k;
  const current=leg.foot.getWorldPosition(V()),originalQ=leg.foot.getWorldQuaternion(new T.Quaternion()),originalToe=leg.toe.quaternion.clone(),footLocal=leg.foot.position.clone();
  function placement(step){
   const planned=gait.finalAnchors?.[leg.id];
   if(planned&&step>=planned.step)return {p:V(...planned.p),rot:new T.Quaternion(...planned.q),toe:new T.Quaternion(...planned.toe),planned:true};
   const r=gait.poseAt((step-ref.offset+DUTY*.5)*STRIDE),rot=new T.Quaternion().setFromAxisAngle(V(0,1,0),r.yaw),p=V(ref.x,0,ref.z).applyQuaternion(rot);p.x+=r.p[0];p.z+=r.p[1];p.y=floor([p.x,p.z])+ref.y;return {p,rot:rot.multiply(new T.Quaternion(...ref.q)).normalize(),toe:new T.Quaternion(...ref.toe),planned:false};
  }
  const start=placement(k),next=placement(k+1),duty=gait.finalAnchors?DUTY:gait.terrain?.footprints?.[leg.id]?.duty??DUTY,finalSwing=leg.id==='frontL'&&gait.finalAnchors&&next.planned&&!start.planned,
   end=finalSwing?gait.finalPhase%1:1,swing=local>duty?clamp((local-duty)/(end-duty),0,1):0,u=smooth(swing),lift=.019*Math.sin(Math.PI*swing)**2,hoverGap=finalSwing?(gait.finalAnchors.frontL.floorGap??0)*u:0;
  const wanted=start.p.clone().lerp(next.p,u),rotation=start.rot.clone().slerp(next.rot,u);
  wanted.y=(start.planned||next.planned?wanted.y:Math.max(wanted.y,floor([wanted.x,wanted.z])+ref.y))+lift;
  const b=gait.blend,target=current.clone().lerp(wanted,b),worldRot=originalQ.clone().slerp(rotation,b);
  leg.toe.quaternion.copy(originalToe.slerp(gait.finalAnchors?start.toe.clone().slerp(next.toe,u):new T.Quaternion(...ref.toe),b));
  // Heel elevation is planned before IK rather than reacting frame by
  // frame to an unreachable ankle. Sample the surveyed route around
  // the stance anchor to smoothly anticipate a raised mat edge. The
  // original ankle orientation is adjusted by a continuous gait curve,
  // and the toe counter-rotates to retain near-level pads.
  let pawPitch=0;
  if(leg.id.startsWith('rear')&&gait.terrain?.activity>1e-8){
   const lateral=V(0,0,1).applyQuaternion(group.getWorldQuaternion(new T.Quaternion())).normalize();
   const rootY=gait.terrain?.height??Array.from({length:9},(_,i)=>floor(gait.poseAt(gait.distance+(i-4)*.006).p)).reduce((s,y)=>s+y,0)/9;
   // Blend the support level over the real pad-sized footprint;
   // a corner crossing the mat boundary must not snap the toe angle.
   function footprintY(p){let h=0,weight=0;for(let ix=-4;ix<=4;ix++)for(let iz=-4;iz<=4;iz++){const w=(5-Math.abs(ix))*(5-Math.abs(iz));h+=w*floor([p.x+ix*.0045,p.z+iz*.0045]);weight+=w;}return h/weight;}
   // Anticipate the *next* stance substrate over the entire swing,
   // rather than pitching abruptly as the airborne pad crosses an edge.
   const soleY=footprintY(start.p)*(1-u)+footprintY(next.p)*u,edge=smooth((rootY-soleY)/.012);
   const curve=.16+.05*Math.cos(2*Math.PI*(local-.05));
   pawPitch=b*gait.terrain.activity*(curve+edge*(.57-curve));
   const toeWorld=worldRot.clone().multiply(leg.toe.quaternion);
   worldRot.premultiply(new T.Quaternion().setFromAxisAngle(lateral,pawPitch));
   leg.toe.quaternion.copy(worldRot.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(lateral,pawPitch*.15).multiply(toeWorld))).normalize();
  }
  changed(leg.toe);
  // Boundary entry/exit remains a real walking state. Retain two
  // central stance feet through the native-phase blend, while the
  // adjoining contact changes fade smoothly at lift-off and touchdown.
  const desired=Math.max(.00005,raw.gap*(1-b)+(lift+hoverGap)*b);
  let attempts=0,scapulaSlide=0,settle=0,now;
  // True native ankle IK with the same original chain bones. No root or
  // torso displacement. Limit recalibration loops; actual skin is the
  // witness, not the ankle marker.
  for(let i=0;i<4;i++){
   aim(leg,target,worldRot,20);now=measure(leg);attempts++;
   const residual=desired-now.gap;if(Math.abs(residual)<.00010&&leg.foot.getWorldPosition(V()).distanceTo(target)<.00055)break;
   target.y+=clamp(residual,-.014,.014);
   if(leg.scapula&&i>=1&&Math.abs(residual)>.0005&&residual<0){const step=clamp(residual*.8,-.008-scapulaSlide,0);if(step<-.00005){const at=leg.scapula.getWorldPosition(V());at.y+=step;leg.scapula.position.copy(leg.scapula.parent.worldToLocal(at));scapulaSlide+=step;changed(leg.scapula);}}
  }
  // Small residual sole-settling is local and bounded identically to the
  // existing physical stance correction; record rather than conceal it.
  if(Math.abs(now.gap-desired)>.0002){const step=clamp(desired-now.gap,-.0015,.0015),at=leg.foot.getWorldPosition(V());at.y+=step;leg.foot.position.copy(leg.foot.parent.worldToLocal(at));settle=step;changed(leg.foot);now=measure(leg);}
  let limbClearance=null,pole=null,extraSwingLift=0;
  if(gait.terrain?.activity>1e-8&&leg.id.startsWith('front')){
   let low=measure(leg,false,true);const before=low.gap;
   if(low.gap<-.00012){pole=lowerLimbPole(leg);low=measure(leg,false,true);}
   if(low.gap<-.00012&&local>duty){
    // Lift the actual swing ankle to clear the surveyed step instead of
    // allowing the unmeasured lower link to clip the raised edge.
    const amount=clamp(.00008-low.gap,0,.012),at=leg.foot.getWorldPosition(V());at.y+=amount;aim(leg,at,leg.foot.getWorldQuaternion(new T.Quaternion()),24);extraSwingLift=amount;low=measure(leg,false,true);if(low.gap<-.00012){const next=lowerLimbPole(leg);if(next)pole=next;low=measure(leg,false,true);}
   }
   now=measure(leg);limbClearance={before,after:low.gap,vertices:low.vertices,edgeSamples:low.edgeSamples,point:low.point};
  }
  // Rear actual footprint witness: tiny visible knot interiors may
  // cross a skin triangle even when every sampled skin vertex is clear.
  // Correct only the actual affected rear paw, retaining the same world XZ ankle target,
  // original long-bone lengths, target orientation and authored root.
  let rearKnotClearance=null;
  if(gait.terrain?.activity>1e-8&&leg.id.startsWith('rear')&&exactTerrainGap){
   let low=rearKnotWitness(leg);const before=low.knotGap;let lift=0,direct=0;
   const ankle=leg.foot.getWorldPosition(V()),rotation=leg.foot.getWorldQuaternion(new T.Quaternion());
   // The exact projected witness is Float64; even a 12-micron
   // negative gap produced real proper triangle crossings in the
   // prior 67.675/67.75 stance. Do not waive a true intersection
   // just because the older approximate clearance threshold was 15um.
   if(before!==null&&before<-1e-9){
    for(let i=0;i<4;i++){if(low.knotGap===null||low.knotGap>=.000035)break;const amount=clamp(.00005-low.knotGap,0,.0012-lift);if(amount<.000015)break;
     const at=leg.foot.getWorldPosition(V());at.x=ankle.x;at.z=ankle.z;at.y+=amount;
     aim(leg,at,rotation,24);lift+=amount;const next=rearKnotWitness(leg);
     if(next.knotGap!==null&&next.knotGap<.000035&&next.knotGap<=low.knotGap+.00001){
      // Residual pad settlement only; total scene-scale local translation
      // including the earlier settling stays within the existing 1.5mm.
      const cap=Math.max(0,.0015-Math.abs(settle)-direct),step=clamp(.00005-next.knotGap,0,cap);if(step<.000015){low=next;break;}
      const p=leg.foot.getWorldPosition(V());p.y+=step;leg.foot.position.copy(leg.foot.parent.worldToLocal(p));changed(leg.foot);direct+=step;low=rearKnotWitness(leg);
     }else low=next;
    }
    now=measure(leg);
   }
   if(before!==null)rearKnotClearance={before,after:low.knotGap,point:low.knotPoint,overlaps:low.knotOverlaps,liftRequestedM:lift,localSettleM:direct,ankleErrorXZ:Math.hypot(leg.foot.getWorldPosition(V()).x-ankle.x,leg.foot.getWorldPosition(V()).z-ankle.z)};
  }
  return{desired,attempts,scapulaSlide,settle,pawPitch,pole,limbClearance,extraSwingLift,...(rearKnotClearance?{rearKnotClearance}:{}),role:local<=duty?'stance':'swing',phase:local,duty,blend:b,anchor:wanted.toArray(),anchorErrorXZ:Math.hypot(leg.foot.getWorldPosition(V()).x-target.x,leg.foot.getWorldPosition(V()).z-target.z),boneLocalTranslation:leg.foot.position.distanceTo(footLocal),result:now};
 }
 function solve(q,floorAt,{idleSupport=false,exclude=[],gait=null}={}){
  if(!enabled||!q.cat?.moving&&!idleSupport)return null;init();matricesValid=false;const fallback=group.getWorldPosition(V()).y;
  exactTerrainGap=typeof floorAt?.renderedTriangleGap==='function'?floorAt.renderedTriangleGap:null;exactTerrainBounds=typeof floorAt?.renderedKnotOverlapBounds==='function'?floorAt.renderedKnotOverlapBounds:null;
  floor=typeof floorAt==='function'?p=>{const y=floorAt(p);return Number.isFinite(y)?y:fallback;}:p=>{const y=globalThis.EP01Story?.floorHeight?.(p);return Number.isFinite(y)?y:fallback;};
  prepareMatrices();const raw=Object.fromEntries(legs.map(l=>[l.id,measure(l,true)])),valid=legs.filter(l=>!exclude.includes(l.id)&&Number.isFinite(raw[l.id].gap));if(!valid.length)return null;
  const lowest=Math.min(...valid.map(l=>raw[l.id].gap)),desired={},changes={};
  if(gait&&gait.blend>1e-5){
   const all=new Set();for(const l of valid)for(const b of [...l.chain,l.toe,l.scapula].filter(Boolean))all.add(b);previous=[...all].map(b=>({b,q:b.quaternion.clone(),p:b.position.clone()}));
   for(const l of valid){changes[l.id]=solveGaitLeg(l,gait,raw[l.id]);desired[l.id]=changes[l.id].desired;}
   // A root-route blend at the exact contact choreography can still
   // leave a submillimetre penetration or every paw lifted. Recheck
   // the actual skin and use the original individual vertical guard.
   prepareMatrices();const provisional=Object.fromEntries(valid.map(l=>[l.id,measure(l,true)])),low=Math.min(...Object.values(provisional).map(x=>x.gap));
   for(const l of valid){const p=provisional[l.id];if(p.gap<-.00012||low>.0005&&p.gap===low)changes[l.id].guard=solveLeg(l,p,.00005,false);}
   prepareMatrices();const after=Object.fromEntries(legs.map(l=>[l.id,measure(l,true)])),values=Object.values(after).map(v=>v.gap).filter(Number.isFinite),min=Math.min(...values);
   last={scope:'director four-beat world-anchor gait candidate; actual paw skin measurement',t:q.t,gait:{distance:gait.distance,cycle:gait.cycle,blend:gait.blend},raw,after,desired,changes,lowestBefore:lowest,lowestAfter:min,planted:Object.keys(after).filter(k=>Math.abs(after[k].gap)<=.0005),allAirBefore:lowest>.0007,allAirAfter:min>.0007,rootY:group.getWorldPosition(V()).y};
   if(gait.terrain)last.terrain=gait.terrain;
   return last;
  }

  // When the original trot clip briefly has all four feet in the air,
  // place only the intrinsic lowest support foot; a nearby second paw
  // blends in smoothly during support exchange. High swing feet remain
  // exactly native. No global cat root/torso lifting.
  for(const l of valid){const g=raw[l.id].gap;
    if(idleSupport||g<.0007)desired[l.id]=.00005;
    else if(lowest>.0007&&g-lowest<.0022){const proximity=1-smooth((g-lowest)/.0022),w=g===lowest?1:proximity*smooth((lowest-.0007)/.001);desired[l.id]=g*(1-w)+.00005*w;}
  }
  const touched=valid.filter(l=>desired[l.id]!=null&&Math.abs(desired[l.id]-raw[l.id].gap)>.00012);
  if(touched.length){const all=new Set();for(const l of touched)for(const b of [...l.chain,l.toe,l.scapula].filter(Boolean))all.add(b);previous=[...all].map(b=>({b,q:b.quaternion.clone(),p:b.position.clone()}));
   for(const l of touched)changes[l.id]=solveLeg(l,raw[l.id],desired[l.id],idleSupport);
  }
  prepareMatrices();const after=Object.fromEntries(legs.map(l=>[l.id,measure(l,true)])),values=Object.values(after).map(v=>v.gap).filter(Number.isFinite),min=Math.min(...values);
  last={scope:idleSupport?'actual displayed short-hair stationary weight-bearing paw support':'actual native skinned paw triangle-adjacent vertices, independent walk support only',t:q.t,raw,after,desired,changes,lowestBefore:lowest,lowestAfter:min,planted:Object.keys(after).filter(k=>Math.abs(after[k].gap)<=.00050),allAirBefore:lowest>.0007,allAirAfter:min>.0007,rootY:group.getWorldPosition(V()).y};
  return last;
 }
 return {beforeFrame,solve,proof:()=>last,cacheStats:()=>({...counts}),setEnabled(v){enabled=!!v;}};
}

// Retain the exact existing V7 non-director path: live and idle use its
// untouched implementation, including the prior contact/restore behavior.
// Only one solver can own a previous pose per frame. Restore it before
// either solver is allowed to evaluate a new pose.
export function createCatWalkSupport(T,rig){
 const legacy=createLegacySupport(T,rig),cached=createCachedSupport(T,rig);
 let active=null,legacyFrames=0,cachedFrames=0;
 return {
  beforeFrame(){active?.beforeFrame();active=null;},
  solve(q,floorAt,options={}){
   active=options.gait&&options.gait.blend>1e-5?cached:legacy;
   if(active===cached)cachedFrames++;else legacyFrames++;
   return active.solve(q,floorAt,options);
  },
  proof:()=>active?.proof()??null,
  cacheStats:()=>({...cached.cacheStats(),legacyFrames,cachedFrames}),
  setEnabled(v){legacy.setEnabled(v);cached.setEnabled(v);}
 };
}
