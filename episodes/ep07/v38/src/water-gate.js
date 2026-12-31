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
function footHeight(face,z){const a=stair(face);return a.sign*(z>=SHORE?a.h:z<a.z0?(z>=15.48?a.h/a.n:0):(Math.floor((z-a.z0)/RUN)+1)*a.h/a.n)}
function stepBody(face,z){const a=stair(face),u=(z-a.z0)/RUN;if(u<=-0.35)return 0;if(u>=a.n-.35)return a.sign*a.h;const i=Math.floor(u+.35),q=ease((u-i+.35)/.70);return a.sign*(i+q)*a.h/a.n;}
function build(T,frame,materials={}){
 // The upper tread continues to the open lip above the longer lower stair.
 const group=new T.Group();group.name='EP07 proposed twin water access stairs';frame.add(group);
 const wood=materials.wood||new T.MeshStandardMaterial({color:0x605349,roughness:.85});
 const steel=materials.steel||new T.MeshStandardMaterial({color:0x535e62,roughness:.65,metalness:.58});
 function box(parent,w,h,d,x,y,z,mat,name){const q=new T.Mesh(new T.BoxGeometry(w,h,d),mat);q.name=name;q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;parent.add(q);return q}
 function rod(parent,a,b,r,mat,name){const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),10),mat);o.name=name;o.position.copy(p.add(q).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 for(const f of ['upper','lower']){
  const a=stair(f),g=new T.Group();g.name=f+' real water-entry flight';group.add(g);
  {
   const front=15.48,h=a.sign*a.h/a.n,d=a.z0-front;
   const planks=f==='upper'?12:2;
   for(let j=0;j<planks;j++)box(g,W,.075,d/planks-.004,X,h-a.sign*.0375,front+(j+.5)*d/planks,wood,'landing plank '+j);
   for(let j=0;j<6;j++)box(g,.081,.073,d+.12,X-W/2+.10+(W-.2)*j/5,h-a.sign*.1125,front+d/2+.06,steel,'landing joist');
   rod(g,[X-W/2,h-a.sign*.039,front],[X+W/2,h-a.sign*.039,front],.039,steel,'water gate rolled edge');
  }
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
 const duration=18.4,entryEnd=5.3,emergeEnd=10.6,ashoreEnd=16.3;
 let copied=false,completed=0,side='upper',active=null;
 const count=()=>active?.count??(copied?12:6);
 function start(){if(active)return false;active={from:side,time:0,lastNow:null,first:!copied,committed:false};return true;}
 // Subsequent crossings use the same exposed lip, from one assigned
 // lane to its opposite face. No new entrance, allocation or immersion.
 function pose(id,k,face,startSide,t,mirror=false){
  const lane=SPAWN_X[k]+(mirror?.325:-.325),low=startSide==='lower';
  const approach=t<entryEnd,leave=t>=emergeEnd,sg=sign(approach?startSide:face);
  const v=approach?travel(t/entryEnd):leave?travel((t-emergeEnd)/(ashoreEnd-emergeEnd)):0;
  const edgeT=ease((t-entryEnd)/(emergeEnd-entryEnd)),edge=low?1-edgeT:edgeT;
  const z=15.4+(SHORE+.95-15.4)*(approach?1-v:leave?v:0)-.25*Math.sin(edgeT*Math.PI);
  const f=approach?startSide:face,a=stair(f),lip=DECK.upper/N.upper;
  const y=approach||leave?sg*Math.max(a.h/a.n,Math.abs(stepBody(f,z))):
   Math.cos(edge*Math.PI)*(lip+(DECK.lower/N.lower-lip)*edge);
  const yaw=approach?Math.PI:leave?0:low?0:Math.PI;
  const kind=(approach||leave&&t<ashoreEnd)?'walk':'idle';
  const pivot=approach||leave?undefined:edge;
  return {foot:world(V(lane,y,z)),local:[lane,y,z],face:edge>.5?'lower':'upper',targetFace:face,
    roll:edge*Math.PI,edge:pivot,yaw,kind,swim:false,swimAmount:0,swimHeadY:0};
 }
 // 07-01. The irregular reveal is separate from the one-time allocation of
 // the six existing counterparts. All motion stays in the S1 quay frame.
 function arrival(t){
  const rows=[],lip=15.48,top=DECK.upper/N.upper;
  const mix=(a,b,u)=>a+(b-a)*u,blend=(start,end)=>ease((t-start)/(end-start));
  const tip=[-18.54,-16.70,-15.66,-14.50,-13.25,-12.05];
  const surface=[2.94,.92,1.21,.65,1.58,1.90];
  const appear=[1.84,6.78,8.93,9.12,7.30,9.38];
  const endZ=SHORE+.95;
  for(let k=0;k<6;k++)for(const mirror of [false,true]){
   const id=IDs[k],chen=k===0,aye=k===1;
   if(mirror&&t<appear[k])continue;
   const dest=opts.startFaces?.[id]||(['aye','ji'].includes(id)?'lower':'upper');
   const face=mirror?dest:(dest==='upper'?'lower':'upper'),a=stair(face);
   const lane=SPAWN_X[k]+(mirror?.325:-.325);
   let x=tip[k],z,y,yaw=0,roll=0,amount=1,kind='idle',swim=false,swimAmount=0,swimHeadY=0,edge,offer=0,palm;
   let standingZ=15.75;
   if(aye||k===4)standingZ=aye?16.68:16.40;
   if(mirror&&chen){
    x=-17.71;z=15.82;y=top;
    kind='crouch';amount=1-blend(3.68,4.70);
    yaw=-2.56+1.08*blend(3.86,4.71)+2.27*blend(5.44,6.10);
    standingZ=z;
   }else if(!mirror){
    const near=chen?3.46:surface[k]+.48,up=chen?4.63:near+1.15;
    const rise=blend(near,up),swimEnd=near+.22;
    const swimZ=mix(chen?10.60:11.84,14.48,travel(t/swimEnd));
    z=mix(swimZ,standingZ,travel((t-near)/(up-near)));
    y=mix(-.78,top,rise);
    if(t<up){
     kind='swim';swim=true;swimAmount=1-rise;
     swimHeadY=mix(-1.39,.46,blend(surface[k]-1.32,surface[k]+.55))+.31*blend(near,near+.46);
    }
    if(chen)yaw=1.37*blend(3.06,4.70)-.30*blend(5.44,6.10);
    if(aye)yaw=-2.10*blend(3.12,4.86);
    if(face==='lower'&&t>=6.28){
     // Turn around the exposed, rounded seaward edge. The feet follow the
     // edge while the body sweeps out over clear water, never through a tread.
     const turn=blend(6.28,7.15),u=blend(7.15,9.17);
     z=mix(standingZ,lip-.08,turn)-.25*Math.sin(u*Math.PI);
     y=top*Math.cos(Math.PI*u);
     yaw=mix(yaw,Math.PI,turn);
     edge=u;roll=Math.PI*u;
     if(t>=9.17){edge=undefined;y=-top;yaw=0;}
    }
   }else{
    const sg=sign(face),up=appear[k]+1.58;
    x=lane;standingZ=face==='upper'?15.89:16.0;
    const rise=blend(up-1,up);
    z=mix(13.21,standingZ,travel((t-appear[k])/1.58));
    y=sg*mix(-.72,face==='upper'?top:DECK.lower/N.lower,rise);
    roll=face==='upper'?0:Math.PI;
    if(t<up){
     swim=true;kind='swim';swimAmount=1-rise;
     swimHeadY=sg*mix(-.62,.42,blend(appear[k],appear[k]+.93));
    }
   }
   if(chen&&t>2.86&&t<4.97){
    const lift=blend(3.46,4.63);
    offer=blend(mirror?2.86:3.12,3.54)*(1-blend(4.49,4.97));
    const drawIn=Math.sin(Math.PI*lift);
    // Lower their joined hands as he loads the arm, then rise together.
    palm=world(V(-18.09-(mirror?0:.031),mix(.89,1.33,lift)-.143*drawIn,mix(15.37,15.76,lift)-.063*drawIn));
   }
   const depart=mirror?(chen?6.77:appear[k]+1.58):(face==='upper'?6.58:9.17);
   if(t>=depart){
    const finish=16.58+.15*k+(mirror?.39:0),v=travel((t-depart)/(finish-depart));
    const backward=face==='lower'&&!mirror;
    const startZ=backward?lip-.08:standingZ;
    x=mix(x,lane,blend(depart,depart+1.52));z=mix(startZ,endZ,v);
    yaw*=1-blend(depart,depart+.78);
    roll=face==='upper'?0:Math.PI;
    y=face==='upper'?Math.max(top,stepBody(face,z)):Math.min(-top,stepBody(face,z));
    kind=v>0&&v<1?'walk':'idle';amount=blend(depart,depart+.45)*(1-blend(finish-.54,finish));
   }
   const physicalFace=roll>Math.PI/2?'lower':'upper';
   rows.push({id:(mirror?'mirror:':'orig:')+id,foot:world(V(x,y,z)),local:[x,y,z],roll,edge,yaw,kind,amount,face:physicalFace,targetFace:face,swim,swimAmount,swimHeadY,offer,palm,hand:'L'});
  }
  // Keep Aye in the near plane only on the call. Move back out over the
  // water before rotating the camera with Chen through the real interface.
  const ch=rows[0],rise=blend(1.25,3.4),wide=t>=5.32?1:0,pull=blend(6.25,7.56),turn=blend(7.26,9.49);
  const a=V(-15.28,-.81,6.37).lerp(V(-17.06,1.26,12.14),rise).lerp(V(-16.16,1.71,17.69),wide).lerp(V(-16.63,1.72,11.22),pull);
  const b=V(-15.16,-.54,12.64).lerp(V(-18.13,1.04,15.49),rise).lerp(V(-17.66,1.26,15.69),wide).lerp(V(-17.41,.88,15.60),pull);
  a.x+=.58*Math.sin(Math.PI*pull);
  const under=blend(8.01,9.77);
  a.lerp(V(ch.local[0]+2.04,ch.local[1]-1.44,ch.local[2]-3.62),under);
  b.lerp(V(ch.local[0],ch.local[1]-1.0,ch.local[2]),under);
  // Cut outside for the change of gravity. A fixed horizon keeps both
  // layers readable. Resume the inverted tracking shot only once feet land.
  const reveal=t>=7.28&&t<11.76;
  if(reveal){a.set(-16.57,.32,7.42);b.set(-15.08,-.12,16.02);}
  const eye=world(a),aim=world(b);cam.position.copy(eye);cam.up.set(0,1,0);cam.lookAt(aim);
  cam.quaternion.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),reveal?0:turn*Math.PI));
  if(t>=appear[0]){copied=true;active.committed=true}
  active.time=t;active.count=rows.length;
  return {time:t,cameraMode:reveal?'section':'follow',submersion:1-blend(1.30,2.52),phase:t>=duration?'complete':t<6.25?'approach':t<9.77?'cross':'emerge',rows,count:rows.length,first:true,copied,from:'upper',to:'lower',eye,aim,quaternion:cam.quaternion.clone(),up:V(0,1,0).applyQuaternion(cam.quaternion),fov:reveal?46:48+11*wide-8*pull,cameraTransit:t<2.6||t>7.2&&t<9.9};
 }
 function sample(time){
  if(!active)return null;const t=Math.max(active.time,clamp(time,0,duration)),from=active.from,to=from==='upper'?'lower':'upper';
  if(active.first)return arrival(t);
  const rows=[];
  for(let k=0;k<6;k++){
   const id=IDs[k],start=opts.startFaces?.[id]||(['aye','ji'].includes(id)?'lower':'upper');
   const rf=from==='upper'?start:(start==='upper'?'lower':'upper'),rt=rf==='upper'?'lower':'upper';
   rows.push({id:'orig:'+id,...pose(id,k,rt,rf,t)},{id:'mirror:'+id,...pose(id,k,rf,rt,t,true)});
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
 try{cast.update(rig,{position:q.foot,yaw:yawBase+q.yaw,layer:dryFace,kind:q.kind,amount:q.swim?q.swimAmount:q.amount??1,time,force:!!feet||q.offer>0,visible});}
 finally{actor.stairFootOverride=null;}if(q.edge!=null){rig.rotation.set(-Math.PI*q.edge,yawBase,0,'YXZ');rig.rotateY(q.yaw);}
 else rig.rotation.set(0,yawBase+q.yaw,q.roll,'YXZ');rig.updateWorldMatrix(true,true);
 if(q.swim){const head=cast.native(rig).head.getWorldPosition(new T.Vector3());rig.position.y+=(q.swimHeadY-head.y)*q.swimAmount;rig.updateWorldMatrix(true,true);}
 if(q.offer>0){
  const palm=cast.handWorld(rig,q.hand).lerp(q.palm,q.offer);
  const prior=actor.handPoseOverride;
  // The inside hand has full IK authority even as swimming and crouching
  // fade out. Preserve all other native overrides and the rig's arm length.
  actor.handPoseOverride={...prior,[q.hand]:{curl:.83*q.offer}};
  try{cast.pose(rig,{kind:q.kind,amount:q.swim?q.swimAmount:q.amount,time,hand:q.hand,handTargetWorld:palm,force:true});}
  finally{actor.handPoseOverride=prior;}
  rig.updateWorldMatrix(true,true);
 }
 }
 global.EP07OpeningWaterGate={build,create,stair,footHeight,stairFootOverride,applyActor,IDs,SPAWN_X};
})(typeof window!=='undefined'?window:globalThis);
