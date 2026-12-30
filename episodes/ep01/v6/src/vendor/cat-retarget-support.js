/* Native cat walk-only stance correction. Uses actual skinned adjacent
 * toe/foot triangles, independent floor heights at every paw vertex, and
 * the untouched native leg lengths. No root lift, scale, path or claim.
 */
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
 function aim(leg,target,worldRotation){
  // Solve a single pole-constrained two-bone chain. The previous CCD pass
  // rotated the short wrist link independently on every iteration. Near a
  // straight leg that lets the carpus choose the opposite hemisphere and
  // fold the visible foreleg or hock through itself.
  const chain=leg.chain,upper=chain[chain.length-1],lower=chain[chain.length-2];
  if(!upper||!lower||!leg.foot)return;
  group.updateMatrixWorld(true);
  const root=upper.getWorldPosition(V()),hinge=lower.getWorldPosition(V()),end=leg.foot.getWorldPosition(V());
  const a=root.distanceTo(hinge),b=hinge.distanceTo(end),to=target.clone().sub(root),rawD=to.length();
  if(!(a>1e-8&&b>1e-8&&rawD>1e-8))return;
  const d=clamp(rawD,Math.abs(a-b)+.00001,a+b-.00001),dir=to.multiplyScalar(1/rawD);
  const side=leg.id.endsWith('L')?1:-1,localPole=leg.id.startsWith('rear')?V(.35,0,.95*side):V(0,0,side);
  const pole=localPole.applyQuaternion(group.getWorldQuaternion(new T.Quaternion()));
  pole.addScaledVector(dir,-pole.dot(dir));
  if(pole.lengthSq()<1e-10){pole.copy(hinge).sub(root);pole.addScaledVector(dir,-pole.dot(dir));}
  pole.normalize();
  const x=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-x*x));
  const elbow=root.clone().addScaledVector(dir,x).addScaledVector(pole,h);
  const align=(bone,child,point)=>{
   group.updateMatrixWorld(true);const at=bone.getWorldPosition(V()),from=child.getWorldPosition(V()).sub(at),to=point.clone().sub(at);
   if(from.lengthSq()<1e-12||to.lengthSq()<1e-12)return;
   const rot=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()),pq=bone.parent.getWorldQuaternion(new T.Quaternion());
   bone.quaternion.premultiply(pq.invert().multiply(rot).multiply(pq)).normalize();
  };
  align(upper,lower,elbow);
  align(lower,leg.foot,target);
  group.updateMatrixWorld(true);
  // Keep the authored paw orientation while the ankle position is corrected.
  leg.foot.quaternion.copy(leg.foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldRotation)).normalize();
  group.updateMatrixWorld(true);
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
 function solve(q,floorAt,{idleSupport=false,exclude=[]}={}){
  if(!enabled||!q.cat?.moving&&!idleSupport)return null;init();const fallback=group.getWorldPosition(V()).y;
  floor=typeof floorAt==='function'?p=>{const y=floorAt(p);return Number.isFinite(y)?y:fallback;}:p=>{const y=globalThis.EP01Story?.floorHeight?.(p);return Number.isFinite(y)?y:fallback;};
  prepareMatrices();const raw=Object.fromEntries(legs.map(l=>[l.id,measure(l,true)])),valid=legs.filter(l=>!exclude.includes(l.id)&&Number.isFinite(raw[l.id].gap));if(!valid.length)return null;
  const lowest=Math.min(...valid.map(l=>raw[l.id].gap)),desired={},changes={};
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
