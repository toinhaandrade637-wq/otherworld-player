/* R14 optional geometry/pose module. Real current proof, not timeline score.
 * Enable only for explicit QA opt-in. Default EP01 unchanged. */
(function(root){'use strict';
function create(T,D,world,cast,actors,shoes){
 const rec=shoes.jiL,actor=actors.ji,Fit=root.EP01ShoeFit,clip=root.EP01ShoeReturnPoseData,Real=root.EP01ActorRealism;if(!rec||!actor||!Fit||!clip||!Real)return null;
 const rig=cast.native(actor);rec.original.geometry=Fit.openJiBoot(T,rec.original.geometry);rec.prop.geometry=rec.original.geometry;rec.bare.geometry=Fit.bareJiFoot(T);rec.bare.position.set(0,0,0);rec.bare.scale.set(1,1,1);
 const ankle=new T.Mesh(new T.CylinderGeometry(.025,.023,.165,20),rec.bare.material);ankle.name='ji/L ankle';ankle.position.y=.066;rig.footL.add(ankle);ankle.visible=false;
 const lower=actor.getObjectByName('ji/L lower leg');if(!lower)return null;lower.geometry=lower.geometry.clone();const lowerBase=lower.geometry.attributes.position.array.slice();
 const b=rec.original.geometry.boundingBox,eyeLocal=new T.Vector3((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2),ray=new T.Raycaster(),out=new T.Vector3(),delta=new T.Vector3(),line=new T.Ray(),keys=[[.24,0,0],[.24,0,1.57],[.16,0,1.57],[.12,0,1.2],[.10,0,1],[0,0,0]];
 let current=null,frame=0,last=null,cuffDirty=false;
 const V=p=>new T.Vector3(...p),Q=p=>new T.Quaternion(...p),ease=u=>u*u*(3-2*u);
 function triangles(o){let g=o.geometry,p=g.attributes.position,ix=g.index,v=[];for(let i=0;i<p.count;i++)v.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));let ts=[];for(let i=0;i<(ix?.count||p.count);i+=3){let q=[0,1,2].map(j=>v[ix?ix.getX(i+j):i+j]);ts.push({q,b:new T.Box3().setFromPoints(q)});}return ts;}
 function crosses(a,b){for(let i=0;i<3;i++){let v=a[i],w=a[(i+1)%3];delta.subVectors(w,v);let l=delta.length();if(l<1e-10)continue;line.origin.copy(v);line.direction.copy(delta).normalize();let hit=line.intersectTriangle(...b,false,out);if(hit&&out.distanceTo(v)<l-1e-8&&out.distanceTo(v)>1e-8)return true;}return false;}
 function visible(o){for(let a=o;a;a=a.parent)if(!a.visible)return false;return true;}
 function meshGap(o){const box=new T.Box3().setFromObject(o,true),p=box.getCenter(new T.Vector3()),support=floorAt(p.x,p.z);return support==null?null:box.min.y-support;}
 function floorAt(x,z){ray.set(new T.Vector3(x,D.floorHeight([x,z])+.04,z),new T.Vector3(0,-1,0));ray.near=0;ray.far=.08;let objs=['floorSupport','floor12cmBoards','rug','greenMat'].map(n=>world.root.getObjectByName(n)).filter(Boolean);return ray.intersectObjects(objs,true)[0]?.point.y??null;}
 function collision(mesh=rec.prop){let a=triangles(mesh),bb=new T.Box3().setFromObject(mesh,true),footCrossings=0,bodyCrossings=0,byMesh={};
  for(let id of D.ids){const other=actors[id];if(!other)continue;other.traverse(o=>{if(!o.isMesh||!visible(o)||o===rec.original||!o.geometry?.attributes?.position||id==='ji'&&/ji\/L (palm|fingers)|bracelet/.test(o.name))return;if(!new T.Box3().setFromObject(o,true).intersectsBox(bb))return;let B=triangles(o).filter(t=>t.b.intersectsBox(bb)),n=0;for(let u of a)for(let v of B){if(!u.b.intersectsBox(v.b))continue;if(crosses(u.q,v.q)||crosses(v.q,u.q))n++;}if(n)byMesh[id+':'+o.name]=n;if(o===rec.bare||o===ankle)footCrossings+=n;else bodyCrossings+=n;});}
  return{footCrossings,bodyCrossings,byMesh};
 }
 function restoreCuff(){if(!cuffDirty)return;lower.geometry.attributes.position.array.set(lowerBase);lower.geometry.attributes.position.needsUpdate=true;lower.geometry.computeVertexNormals();lower.geometry.computeBoundingSphere();cuffDirty=false;}
 function rollCuff(amount){cuffDirty=true;const inv=rig.footL.matrixWorld.clone().invert();actor.traverse(o=>{if(!o.isMesh||!(/ji\/L (lower leg|articulated trousers)/.test(o.name)))return;let a=o.geometry.attributes.position,mat=inv.clone().multiply(o.matrixWorld),back=mat.clone().invert();for(let i=0;i<a.count;i++){let v=new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(mat),r=Math.hypot(v.x,v.z);if(r>.19||v.y>.18||v.y<-.15)continue;let w=Math.max(0,Math.min(1,(.19-r)/.05));v.y+=Math.max(0,.135-v.y)*w*amount;v.applyMatrix4(back);a.setXYZ(i,v.x,v.y,v.z);}a.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();});}
 function pose(q,plan,t,kind,amount,desired,lift){lower.geometry.attributes.position.array.set(lowerBase);lower.geometry.attributes.position.needsUpdate=true;let opts={position:new T.Vector3(plan.foot[0],q.players.ji.y,plan.foot[1]),yaw:plan.yaw,time:t,kind,amount,charges:q.players.ji.charges,out:q.players.ji.out,force:true,hand:'L',handTargetWorld:desired};
  cast.update(actor,opts);let cmd=desired.clone();for(let n=0;n<2;n++){let err=desired.clone().sub(cast.handWorld(actor,'L'));if(err.length()<=.0012||err.length()>.006)break;cmd.add(err);let d=cmd.clone().sub(desired);if(d.length()>.004)cmd.copy(desired).add(d.setLength(.004));cast.update(actor,{...opts,handTargetWorld:cmd});}
  actor.updateWorldMatrix(true,true);let anklePoint=rig.footL.getWorldPosition(new T.Vector3());let solve=Real.retargetLeg(T,rig,'L',anklePoint.clone().add(new T.Vector3(0,lift,0)),.008);actor.updateWorldMatrix(true,true);return solve;
 }
 function placeEye(p,rot){rec.prop.quaternion.copy(rot);rec.prop.scale.copy(rig.footL.getWorldScale(new T.Vector3()));rec.prop.position.set(0,0,0);rec.prop.updateMatrixWorld(true);rec.prop.position.copy(p).sub(eyeLocal.clone().applyMatrix4(rec.prop.matrixWorld));rec.prop.updateMatrixWorld(true);}
 function shoeMatrix(path){let rel=new T.Matrix4().makeRotationX(path[2]);rel.setPosition(0,path[0],path[1]);return rig.footL.matrixWorld.clone().multiply(rel.invert()).multiply(rec.original.matrix);}
 function setMatrix(m){m.decompose(rec.prop.position,rec.prop.quaternion,rec.prop.scale);rec.prop.updateMatrixWorld(true);}
 function fitPath(u){let p=Math.max(0,Math.min(1,u))*(keys.length-1),i=Math.min(keys.length-2,Math.floor(p)),f=p-i;return keys[i].map((v,j)=>v+(keys[i+1][j]-v)*f);}
 function row(u,plan){let p=Math.max(0,Math.min(1,u))*(clip.keys.length-1),i=Math.min(clip.keys.length-2,Math.floor(p)),f=p-i,a=clip.keys[i],b=clip.keys[i+1],rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),plan.yaw-clip.baseYaw),origin=new T.Vector3(plan.foot[0],0,plan.foot[1]);let desired=V(a.desired).lerp(V(b.desired),f).sub(new T.Vector3(clip.baseFoot[0],0,clip.baseFoot[1])).applyQuaternion(rot).add(origin);
  let q=Q(a.orientation).slerp(Q(b.orientation),f).premultiply(rot);let kind=a.kind===b.kind?a.kind:f<.5?a.kind:b.kind,amount=a.kind===b.kind?a.amount+(b.amount-a.amount)*f:f<.5?a.amount*(1-2*f):b.amount*(2*f-1);
  return{kind,amount,desired,rot:q,lift:a.lift+(b.lift-a.lift)*f};}
 function supportContact(names){
  const X=root.EP01PawContact;if(!X)return null;let gapMin=Infinity,total=0,near=null,n=new T.Vector3(),edge=new T.Vector3(),center=new T.Box3().setFromObject(rec.prop,true).getCenter(new T.Vector3());
  const a=triangles(rec.prop).map(t=>X.projected(...t.q.map(p=>p.toArray()))).filter(Boolean);
  const clip=(poly,f)=>{let result=[];if(!poly.length)return result;let prev=poly.at(-1),x=f(prev);for(let q of poly){let y=f(q);if((x>=0)!==(y>=0)){let u=x/(x-y||1);result.push([prev[0]+(q[0]-prev[0])*u,prev[1]+(q[1]-prev[1])*u]);}if(y>=0)result.push(q);prev=q;x=y;}return result;};
  for(let id of D.ids){let actor=actors[id];if(!actor)continue;actor.traverse(o=>{if(!o.isMesh||!visible(o)||!Object.hasOwn(names,id+':'+o.name))return;for(let raw of triangles(o)){n.subVectors(raw.q[1],raw.q[0]);edge.subVectors(raw.q[2],raw.q[0]);n.cross(edge).normalize();if(Math.abs(n.y)<.30)continue;let b=X.projected(...raw.q.map(p=>p.toArray()));if(!b)continue;for(let p of a){let u=p.bounds,v=b.bounds;if(u[0]>v[1]||u[1]<v[0]||u[2]>v[3]||u[3]<v[2])continue;let poly=X.intersect(p,b);if(X.area(poly)<=1e-13)continue;let gap=v=>p.y(...v)-b.y(...v),min=Math.min(...poly.map(gap));if(min<-.00015)continue;gapMin=Math.min(gapMin,min);let patch=clip(clip(poly,v=>.00015-gap(v)),v=>gap(v)+.00010),area=X.area(patch);if(area<=1e-13)continue;total+=area;for(let v of patch){let d=Math.hypot(center.x-v[0],center.z-v[1]);if(!near||d<near.distance)near={distance:d,id,mesh:o.name,point:[v[0],b.y(...v),v[1]],normalY:Math.abs(n.y),normal:n.clone().multiplyScalar(n.y<0?-1:1).toArray()};}}}});}
  return{gap:gapMin,patchArea:total,nearest:near,actualSupport:Number.isFinite(gapMin)&&gapMin<=.00015&&total>=1e-9&&!!near,stable:!!near&&total>=1e-7&&near.normalY>=.90&&near.distance<.0006};
 }
 function freeFallProof(rr,dt){
  let start=V(rr.world),rot=Q(rr.orientation),v=rr.velocity||0,advance=v*dt+.5*9.81*dt*dt;
  function at(y,x=start.x,z=start.z){let p=start.clone();p.set(x,y,z);placeEye(p,rot);let gap=meshGap(rec.prop),hard=collision();return{p,gap,hard,valid:Number.isFinite(gap)&&gap>=.00006&&hard.footCrossings===0&&hard.bodyCrossings===0};}
  let prior=at(start.y);if(!prior.valid)return{frame,phase:rr.phase,blocked:true,eye:start.toArray(),orientation:rot.toArray(),floorGap:prior.gap,...prior.hard};
  let next=prior,hit=null,steps=Math.max(1,Math.ceil(advance/.00015));
  let slid=0,slideNext=0,tipped=0;
  if(rr.phase==='bodySlide'&&rr.supportProof?.nearest?.normal){let n=V(rr.supportProof.nearest.normal),dir=new T.Vector3(n.x,0,n.z);if(dir.length()>1e-8){dir.normalize();let accel=9.81*Math.abs(n.y)*Math.hypot(n.x,n.z),travel=Math.min(.003,(rr.slideSpeed||0)*dt+.5*accel*dt*dt),steps2=Math.max(1,Math.ceil(travel/.00015));for(let i=1;i<=steps2;i++){let r=at(start.y,start.x+dir.x*travel*i/steps2,start.z+dir.z*travel*i/steps2);if(!r.valid)break;next=r;slid=travel*i/steps2;}start.copy(next.p);slideNext=Math.min(.15,(rr.slideSpeed||0)+accel*dt);}}
 
  for(let i=1;i<=steps;i++){let z=at(start.y-advance*i/steps);if(!z.valid){let hi=next.p.y,lo=z.p.y;for(let k=0;k<12;k++){let m=(hi+lo)*.5,r=at(m);if(r.valid){hi=m;next=r;}else lo=m;}hit=z;break;}next=z;}
  next=at(next.p.y);let ground=!!hit&&next.gap<.00025,possibleBody=!!hit&&!ground&&(hit.hard.footCrossings>0||hit.hard.bodyCrossings>0),support=possibleBody?supportContact(hit.hard.byMesh):null,body=!!support?.actualSupport;
  return{frame,phase:rr.phase,eye:next.p.toArray(),orientation:rot.toArray(),floorGap:next.gap,...next.hard,grounded:ground,bodySupported:body&&support.stable,bodyContact:body,supportMesh:body?hit.hard.byMesh:null,supportProof:support,slideSpeed:slideNext,slid,tipped,velocity:hit?0:v+9.81*dt};
 }
 function render(q){last=q;current=null;frame++;const s=q.live?.third?.shoe,rr=s?.padReturn;if(!q.live||!s){restoreCuff();ankle.visible=false;return;}if(!s.jiPad&&!rr&&!s.padFitted)restoreCuff();
  // Ankle and cuff remain real when pilot fitting is active or finished.
  ankle.visible=!!s.jiPad||!!rr||!!s.padFitted;
  if(rr?.recoverFoot&&['fall','landing','recover','freeFall','bodyRest','bodySlide'].includes(rr.phase)||!rr&&s.padRecoveryStance&&!q.players.ji.moving&&!q.players.ji.target){
   if(rr&&['freeFall','bodyRest','bodySlide'].includes(rr.phase)&&(q.players.ji.moving||Math.hypot(...q.players.ji.p.map((v,i)=>v-rr.plan.foot[i]))>.002)){current=freeFallProof(rr,rr.fallDt||.075);return;}const st=rr||s.padRecoveryStance,plan=st.plan,u=rr?.phase==='recover'?rr.u:rr?0:1,progress=ease(Math.min(1,u*2)),down=ease(Math.max(0,2*u-1)),cmd=V(st.world||s.padWorld).add(new T.Vector3(0,.007,0));
   rec.original.visible=false;rec.bare.visible=ankle.visible=true;
   if(rr&&rr.releasedPhase==='posture'&&['fall','landing','freeFall','bodyRest','bodySlide'].includes(rr.phase)&&!q.players.ji.moving){
    const t=.22+.78*rr.releasedU,r=row(t,plan);pose(q,plan,90+t*3,r.kind,r.amount,r.desired,r.lift);let cuff=ease(Math.max(0,Math.min(1,(t-.38)/.2)));if(cuff)rollCuff(cuff);world.root.updateMatrixWorld(true);
    const eye=eyeLocal.clone().applyMatrix4(rec.prop.matrixWorld),actual=collision(),right=rig.footR.children.find(o=>o.isMesh&&o.name.endsWith(' shoe')),rg=right?meshGap(right):null;
    if(['freeFall','bodyRest','bodySlide'].includes(rr.phase)){current=freeFallProof(rr,rr.fallDt||.075);return;}current={frame,phase:rr.phase,u:rr.u,eye:eye.toArray(),floorGap:meshGap(rec.prop),...actual,supportStable:Number.isFinite(rg)&&rg>=-.00025&&rg<=.00055};return;
   }
   pose(q,plan,112+u,'crouch',1,cmd,0);
   let base=rig.footL.getWorldPosition(new T.Vector3()),shoe=V(st.world||s.padWorld),away=base.clone().sub(shoe);away.y=0;if(away.length()<.0005)away.set(Math.cos(plan.yaw),0,-Math.sin(plan.yaw));away.normalize();
   let bareBottom=new T.Box3().setFromObject(rec.bare,true).min.y,floor=floorAt(base.x+away.x*.011*progress,base.z+away.z*.011*progress);
   let want=base.clone().addScaledVector(away,.011*progress);want.y+=.006*(1-down);if(floor!=null)want.y+=down*(floor-bareBottom);
   let solve=Real.retargetLeg(T,rig,'L',want,.013);actor.updateWorldMatrix(true,true);rollCuff(1);world.root.updateMatrixWorld(true);
   let actual=collision(),floorGap=meshGap(rec.prop),bareGap=meshGap(rec.bare),right=rig.footR.children.find(o=>o.isMesh&&o.name.endsWith(' shoe')),rightGap=right?meshGap(right):null;
   current={frame,phase:rr?.phase||'recover-stable',u,eye:eyeLocal.clone().applyMatrix4(rec.prop.matrixWorld).toArray(),floorGap,...actual,supportStable:Number.isFinite(rightGap)&&rightGap>=-.00025&&rightGap<=.00055,bareGap,stanceGrounded:Number.isFinite(bareGap)&&bareGap>=-.00025&&bareGap<=.00055,reached:u>=1,solve};
   return;
  }
  if(!rr||!rr.owner||!['lift','posture','align','insert','seat','lower'].includes(rr.phase)){if(!rr&&s.jiPad&&!q.players.ji.moving&&!q.players.ji.target&&rec.bare.visible){let gap=meshGap(rec.bare);if(Number.isFinite(gap)&&Math.abs(gap)>.000055&&Math.abs(gap)<.0036){Real.retargetLeg(T,rig,'L',rig.footL.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,-gap,0)),.0036);}}if(s.padFitted){lower.geometry.attributes.position.array.set(lowerBase);lower.geometry.attributes.position.needsUpdate=true;rollCuff(1);ankle.visible=true;}return;}
  let plan=rr.plan,u=rr.u,path=null,solve=null,expected=null,cmd=null,cuff=0;
  if(!plan||!Array.isArray(plan.foot))return;
  rec.original.visible=false;rec.bare.visible=ankle.visible=rec.prop.visible=true;
  if(rr.phase==='lift'||rr.phase==='posture'){
   let t=rr.phase==='lift'?.22*u:.22+.78*u,r=row(t,plan);cmd=r.desired;
   // Blend from actual original grip, not an unmeasured absolute prop.
   if(rr.phase==='lift'&&u<.25){let w=ease(u/.25);cmd=V(plan.from).lerp(cmd,w);r.rot=Q(plan.orientation).slerp(r.rot,w);}
   solve=pose(q,plan,90+t*3,r.kind,r.amount,cmd,r.lift);
   placeEye(cast.handWorld(actor,'L'),r.rot);
   cuff=ease(Math.max(0,Math.min(1,(t-.38)/.2)));
  }else{
   let lift=rr.phase==='lower'?.006*(1-u):.006;
   path=rr.phase==='insert'?fitPath(u):rr.phase==='align'?fitPath(0):[0,0,0];
   cmd=rr.world?V(rr.world):V(plan.from);
   for(let i=0;i<3;i++){solve=pose(q,plan,100+u,'crouch',1,cmd,lift);expected=shoeMatrix(path);cmd=eyeLocal.clone().applyMatrix4(expected);if(rr.phase==='align')cmd=V(rr.phaseFrom).lerp(cmd,ease(u));}
   solve=pose(q,plan,100+u,'crouch',1,cmd,lift);expected=shoeMatrix(path);
   if(rr.phase==='align'){let r=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(expected));placeEye(cast.handWorld(actor,'L'),Q(rr.phaseOrientation).slerp(r,ease(u)));}else setMatrix(expected);
   cuff=1;
  }
  if(cuff)rollCuff(cuff);world.root.updateMatrixWorld(true);
  const eye=eyeLocal.clone().applyMatrix4(rec.prop.matrixWorld),hand=cast.handWorld(actor,'L'),floorGap=meshGap(rec.prop),right=rig.footR.children.find(o=>o.isMesh&&o.name.endsWith(' shoe')),rightGap=right?meshGap(right):null,actual=collision();
  let matrixError=null,aligned=false;if(expected&&rr.phase!=='align'){let p=new T.Vector3().setFromMatrixPosition(expected),q0=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(expected));matrixError=p.distanceTo(rec.prop.position)+q0.angleTo(rec.prop.quaternion)*.005;aligned=matrixError<=.00025;}
  current={frame,phase:rr.phase,u,eye:eye.toArray(),orientation:rec.prop.quaternion.toArray(),hand:'L',handContact:!!hand&&hand.distanceTo(eye)<=.002,handGap:hand?.distanceTo(eye)??Infinity,floorGap,...actual,supportStable:Number.isFinite(rightGap)&&rightGap>=-.00025&&rightGap<=.00055,aligned,matrixError,shoeIdentity:rec.prop.geometry===rec.original.geometry,ownSoleGrounded:rr.phase==='lower'&&u===1&&Number.isFinite(floorGap)&&Math.abs(floorGap)<=.00055,reached:u>=1,solve};
 }
 function approach(ori){if(!ori)return null;let a=Q(ori),yaw=Math.atan2(2*(a.w*a.y+a.x*a.z),1-2*(a.y*a.y+a.z*a.z));return clip.baseYaw+Math.atan2(Math.sin(yaw+.096),Math.cos(yaw+.096));}
 function plan(q){if(!rec.prop.visible||!last?.live)return null;let p=last.players.ji,point=eyeLocal.clone().applyMatrix4(rec.prop.matrixWorld),hand=cast.handWorld(actor,'L'),gap=meshGap(rec.prop),yaw=Math.atan2(point.x-p.p[0],point.z-p.p[1]);let preferred=approach(rec.prop.quaternion.toArray());if(preferred!=null&&Math.abs(Math.atan2(Math.sin(yaw-preferred),Math.cos(yaw-preferred)))>.34)return null;if(Math.hypot(point.x-p.p[0],point.z-p.p[1])<.0145||Math.hypot(point.x-p.p[0],point.z-p.p[1])>.0185||!hand||hand.distanceTo(point)>.002||!Number.isFinite(gap)||gap<-.00025||gap>.00055)return null;return{foot:p.p.slice(),yaw,from:point.toArray(),orientation:rec.prop.quaternion.toArray(),proof:{grounded:true,handContact:true,hand:'L',handGap:hand.distanceTo(point)},frame};}
 function directDrop(){if(!rec.prop.visible)return null;let eye=eyeLocal.clone().applyMatrix4(rec.prop.matrixWorld),q=rec.prop.quaternion.clone(),up=new T.Vector3(0,1,0).applyQuaternion(q);q.premultiply(new T.Quaternion().setFromUnitVectors(up.normalize(),new T.Vector3(0,1,0)));let candidate=eye.clone(),ground=floorAt(candidate.x,candidate.z);if(ground==null)return null;
  // Detached ghost used only to verify real floor landing. Do not relocate the
  // visible object during probe. No landed credit before actual render.
  let ghost=rec.prop.clone();ghost.quaternion.copy(q);ghost.position.set(0,0,0);ghost.updateMatrixWorld(true);let at=eyeLocal.clone().applyMatrix4(ghost.matrixWorld);ghost.position.copy(candidate).sub(at);ghost.updateMatrixWorld(true);let box=new T.Box3().setFromObject(ghost,true);candidate.y+=ground+.00012-box.min.y;if(candidate.y>eye.y+.0001)return null;ghost.position.y+=ground+.00012-box.min.y;ghost.updateMatrixWorld(true);let settled=new T.Box3().setFromObject(ghost,true);const S=root.EP01Space;if(S&&(S.beltClearance([candidate.x,candidate.z])<.006||S.obstacleClearance([candidate.x,candidate.z])<.006))return null;for(let id of D.ids){let a=actors[id];if(!a)continue;let native=cast.native(a);for(let side of ['L','R']){let f=native['foot'+side];if(f&&settled.intersectsBox(new T.Box3().setFromObject(f,true)))return null;}}return{to:candidate.toArray(),orientation:q.toArray()};}
 function drop(){if(last?.live?.third?.shoe?.padReturn?.phase!=='posture')return directDrop();return postureDrop();}
 function postureDrop(){if(!rec.prop.visible)return null;let eye=eyeLocal.clone().applyMatrix4(rec.prop.matrixWorld),q=rec.prop.quaternion.clone(),up=new T.Vector3(0,1,0).applyQuaternion(q);q.premultiply(new T.Quaternion().setFromUnitVectors(up.normalize(),new T.Vector3(0,1,0)));let candidate=eye.clone(),ground=floorAt(candidate.x,candidate.z);if(ground==null)return null;
  let ghost=rec.prop.clone();ghost.quaternion.copy(q);ghost.position.set(0,0,0);ghost.updateMatrixWorld(true);let at=eyeLocal.clone().applyMatrix4(ghost.matrixWorld);ghost.position.copy(candidate).sub(at);ghost.updateMatrixWorld(true);let box=new T.Box3().setFromObject(ghost,true);candidate.y+=ground+.00012-box.min.y;
  ghost.position.y+=ground+.00012-box.min.y;ghost.updateMatrixWorld(true);let settled=new T.Box3().setFromObject(ghost,true);
  const S=root.EP01Space;if(S&&(S.beltClearance([candidate.x,candidate.z])<.006||S.obstacleClearance([candidate.x,candidate.z])<.006))return null;
  let first=collision(ghost);if(first.footCrossings===0&&first.bodyCrossings===0&&candidate.y<=eye.y+.0001){
    const fromQ=rec.prop.quaternion.clone();let safe=true;
    for(let i=1;i<=16&&safe;i++){let t=i/16,gQ=fromQ.clone().slerp(q,t),p=eye.clone().lerp(candidate,t);ghost.quaternion.copy(gQ);ghost.position.set(0,0,0);ghost.updateMatrixWorld(true);ghost.position.copy(p).sub(eyeLocal.clone().applyMatrix4(ghost.matrixWorld));ghost.updateMatrixWorld(true);let c=collision(ghost);safe=!c.footCrossings&&!c.bodyCrossings;}
    if(safe)return{to:candidate.toArray(),orientation:q.toArray(),support:'floor'};
    ghost.quaternion.copy(q);ghost.position.set(0,0,0);ghost.updateMatrixWorld(true);ghost.position.copy(candidate).sub(eyeLocal.clone().applyMatrix4(ghost.matrixWorld));ghost.updateMatrixWorld(true);
  }
  // Exact projected triangles determine first downward contact with a real
  // body. A foot group's broad AABB is not a support or collision proof.
  const X=root.EP01PawContact;if(!X)return null;let pairs=[],rise=0;
  const a=triangles(ghost).map(t=>X.projected(...t.q.map(p=>p.toArray()))).filter(Boolean);
  for(let id of D.ids){let actor=actors[id];if(!actor)continue;actor.traverse(o=>{if(!o.isMesh||!visible(o)||o===rec.original||!o.geometry?.attributes?.position||id==='ji'&&/ji\/L (palm|fingers)|bracelet/.test(o.name))return;let b=new T.Box3().setFromObject(o,true);if(b.max.x<settled.min.x||b.min.x>settled.max.x||b.max.z<settled.min.z||b.min.z>settled.max.z||b.min.y>eye.y)return;let B=triangles(o).map(t=>X.projected(...t.q.map(p=>p.toArray()))).filter(Boolean);
   for(let p of a)for(let r of B){let u=p.bounds,v=r.bounds;if(u[0]>v[1]||u[1]<v[0]||u[2]>v[3]||u[3]<v[2])continue;let poly=X.intersect(p,r),area=X.area(poly);if(area<=1e-13)continue;let max=-Infinity;for(let g of poly)max=Math.max(max,r.y(...g)-p.y(...g));if(max<=eye.y-candidate.y+.0001){rise=Math.max(rise,max);pairs.push({id,name:o.name,poly,area,max});}}
  });}
  if(rise<=0)return null;candidate.y+=rise+.00012;ghost.position.y+=rise+.00012;ghost.updateMatrixWorld(true);
  const hard=collision(ghost),contact=pairs.filter(r=>rise-r.max<.00035),patch=contact.reduce((n,r)=>n+r.area,0);
  if(candidate.y>eye.y+.0001||hard.footCrossings||hard.bodyCrossings||patch<1e-8)return null;
  let who=contact.sort((a,b)=>b.area-a.area)[0];return{to:candidate.toArray(),orientation:q.toArray(),support:'body',supportId:who.id,supportMesh:who.name,patch};
 }
 function landed(){let eye=eyeLocal.clone().applyMatrix4(rec.prop.matrixWorld),gap=meshGap(rec.prop),hard=collision();return{frame,eye:eye.toArray(),floorGap:gap,...hard,grounded:Number.isFinite(gap)&&gap>=-.00025&&gap<=.00055&&hard.footCrossings===0&&hard.bodyCrossings===0};}
 return{render,plan,drop,landed,approach,measure:()=>current,enabled:()=>true};
}
root.EP01ShoeReturnView={create};
})(globalThis);
