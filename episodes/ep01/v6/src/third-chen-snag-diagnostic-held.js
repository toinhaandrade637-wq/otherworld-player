/* HELD opt-in physical Chen snag diagnostic native modules. No default score or source rule changes. */
(function(root){"use strict";const modules={},cache={};
modules['./cheng-lace-route-smooth.cjs']=function(module,exports,require){
/* HELD same-length continuous cord geometry. No gameplay changes.
 * Length budget derived from existing elevated loose rendering (not a
 * separately authored script dimension). Identity has exactly two ends.
 * The release route uses the exposed pin arc, not behind its mounting.
 */
'use strict';
const FREE_LENGTH=.03490350557000956, CORD_RADIUS=.00027, PIN_RADIUS=.0012;
function length(points){let l=0;for(let i=1;i<points.length;i++)l+=points[i].distanceTo(points[i-1]);return l;}
function resampleLinear(T,points,step=.00010){let out=[points[0].clone()];for(let i=1;i<points.length;i++){let a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(a.distanceTo(b)/step));for(let j=1;j<=n;j++)out.push(a.clone().lerp(b,j/n));}return out;}
function tube(T,points,r=CORD_RADIUS,sides=12){
 let positions=[],normals=[],idx=[],prev=null;
 for(let i=0;i<points.length;i++){
  let p=points[i],t=(i===0?points[1].clone().sub(p):i===points.length-1?p.clone().sub(points[i-1]):points[i+1].clone().sub(points[i-1])).normalize(),u;
  if(prev){u=prev.clone().addScaledVector(t,-prev.dot(t));}else{u=new T.Vector3(0,1,0).addScaledVector(t,-t.y);}
  if(u.lengthSq()<1e-8)u=new T.Vector3(1,0,0).addScaledVector(t,-t.x);
  u.normalize();let v=t.clone().cross(u).normalize();prev=u;
  for(let k=0;k<sides;k++){let a=2*Math.PI*k/sides,n=u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a));positions.push(...p.clone().addScaledVector(n,r).toArray());normals.push(...n.toArray());if(i){let a0=(i-1)*sides+k,b0=(i-1)*sides+(k+1)%sides,a1=i*sides+k,b1=i*sides+(k+1)%sides;idx.push(a0,b0,a1,b0,b1,a1);}}
 }
 // Ends are visible, real caps; no hidden duplicated endpoint.
 for(let [i,rev] of [[0,true],[points.length-1,false]])for(let k=1;k<sides-1;k++)idx.push(...(rev?[i*sides,i*sides+k+1,i*sides+k]:[i*sides,i*sides+k,i*sides+k+1]));
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function exposedRelease(T,pin,opts={}){
 const {start=205,end=335,y=.001,gap=.000008,lead=.0015,lift=.002,lengthBudget=FREE_LENGTH,anchor=null,freeGrip=null,tailDir=new T.Vector3(0,0,-1),fullWrap=false,floorY=null,radius=CORD_RADIUS,anchorTangent=null,tailBendRadius=.0008,identity='cheng-right-long-lace',attachmentEnd=0,freeSide=1}=opts,r=PIN_RADIUS+radius+gap;
 if(identity!=='cheng-right-long-lace'||attachmentEnd!==0||freeSide!==1)return {ok:false,reason:'incorrect-end-or-identity'};
 const a0=start*Math.PI/180,a1=(fullWrap?start+360:end)*Math.PI/180,arc=[];
 for(let i=0,n=Math.ceil((a1-a0)*r/.000065);i<=n;i++){let a=a0+(a1-a0)*i/n;arc.push(pin.clone().add(new T.Vector3(r*Math.cos(a),y,r*Math.sin(a))));}
 const t0=new T.Vector3(-Math.sin(a0),0,Math.cos(a0)),t1=new T.Vector3(-Math.sin(a1),0,Math.cos(a1));
 const left=arc[0].clone().addScaledVector(t0,-lead).add(new T.Vector3(0,lift,0)),right=arc.at(-1).clone().addScaledVector(t1,lead).add(new T.Vector3(0,lift,0));
 // Anchor and grip must remain distinct. Free tail is not attached to shoe.
 const A=anchor||left.clone().add(new T.Vector3(-.004,.002,-.003)),G=freeGrip||right.clone().add(new T.Vector3(.004,.002,-.003));
 if(A.distanceTo(G)<2*radius)return {ok:false,reason:'same-point-endpoints'};
 const cubic=(a,b,c,d,n=32)=>{let arr=[];for(let i=0;i<=n;i++){let t=i/n,u=1-t;arr.push(a.clone().multiplyScalar(u*u*u).addScaledVector(b,3*u*u*t).addScaledVector(c,3*u*t*t).addScaledVector(d,t*t*t));}return arr;};
 const before=left.clone().sub(A).normalize(),after=G.clone().sub(right).normalize(),
   a=arc[0],b=arc.at(-1),c0=left.clone().addScaledVector(before,.001),c1=a.clone().addScaledVector(t0,-.0012),
   d0=b.clone().addScaledVector(t1,.0012),d1=right.clone().addScaledVector(after,-.001);
 const approach=anchorTangent?cubic(A,A.clone().addScaledVector(anchorTangent.clone().normalize(),Math.min(.0008,A.distanceTo(left)*.25)),left.clone().addScaledVector(before,-Math.min(.0008,A.distanceTo(left)*.25)),left,24):[A,left];
 let points=resampleLinear(T,[...approach,...cubic(left,c0,c1,a).slice(1),...arc.slice(1),...cubic(b,d0,d1,right).slice(1),G]),used=length(points),remaining=lengthBudget-used;
 if(remaining<=0)return {ok:false,reason:'too-short',minLength:used,lengthBudget};
 let tail,tailPts;
 if(Number.isFinite(floorY)){
  const down=new T.Vector3(0,-1,0),angle=after.angleTo(down),bendRadius=tailBendRadius,axis=down.clone().addScaledVector(after,-down.dot(after));
  if(axis.lengthSq()<1e-10)axis.set(1,0,0).addScaledVector(after,-after.x);axis.normalize();
  const bend=[];for(let i=0,n=Math.max(2,Math.ceil(angle*bendRadius/.00006));i<=n;i++){let t=angle*i/n;bend.push(G.clone().addScaledVector(after,bendRadius*Math.sin(t)).addScaledVector(axis,bendRadius*(1-Math.cos(t))));}
  const end=bend.at(-1),bendLength=length(bend);
  if(remaining<=bendLength)return {ok:false,reason:'too-short-tail-bend',minLength:used+bendLength,lengthBudget};
  remaining-=bendLength;points.push(...bend.slice(1));
  const floorCenter=floorY+radius+.000002,drop=Math.max(0,end.y-floorCenter);
  if(remaining<=drop){tail=end.clone().addScaledVector(down,remaining);tailPts=resampleLinear(T,[end,tail]);}
  else {const low=end.clone().addScaledVector(down,drop),horizontal=tailDir.clone();horizontal.y=0;if(horizontal.lengthSq()<1e-10)horizontal.set(0,0,-1);tail=low.clone().addScaledVector(horizontal.normalize(),remaining-drop);tailPts=resampleLinear(T,[end,low,tail]);}
 }else{tail=G.clone().addScaledVector(tailDir.clone().normalize(),remaining);tailPts=resampleLinear(T,[G,tail]);}
 points.push(...tailPts.slice(1));
 if(A.distanceTo(tail)<2*radius)return {ok:false,reason:'same-point-endpoints'};
 return {ok:Math.abs(length(points)-lengthBudget)<1e-9,identity,attachmentEnd,freeSide,points,arc,leftLead:left,rightLead:right,approachDir:after,anchor:A,grip:G,freeEnd:tail,length:length(points),used,lengthBudget,geometry:tube(T,points,radius),radius};
}
module.exports={FREE_LENGTH,CORD_RADIUS,PIN_RADIUS,length,tube,resampleLinear,exposedRelease};

};
modules['./chen-source-lacing-guides-held.cjs']=function(module,exports,require){
/* HELD native Chen separate lace identity, source-size material. Replace
 * only six measured disconnected source lace tubes with actual continuous
 * serpentine. No Cheng shoe/lace substitutions. */
'use strict';const {length}=require('./cheng-lace-route-smooth.cjs');
function chenLacing(T,source,scale=.017045454545454544){
 const g=source.clone(),I=g.index,idx=[];for(let i=0;i<I.count;i+=3){let q=[I.getX(i),I.getX(i+1),I.getX(i+2)];if(q.every(k=>k>=416&&k<506))continue;idx.push(...q);}g.setIndex(idx);
 const P=source.attributes.position,rs=[];for(let k=416;k<506;k+=15)for(let j=0;j<3;j++){let v=Array.from({length:5},(_,i)=>new T.Vector3().fromBufferAttribute(P,k+j*5+i)),c=v.reduce((s,p)=>s.add(p),new T.Vector3()).multiplyScalar(1/5);rs.push(...v.map(p=>p.distanceTo(c)));}let radius=rs.reduce((s,x)=>s+x,0)/rs.length;
 const shell=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));shell.updateMatrixWorld(true);const ray=new T.Raycaster(),top=p=>{ray.set(new T.Vector3(p.x,.25,p.z),new T.Vector3(0,-1,0));ray.near=0;ray.far=.5;let h=ray.intersectObject(shell,false);if(h.length)p.y=Math.max(p.y,h[0].point.y+radius/Math.max(.4,Math.abs(h[0].face.normal.y))+.0012);return p;};
 const points=[],z0=.127,z1=.076,spacing=(z0-z1)/5,width=.029,turn=spacing*.5;
 for(let i=0;i<6;i++){let z=z0-i*spacing,sg=i%2===0?1:-1;for(let j=0;j<=32;j++){if(i&&j===0)continue;points.push(top(new T.Vector3(sg*width*(1-2*j/32),-.015,z)));}if(i<5)for(let j=1;j<=24;j++){let a=Math.PI*j/24;points.push(top(new T.Vector3(-sg*width-sg*turn*Math.sin(a),-.015,z-turn*(1-Math.cos(a)))));}}
 const raw=points.map(p=>p.y),smooth=raw.map((y,i)=>{let a=0,w=0;for(let j=-4;j<=4;j++){let k=Math.max(0,Math.min(raw.length-1,i+j)),q=Math.exp(-.5*(j/2)**2);a+=raw[k]*q;w+=q;}return a/w;}),lift=Math.max(...raw.map((x,i)=>x-smooth[i]),0);for(let i=0;i<points.length;i++)points[i].y=smooth[i]+lift;
 const short=points,guides=[],guideStitches=[],guideInfo=[];const topHit=(x,z)=>{ray.set(new T.Vector3(x,.25,z),new T.Vector3(0,-1,0));ray.near=0;ray.far=.5;return ray.intersectObject(shell,false)[0]||null;};
 for(let i of [5,44,100,156,212,268]){
  const C=short[i],t=short[i+1].clone().sub(short[i-1]).normalize(),up=new T.Vector3(0,1,0).addScaledVector(t,-t.y).normalize(),sideAxis=t.clone().cross(up).normalize(),thick=.0008,width=.0025,rho=radius+thick*.5+.0030,path=[];
  for(let j=0;j<=20;j++){let a=Math.PI*j/20;path.push(C.clone().addScaledVector(sideAxis,-rho*Math.cos(a)).addScaledVector(up,rho*Math.sin(a)));}
  let ends=[];
  for(let q of [path[0],path.at(-1)]){let h=topHit(q.x,q.z);if(!h)continue;let p=h.point.clone();p.y+=thick*.5+.00012;ends.push(p);}
  if(ends.length!==2)continue;
  path.unshift(ends[0],ends[0].clone().add(new T.Vector3(0,.002,0)));path.push(ends[1].clone().add(new T.Vector3(0,.002,0)),ends[1]);
  const A=[],I=[];for(let j=0;j<path.length;j++){let p=path[j],dir=(j===0?path[1].clone().sub(p):j===path.length-1?p.clone().sub(path[j-1]):path[j+1].clone().sub(path[j-1])).normalize(),no=t.clone().cross(dir).normalize();
   for(let w of [-1,1])for(let d of [-1,1]){let v=p.clone().addScaledVector(t,w*width*.5).addScaledVector(no,d*thick*.5);if(j===0||j===path.length-1){let h=topHit(v.x,v.z);if(h)v.y=h.point.y+(d===-1?.00012:thick+.00012);}A.push(...v.toArray());}
   if(j){let a=(j-1)*4,b=j*4;for(let [u,v]of [[0,1],[1,3],[3,2],[2,0]])I.push(a+u,a+v,b+u,a+v,b+v,b+u);}
  }I.push(0,2,1,1,2,3);let q=(path.length-1)*4;I.push(q,q+1,q+2,q+1,q+3,q+2);let bridge=new T.BufferGeometry();bridge.setAttribute('position',new T.Float32BufferAttribute(A,3));bridge.setIndex(I);bridge.computeVertexNormals();bridge.computeBoundingBox();const sample=topHit(ends[0].x,ends[0].z);if(sample){const idx=[sample.face.a,sample.face.b,sample.face.c],p=g.attributes.position,w=T.Triangle.getBarycoord(sample.point,...idx.map(i=>new T.Vector3().fromBufferAttribute(p,i)),new T.Vector3()).toArray();for(let [name,attr]of Object.entries(g.attributes)){if(name==='position'||name==='normal')continue;let values=[];for(let j=0;j<bridge.attributes.position.count;j++)for(let k=0;k<attr.itemSize;k++)values.push(idx.reduce((s,id,i)=>s+w[i]*attr.array[id*attr.itemSize+k],0));bridge.setAttribute(name,new T.BufferAttribute(new attr.array.constructor(values),attr.itemSize,attr.normalized));}}
 guides.push(bridge);guideInfo.push({point:C.toArray(),tangent:t.toArray(),up:up.toArray(),side:sideAxis.toArray(),rho,width,thick,index:i});
  for(let p of ends){let a=p.clone().addScaledVector(t,-width*.3),b=p.clone().addScaledVector(t,width*.3),h0=topHit(a.x,a.z),h1=topHit(b.x,b.z);if(!h0||!h1)continue;a=h0.point.clone();b=h1.point.clone();let path=[a.clone().add(new T.Vector3(0,-.0013,0)),a.clone().add(new T.Vector3(0,.0016,0)),a.clone().lerp(b,.5).add(new T.Vector3(0,.002,0)),b.clone().add(new T.Vector3(0,.0016,0)),b.clone().add(new T.Vector3(0,-.0013,0))],st=new T.TubeGeometry(new T.CatmullRomCurve3(path,false,'centripetal'),18,.00030,6,false);st.computeBoundingBox();guideStitches.push(st);}
 }


 return{boot:g,points,guides,guideStitches,guideInfo,radiusModel:radius,radiusWorld:radius*scale,fixedLength:length(points)*scale};
}
module.exports={chenLacing};

};
modules['./actor-realism-exact-held.js']=function(module,exports,require){
/* EP01 director-only physical presentation layer.
 * Uses the existing public native cast; no copied mesh, texture, or
 * character-library source. Every contact stays at the original world target.
 * Deterministic from story distance/pose (absolute seeks have no history).
 */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ActorRealism=api;
})(globalThis,function(){
 'use strict';
 const cache=new WeakMap(),stats=new WeakMap();let enabled=true;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v)},delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const walking=k=>k==='walk'||k==='run'||k==='push';
 const hz=k=>k==='run'?10.9:k==='push'?5.3:7.1;
 // In a half-step the planted foot moves from +stroke to -stroke in the
 // body's frame. Invert the measured sinusoidal stride so world translation
 // is cancelled by equal local stance displacement, instead of skating.
 function phaseFor(distance,half,reverse=false){
  const d=Math.max(0,distance),step=Math.floor(d/half+1e-10),u=clamp(d/half-step,0,1),phase=step*Math.PI+Math.asin(2*u-1);
  return {phase:reverse?-phase:phase,step,u,stance:step%2===0?'R':'L',half};
 }
 function descriptor(T,cast,actor,pose,kind){
  let map=cache.get(actor);if(!map){map={};cache.set(actor,map)}
  if(map[kind])return map[kind];
  const rig=cast.native(actor),model=rig.footL.parent,f=hz(kind),vals=[];
  // Sample the rendered native foot marks, rather than assuming actor-library
  // limb lengths or phase constants. The existing cast is restored below.
  for(let i=0;i<4;i++){
   cast.update(actor,{...pose,kind,amount:1,time:i*Math.PI/(2*f),hand:undefined,handTargetWorld:undefined,handTargetsWorld:undefined,force:true});
   vals.push(rig.footL.position.z-rig.footR.position.z);
  }
  const a=(vals[0]-vals[2])*.5,b=(vals[1]-vals[3])*.5,phase=Math.atan2(a,b),scale=model.getWorldScale(new T.Vector3()).z,half=clamp(Math.hypot(a,b)*scale,.0035,.014);
  return map[kind]={phase,half,hz:f,scale};
 }
 function nativeKind(kind,target,baseY){
  return kind==='floorPress'?(target&&target[1]-baseY>.012?'kneelPress':'prone'):kind;
 }
 function prepare(T,D,q,id,cast,actor,original){
  if(!enabled)return original;
  const p=q.players[id],o={...original};
  if(q.live){
   // Optional distance input from the real locomotion controller. Never
   // replace carrying/pressure/intentional hazard-crossing native poses.
   if(!p.moving||p.target||p.hand||p.transport||p.dangerWalk||!Number.isFinite(p.walkDistance)||!walking(o.kind))return original;
   const d=descriptor(T,cast,actor,o,o.kind),g=phaseFor(p.walkDistance,d.half,false);
   o.time=(g.phase-d.phase)/d.hz;o._realism={g,d,live:true,walkYaw:p.yaw,kind:o.kind};return o;
  }
  const fixed=id==='aye'&&(q.t>=688&&q.t<690||q.t>=1796.9&&q.t<=1798);
  if(fixed){o._realism={fixed:true};return o;}
  if(!p.target&&!p.moving&&p.bridge&&p.bridge.weight>0){
   // No discontinuity between two different deep gestures: the old pose
   // comes back through neutral before the next native pose is blended in.
   const w=p.bridge.weight;
   if(w>.40){o.kind=nativeKind(p.bridge.kind,p.bridge.target,p.y);o.amount=ease((w-.40)/.60)*(o.kind==='prone'?.95:1);}
   else o.amount=ease(1-w/.40)*(p.amount??1);
   o._bridge=p.bridge;
  }
  if(p.moving&&walking(o.kind)&&Number.isFinite(p.travel)&&D.atTravel){
   const d=descriptor(T,cast,actor,o,o.kind),travelYaw=Number.isFinite(p.walkYaw)?p.walkYaw:p.yaw,targetYaw=o.yaw;
   let reverse=false;
   if(p.transport&&p.target){
    // A puller may walk backwards. Align pelvis/feet with one of the two
    // actual route directions; the native hand solver reaches the loop.
    reverse=Math.abs(delta(targetYaw,travelYaw))>Math.PI*.5;
    const base=travelYaw+(reverse?Math.PI:0),twist=clamp(delta(targetYaw,base),-.42,.42);
    o.yaw=base+twist;
   }
   const origin=p.motionOrigin??0,distance=Math.max(0,p.travel-origin),g=phaseFor(distance,d.half,reverse);
   o.time=(g.phase-d.phase)/d.hz;
   o._realism={g,d,origin,limit:p.motionLimit??p.travel,walkYaw:travelYaw,baseYaw:targetYaw,reverse,kind:o.kind};
  }
  return o;
 }
 function visible(o){for(let a=o;a;a=a.parent)if(!a.visible)return false;return true}
 function shoeMeshes(foot){
  const found=[];
  for(const o of foot.children)if(o.isMesh&&(/ shoe$| sandal$/.test(o.name)||o.name==='')&&visible(o)&&o.geometry?.attributes?.position)found.push(o);
  return found;
 }
 function soleY(foot){
  foot.updateWorldMatrix(true,true);let low=Infinity;
  for(const mesh of shoeMeshes(foot)){const p=mesh.geometry.attributes.position,m=mesh.matrixWorld.elements;for(let i=0;i<p.count;i++)low=Math.min(low,m[1]*p.getX(i)+m[5]*p.getY(i)+m[9]*p.getZ(i)+m[13])}
  return low;
 }
 function field(T,v,lo,hi){return v.clone().sub(lo).dot(hi)}
 // Real two-bone retarget in the native rig's own coordinate system. The
 // existing joint lengths and original knee plane are constraints; we do
 // not scale limbs. The existing rendered trouser shell follows the small
 // correction via a local skin blend, not a detached shoe translation.
 function adjustLeg(T,rig,side,wantWorld,maxWorld=.004){
  const foot=side==='L'?rig.footL:rig.footR,model=foot.parent,upper=model.getObjectByName('thigh.'+side),lower=model.getObjectByName('calf.'+side);
  if(!upper||!lower||!foot)return {applied:false,reason:'missing-leg'};
  const oldWorld=foot.getWorldPosition(new T.Vector3()),shift=wantWorld.clone().sub(oldWorld);
  if(shift.length()<.000000001)return {applied:false,reason:'already-seated',correction:shift.length()};
  if(shift.length()>maxWorld)shift.setLength(maxWorld);
  const want=model.worldToLocal(oldWorld.clone().add(shift)),H=upper.position.clone(),K=lower.position.clone(),F=foot.position.clone(),L1=H.distanceTo(K),L2=K.distanceTo(F),axis=want.clone().sub(H);
  if(L1<.05||L2<.05||axis.length()<.01)return {applied:false,reason:'invalid-native-length'};
  let reach=axis.length();axis.normalize();const d=clamp(reach,Math.abs(L1-L2)+.00025,L1+L2-.0003);
  const pole=K.clone().sub(H);pole.addScaledVector(axis,-pole.dot(axis));
  if(pole.lengthSq()<1e-7){pole.copy(F).sub(K);pole.addScaledVector(axis,-pole.dot(axis));}
  if(pole.lengthSq()<1e-7)pole.set(0,0,1).addScaledVector(axis,-axis.z);
  pole.normalize();const a=(L1*L1-L2*L2+d*d)/(2*d),bend=Math.sqrt(Math.max(0,L1*L1-a*a)),K2=H.clone().addScaledVector(axis,a).addScaledVector(pole,bend),F2=H.clone().addScaledVector(axis,d);
  const u0=K.clone().sub(H).normalize(),l0=F.clone().sub(K).normalize(),u1=K2.clone().sub(H).normalize(),l1=F2.clone().sub(K2).normalize(),du=new T.Quaternion().setFromUnitVectors(u0,u1),dl=new T.Quaternion().setFromUnitVectors(l0,l1);
  upper.quaternion.premultiply(du);lower.position.copy(K2);lower.quaternion.premultiply(dl);foot.position.copy(F2);
  // The native shell vertices are generated in model space each pose. Apply
  // the very same two limb deltas to the shell. Nearest knee blend avoids
  // trouser discontinuities and keeps the original painted material/maps.
  const shell=model.children.find(o=>o.isMesh&&o.userData?.jointShell&&o.name.includes('/'+side+' articulated trousers'));
  if(shell?.geometry?.attributes?.position){
   const ps=shell.geometry.attributes.position,v=new T.Vector3(),u=new T.Vector3(),l=new T.Vector3(),r=new T.Vector3(),avg=u0.clone().add(l0);
   if(avg.lengthSq()<1e-6)avg.copy(l0);avg.normalize();
   for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i);let k=clamp((r.subVectors(v,K).dot(avg)+.09)/.18,0,1),w=ease(k);
    u.subVectors(v,H).applyQuaternion(du).add(H);l.subVectors(v,K).applyQuaternion(dl).add(K2);u.lerp(l,w);ps.setXYZ(i,u.x,u.y,u.z);}
   ps.needsUpdate=true;shell.geometry.computeVertexNormals();shell.geometry.computeBoundingSphere();
  }
  model.updateWorldMatrix(true,true);
  return{applied:true,correction:shift.length(),reachLimited:Math.abs(reach-d)*model.getWorldScale(new T.Vector3()).y,upperLength: L1,lowerLength:L2,actualWorld:foot.getWorldPosition(new T.Vector3()).toArray()};
 }
 // Fatigue changes the pressing actor's shoulder/chest pose while the
 // hand group stays at the exact native contact. The arm is solved around
 // its fixed palm, not just animated by raising/lowering a wrist icon.
 function pressurePosture(T,rig,q,p){
  const model=rig.footL.parent,chest=rig.head.parent;if(!chest||!p.target)return false;
  const fatigue=(q.t-720)/45,pulse=(t,c,w)=>Math.max(0,1-Math.abs(t-c)/w),strain=.035*Math.sin(q.t*2.2)+.06*pulse(q.t,728,2.7)+.045*pulse(q.t,739,2.1)+.065*pulse(q.t,751,3.2);
  const rot=new T.Quaternion().setFromEuler(new T.Euler(-.12*fatigue*fatigue+strain,.014*Math.sin(q.t*3.5),.044*fatigue+.012*Math.sin(q.t*4),'YXZ'));
  const shift=new T.Vector3(-.016*fatigue,.009*Math.sin(q.t*2.3),-.014*fatigue),C=chest.position.clone(),N=C.clone().add(shift),plans=[];
  for(const side of ['L','R']){
   const U=model.getObjectByName('upper arm.'+side),L=model.getObjectByName('forearm.'+side),F=model.getObjectByName('hand.'+side);if(!U||!L||!F)return false;
   const h=U.position.clone(),k=L.position.clone(),f=F.position.clone(),h2=h.clone().sub(C).applyQuaternion(rot).add(N),len1=h.distanceTo(k),len2=k.distanceTo(f),axis=f.clone().sub(h2),dist=axis.length();
   if(dist>=len1+len2-.0002||dist<=Math.abs(len1-len2)+.0002)return false;
   axis.normalize();let pole=k.clone().sub(h);pole.addScaledVector(axis,-pole.dot(axis));if(pole.lengthSq()<1e-7)return false;pole.normalize();
   const a=(len1*len1-len2*len2+dist*dist)/(2*dist),k2=h2.clone().addScaledVector(axis,a).addScaledVector(pole,Math.sqrt(Math.max(0,len1*len1-a*a)));
   const u0=k.clone().sub(h).normalize(),l0=f.clone().sub(k).normalize(),du=new T.Quaternion().setFromUnitVectors(u0,k2.clone().sub(h2).normalize()),dl=new T.Quaternion().setFromUnitVectors(l0,f.clone().sub(k2).normalize());
   plans.push({side,U,L,h,k,h2,k2,du,dl,u0,l0});
  }
  chest.position.copy(N);chest.quaternion.premultiply(rot);
  for(const r of plans){const {side,U,L,h,k,h2,k2,du,dl,u0,l0}=r;U.position.copy(h2);U.quaternion.premultiply(du);L.position.copy(k2);L.quaternion.premultiply(dl);
   const shell=model.children.find(o=>o.isMesh&&o.userData?.jointShell&&o.name.includes('/'+side+' articulated sleeve'));
   if(shell?.geometry?.attributes?.position){const ps=shell.geometry.attributes.position,v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),avg=u0.clone().add(l0);if(avg.lengthSq()<1e-7)avg.copy(l0);avg.normalize();
    for(let i=0;i<ps.count;i++){v.fromBufferAttribute(ps,i);const w=ease(clamp((d.subVectors(v,k).dot(avg)+.065)/.13,0,1));a.subVectors(v,h).applyQuaternion(du).add(h2);b.subVectors(v,k).applyQuaternion(dl).add(k2);a.lerp(b,w);ps.setXYZ(i,a.x,a.y,a.z);}ps.needsUpdate=true;shell.geometry.computeVertexNormals();shell.geometry.computeBoundingSphere();}
  }
  model.updateWorldMatrix(true,true);return true;
 }
 function palmCorrect(T,cast,actor,pose,target,side){
  let command=target.clone();for(let i=0;i<2;i++){const h=cast.handWorld(actor,side);if(!h)break;let err=target.clone().sub(h);if(err.length()<=.0012||err.length()>.006)break;command.add(err);let off=command.clone().sub(target);if(off.length()>.004)command.copy(target).add(off.setLength(.004));cast.update(actor,{...pose,hand:side,handTargetWorld:command,force:true});}
 }
 function rampPenetration(T,D,q,id,rig,side){
  if(q.live||q.t<88||q.t>=403)return 0;
  const f=side==='L'?rig.footL:rig.footR,model=f.parent,calf=model.getObjectByName('calf.'+side),m=[...shoeMeshes(f)];
  if(calf)for(const o of calf.children)if(o.isMesh&&visible(o)&&o.geometry?.attributes?.position)m.push(o);
  let max=0,v=new T.Vector3();
  for(const o of m){o.updateWorldMatrix(true,false);const p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);if(v.x<-3.865||v.x>-3.785||Math.abs(v.z-.35)>.038)continue;
   const support=D.actorHeight(id,q.t,[v.x,v.z]);if(support>D.floorHeight([v.x,v.z])+.0003)max=Math.max(max,support-v.y);
  }}
  return max;
 }
 function finish(T,D,q,id,cast,actor,pose){
  if(!enabled){stats.set(actor,{scope:'native-reference'});return;}
  if(q.live&&!pose._realism?.live||pose._realism?.fixed){stats.set(actor,{scope:q.live?'native-live':'calibrated-boundary'});return;}
  const p=q.players[id],rig=cast.native(actor),g=pose._realism,result={stance:g?.g?.stance||null,phase:g?.g?.phase??null,feet:{},towFallback:false,bridge:!!pose._bridge};
  if(g&&p.transport&&p.target){
   const target=new T.Vector3(...p.target),h=cast.handWorld(actor,p.hand||'R');
   // Preserve real hand contact first. If this route corner cannot pull
   // with the preferred foot direction, recover the known target-facing
   // pose and avoid forcing an unreachable stance ankle.
   if(!h||h.distanceTo(target)>.00195){const fallback={...pose,yaw:g.baseYaw};cast.update(actor,fallback);palmCorrect(T,cast,actor,fallback,target,p.hand||'R');result.towFallback=true;}
  }
  if(pose._bridge&&!p.target&&!p.moving){
   const b=pose._bridge,side=b.hand||'R',h=cast.handWorld(actor,side);
   if(h&&b.weight>0){const target=h.clone().lerp(new T.Vector3(...b.target),b.weight);cast.update(actor,{...pose,hand:side,handTargetWorld:target,force:true});}
  }
  const model=rig.footL.parent,scale=model.getWorldScale(new T.Vector3()).x;
  for(const side of ['L','R']){
   const foot=side==='L'?rig.footL:rig.footR;let ankle=foot.getWorldPosition(new T.Vector3()),want=ankle.clone(),lo=soleY(foot),floor=q.live?p.y:D.actorHeight(id,q.t,[ankle.x,ankle.z]),plant=false;
   const barefoot=(id==='cheng'&&side==='R'&&q.shoe?.chengR==='loan')||(id==='ji'&&side==='L'&&q.shoe?.jiL==='loan');
   const specialLift=barefoot&&((id==='cheng'&&q.t>=1290&&q.t<1410&&!(globalThis.EP01DirectorEvidence&&q.t>=1311))||(id==='ji'&&q.t>=1311&&q.t<1410));
   if(g&&p.moving&&side===g.g.stance&&!result.towFallback){
    const bodyYaw=Number.isFinite(p.walkYaw)?p.walkYaw:g.walkYaw,lateral=foot.position.x*scale*(g.reverse?-1:1);
    if(g.live){const ahead=(.5-g.g.u)*g.g.half;want.x=p.p[0]+Math.sin(bodyYaw)*ahead+Math.cos(bodyYaw)*lateral;want.z=p.p[1]+Math.cos(bodyYaw)*ahead-Math.sin(bodyYaw)*lateral;floor=p.y;}
    else {const a=D.atTravel(id,Math.min(g.limit,g.origin+(g.g.step+.5)*g.g.half));want.x=a.p[0]+Math.cos(bodyYaw)*lateral;want.z=a.p[1]-Math.sin(bodyYaw)*lateral;floor=D.actorHeight(id,q.t,[want.x,want.z]);}
    plant=true;
   }else if(!p.moving&&!specialLift){
    // Standing/weight-bearing foot stays on its true support surface. A
    // raised kneeling toe or prone foot is not forced flat to the floor.
    plant=!['prone','sit','kneel','kneelPress','floorPress'].includes(pose.kind)||lo<floor+.0014;
   }
   if(specialLift){const amp=id==='ji'?.004:.0026*(globalThis.EP01DirectorEvidence?1-ease((q.t-1307)/4):1),pulse=id==='ji'?.0010*(.5+.5*Math.sin((q.t-1311)*Math.PI*3)):0;want.y=ankle.y+amp+pulse;plant=false;}
   else if(Number.isFinite(lo)){
    if(plant)want.y+=clamp(floor-lo,-.0025,.0025);
    else if(lo<floor-.00020)want.y+=clamp(floor-lo,0,.002);
   }
   let solve=null;if(plant||specialLift||want.y!==ankle.y)solve=adjustLeg(T,rig,side,want,specialLift?.005:.0036);
   const rampBefore=rampPenetration(T,D,q,id,rig,side);let rampAfter=rampBefore;
   if(rampBefore>.00018){for(let j=0;j<3&&rampAfter>.0002;j++){const up=foot.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,Math.min(.0034,rampAfter+.0001),0));adjustLeg(T,rig,side,up,.0036);rampAfter=rampPenetration(T,D,q,id,rig,side);}}
   result.feet[side]={plant,floor,sole:soleY(foot),preSole:lo,ankle:foot.getWorldPosition(new T.Vector3()).toArray(),wanted:want.toArray(),solve,rampBefore,rampAfter};
  }
  if(!q.live&&id==='chen'&&q.t>=720&&q.t<=765&&p.target){result.pressureFatigue=pressurePosture(T,rig,q,p);}
  // The neck, not only the root, looks toward its actual subject. Limit
  // anatomical rotation; no target/hand or rule state is altered.
  const head=rig.head;
  if(head&&p.focus&&p.kind!=='prone'&&p.kind!=='floorPress'){
   const focus=head.parent.worldToLocal(new T.Vector3(...p.focus)),d=focus.sub(head.position),yaw=clamp(Math.atan2(d.x,d.z),-.48,.48),pitch=clamp(-Math.atan2(d.y,Math.hypot(d.x,d.z)),-.34,.42),w=p.moving?.32:.58;
   head.rotation.y+=delta(yaw,head.rotation.y)*w;head.rotation.x+=delta(pitch,head.rotation.x)*w;
   head.updateWorldMatrix(true,true);
  }
  actor.updateWorldMatrix(true,true);stats.set(actor,result);
 }
 function inspect(actor){return stats.get(actor)||null;}
 return{prepare,finish,inspect,phaseFor,retargetLeg:adjustLeg,setEnabled(value){enabled=!!value;}};
});

};
modules['./third-release-linkage-held.cjs']=function(module,exports,require){
/* HELD physical replacement of the source third latch's disconnected pin
 * and keeper. Existing closed keeper exterior, source pin diameter and
 * pivot center retained. Real translating cam slot, constrained follower,
 * constant-length link rod, side crank and pivot shaft. Isolated only.
 */
'use strict';
function releaseLinkage(T,opts={}){
 const root=new T.Group(),steel=new T.MeshStandardMaterial({color:0x686a69,roughness:.48,metalness:.82}),brass=new T.MeshStandardMaterial({color:0x9c8354,roughness:.56,metalness:.64}),wood=new T.MeshStandardMaterial({color:0x735133,roughness:.87}),iron=new T.MeshStandardMaterial({color:0x353638,roughness:.63,metalness:.55});
 const objects={},mesh=(name,g,m,parent=root)=>{let o=new T.Mesh(g,m);o.name=name;parent.add(o);objects[name]=o;return o;},box=(name,x,y,z,w,h,d,m=wood,parent=root)=>{let o=mesh(name,new T.BoxGeometry(w,h,d),m,parent);o.position.set(x,y,z);return o;},cyl=(name,x,y,z,r,h,m=steel,parent=root,axis='Y')=>{let o=mesh(name,new T.CylinderGeometry(r,r,h,32),m,parent);o.position.set(x,y,z);if(axis==='Z')o.rotation.x=Math.PI/2;return o;};
 const V=(x,y,z)=>new T.Vector3(x,y,z),pivot=V(.003,.002,0),closedCenter=V(.004,0,0),baseAngle=-.35,travelAngle=-.60,rodZ=-.0083,followerZ=-.0064,followerY=.00385,followerX0=-.0085,camSlope=1,camContactGap=.000002,guideContactGap=.000002,rodContactGap=.000002,camOffset=(.00045-.00035-camContactGap)*Math.sqrt(1+camSlope*camSlope),guideOffset=.00043-.00035-guideContactGap,rodEccentric=.00028-.00023-rodContactGap;
 // Preserve source grounded planks. A bolted support extension carries the
 // exterior mechanical cam and rod channel, not a floating hidden actuator.
 function slottedWood(name,x,y,z,w,h,d,lo,hi,zHalf){let xmin=x-w/2,xmax=x+w/2,zmin=z-d/2,zmax=z+d/2,a=Math.max(xmin,lo),b=Math.min(xmax,hi);if(a>xmin){if(opts.hookNotch&&name==='source wood plinth'){let ylo=y-h/2,yhi=y+h/2,cutY=ylo+.0020,half=.00080;box(name+' left roof',(xmin+a)/2,(cutY+yhi)/2,z,a-xmin,yhi-cutY,d);box(name+' left channel north',(xmin+a)/2,(ylo+cutY)/2,(half+zmax)/2,a-xmin,cutY-ylo,zmax-half);box(name+' left channel south',(xmin+a)/2,(ylo+cutY)/2,(zmin-half)/2,a-xmin,cutY-ylo,-half-zmin);}else box(name+' left',(xmin+a)/2,y,z,a-xmin,h,d);}if(b<xmax)box(name+' right',(b+xmax)/2,y,z,xmax-b,h,d);if(b>a){for(let [side,zc,depth]of [['north',(zHalf+zmax)/2,zmax-zHalf],['south',(zmin-zHalf)/2,-zHalf-zmin]]){if(name==='source wood base'){let l=Math.max(a,pivot.x-.00115),r=Math.min(b,pivot.x+.00115);if(l>a)box(name+' '+side+' left',(a+l)/2,y,zc,l-a,h,depth);if(r<b)box(name+' '+side+' right',(r+b)/2,y,zc,b-r,h,depth);if(r>l){let bottom=y-h/2,top=.0009;box(name+' '+side+' shaft groove',(l+r)/2,(bottom+top)/2,zc,r-l,top-bottom,depth);}}else box(name+' '+side,(a+b)/2,y,zc,b-a,h,depth);}}}
 // Source closed keeper swept cut, measured actual outer corners, plus
 // clearance for the real pivot shaft. Side bearing support stays intact.
 slottedWood('source wood plinth',-.003,-.003,0,.019,.006,.008,-.0038,.0081,.00205);
 slottedWood('source wood base',0,0,0,.013,.003,.008,-.0038,.0081,.00205);
 box('source wood support',-.008,.0002,0,.011,.0024,.008);
 box('cam bracket wood extension',-.0105,-.002,-.0066,.012,.004,.0092);box('cam track bed',-.0108,.00169,-.0051,.0076,.00058,.0100,steel);
 // Source brass housing outer extents, open slot/channel rather than a
 // solid intersecting pin. Top is deliberately open for inspection.
 box('housing left rail',-.0154,.004,0,.0012,.003,.006,brass);box('housing right rail',-.0087,.004,.0013,.0014,.003,.0034,brass);box('housing rear',-.012,.004,.00265,.0056,.003,.0007,brass);
 for(const [x,z] of [[-.015,-.0079],[-.0070,-.0079],[-.015,-.001],[-.0070,-.001]])cyl('track bolt '+x+','+z,x,.00205,z,.00038,.00025,steel);
 // The source keeper is the same exterior rectangle and closed orientation,
 // but now has a physically bored pivot hole at the measured shaft center.
 let sweptBottom=-.0057;if(opts.trimGround){for(let i=0;i<=1000;i++){let a=travelAngle*i/1000,off=closedCenter.clone().sub(pivot).applyAxisAngle(V(0,0,1),a);sweptBottom=Math.max(sweptBottom,(-.006+.000020-pivot.y-off.y-Math.sin(baseAngle+a)*.002)/Math.cos(baseAngle+a));}}const shape=new T.Shape(),bottom=sweptBottom;shape.moveTo(-.002,bottom);const lip=opts.notchLipTip??.002;shape.lineTo(lip,bottom);if(opts.hookNotch){shape.lineTo(lip,-.00510);const w=opts.notchWall??.00130;shape.quadraticCurveTo(w,-.00510,w,-.00488);shape.lineTo(w,-.00455);if(opts.notchSweptOutlet){shape.quadraticCurveTo(w,-.00430,.002,-.00330);}else shape.quadraticCurveTo(w,-.00430,.002,-.00430);}shape.lineTo(.002,.0057);shape.lineTo(-.002,.0057);shape.closePath();
 const pc=pivot.clone().sub(closedCenter).applyAxisAngle(V(0,0,1),-baseAngle),hole=new T.Path();hole.absarc(pc.x,pc.y,.00095,0,2*Math.PI,true);shape.holes.push(hole);
 const keeperG=new T.ExtrudeGeometry(shape,{depth:.003,bevelEnabled:false,curveSegments:32});keeperG.translate(0,0,-.0015);keeperG.rotateZ(baseAngle);keeperG.translate(closedCenter.x-pivot.x,closedCenter.y-pivot.y,0);
 const rotating=new T.Group();rotating.position.copy(pivot);root.add(rotating);mesh('bored source keeper',keeperG,iron,rotating);
 // Extended actual shaft carries exterior crank; both sides have grounded
 // bearing brackets outside source keeper body.
 cyl('keeper welded drive hub',0,0,-.00165,.00115,.00030,steel,rotating,'Z');cyl('crank keyed drive hub',0,0,rodZ,.0011,.00045,steel,rotating,'Z');
 const shaft=cyl('real keeper shaft',0,0,-.00315,.0009,.0106,steel,rotating,'Z');
 function bearing(name,z){let s=new T.Shape();s.moveTo(-.0016,-.002);s.lineTo(.0016,-.002);s.lineTo(.0016,.0015);s.lineTo(-.0016,.0015);s.closePath();let h=new T.Path();h.absarc(0,0,.00096,0,2*Math.PI,true);s.holes.push(h);let g=new T.ExtrudeGeometry(s,{depth:.0005,bevelEnabled:false,curveSegments:32});g.translate(0,0,-.00025);let a=mesh(name,g,iron);a.position.set(pivot.x,pivot.y,z);return a;}
 bearing('rear shaft bearing',.00225);bearing('front crank bearing',-.0068);box('front bearing grounded bracket',.003,-.0015,-.0068,.0032,.002,.0006,iron);box('front bearing base',.003,-.003,-.0053,.004,.006,.0038,wood);box('rear bearing grounded bracket',.003,-.0015,.00235,.0032,.002,.0006,iron);
 const arm0=V(.001,-.003,rodZ),J0=pivot.clone().add(arm0),F0=V(followerX0,followerY,rodZ),rodLength=J0.distanceTo(F0);
 function capsulePlate(name,a,b,width,depth,holeRadius,parent=root,material=steel,endRadius=holeRadius){
  let len=a.distanceTo(b),s=new T.Shape(),r=width*.5;s.moveTo(0,-r);s.lineTo(len,-r);s.absarc(len,0,r,-Math.PI/2,Math.PI/2,false);s.lineTo(0,r);s.absarc(0,0,r,Math.PI/2,Math.PI*1.5,false);s.closePath();
  for(let x of [0,len]){let h=new T.Path();h.absarc(x,0,x===0?holeRadius:endRadius,0,2*Math.PI,true);s.holes.push(h);}let g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:16});g.translate(0,0,-depth*.5);let o=mesh(name,g,material,parent);o.position.copy(a);o.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);return o;
 }
 // Crank is rigid on the measured pivot shaft outside the wooden base.
 capsulePlate('real keeper crank',V(0,0,rodZ),arm0,.0023,.00055,.00094,rotating,iron,.00028);
 // Small secondary joint in crank end, rod eye rotates around its shaft.
 cyl('keeper rod joint',arm0.x,arm0.y,rodZ-.00015,.00023,.0018,steel,rotating,'Z');
 const dir0=J0.clone().sub(F0).normalize(),rodA=F0.clone().addScaledVector(dir0,rodEccentric),rodB=J0.clone().addScaledVector(dir0,-rodEccentric),rod=capsulePlate('constant length link rod',rodA,rodB,.00085,.00035,.00028,root,steel);rod.position.z=rodZ-.00055;
 // Translating cam plate in XZ plane. Diagonal capsule slot constrains
 // actual vertical follower pin; carriage translation drives x motion.
 const cam=new T.Group();root.add(cam);
 const plate=new T.Shape();plate.moveTo(-.0145,-.00935);plate.lineTo(-.0076,-.00935);plate.lineTo(-.0076,-.0028);plate.lineTo(-.0145,-.0028);plate.closePath();
 const slotA=new T.Vector2(followerX0-camOffset+camSlope*(-.00875-followerZ),-.00875),slotB=new T.Vector2(followerX0-camOffset+camSlope*(-.00565-followerZ),-.00565),v=slotB.clone().sub(slotA).normalize(),n=new T.Vector2(-v.y,v.x),sr=.00045,slot=new T.Path(),angle=Math.atan2(v.y,v.x);
 slot.moveTo(slotA.x+n.x*sr,slotA.y+n.y*sr);slot.lineTo(slotB.x+n.x*sr,slotB.y+n.y*sr);slot.absarc(slotB.x,slotB.y,sr,angle+Math.PI/2,angle-Math.PI/2,true);slot.lineTo(slotA.x-n.x*sr,slotA.y-n.y*sr);slot.absarc(slotA.x,slotA.y,sr,angle-Math.PI/2,angle+Math.PI/2,true);slot.closePath();plate.holes.push(slot);
 let camG=new T.ExtrudeGeometry(plate,{depth:.0005,bevelEnabled:false,curveSegments:16});camG.rotateX(Math.PI/2); // local plate XY->XZ; depth points -Y
 camG.translate(0,.0025,0);mesh('sliding brass cam with real diagonal slot',camG,brass,cam);
 const pin=cyl('ThirdLaceReleasePin',-.012,.004,-.0045,.0012,.003,steel,cam);
 // Follower carriage slides in an actual fixed X guide, and carries a
 // perpendicular rod hinge. Slots and pin radii are not cosmetic markers.
 const follower=new T.Group();root.add(follower);
 cyl('cam follower through slot',0,.00287,followerZ,.00035,.00172,steel,follower);
 box('follower exterior crosshead',0,followerY,(followerZ+rodZ)/2,.00055,.00045,Math.abs(rodZ-followerZ)+.00035,steel,follower);
 cyl('follower rod joint',0,followerY,rodZ-.00055,.00023,.001,steel,follower,'Z');
 const fixedGuide=new T.Shape();fixedGuide.moveTo(-.0114,followerZ-.00065);fixedGuide.lineTo(-.0075,followerZ-.00065);fixedGuide.lineTo(-.0075,followerZ+.00065);fixedGuide.lineTo(-.0114,followerZ+.00065);fixedGuide.closePath();const fixedSlot=new T.Path(),xa=-.01075,xb=-.00815,rr=.00043,gz=followerZ-guideOffset;fixedSlot.moveTo(xa,gz+rr);fixedSlot.lineTo(xb,gz+rr);fixedSlot.absarc(xb,gz,rr,Math.PI/2,-Math.PI/2,true);fixedSlot.lineTo(xa,gz-rr);fixedSlot.absarc(xa,gz,rr,-Math.PI/2,Math.PI/2,true);fixedSlot.closePath();fixedGuide.holes.push(fixedSlot);
 let fixedG=new T.ExtrudeGeometry(fixedGuide,{depth:.00035,bevelEnabled:false,curveSegments:16});fixedG.rotateX(Math.PI/2);fixedG.translate(0,.00355,0);mesh('fixed horizontal follower guide',fixedG,steel);
 for(let [name,x0,x1]of [['left',-.0154,-.0114],['right',-.0075,-.0069]]){box('fixed guide cantilever '+name,(x0+x1)/2,.00338,followerZ-.00055,Math.abs(x1-x0),.00035,.00035,steel);let x=name==='left'?x0:x1;box('fixed guide support '+name,x,.00265,followerZ-.00055,.00030,.0015,.0005,steel);}
 function setOpen(u){u=Math.max(0,Math.min(1,u));let angle=travelAngle*u,J=arm0.clone().applyAxisAngle(V(0,0,1),angle).add(pivot),dy=J.y-followerY,dx=Math.sqrt(Math.max(0,rodLength*rodLength-dy*dy)),fx=J.x-dx,s=(followerX0-fx)/camSlope;
  rotating.rotation.z=angle;cam.position.z=s;follower.position.x=fx;const rd=J.clone().sub(V(fx,followerY,rodZ)).normalize();rod.position.set(fx+rd.x*rodEccentric,followerY+rd.y*rodEccentric,rodZ-.00055);rod.rotation.z=Math.atan2(rd.y,rd.x);root.updateMatrixWorld(true,true);return{u,angle,sliderTravel:s,followerX:fx,rodLength:Math.hypot(J.x-fx,J.y-followerY),measuredLength:rodLength,physicalRodHoleCenterLength:rodLength-2*rodEccentric,camOffset,guideOffset,rodEccentric,pin:pin.getWorldPosition(new T.Vector3()).toArray(),keeperPivot:pivot.toArray(),keeperJoint:J.toArray()};}
 setOpen(0);return{root,objects,setOpen,pivot,rodLength,closedCenter,baseAngle,travelAngle,pin,rotating,follower,cam,rod,bottom,hookNotch:!!opts.hookNotch};
}
module.exports={releaseLinkage};

};
modules['./third-chen-snag-kinematics-held.cjs']=function(module,exports,require){
/* HELD isolated native Chen one-step and conserved trailing lace geometry.
 * No source controller mutation, score, timer or capture grant. Caller must
 * validate actual current source actor station, actual route and all contacts.
 * Requires exact selected actual source keeper topology and source-scale rig.
 */
'use strict';
const {chenLacing}=require('./chen-source-lacing-guides-held.cjs'),{tube,length,resampleLinear}=require('./cheng-lace-route-smooth.cjs'),Real=require('./actor-realism-exact-held.js');
function create(T,D,cast,chen,link,root,currentSourcePose){
 const nativeCharges=Number.isInteger(currentSourcePose?.charges)?currentSourcePose.charges:2;if(nativeCharges<0||nativeCharges>2)throw Error('invalid native wrist charge state');
 const A=D.anchors,rig=cast.native(chen),radius=.00004943181986541379,BUDGET=.03604098353935793,station=[A.hook[0]-.02802,A.hook[1]-.003];
 if(!currentSourcePose||!Array.isArray(currentSourcePose.p)||Math.hypot(currentSourcePose.p[0]-station[0],currentSourcePose.p[1]-station[1])>1e-7||Math.abs(Math.atan2(Math.sin(currentSourcePose.yaw-Math.PI/6),Math.cos(currentSourcePose.yaw-Math.PI/6)))>1e-5)throw Error("actual current NE player station required; no teleport");
 if(!rig||!link?.rotating||!link?.closedCenter||!link?.pivot)throw Error('actual native Chen and selected physical keeper required');
 const shoe=rig.footL.children.find(o=>o.isMesh&&o.name.endsWith(' shoe'));
 if(!shoe||!shoe.name.startsWith('chen/'))throw Error('actual source Chen left shoe required');
 root.updateMatrixWorld(true,true);const here=chen.getWorldPosition(new T.Vector3());if(Math.hypot(here.x-station[0],here.z-station[1])>1e-7)throw Error("actual native actor not at source station");
 if(Math.abs(shoe.getWorldScale(new T.Vector3()).x-.017045454545454544)>1e-10)throw Error('native scale must not be modified to fit');
 const originalShoeGeometry=shoe.geometry,cl=chenLacing(T,shoe.geometry),guideMeshes=[];
 shoe.geometry=cl.boot;for(let [i,g] of [...cl.guides,...cl.guideStitches].entries()){const o=new T.Mesh(g,shoe.material);o.name='Chen actual lace guide '+i;shoe.add(o);guideMeshes.push(o);}
 function endpoint(){return cl.points.at(-1).clone().applyMatrix4(shoe.matrixWorld);}
function keeperPoint(p){let q=p.clone().applyAxisAngle(new T.Vector3(0,0,1),link.baseAngle).add(link.closedCenter).sub(link.pivot);return q.applyMatrix4(link.rotating.matrixWorld);}
function make(eye,u,opts={}){
 let gap=opts.gap??.000002,zFront=opts.zFront??-.00165,y=opts.contactY??-.00470,x=-.0011+radius+gap+(opts.escape||0)*.00115,front=keeperPoint(new T.Vector3(x,y,zFront)),start=keeperPoint(new T.Vector3(x,y,-.00155)),end=keeperPoint(new T.Vector3(x,y,.00155)),exit=keeperPoint(new T.Vector3(x,y,.00160));
 let shoeBox=new T.Box3().setFromObject(shoe,true),fixed=cl.points.map(p=>p.clone().applyMatrix4(shoe.matrixWorld)),tangent=eye.clone().sub(fixed.at(-2)).normalize(),outerZ=shoeBox.max.z+.00025,q0=eye.clone().addScaledVector(tangent,.0005),q1=new T.Vector3(shoeBox.max.x+.00050,Math.max(eye.y+.00035,shoeBox.max.y+.00020)*(1-(opts.adapt||0))+(eye.y+.00010)*(opts.adapt||0),outerZ*(1-(opts.adapt||0))+(eye.z+.0002)*(opts.adapt||0)),q2=new T.Vector3(A.hook[0]+(opts.q2??-.0045),.0011,A.hook[1]+(opts.q2z??0)),q3=new T.Vector3(front.x+(opts.q3??-.0012),.00112,front.z-.00020);
const controls=[eye,q0,q1,new T.Vector3(A.hook[0]-.0133,.00105,A.hook[1]-.0001),q2,...(opts.mid?[new T.Vector3(A.hook[0]-.0018,.00112,A.hook[1]-.00177).lerp(q2.clone().lerp(q3,.5),1-opts.mid)]:[]),q3],g=(opts.ground||0),groundControls=[eye,q0,q1,new T.Vector3(A.hook[0]-.020,radius+.000002,A.hook[1]-.0001),new T.Vector3(A.hook[0]-.015,radius+.000002,A.hook[1]-.0001),new T.Vector3(A.hook[0]-.0133,.00020,A.hook[1]-.0001),q2,...controls.slice(5)],normalPoints=new T.CatmullRomCurve3(controls,false,'centripetal').getSpacedPoints(180),groundPoints=new T.CatmullRomCurve3(groundControls,false,'centripetal').getSpacedPoints(180),points=normalPoints.map((p,i)=>{let a=p.clone().lerp(groundPoints[i],g);a.y=Math.max(radius+.000002,a.y);return a;}),Z=new T.Vector3(0,0,1),incoming=q3.clone().sub(q2).normalize();
 const cubic=(a,b,c,d,n=40)=>Array.from({length:n+1},(_,i)=>{let t=i/n,u=1-t;return a.clone().multiplyScalar(u*u*u).addScaledVector(b,3*u*u*t).addScaledVector(c,3*u*t*t).addScaledVector(d,t*t*t);});
 let c0=q3.clone().addScaledVector(incoming,.0008);c0.z=Math.max(c0.z,A.hook[1]-.00195);points.push(...cubic(q3,c0,front.clone().addScaledVector(Z,-.00030),front).slice(1));
 points.push(...resampleLinear(T,[front,start,end,exit],.00008).slice(1));
 // Exact straight seated contact through notch; free end makes a real
 // circular bend outside keeper thickness before trailing away.
 const tailDir=new T.Vector3(1,0,0),ang=Z.angleTo(tailDir),axis=tailDir.clone().addScaledVector(Z,-tailDir.dot(Z)).normalize(),bendR=.00025,bend=[];
 for(let i=1;i<=24;i++){let a=ang*i/24;bend.push(exit.clone().addScaledVector(Z,bendR*Math.sin(a)).addScaledVector(axis,bendR*(1-Math.cos(a))));}points.push(...bend);let used=length(points);if(used>=BUDGET)return{ok:false,used};
 const available=BUDGET-used,tailStart=bend.at(-1).clone(),tailPts=[tailStart.clone()],floor=radius+.000002,down=new T.Vector3(0,-1,0),R=.00025;
 function left(){return Math.max(0,available-length(tailPts));}
 function straight(dir,l){let span=Math.min(l,left());if(span<1e-11)return;let a=tailPts.at(-1).clone(),n=Math.max(1,Math.ceil(span/.000023));for(let i=1;i<=n;i++)tailPts.push(a.clone().addScaledVector(dir,span*i/n));}
 function arc(first,second,r,angle=Math.PI/2){if(r<1e-10||left()<1e-11)return;let budget=left(),n=Math.max(1,Math.ceil(Math.min(r*angle,budget)/.000019)),full=n*2*r*Math.sin(angle/(2*n)),a=tailPts.at(-1).clone();let sweep=budget<full?2*n*Math.asin(Math.min(1,budget/(2*n*r))):angle;for(let i=1;i<=n;i++){let t=sweep*i/n;tailPts.push(a.clone().addScaledVector(first,r*Math.sin(t)).addScaledVector(second,r*(1-Math.cos(t))));}}
 // Uniform physical centerline sampling on each exact truncated bend avoids
 // a sub-vertex endpoint ring at the actual Float32 geometry scale.
 const drop=Math.max(0,tailStart.y-floor),r=Math.min(R,drop/2);
 arc(tailDir,down,r);
 if(left()>1e-11)straight(down,Math.max(0,drop-2*r));
 if(left()>1e-11)arc(down,tailDir,r);
 if(left()>1e-11)straight(tailDir,left());
 let tail=tailPts.at(-1);points.push(...tailPts.slice(1));let full=[...fixed,...points.slice(1)];return{ok:true,points:full,geometry:tube(T,full,radius,12),length:length(points),freeTailMm:(BUDGET-used)*1000,tailStart:bend.at(-1).toArray(),freeTip:tail.toArray(),fullLength:length(full),front,start,end,exit};
}
function nativePose(center,yaw,drop=0){cast.update(chen,{position:new T.Vector3(center[0],drop,center[1]),yaw,time:60,kind:'idle',amount:1,charges:nativeCharges,out:false,force:true});root.updateMatrixWorld(true,true);}
 function target(center,yaw){nativePose(center,yaw);let f={};for(let side of ['L','R']){let a=rig['foot'+side];f[side]={p:a.getWorldPosition(new T.Vector3()),q:a.getWorldQuaternion(new T.Quaternion())};}return f;}
 const startYaw=Math.PI/6,finishYaw=55*Math.PI/180,start=target(station,startYaw),lTarget=start.L.p.clone().add(new T.Vector3(-.0027,0,-.0035)),lQtarget=start.L.q.clone().premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),finishYaw-startYaw)),endCenter=start.R.p.clone().lerp(lTarget,.5).setY(0);
 const old={p:station,yaw:startYaw,f:start},next={p:[endCenter.x,endCenter.z],yaw:finishYaw,f:{L:{p:lTarget,q:lQtarget},R:start.R}},smooth=u=>u*u*(3-2*u),V=p=>new T.Vector3(p[0],0,p[1]);
 function setLeg(side,world,q){let r=Real.retargetLeg(T,rig,side,world,.011);root.updateMatrixWorld(true,true);let f=rig['foot'+side];f.quaternion.copy(f.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q.clone()));root.updateMatrixWorld(true,true);return{errorMm:f.getWorldPosition(new T.Vector3()).distanceTo(world)*1000,solve:r};}
 function plan(phase,u){
  if(!Number.isInteger(phase)||phase<0||phase>2||!Number.isFinite(u)||u<0||u>1)throw Error('invalid native step phase');
  let k=smooth(u),L=old.f.L.p.clone(),R=old.f.R.p.clone(),lQ=old.f.L.q.clone(),rQ=old.f.R.q.clone(),center=V(old.p),yaw=old.yaw;
  const COMR=old.f.R.p.clone().setY(0),P=V(next.p);
  if(phase===0)center.lerp(COMR,k);
  if(phase===1){center.copy(COMR);yaw=old.yaw+(next.yaw-old.yaw)*k;L.lerp(next.f.L.p,k);L.y+=.00065*Math.sin(Math.PI*u);lQ.slerp(next.f.L.q,k);}
  if(phase===2){center.copy(COMR).lerp(P,k);yaw=next.yaw;L.copy(next.f.L.p);lQ.copy(next.f.L.q);}
  return {phase,u,center:[center.x,center.z],yaw,L,R,lQ,rQ};
 }
 function sample(phase,u,available){
  const p=plan(phase,u);if(typeof available!=='function'||!available(p.center))return{ok:false,reason:'actual-route-blocked',center:p.center};
  let {center,yaw,L,R,lQ,rQ}=p;nativePose(center,yaw,0);let need=0;
  for(let [side,want] of [['L',L],['R',R]]){let f=rig['foot'+side],m=f.parent,h=m.getObjectByName('thigh.'+side).getWorldPosition(new T.Vector3()),k=m.getObjectByName('calf.'+side).getWorldPosition(new T.Vector3()),foot=f.getWorldPosition(new T.Vector3()),reach=h.distanceTo(k)+k.distanceTo(foot)-.00002,horizontal=Math.hypot(h.x-want.x,h.z-want.z);need=Math.max(need,h.y-want.y-Math.sqrt(Math.max(0,reach*reach-horizontal*horizontal)));}
  const drop=-need;nativePose(center,yaw,drop);let l=setLeg('L',L,lQ),r=setLeg('R',R,rQ),eye=endpoint(),ex0=station[0]+.002813824025715839,ez0=station[1]+.00016398382025362146,exd=-.002483790083455,ezd=-.0040599194154098,progress=Math.max(0,Math.min(1,((eye.x-ex0)*exd+(eye.z-ez0)*ezd)/(exd*exd+ezd*ezd))),t=.07+.93*Math.min(1,progress/.82),X=-.0011+.0022*(1-t)*(1-t),Y=-.00510+.00022*t*t,ddx=-.0044*(1-t),dy=.00044*t,nn=Math.hypot(ddx,dy),cx=X+(radius+.000002)*dy/nn,cy=Y-(radius+.000002)*ddx/nn,e=(cx-(-.0011+radius+.000002))/.00115,y=progress>.82?-.00488+.00010*((progress-.82)/.18):cy,m=make(eye,0,{contactY:y,escape:e,q2:-.0039,q2z:-.00045,q3:-.0012,mid:1,adapt:1,ground:1-progress});
  if(!m.ok)return{ok:false,reason:'actual-cord-length',used:m.used,center,yaw};
  return {ok:true,phase,u,center,yaw,drop,eye:eye.toArray(),progress,left:l,right:r,identity:'chen-left-lace',rope:m,sourceRadius:radius,sourceFreeLength:BUDGET};
 }
 function dispose(){for(const o of guideMeshes){shoe.remove(o);o.geometry.dispose?.();}shoe.geometry=originalShoeGeometry;cl.boot.dispose?.();}
 nativePose(station,startYaw,0);
 return {station:station.slice(),startYaw,plan,sample,sourceExitWorld:()=>endpoint().toArray(),dispose,identity:'chen-left-lace'};
}
module.exports={create};

};
modules['./third-chen-snag-runtime-provider-held.cjs']=function(module,exports,require){
/* HELD native renderer-side physical snag diagnostic provider.
 * No source game mutation or score. Must be called after actual native stage
 * render and only when controller requested a current token/frame.
 */
'use strict';
const adapter=require('./third-chen-snag-kinematics-held.cjs');
function create(T,D,cast,chen,link,root){
 const A=D.anchors,rig=cast.native(chen),ray=new T.Ray(),dv=new T.Vector3(),hit=new T.Vector3(),tr=new T.Triangle(),cell=.0006;
 let active=null,ropeMesh=null,serial=0,prepared=null;
 // Explicit diagnostic candidate: per-query duplicate visitation only.
 // No geometry/pose cache, no contact predicate or traversal reduction.
 const pairBinValues=new URLSearchParams(globalThis.location?.search||'').getAll('snagPairBins');
 const stampPairBins=pairBinValues.length===1&&pairBinValues[0]==='stamp';
function tri(g,m=new T.Matrix4(),mesh=null){let p=g.attributes.position,I=g.index,v=[];for(let i=0;i<p.count;i++){let a=new T.Vector3();if(mesh?.getVertexPosition)mesh.getVertexPosition(i,a);else a.fromBufferAttribute(p,i);v.push(a.applyMatrix4(m));}let out=[];for(let i=0;i<(I?.count||p.count);i+=3){let ids=[0,1,2].map(j=>I?.getX(i+j)??i+j),q=ids.map(k=>v[k]);out.push({ids,q,box:new T.Box3().setFromPoints(q),i:i/3});}return{v,out,box:new T.Box3().setFromPoints(v)}}
function cross(a,b){for(let i=0;i<3;i++){let x=a[i],z=a[(i+1)%3],l=dv.subVectors(z,x).length();if(l<1e-12)continue;ray.origin.copy(x);ray.direction.copy(dv).multiplyScalar(1/l);let p=ray.intersectTriangle(...b,false,hit);if(p&&p.distanceTo(x)>1e-8&&p.distanceTo(x)<l-1e-8)return true}return false}
function keys(b){let k=[];for(let x=Math.floor(b.min.x/cell);x<=Math.floor(b.max.x/cell);x++)for(let y=Math.floor(b.min.y/cell);y<=Math.floor(b.max.y/cell);y++)for(let z=Math.floor(b.min.z/cell);z<=Math.floor(b.max.z/cell);z++)k.push(x+','+y+','+z);return k;}
function bin(A){let bins=new Map();for(let a of A.out)for(let k of keys(a.box)){let z=bins.get(k);if(!z)bins.set(k,z=[]);z.push(a);}return{...A,bins}}
function pairs(A,B,self=false){
 if(!A.box.intersectsBox(B.box))return 0;let n=0;
 // tri() produces one ordered record per triangle with contiguous i.
 // A local stamp preserves the exact original Set insertion order:
 // first appearance in the same XYZ bin traversal and B-bin order.
 // Every first-seen pair still uses original exclusions/bounds/cross.
 if(stampPairBins&&A.out.length<0xffffffff&&B.out.length<0xffffffff){
  const seen=new Uint32Array(B.out.length);let epoch=0;
  for(const a of A.out){epoch++;
   for(const k of keys(a.box))for(const b of B.bins.get(k)||[]){
    if(seen[b.i]===epoch)continue;seen[b.i]=epoch;
    if(self&&(a.i>=b.i||a.ids.some(k=>b.ids.includes(k))))continue;
    if(a.box.intersectsBox(b.box)&&(cross(a.q,b.q)||cross(b.q,a.q)))n++;
   }
  }
  return n;
 }
 for(let a of A.out){let list=new Set();for(let k of keys(a.box))for(let b of B.bins.get(k)||[])list.add(b);for(let b of list){if(self&&(a.i>=b.i||a.ids.some(k=>b.ids.includes(k))))continue;if(a.box.intersectsBox(b.box)&&(cross(a.q,b.q)||cross(b.q,a.q)))n++;}}return n;
}
let fixtureCache=null;function inspect(m){let R=bin(tri(m.geometry,m.matrixWorld)),hits={},near=Infinity,section=0,contact=null;fixtureCache??=Object.values(link.objects).map(o=>({o,b:bin(tri(o.geometry,o.matrixWorld))}));for(let {o,b} of fixtureCache){let n=pairs(R,b);if(n)hits[o.name]=n;if(o.name==='bored source keeper'){let closeV=R.v.filter(p=>b.box.distanceToPoint(p)<.00015);for(let a of b.out){tr.set(...a.q);for(let p of closeV){if(a.box.distanceToPoint(p)>.00015)continue;let cp=tr.closestPointToPoint(p,new T.Vector3()),d=cp.distanceTo(p);if(d<near){near=d;let n=p.clone().sub(cp).normalize(),loc=link.rotating.worldToLocal(cp.clone()).sub(link.closedCenter.clone().sub(link.pivot)).applyAxisAngle(new T.Vector3(0,0,1),-link.baseAngle);contact={normal:n.toArray(),point:cp.toArray(),keeperLocal:loc.toArray()};}if(d<.000025)section++;}}}}
 let actor={};chen.traverse(o=>{if(!o.isMesh||!o.visible||!o.geometry?.attributes.position)return;let b=tri(o.geometry,o.matrixWorld,o),n=R.box.intersectsBox(b.box)?pairs(R,bin(b)):0;if(n)actor[o.name]=n;});return{fixture:hits,actor,keeperGapMm:near*1000,keeperNear:section,actualContact:contact,groundSupportVertexCount:R.v.filter(p=>p.y>=0&&p.y<=.000006).length,groundPenetrationVertexCount:R.v.filter(p=>p.y<0).length,self:pairs(R,R,true),minRopeY:Math.min(...R.v.map(p=>p.y))};
}
function support(){
 let pts=[],feet={};for(let side of ['L','R']){let f=rig['foot'+side],o=f.children.find(o=>o.isMesh&&o.name.endsWith(' shoe'));o.updateMatrixWorld(true);let p=o.geometry.attributes.position,min=Infinity;for(let i=0;i<p.count;i++){let v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);min=Math.min(min,v.y);if(Math.abs(p.getY(i)+.076)<1e-6&&v.y<.0000002)pts.push([v.x,v.z]);}feet[side]={soleY:min,scale:o.getWorldScale(new T.Vector3()).x};}
 pts=Array.from(new Map(pts.map(q=>[q.join(','),q])).values()).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),lo=[],hi=[];for(let p of pts){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),p)<=0)lo.pop();lo.push(p);}for(let p of pts.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),p)<=0)hi.pop();hi.push(p);}let hull=[...lo.slice(0,-1),...hi.slice(0,-1)],groups=[],model=rig.footL.parent,W=o=>o?.getWorldPosition(new T.Vector3()),mid=(a,b)=>a.clone().add(b).multiplyScalar(.5),add=(n,m,p)=>{if(p)groups.push({n,m,p})};
 add('head',.08,W(rig.head));let torso=chen.getObjectByName('chen/jacket');add('torso',.48,torso?new T.Box3().setFromObject(torso,true).getCenter(new T.Vector3()):W(model).add(new T.Vector3(0,.015,0)));for(let s of ['L','R']){let H=model.getObjectByName('thigh.'+s),K=model.getObjectByName('calf.'+s),F=model.getObjectByName('foot.'+s),A=model.getObjectByName('upper arm.'+s),B=model.getObjectByName('forearm.'+s),C=model.getObjectByName('hand.'+s);if(H&&K)add('leg',.105,mid(W(H),W(K)));if(K&&F)add('leg',.048,mid(W(K),W(F)));if(F)add('leg',.015,W(F));if(A&&B)add('arm',.027,mid(W(A),W(B)));if(B&&C)add('arm',.017,mid(W(B),W(C)));if(C)add('arm',.008,W(C));}
 function margin(v){let m=hull.length<3?-Infinity:Infinity;for(let i=0;i<hull.length;i++){let a=hull[i],b=hull[(i+1)%hull.length],dx=b[0]-a[0],dz=b[1]-a[1];m=Math.min(m,(dx*(v.z-a[1])-dz*(v.x-a[0]))/Math.hypot(dx,dz));}return m*1000;}
 let min=Infinity,nominal=null;for(let t of [.9,1,1.1])for(let l of [.9,1,1.1])for(let a of [.9,1,1.1]){let c=new T.Vector3(),M=0;for(let g of groups){let w=g.m*(g.n==='leg'?l:g.n==='arm'?a:t);M+=w;c.addScaledVector(g.p,w);}c.multiplyScalar(1/M);min=Math.min(min,margin(c));if(t===1&&l===1&&a===1)nominal={COM:c.toArray(),marginMm:margin(c)};}
 return{feet,actualBodyMinY:new T.Box3().setFromObject(chen,true).min.y,estimated:nominal,sensitivityMinMm:min};
}
function pocket(m){let A=tri(m.geometry,m.matrixWorld),cut=[],local=p=>link.rotating.worldToLocal(p.clone()).sub(link.closedCenter.clone().sub(link.pivot)).applyAxisAngle(new T.Vector3(0,0,1),-link.baseAngle);for(let a of A.out)for(let i=0;i<3;i++){let p=local(a.q[i]),q=local(a.q[(i+1)%3]);if(p.z*q.z<=0&&Math.abs(p.z-q.z)>1e-11){let h=p.clone().lerp(q,p.z/(p.z-q.z));if(h.x>=-.0011&&h.x<=.002&&h.y>=-.00488&&h.y<=-.00455)cut.push(h.toArray());}}return cut.length;}
function bodyAudit(){
 const body=[];chen.traverse(o=>{if(o.isMesh&&o.visible&&o.geometry?.attributes.position)body.push({o,b:tri(o.geometry,o.matrixWorld,o)});});
 const fixture=Object.values(link.objects).map(o=>({o,b:tri(o.geometry,o.matrixWorld)}));
 let hard=0;
 for(let a of body)for(let f of fixture)if(a.b.box.intersectsBox(f.b.box))hard+=pairs(bin(a.b),bin(f.b));
 const left=body.filter(a=>/\/L (upper leg|lower leg|shoe|articulated trousers)$/.test(a.o.name)),right=body.filter(a=>/\/R (upper leg|lower leg|shoe|articulated trousers)$/.test(a.o.name));
 for(let a of left)for(let b of right)if(a.b.box.intersectsBox(b.b.box))hard+=pairs(bin(a.b),bin(b.b));
 const guides=body.filter(a=>a.o.name.startsWith('Chen actual lace guide ')),cuff=body.filter(a=>/lower leg|articulated trousers/.test(a.o.name));
 for(let a of guides)for(let b of cuff)if(a.b.box.intersectsBox(b.b.box))hard+=pairs(bin(a.b),bin(b.b));
 return hard;
 }
 function prepareStation(p,yaw,available,charges=2){
  prepared=null;const goal=[A.hook[0]-.02802,A.hook[1]-.003];
  if(active||!Number.isInteger(charges)||charges<0||charges>2||!Array.isArray(p)||Math.hypot(...p.map((v,i)=>v-goal[i]))>1e-7||Math.abs(yaw-Math.PI/6)>1e-5||typeof available!=='function'||!available(p))return false;
  const here=chen.getWorldPosition(new T.Vector3());if(Math.hypot(here.x-p[0],here.z-p[1])>1e-7)return false;
  cast.update(chen,{position:new T.Vector3(p[0],0,p[1]),yaw,time:60,kind:'idle',amount:1,charges,out:false,force:true});root.updateMatrixWorld(true,true);
  prepared={p:p.slice(),yaw,charges,ankles:['L','R'].map(side=>rig['foot'+side].getWorldPosition(new T.Vector3()).toArray())};return true;
 }
 function clearPrepared(){prepared=null;}
 function begin(id,p,yaw,charges=2){
  if(active||id!=='chen'||!prepared||charges!==prepared.charges||Math.hypot(...p.map((v,i)=>v-prepared.p[i]))>1e-7||Math.abs(yaw-prepared.yaw)>1e-5||['L','R'].some((side,i)=>rig['foot'+side].getWorldPosition(new T.Vector3()).distanceTo(new T.Vector3(...prepared.ankles[i]))>1e-7))return null;
  let k;try{k=adapter.create(T,D,cast,chen,link,root,{p,yaw,charges});}catch(e){return null;}
  active={token:'chen-diagnostic-'+(++serial),kinematics:k,last:null,cancelled:false,material:null};prepared=null;
  return{token:active.token,identity:k.identity,frames:61};
 }
 function frameOf(index){return index<=20?[0,index/20]:index<=40?[1,(index-20)/20]:[2,(index-40)/20];}
 function plan(token,index){
  if(active?.token!==token||active.cancelled||!Number.isInteger(index)||index<0||index>60)return null;
  const p=active.kinematics.plan(...frameOf(index));return{index,center:p.center,yaw:p.yaw};
 }
 function render(token,index,p,yaw,available){
  const requested=plan(token,index);if(!requested||Math.hypot(...p.map((v,i)=>v-requested.center[i]))>1e-7||Math.abs(yaw-requested.yaw)>1e-5)return false;
  const m=active.kinematics.sample(...frameOf(index),available);if(!m.ok)return false;
  if(!ropeMesh){let shoe=rig.footL.children.find(o=>o.isMesh&&o.name.endsWith(' shoe'));ropeMesh=new T.Mesh(m.rope.geometry,shoe.material);ropeMesh.name='Chen actual same left lace diagnostic';root.add(ropeMesh);}else{ropeMesh.geometry.dispose();ropeMesh.geometry=m.rope.geometry;}
  root.updateMatrixWorld(true,true);active.last={token,index,m,geometry:ropeMesh.geometry,proof:null};return true;
 }
 function afterRender(token,index,p,yaw){
  const last=active?.last;
  if(active?.token!==token||active.cancelled||!last||last.index!==index||last.token!==token||last.geometry!==ropeMesh?.geometry||last.proof)return null;
  root.updateMatrixWorld(true,true);
  const here=chen.getWorldPosition(new T.Vector3()),fwd=new T.Vector3(0,0,1).applyQuaternion(chen.getWorldQuaternion(new T.Quaternion())),nativeYaw=Math.atan2(fwd.x,fwd.z),nativePosition=[here.x,here.z];
  if(Math.hypot(nativePosition[0]-p[0],nativePosition[1]-p[1])>1e-7||Math.abs(Math.atan2(Math.sin(nativeYaw-yaw),Math.cos(nativeYaw-yaw)))>1e-5)return null;
  const m={geometry:ropeMesh.geometry,matrixWorld:ropeMesh.matrixWorld},a=inspect(m),cuts=pocket(m),s=support(),hard=Object.values(a.fixture).reduce((x,v)=>x+v,0)+Object.values(a.actor).reduce((x,v)=>x+v,0)+bodyAudit();
  const positions=ropeMesh.geometry.attributes.position,centers=[];for(let i=0;i<positions.count;i+=12){let v=new T.Vector3();for(let k=0;k<12;k++)v.add(new T.Vector3().fromBufferAttribute(positions,i+k));v.multiplyScalar(1/12).applyMatrix4(ropeMesh.matrixWorld);centers.push(v);}let cumulative=[0];for(let i=1;i<centers.length;i++)cumulative.push(cumulative.at(-1)+centers[i].distanceTo(centers[i-1]));const actualMeshLengthMm=cumulative.at(-1)*1000,material=[];let k=1;for(let i=0;i<=500;i++){const d=cumulative.at(-1)*i/500;while(k<cumulative.length-1&&cumulative[k]<d)k++;material.push(centers[k-1].clone().lerp(centers[k],(d-cumulative[k-1])/(cumulative[k]-cumulative[k-1]||1)));}const materialStepMm=active.material?Math.max(...material.map((q,i)=>q.distanceTo(active.material[i])*1000)):0;active.material=material;const sourceExit=active.kinematics.sourceExitWorld();if(Math.hypot(...sourceExit.map((v,i)=>v-last.m.eye[i]))>1e-7)return null;const station=active.kinematics.station,ex0=station[0]+.002813824025715839,ez0=station[1]+.00016398382025362146,exd=-.002483790083455,ezd=-.0040599194154098,actualProgress=Math.max(0,Math.min(1,((sourceExit[0]-ex0)*exd+(sourceExit[2]-ez0)*ezd)/(exd*exd+ezd*ezd)));
  const proof={actualMeshLengthMm,materialStepMm,sourceExit,token,index,identity:'chen-left-lace',frameCurrent:true,nativePosition,nativeYaw,actualHardPairs:hard,selfPairs:a.self,groundPenetration:a.groundPenetrationVertexCount,bodySupport:s.sensitivityMinMm>0&&s.actualBodyMinY>=-1e-7,fullLengthMm:last.m.rope.fullLength*1000,progress:actualProgress,contactGapMm:a.keeperGapMm,pocketSections:cuts,contactNormal:a.actualContact?.normal||null,groundSupportVertices:a.groundSupportVertexCount,contact:a.actualContact,actorPairs:a.actor,fixturePairs:a.fixture,actualMeshUuid:ropeMesh.uuid};
  last.proof=proof;return proof;
 }
 function hold(token,p,yaw,available){const last=active?.last;if(active?.token!==token||!last||Math.hypot(...p.map((v,i)=>v-last.m.center[i]))>1e-7||Math.abs(yaw-last.m.yaw)>1e-5)return false;const m=active.kinematics.sample(...frameOf(last.index),available);if(!m.ok)return false;ropeMesh.geometry.dispose();ropeMesh.geometry=m.rope.geometry;root.updateMatrixWorld(true,true);last.m=m;last.geometry=ropeMesh.geometry;return true;}
 function cancel(token,reason){if(active?.token!==token)return false;active.cancelled=true;active.reason=reason;return true;}
 function dispose(){if(ropeMesh){root.remove(ropeMesh);ropeMesh.geometry.dispose();ropeMesh=null;}active?.kinematics.dispose();active=null;prepared=null;fixtureCache=null;}
 return{enabled:()=>true,prepareStation,clearPrepared,begin,plan,render,hold,afterRender,cancel,dispose,get active(){return active;},get ropeMesh(){return ropeMesh;}};
}
module.exports={create};

};
function req(id){if(cache[id])return cache[id].exports;if(!modules[id])throw Error("missing held module "+id);const m={exports:{}};cache[id]=m;modules[id](m,m.exports,req);return m.exports;}root.EP01PhysicalSnagHeld={createProvider:req("./third-chen-snag-runtime-provider-held.cjs").create,releaseLinkage:req("./third-release-linkage-held.cjs").releaseLinkage};})(globalThis);