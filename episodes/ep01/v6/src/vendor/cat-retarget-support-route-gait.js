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
export function createCatWalkSupport(T,{group,root,bones}){
 const V=(...a)=>new T.Vector3(...a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const legs=['frontL','frontR','rearL','rearR'].map(id=>{
  const pre=id.slice(0,-1),tag=id.at(-1),toe=bones[pre+'Toe'+tag],foot=bones[pre+'Foot'+tag],chain=['Foot','Horselink','Lwr','Upr'].map(x=>bones[pre+x+tag]).filter(Boolean);
  return {id,toe,foot,chain,scapula:pre==='front'?bones['clavicle'+tag]:null,names:[pre+'Foot'+tag,pre+'Toe'+tag],records:[]};
 }).filter(x=>x.toe&&x.foot&&x.chain.length>=3);
 let initialized=false,previous=null,last=null,floor=null,enabled=true;
 function init(){
  if(initialized)return;initialized=true;
  root.traverse(mesh=>{if(!mesh.isSkinnedMesh||!mesh.skeleton)return;const g=mesh.geometry,ix=g.attributes.skinIndex,w=g.attributes.skinWeight,index=g.index;if(!ix||!w)return;
   for(const leg of legs){const ids=new Set(mesh.skeleton.bones.map((b,i)=>leg.names.includes(b.name)?i:-1).filter(i=>i>=0));if(!ids.size)continue;
    const selected=new Uint8Array(ix.count),all=new Set();
    for(let i=0;i<ix.count;i++){const a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],u=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?u[j]:0),0)>.5)selected[i]=1;}
    for(let k=0,n=index?index.count:ix.count;k+2<n;k+=3){const a=index?index.getX(k):k,b=index?index.getX(k+1):k+1,c=index?index.getX(k+2):k+2;if(selected[a]||selected[b]||selected[c]){all.add(a);all.add(b);all.add(c);}}
    if(all.size)leg.records.push({mesh,vertices:[...all]});
   }
  });
 }
 function beforeFrame(){
  if(previous){for(const x of previous){x.b.quaternion.copy(x.q);x.b.position.copy(x.p);}group.updateMatrixWorld(true);previous=null;}
  last=null;
 }
 function prepareMatrices(){group.updateMatrixWorld(true);for(const mesh of new Set(legs.flatMap(l=>l.records.map(r=>r.mesh))))mesh.skeleton.update();}
 function measure(leg,ready=false){
  let gap=Infinity,point=null,min=Infinity,count=0,ground=0;const p=V();
  if(!ready)group.updateMatrixWorld(true);
  for(const r of leg.records){if(!ready)r.mesh.skeleton.update();for(const i of r.vertices){r.mesh.getVertexPosition(i,p);p.applyMatrix4(r.mesh.matrixWorld);const F=floor([p.x,p.z]),d=p.y-F;count++;
    if(d<gap){gap=d;point=p.toArray();ground=F;}min=Math.min(min,p.y);
  }}
  return{gap:Number.isFinite(gap)?gap:null,min:Number.isFinite(min)?min:null,point,ground,vertices:count,toe:leg.toe.getWorldPosition(V()).toArray()};
 }
 function aim(leg,target,worldRotation,limit=16){
  // IK the ankle rather than the toe and preserve the original paw's
  // world rotation. Otherwise an upward toe correction can rotate its
  // heel deeper into the rug even while the toe marker rises.
  for(let n=0;n<limit;n++){group.updateMatrixWorld(true);if(leg.foot.getWorldPosition(V()).distanceTo(target)<.00005)break;for(const b of leg.chain.filter(b=>b!==leg.foot)){group.updateMatrixWorld(true);const at=b.getWorldPosition(V()),cur=leg.foot.getWorldPosition(V()).sub(at),des=target.clone().sub(at);
   if(cur.lengthSq()<1e-10||des.lengthSq()<1e-10)continue;cur.normalize();des.normalize();if(cur.dot(des)>.9999995)continue;
   const rot=new T.Quaternion().setFromUnitVectors(cur,des),pq=b.parent.getWorldQuaternion(new T.Quaternion());b.quaternion.premultiply(pq.clone().invert().multiply(rot).multiply(pq)).normalize();
  }}
  group.updateMatrixWorld(true);
  leg.foot.quaternion.copy(leg.foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldRotation)).normalize();group.updateMatrixWorld(true);
 }
 function solveLeg(leg,raw,desired,idleSupport=false){
  const origin=leg.foot.getWorldPosition(V()),originToe=leg.toe.getWorldPosition(V()),worldRotation=leg.foot.getWorldQuaternion(new T.Quaternion()),p0=leg.foot.position.clone();let now=raw,attempts=0,offset=0;
  for(let i=0;i<8;i++){if(!Number.isFinite(now.gap)||Math.abs(now.gap-desired)<.00013)break;const e=desired-now.gap,at=leg.foot.getWorldPosition(V());at.y=clamp(at.y+e*.95,origin.y-.043,origin.y+.035);aim(leg,at,worldRotation);now=measure(leg);attempts++;}
  // The shoulder blade slides against a cat's thorax. The old idle
  // clip lifted the opposite forefoot by 15mm; pure ankle IK cannot
  // reach the floor without overextending the actual long limb bones.
  // Only a stationary support leg may use a bounded scapular glide.
  let scapulaSlide=0;
  if(idleSupport&&leg.scapula&&now.gap-desired>.00025){for(let j=0;j<5;j++){let step=clamp(desired-now.gap,-.009-scapulaSlide,.009-scapulaSlide);if(Math.abs(step)<.00003)break;const at=leg.scapula.getWorldPosition(V());at.y+=step;leg.scapula.position.copy(leg.scapula.parent.worldToLocal(at));scapulaSlide+=step;group.updateMatrixWorld(true);now=measure(leg);attempts++;}}
  // Residual soft-pad settling preserves the original long limb segments.
  // It is local to this foot and bounded, just like third-disc contact.
  if(Number.isFinite(now.gap)&&Math.abs(now.gap-desired)>.00020){
   for(let j=0;j<4;j++){const e=desired-now.gap;if(Math.abs(e)<.00015)break;let step=clamp(e*1.05,-.0015-offset,.0015-offset);if(Math.abs(step)<.00003)break;
    const at=leg.foot.getWorldPosition(V());at.y+=step;leg.foot.position.copy(leg.foot.parent.worldToLocal(at));offset+=step;group.updateMatrixWorld(true);now=measure(leg);attempts++;}
  }
  return{desired,attempts,scapulaSlide,settle:offset,toeShift:originToe.distanceTo(leg.toe.getWorldPosition(V())),ankleShift:origin.distanceTo(leg.foot.getWorldPosition(V())),boneLocalTranslation:leg.foot.position.distanceTo(p0),result:now};
 }
 function solveGaitLeg(leg,gait,raw){
  const ref=stance[leg.id],phase=gait.cycle+ref.offset,k=Math.floor(phase),local=phase-k;
  const current=leg.foot.getWorldPosition(V()),originalQ=leg.foot.getWorldQuaternion(new T.Quaternion()),originalToe=leg.toe.quaternion.clone(),footLocal=leg.foot.position.clone();
  function placement(step){const r=gait.poseAt((step-ref.offset+DUTY*.5)*STRIDE),rot=new T.Quaternion().setFromAxisAngle(V(0,1,0),r.yaw),p=V(ref.x,0,ref.z).applyQuaternion(rot);p.x+=r.p[0];p.z+=r.p[1];p.y=floor([p.x,p.z])+ref.y;return {p,rot:rot.multiply(new T.Quaternion(...ref.q)).normalize()};}
  const start=placement(k),next=placement(k+1),swing=local>DUTY?(local-DUTY)/(1-DUTY):0,u=smooth(swing),lift=.019*Math.sin(Math.PI*swing)**2;
  const wanted=start.p.clone().lerp(next.p,u),rotation=start.rot.clone().slerp(next.rot,u);
  wanted.y=Math.max(wanted.y,floor([wanted.x,wanted.z])+ref.y)+lift;
  const b=gait.blend,target=current.clone().lerp(wanted,b),worldRot=originalQ.clone().slerp(rotation,b);
  leg.toe.quaternion.copy(originalToe.slerp(new T.Quaternion(...ref.toe),b));
  const desired=Math.max(.00005,raw.gap*(1-b)+lift*b);
  let attempts=0,scapulaSlide=0,settle=0,now;
  // True native ankle IK with the same original chain bones. No root or
  // torso displacement. Limit recalibration loops; actual skin is the
  // witness, not the ankle marker.
  for(let i=0;i<4;i++){
   aim(leg,target,worldRot,20);now=measure(leg);attempts++;
   const residual=desired-now.gap;if(Math.abs(residual)<.00010&&leg.foot.getWorldPosition(V()).distanceTo(target)<.00055)break;
   target.y+=clamp(residual,-.014,.014);
   if(leg.scapula&&i>=1&&Math.abs(residual)>.0005&&residual<0){const step=clamp(residual*.8,-.008-scapulaSlide,0);if(step<-.00005){const at=leg.scapula.getWorldPosition(V());at.y+=step;leg.scapula.position.copy(leg.scapula.parent.worldToLocal(at));scapulaSlide+=step;}}
  }
  // Small residual sole-settling is local and bounded identically to the
  // existing physical stance correction; record rather than conceal it.
  if(Math.abs(now.gap-desired)>.0002){const step=clamp(desired-now.gap,-.0015,.0015),at=leg.foot.getWorldPosition(V());at.y+=step;leg.foot.position.copy(leg.foot.parent.worldToLocal(at));settle=step;now=measure(leg);}
  return{desired,attempts,scapulaSlide,settle,role:local<=DUTY?'stance':'swing',phase:local,blend:b,anchor:wanted.toArray(),anchorErrorXZ:Math.hypot(leg.foot.getWorldPosition(V()).x-target.x,leg.foot.getWorldPosition(V()).z-target.z),boneLocalTranslation:leg.foot.position.distanceTo(footLocal),result:now};
 }
 function solve(q,floorAt,{idleSupport=false,exclude=[],gait=null}={}){
  if(!enabled||!q.cat?.moving&&!idleSupport)return null;init();const fallback=group.getWorldPosition(V()).y;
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
 return {beforeFrame,solve,proof:()=>last,setEnabled(v){enabled=!!v;}};
}
