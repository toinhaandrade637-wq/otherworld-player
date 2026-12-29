(function(global){'use strict';
const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*u*(10-15*u+6*u*u);};
const clamp=(t,a,b)=>Math.min(b,Math.max(a,t));
// Integrated smoothstep speed ramps: C2 at both ends, near-constant body
// travel on stairs. Unlike quintic position over an entire staircase it does
// not bunch all thirteen steps into a sprint in the middle.
function travel(t){const u=clamp(t,0,1),a=.17;if(u<a){const x=u/a;return a*(x*x*x-.5*x*x*x*x)/(1-a)}if(u>1-a)return 1-travel(1-u);return (u-a*.5)/(1-a)}

const IDs=['chen','aye','zhou','cheng','ji','lin'];
// Proposed water-entry route, metre-scale in the actual S1 station frame:
// +Z towards shore, Y0 is actual mirrored sea. No second world/scene clone.
// A dry access stair on each side leads to the EXISTING 20m quay edge.
const SPAWN_X=[-18.4,-17.10,-15.80,-14.50,-13.20,-11.90],X=(SPAWN_X[0]+SPAWN_X[5])/2,W=8.0,SHORE=20,DECK={upper:1.25,lower:2.45},N={upper:7,lower:13},RUN=.32;
const sign=face=>face==='lower'?-1:1;
function stair(face){const n=N[face],h=DECK[face];return {n,h,z0:SHORE-n*RUN,width:W,x:X,sign:sign(face)}}
function footHeight(face,z){const a=stair(face);return a.sign*(z>=SHORE?a.h:z<a.z0?0:(Math.floor((z-a.z0)/RUN)+1)*a.h/a.n)}
function stepBody(face,z){const a=stair(face),u=(z-a.z0)/RUN;if(u<=-0.35)return 0;if(u>=a.n-.35)return a.sign*a.h;const i=Math.floor(u+.35),q=ease((u-i+.35)/.70);return a.sign*(i+q)*a.h/a.n;}
function build(T,frame,materials={}){
 // A new candidate real shoreline access stair; no collision proxy hidden.
 const group=new T.Group();group.name='EP07 proposed twin water access stairs';frame.add(group);
 const wood=materials.wood||new T.MeshStandardMaterial({color:0x605349,roughness:.85});
 const steel=materials.steel||new T.MeshStandardMaterial({color:0x535e62,roughness:.65,metalness:.58});
 function box(parent,w,h,d,x,y,z,mat,name){const q=new T.Mesh(new T.BoxGeometry(w,h,d),mat);q.name=name;q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;parent.add(q);return q}
 function rod(parent,a,b,r,mat,name){const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),10),mat);o.name=name;o.position.copy(p.add(q).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 for(const f of ['upper','lower']){
  const a=stair(f),g=new T.Group();g.name=f+' real water-entry flight';group.add(g);
  for(let i=0;i<a.n;i++){const y=(i+1)*a.h/a.n,z=a.z0+(i+.5)*RUN;box(g,W,.075,RUN+.003,X,a.sign*(y-.0375),z,wood,'tread '+i);box(g,W,.105,.065,X,a.sign*(y-.12),z+RUN*.36,steel,'cross beam '+i)}
  // Cantilevered stairs are braced by continuous stringers into the existing
  // quay edge. Rail uprights on outer edges only, no obstructions in six lanes.
  for(const x of [X-W/2+.13,X-W/4,X,X+W/4,X+W/2-.13]){
   rod(g,[x,a.sign*(a.h/a.n-.14),a.z0+.04],[x,a.sign*(a.h-.14),SHORE+.35],.09,steel,'continuous stringer');
   rod(g,[x,a.sign*(a.h-.35),SHORE+.35],[x,a.sign*(a.h/a.n-.14),a.z0+.07],.055,steel,'diagonal reinforced member');
   box(g,.30,.32,.46,x,a.sign*(a.h-.19),SHORE+.17,steel,'quay anchor plate');
  }
  for(const x of [X-W/2+.11,X+W/2-.11]){
   const p=i=>[x,a.sign*((i+1)*a.h/a.n),a.z0+(i+.5)*RUN];
   for(let i=0;i<a.n;i+=2){const v=p(i);rod(g,v,[v[0],v[1]+a.sign*1.05,v[2]],.036,steel,'rail post');}
   const v=p(0),q=p(a.n-1);rod(g,[v[0],v[1]+a.sign*1.05,v[2]],[q[0],q[1]+a.sign*1.05,q[2]],.036,steel,'continuous handrail');
  }
 }
 return group;
}
// Exact shared identity/one-time-copy state machine. This is isolated director
// block, not a new game oracle. At the first crossing the existing six mirror
// rig instances are enabled and only then; later crossings exchange positions.
function create(T,frame,actors,opts={}){
 if(!T||!frame||!Array.isArray(actors)||actors.length!==12)return {ok:false,reason:'requires twelve pre-existing identity rigs'};
 const map=new Map(actors.map(o=>[o.name,o]));if(map.size!==12||IDs.some(i=>!map.has('orig:'+i)||!map.has('mirror:'+i)))return {ok:false,reason:'exact roster mismatch'};
 frame.updateWorldMatrix(true,false);const mat=frame.matrixWorld.clone();
 const V=(x,y,z)=>new T.Vector3(x,y,z),world=v=>v.clone().applyMatrix4(mat),cam=new T.PerspectiveCamera(48,1,.08,2600);
 const duration=18.4,entryEnd=5.3,emergeEnd=10.6,ashoreEnd=16.3,split=8.9;
 let copied=false,completed=0,side='upper',active=null;
 const count=()=>copied?12:6;
 function start(){if(active)return false;active={from:side,time:0,lastNow:null,first:!copied,committed:false};return true;}
 function pose(id,k,face,startSide,t,first,mirror=false){
  const a=stair(face),b=stair(startSide),s=sign(startSide),f=sign(face);
  const lane=SPAWN_X[k]+(mirror?.325:-.325),srcZ=SHORE+.95,dstZ=SHORE+.65;
  let y,z,roll=startSide==='lower'?Math.PI:0,yaw=Math.PI,kind='walk',swim=false,swimAmount=0,swimHeadY=0;
  // First approach from the actual quay down the visible stair to Y0.
  if(t<entryEnd){z=srcZ+(b.z0-.8-srcZ)*travel(t/entryEnd);y=stepBody(startSide,z);if(z<b.z0){y+=s*(-.65)*ease((b.z0-z)/.8);kind='swim';swim=true;swimAmount=ease((b.z0-z)/.8);swimHeadY=s*.45}}
  else if(t<emergeEnd){
   let u=ease((t-entryEnd)/(emergeEnd-entryEnd));z=(b.z0-.8)+((a.z0-.8)-(b.z0-.8))*u-1.25*Math.sin(Math.PI*u);y=-s*.65*(1-u)-f*.65*u;
   // Rotate the body continuously around its centroid during the phase change;
   // no instantaneous root-scale sign change or appearance tint.
   roll=(startSide==='lower'?Math.PI:0)+(startSide==='upper'?1:-1)*Math.PI*u;
   kind='swim';swim=true;swimAmount=1;swimHeadY=(s*(1-u)+f*u)*.45;yaw=Math.PI*(1-u);
  }else if(t<ashoreEnd){
   z=(a.z0-.8)+(dstZ-(a.z0-.8))*travel((t-emergeEnd)/(ashoreEnd-emergeEnd));
   // One shared water mouth. The upper flight starts six treads farther
   // inland, so its swimmers cover that distance BEFORE stepping out.
   if(first&&mirror)z-=(a.z0-b.z0)*(1-ease((t-10.35)/2.55));
   y=stepBody(face,z);
   if(z<a.z0){y+=f*(-.65)*(1-ease((z-(a.z0-.8))/.8));kind='swim';swim=true;swimAmount=1-ease((z-(a.z0-.8))/.8);swimHeadY=f*.45}
   yaw=0;roll=face==='lower'?Math.PI:0;
  }else{z=dstZ+.30*ease((t-ashoreEnd)/(duration-ashoreEnd));y=f*a.h;kind='idle';yaw=0;roll=face==='lower'?Math.PI:0;}
  const physicalFace=roll>Math.PI/2?'lower':'upper';
  return {foot:world(V(lane,y,z)),local:[lane,y,z],face:physicalFace,targetFace:face,roll,yaw,kind,swim,swimAmount,swimHeadY};
 }
 function mirrorPose(id,k,t,first,from,to){
  if(first&&t<split)return null;
  if(first){ // The counterpart is already in the opposite water layer; reveal
   // precisely once after crossing. It occupies its own genuine world path.
   return pose(id,k,from,to,Math.max(emergeEnd,t),true,true);
  }
  return pose(id,k,from,to,t,false,true);
 }
 function sample(time){
  if(!active)return null;const t=Math.max(active.time,clamp(time,0,duration)),from=active.from,to=from==='upper'?'lower':'upper';
  if(active.first&&t>=split&&!active.committed){copied=true;active.committed=true;}
  const rows=[];for(let k=0;k<6;k++){const id=IDs[k];
   // V41 first-station blocking candidate: Aye and Ji initially arrive on
   // the opposite initial face before the second actual pair swap. The
   // screenplay follows Cheng, not an explicit unanimous face for all six.
   // Aye's required output and Ji's subsequent first-use output motivate this staging; other starting sides are rehearsal assumptions, not canon.
   const start=opts.startFaces?.[id]||(['aye','ji'].includes(id)?'lower':'upper'),rf=from==='upper'?start:(start==='upper'?'lower':'upper'),rt=rf==='upper'?'lower':'upper';
   rows.push({id:'orig:'+id,...pose(id,k,rt,rf,t,active.first)});const m=mirrorPose(id,k,t,active.first,rf,rt);if(m)rows.push({id:'mirror:'+id,...m});}
  if(active.first&&t>=split&&t<11.35){
   // 07-01: the counterpart reaches first, Cheng responds as she surfaces.
   // Their inside hands share local handedness under reversed gravity.
   for(const r of rows)if(r.id.endsWith(':cheng')){
    const mirror=r.id==='mirror:cheng',w=ease((t-split-(mirror?0:.30))/.72)*(1-ease((t-10.45)/.90));
    r.yaw+=((mirror?-.31:.31)-r.yaw)*w;
    r.offer=w;
    r.palm=world(V(SPAWN_X[3],mirror?.095:-.095,stair(to).z0-.27));
   }
  }
  const ch=rows.find(r=>r.id==='orig:cheng');const u=ease((t-entryEnd)/(emergeEnd-entryEnd)),fs=sign(from),ts=sign(to);
  // Follow the genuine same Cheng rig through physical water, retain a
  // readable approach and full reverse gravity reveal; no alternate scene.
  const ty=ch.local[1],cz=ch.local[2],eyeY=t<entryEnd?ty+fs*1.4:t<emergeEnd?fs*.75*(1-u)+ts*.75*u:ty+ts*1.4;
  const eye=world(V(ch.local[0]-2.10,eyeY,cz-2.65)),aim=world(V(ch.local[0],ty+fs*(1-u)*1.0+ts*u*1.0,cz));cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(aim);
  cam.quaternion.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),(from==='lower'?Math.PI:0)+(from==='upper'?1:-1)*Math.PI*u));
  const result={time:t,phase:t>=duration?'complete':t<entryEnd?'approach':t<emergeEnd?'cross':'emerge',rows,count:rows.length,first:active.first,copied,from,to,eye,aim,quaternion:cam.quaternion.clone(),up:V(0,1,0).applyQuaternion(cam.quaternion),fov:48};
  active.time=t;return result;
 }
 function advance(now){if(!active)return null;const dt=active.lastNow===null?0:clamp((now-active.lastNow)/1000,0,1/12);active.lastNow=now;return sample(active.time+dt)}
 function finish(){if(!active||active.time<duration)return false;side=active.from==='upper'?'lower':'upper';completed++;active=null;return true;}
 function cancel(){// preserve one-time split once physically observed; cannot reset clones on repeat
  if(active&&active.committed)side=active.from==='upper'?'lower':'upper';active=null;
 }
 return {ok:true,kind:'shore-entry',start,sample,advance,finish,cancel,actor:id=>map.get(id),state:()=>({copied,completed,side,count:count(),active:!!active}),duration};
}
// Physical stair gait. Absolute tread-centre shoes alternate planted/swing
// and use native two-bone leg IK. Feet are centred by their ACTUAL boot
// bounds, not a generic 30cm capsule; each dry sole is checked against stairs.
function stairFootOverride(T,q){
 const face=q.roll>Math.PI/2?'lower':'upper',a=stair(face),sg=a.sign,dir=Math.cos(q.yaw)>=0?1:-1;
 if(q.swim||q.kind!=='walk'||q.local[2]<a.z0||q.local[2]>SHORE+.48)return null;
 const g=dir*(q.local[2]-a.z0)/RUN,k=Math.floor(g),phase=g-k,stance=(Math.abs(k)%2===0?1:-1);
 return ({side,goal,scale,bounds})=>{
   if(bounds.isEmpty())return null;
   const planted=side===stance,progress=travel(phase);
   const zAt=n=>Math.max(a.z0+RUN*.5,a.z0+dir*n*RUN);
   const zStart=zAt(k-.5),zEnd=zAt(k+1.5);
   const zCenter=planted?zAt(k+.5):zStart+(zEnd-zStart)*progress;
   // The model's shoe toe is longer than its heel; align the true shoe
   // bounding-box centre to the actual 320 mm tread.
   const ankleZ=zCenter-dir*(bounds.min.z+bounds.max.z)*.5*scale;
   const surface=z=>sg*footHeight(face,z);
   const footprint=[zCenter-RUN*.5+.006,zCenter,zCenter+RUN*.5-.006];
   // A planted sole only occupies one tread. Swing uses a C2 rise before
   // the upcoming riser, then a smooth landing on the next actual tread.
   let ground=surface(zCenter);
   if(!planted){
     const y0=surface(zStart),y1=surface(zEnd),swing=y0+(y1-y0)*progress+.245*Math.sin(Math.PI*phase);
     const front=zCenter+dir*(bounds.max.z-bounds.min.z)*.5*scale;
     const back=zCenter-dir*(bounds.max.z-bounds.min.z)*.5*scale;
     ground=Math.max(swing,surface(front),surface(back),ground);
   }
   const py=(ground-sg*q.local[1])/scale-bounds.min.y;
   return {position:new T.Vector3(goal.x,py,dir*(ankleZ-q.local[2])/scale),rotation:new T.Quaternion()};
 };
}
function applyActor(T,cast,rig,q,time,yawBase=0,visible=true){
 const dryFace=q.swim?(q.targetFace||q.face):q.roll>Math.PI/2?'lower':'upper',actor=cast.native(rig),feet=stairFootOverride(T,q);
 actor.stairFootOverride=feet;
 try{cast.update(rig,{position:q.foot,yaw:yawBase+q.yaw,layer:dryFace,kind:q.kind,amount:q.swim?q.swimAmount:1,time,force:!!feet,visible});}
 finally{actor.stairFootOverride=null;}rig.rotation.set(0,yawBase+q.yaw,q.roll,'YXZ');rig.updateWorldMatrix(true,true);
 if(q.swim){const head=cast.native(rig).head.getWorldPosition(new T.Vector3());rig.position.y+=(q.swimHeadY-head.y)*q.swimAmount;rig.updateWorldMatrix(true,true);}
 if(q.offer>0){
  const palm=cast.handWorld(rig,'L').lerp(q.palm,q.offer);
  cast.pose(rig,{kind:'swim',amount:q.swimAmount,time,hand:'L',handTargetWorld:palm,force:true});
  rig.updateWorldMatrix(true,true);
 }
 }
 global.EP07OpeningWaterGate={build,create,stair,footHeight,stairFootOverride,applyActor,IDs,SPAWN_X};
})(typeof window!=='undefined'?window:globalThis);
