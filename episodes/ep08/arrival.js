'use strict';
// Opening marks in metres, in role order. The player resumes at Lin's actual
// landing point after the last crossing. These are not the city entrance marks.
const arrivalMarks08=[
 [1.28,.55,2.027],[-1.4,1.01,1.27],[4,1.43,-1.41],[-.26,.9,1.18],
 [3.12,2.5,-2.46],[5.8,.93,-1.32],[2.76,4.30,.26]
].map(([x,z,yaw])=>({x,z,yaw}));

function arrivalTracks08(){
 const smooth=x=>(x=clamp(x,0,1),x*x*(3-2*x));
 const ramp=(x,a,b)=>smooth((x-a)/(b-a));
 const spin=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;
 const point=(x,z)=>({x,z}),mix=(a,b,u)=>point(a.x+(b.x-a.x)*u,a.z+(b.z-a.z)*u);
 const yaw=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
 // Arc-length sampling, with small quadratic turns inside the clear aisle.
 // The same swept disc used by the controller tests these arcs in arrival-tests.js.
 function leg(start,time,speed,waypoints,face){
  const points=[start],scale=.28;
  for(let i=0;i<waypoints.length-1;i++){
   const a=points.at(-1),b=waypoints[i],c=waypoints[i+1];
   const r=Math.min(scale,.39*distance(a,b),.39*distance(b,c));
   const p=mix(b,a,r/distance(b,a)),q=mix(b,c,r/distance(b,c));
   for(let j=0;j<=8;j++){
    const f=j/8;
    points.push(mix(mix(p,b,f),mix(b,q,f),f))
   }
  }
  points.push(waypoints.at(-1));
  const s=[0];
  for(let j=1;j<points.length;j++)s.push(s[j-1]+distance(points[j-1],points[j]));
  const length=s.at(-1),ease=.41,span=length/speed+ease;
  function sample(d){
   const x=clamp(d,0,length);
   let k=1;while(k<s.length-1&&s[k]<x)k++;
   return mix(points[k-1],points[k],(x-s[k-1])/(s[k]-s[k-1]))
  }
  const direction=d=>yaw(sample(d-.39),sample(d+.39));
  return {start:time,end:time+span,points,length,sample,direction,
   pose(t){
    const u=clamp(t-time,0,span),w=span-u;
    const d=u<ease?.5*speed*u*u/ease:w<ease?length-.5*speed*w*w/ease:speed*(u-ease*.5);
    const p=sample(d),dir=direction(d);
    return {...p,d,along:d,leg:this,angle:spin(dir,face,ramp(t-time,span-.34,span+.30)),stride:smooth(Math.min(u,w)/ease)}
   }}
 }
 function cast(id,x,z,facing,stages){
  const root=actor(id,x,z,facing,'arrival');
  root.userData.live=true;
  for(const leg of root.userData.arrivalRig.legs)leg.footX=leg.ankle.x;
  let pos=point(x,z);
  const legs=stages.map(([start,speed,wps,dir])=>{
   const path=leg(pos,start,speed,wps,dir);
   pos=wps.at(-1);return path
  });
  const item={id,root,legs,pose(t){
   let p={x,z,d:0,angle:facing,stride:0};
   for(const l of legs){
    if(t<l.start-.42)break;
    const prev=p;p=l.pose(t);p.d+=prev.d;
    p.angle=spin(prev.angle,p.angle,ramp(t,l.start-.42,l.start+.08));
    if(t<=l.end)break
   }
   return p
  }};
  return item
 }
 // A stance foot stays at its own arc-length station even if the pelvis
 // has started to turn. Solve the knee again without stretching the bones.
 function step(root,p,look,tilt){
  const {scale,legs}=root.userData.arrivalRig,s=Math.sin(p.angle),c=Math.cos(p.angle);
  for(const leg of legs)leg.shadow.position.x=leg.ankle.x=leg.footX;
  root.userData.walk(p.d,p.stride,look,tilt);
  if(!p.stride)return;
  for(const leg of legs){
   const {shoe,shadow,ankle,upper,lt,l,thigh,shin,k}=leg;
   const d=clamp(p.along+shoe.position.z*scale,0,p.leg.length);
   const a=p.leg.direction(d),q=p.leg.sample(d);
   const x=(q.x-p.x)/scale+shoe.position.x*Math.cos(a);
   const z=(q.z-p.z)/scale-shoe.position.x*Math.sin(a);
   const weight=p.stride;
   const goal=v3(c*x-s*z,ankle.y,s*x+c*z);
   ankle.lerp(goal,weight);
   const reach=Math.sqrt(Math.max(0,(lt+l)**2-(upper.y-ankle.y)**2));
   const r=Math.hypot(ankle.x-upper.x,ankle.z-upper.z);
   if(r>reach){
    ankle.x=upper.x+(ankle.x-upper.x)*reach/r;
    ankle.z=upper.z+(ankle.z-upper.z)*reach/r
   }
   shoe.position.x=shadow.position.x=ankle.x;
   shoe.position.z=ankle.z;shadow.position.z=ankle.z+.055;
   shoe.rotation.y+=spin(p.angle,a,weight)-p.angle;
   const n=ankle.clone().sub(upper),dist=n.length();n.normalize();
   const along=(lt*lt-l*l+dist*dist)/(2*dist);
   const bend=v3(0,0,1).addScaledVector(n,-n.z).normalize();
   k.copy(upper).addScaledVector(n,along).addScaledVector(bend,Math.sqrt(Math.max(0,lt*lt-along*along)));
   thigh.quaternion.setFromUnitVectors(v3(0,1,0),k.clone().sub(upper).normalize());
   shin.position.copy(k);shin.quaternion.setFromUnitVectors(v3(0,1,0),ankle.clone().sub(k).normalize())
  }
 }
 return {ramp,spin,point,cast,step,yaw}
}

function arrival08(){
 const {axis:Z,centres:[x0,x1,x2],driver,threshold}=layout.train;
 const {keyRing:key,keyShadow:shadow}=layout,marks=arrivalMarks08;
 const ringSeat=key.position.clone(),duration=43,dropAt=30.86;
 const {ramp,spin,point,cast,step,yaw}=arrivalTracks08();
 const exit=(i,t,v,points)=>[t,v,[...points,marks[i]],marks[i].yaw];
 const A=point(x0,Z),B=point(x1,Z);
 const actors=[
  cast(0,-.54,Z-1.05,.16,[exit(0,32.1,1.57,[A,point(0,-1.72),point(.83,-.72)])]),
  cast(1,.76,Z+1.18,-1.14,[exit(1,30.95,1.52,[point(.08,-3.70),point(.08,-2.25),point(-.89,-1.15)])]),
  cast(2,x1+.65,Z+1.14,-.97,[exit(2,31.25,1.56,[point(x1,-3.7),point(x1,1.43)])]),
  cast(3,x2+.89,Z,-PI*.5,[
   [1.62,1.754,[point(driver,Z)],-PI*.5],
   exit(3,32.11,1.77,[A,point(0,-1.84)])]),
  cast(4,x1-.43,Z-1.06,.46,[exit(4,32.26,1.66,[B,point(x1,2.50)])]),
  cast(5,x2-.36,Z+1.13,-.19,[exit(5,31.03,1.68,[point(x2,-3.96),point(x2,.93)])]),
  cast(6,x2+2.5,Z,-PI*.5,[
   [6.25,1.61,[point(2.78,Z)],-1.47],
   [22.08,1.63,[A,point(x0,-1.65),point(1.49,-1.65),point(1.49,.18),point(3.19,.18)],PI],
   exit(6,32.18,1.35,[point(2.33,1.19)])])
 ];
 // The key ring is a single object, present in the hand or on the cushion.
 // Its cast visibility is switched in the same pass as the observation tools.
 const entry={lifted:true};
 (layout.carried??=[]).push({entry,item:key,base:shadow});
 const blob=key.children.find(o=>o.isMesh&&o.material.isMeshBasicMaterial);
 const teacher=actors[6].root,rig=teacher.userData.arrivalRig;
 const {torso,scale}=rig,arm=rig.arms.find(a=>a.s===-1);
 // End of the second finger in cast.js, including the distal phalanx tilt.
 function tip(a){
  const reach=.054*.65;
  return group(-a.s*(.008+reach*Math.sin(.24)),.079+.054*.38+reach*Math.cos(.24),-.008,a.hand)
 }
 const finger=tip(arm);
 const hook=v3(0,.007,-.026);
 const datum=ringSeat.clone().add(hook);
 const fixed=v3(3.19,0,.18);
 const seatContact=v3(fixed.x-datum.x,datum.y,fixed.z-datum.z).divideScalar(scale);
 const axis=v3(0,1,0),X=v3(1,0,0);
 const offset=(tip,dir)=>tip.position.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(axis,dir));
 // All three bones are rigid. The target is measured in the torso frame.
 function aim(a,p,dir,pole){
  const d=p.clone().sub(a.shoulder),l=d.length(),u=a.elbow.distanceTo(a.shoulder),v=a.wrist.distanceTo(a.elbow);
  d.normalize();
  const k=(u*u-v*v+l*l)/(2*l),r=Math.sqrt(Math.max(0,u*u-k*k));
  const joint=pole.clone().addScaledVector(d,-pole.dot(d)).normalize().multiplyScalar(r).addScaledVector(d,k);
  a.upper.quaternion.setFromUnitVectors(axis,joint.clone().normalize());
  a.lower.position.copy(a.shoulder).add(joint);
  a.lower.quaternion.setFromUnitVectors(axis,p.clone().sub(a.lower.position).normalize());
  a.hand.position.copy(p);
  a.hand.quaternion.setFromUnitVectors(axis,dir);
  return Math.max(Math.abs(joint.length()-u),Math.abs(a.lower.position.distanceTo(p)-v))
 }
 function lean(f){
  const theta=1.30*f;
  torso.rotation.x=theta;
  torso.position.set(0,.931*(1-Math.cos(theta)),-.931*Math.sin(theta));
  return theta
 }
 function shoulder(theta){
  return arm.shoulder.clone().applyAxisAngle(X,theta).add(torso.position)
 }
 const down=v3(0,-.947,.321).normalize();
 const rest=v3(-.027,-.479,.129),finish=seatContact.clone().sub(shoulder(lean(1)))
  .sub(offset(finger,down.clone().applyAxisAngle(X,-1.30)).applyAxisAngle(X,1.30));
 lean(0);
 const floorMark={x:ringSeat.x,y:ringSeat.y,z:ringSeat.z};
 function place(t){
  const bob=torso.position.y,f=ramp(t,29.56,dropAt)*(1-ramp(t,31.13,32.09)),theta=lean(f);
  torso.position.y+=bob;
  const held=t<dropAt;
  if(f>0||held){
   const wrist=shoulder(theta).add(rest.clone().lerp(finish,f)).sub(torso.position).applyAxisAngle(X,-theta);
   const pole=v3(-.6,-.5,-.85).applyAxisAngle(X,-theta);
   api.armError=aim(arm,wrist,down.clone().applyAxisAngle(X,-theta),pole)
  }else api.armError=0;
  entry.lifted=held;
  if(held){
   const sway=.053*Math.sin(t*8)*actors[6].p.stride;
   key.rotation.set(PI*.5*(1-ramp(t,29.82,30.77))+sway,0,0);
   key.position.copy(finger.getWorldPosition(v3())).sub(hook.clone().applyQuaternion(key.quaternion));
  }else{key.rotation.set(0,0,0);key.position.copy(floorMark)}
  shadow.visible=!held;if(blob)blob.visible=!held;
 }
 // The six wrist seals fade in sequence. Lin tries his wrist twice.
 const sigils=actors.slice(0,6).map(({root},i)=>{
  const a=root.userData.arrivalRig.arms.find(x=>x.s===-1);
  const tab=group(0,a.wrist.distanceTo(a.elbow)-.007,0,a.lower);
  cyl(0,0,0,.047,.021,'steel',.047,tab);
  const m=new THREE.MeshBasicMaterial({color:'#f9d595',transparent:true});
  const ring=mesh(new THREE.TorusGeometry(.047,.003,6,24),m,0,0,0,tab);ring.rotation.x=PI*.5;
  return {tab,m,ring}
 });
 const arms=actors[0].root.userData.arrivalRig.arms;
 const left=arms.find(a=>a.s===-1),right=arms.find(a=>a.s===1);
 const pad=group(0,0,0,sigils[0].tab),indexTip=tip(right);
 function press(t){
  const k=ramp(t,.08,.87)*(1-ramp(t,2.23,3.05));
  if(!k)return;
  const tap=ramp(t,.95,1.14)*(1-ramp(t,1.16,1.34))+ramp(t,1.58,1.77)*(1-ramp(t,1.79,1.97));
  function lift(a,goal,d){
   const wrist=a.wrist.clone().lerp(goal,k),dir=v3(0,-1,.23).lerp(d,k).normalize();
   api.armError=Math.max(api.armError,aim(a,wrist,dir,v3(.76*a.s,-1,-.35)))
  }
  lift(left,v3(-.049,1.166,.294),v3(.975,.093,.201));
  const inv=left.lower.quaternion.clone().invert(),dir=v3(-.51,-.86,.05).normalize();
  pad.position.copy(axis).applyQuaternion(inv);pad.position.y=0;pad.position.setLength(.047);
  const target=pad.position.clone().add(sigils[0].tab.position).applyQuaternion(left.lower.quaternion)
   .add(left.lower.position).sub(offset(indexTip,dir));
  target.y+=.075*(1-tap);
  lift(right,target,dir)
 }
 // The head leads a larger body turn. Everyone looks at Xu during her
 // answer, then checks a companion before returning to the exit heading.
 const listeners=actors.slice(0,6).map((a,i)=>{
  const from=a.pose(17.5),to=actors[6].pose(20),base=a.root.userData.arrivalRig.head.rotation.y;
  const friend=actors[[1,0,4,0,2,2][i]].pose(29),exit=a.legs.at(-1);
  const begin=[17.77,16.16,18.67,16.42,18.46,19.02][i],end=[19.11,17.92,20.31,18.48,20.64,21.08][i];
  const turn=spin(0,yaw(from,to)-from.angle-base,1);
  const neck=clamp(turn*.39,-.41,.41);
  const torso=from.angle+turn-neck,peer=yaw(from,friend);
  const glance=clamp(spin(0,peer-torso-base,1),-.49,.49);
  const turnOut=spin(torso,peer-base-glance,1);
  return (t,p)=>{
   if(t<begin||t>=exit.start+.08)return 0;
   const check=ramp(t,24.4+i*.24,27.1+i*.24);
   const leave=ramp(t,exit.start-.73,exit.start+.08);
   const angle=spin(from.angle,torso,ramp(t,begin+.14,end))+(turnOut-torso)*check;
   p.angle=spin(angle,exit.direction(0),leave);
   return (neck*ramp(t,begin,end-.27)*(1-check)+glance*check)*(1-leave)
  }
 });
 function at(t){
  for(const a of actors){
   const p=a.pose(t),r=a.root;
   const look=a.id===6?.419*ramp(t,17,17.7)*(1-ramp(t,21.4,21.9)):listeners[a.id](t,p);
   a.p=p;r.position.set(p.x,0,p.z);r.rotation.y=p.angle;
   const tilt=a.id===0?.55*ramp(t,.14,.63)*(1-ramp(t,2.14,2.95)):0;
   step(r,p,look,tilt)
  }
  for(const [i,s] of sigils.entries()){
   s.m.opacity=1-ramp(t,.36+i*.29,.89+i*.29);s.ring.visible=s.m.opacity>.001
  }
  place(t);press(t);
  renderer.shadowMap.needsUpdate=true;dirty=true;api.time=t;api.done=t>=duration;
  return api
 }
 function frame(t){
  const zhou=actors[3].p,teacher=actors[6].p;
  let name,shot;
  if(t<.83){name='三门齐开';shot=layout.shots[0].slice(1)}
  else if(t<2.9){name='腕环';shot=[.13,1.433,-5.44,-.49,1.234,-6.104,31]}
  else if(t<14.23){name='越过三节';shot=[zhou.x+1.84,1.59,Z+.016,zhou.x-.194,1.42,Z,56]}
  else if(t<16.13){name='空驾驶室';shot=[-3.61,1.692,Z+.553,-5.684,1.242,Z-.091,55]}
  else if(t<17.8){name='站牌';shot=[-.325,1.57,-3.845,0,3.455,8.43,33]}
  else if(t>=20.86&&t<21.73){name='陈默';shot=[6.65,1.62,Z+.03,9.07,1.47,-4.21,43]}
  else if(t<22.33){name='问答';shot=[-2.52,1.551,Z+.015,1.28,1.318,Z+.21,54]}
  else if(t<26.52){name='接驳板';shot=[-2.61,1.622,.867,teacher.x,1.037,teacher.z,47]}
  else if(t<29.8){name='长椅';shot=[.297,1.356,1.902,teacher.x,1.02,teacher.z,46]}
  else if(t<32.1){name='放下钥匙';shot=[4.03,.812,.58,3.39,.547,-.45,40]}
  else if(t<37.48){name='分流';shot=[5.84,2.733,3.16,7.13,1.09,-3.97,81]}
  else {name='集合';shot=[-3.29,1.49,4.33,1.969,1.025,.94,48]}
  orient(shot);camera.fov=shot[6]||54;camera.updateProjectionMatrix();
  return name
 }
 function line(t){
  if(t<14.23)return '';
  if(t<16.13)return '周之之　那它刚才是谁开的？';
  if(t<17.8)return '';
  if(t<19.75)return '阿野　这次又是什么？抓人？跑步？还是谁先按错一个按钮？';
  if(t<20.86)return '徐主任　这次没有人追你们。';
  if(t<21.65)return '陈默　那怎么判定？';
  if(t<22.56)return '徐主任　我不知道。';
  return t>=dropAt&&t<34.98?'徐主任　门在里面。想走的时候，自己找。':''
 }
 const api=layout.arrival={duration,dropAt,lead:marks[0],marks,actors,at,camera:frame,line,entry,hook,key,shadow,finger,
  threshold,ringSeat,pad,indexTip,sigils,armError:0,time:0,done:false};
 return at(0)
}

// The station and city share the same coordinate frame. Four approach lanes
// merge into the opening between the two glass panels (z = 8.60 m).
const cityMarks08=Array.from({length:7},(_,i)=>{
 const x=i===6?4.87:(i-2.5)*1.18;
 return {x,z:18.85,yaw:Math.atan2(-x,26.83-18.85)}
});
function cityWalk08(start={x:3.4,z:.19}){
 const {cast,point,ramp,step}=arrivalTracks08(),marks=cityMarks08;
 const lanes=[
  [1.76,1.50,-1.84],[.93,1.44,-1.28],[1.61,1.45,-.64],
  [1.08,1.42,-.32],[.77,1.51,.73],[1.84,1.54,1.52],[.43,1.34,1.71]
 ];
 const actors=lanes.map(([time,speed,x],i)=>{
  const from=i?arrivalMarks08[i]:start;
  const waypoints=[point(x,7.37),point(x,9.64),marks[i]];
  return cast(i,from.x,from.z,i?from.yaw:Math.atan2(3.4-start.x,-.49-start.z),
   [[time,speed,waypoints,marks[i].yaw]])
 });
 const duration=17,lightAt=16.02;
 function at(t){
  for(const a of actors){
   const p=a.pose(t),r=a.root;
   a.p=p;r.position.set(p.x,0,p.z);r.rotation.y=p.angle;
   const look=(a.id%2?-.53:.53)*ramp(p.z,11.3,13)*(1-ramp(p.z,14.8,16.3));
   step(r,p,look,-.27*ramp(t,lightAt+a.id*.057,lightAt+.57+a.id*.057))
  }
  if(layout.screenGroup)layout.screenGroup.visible=t>=lightAt;
  renderer.shadowMap.needsUpdate=true;dirty=true;api.time=t;api.done=t>=duration;
  return api
 }
 function frame(t){
  let title,shot;
  if(t<3.4){title='离站';shot=[-4.78,2.3,6.81,1.26,1.04,3.03,60]}
  else if(t<6.73){title='玻璃廊';shot=[-.45,1.708,13.62,.32,1.08,7.17,56]}
  else if(t<9.38){title='蒸笼';shot=[-2.73,1.56,12.34,-4.83,1.54,14.48,48]}
  else if(t<12.21){title='无人公交';shot=[4.05,1.46,13.082,10.61,1.88,15.25,53]}
  else{title='屏幕前';shot=[.2,2.37,11.11,0,2.42,23.28,45]}
  orient(shot);camera.fov=shot[6];camera.updateProjectionMatrix();
  return title
 }
 const api=layout.arrival={duration,lightAt,marks,lead:marks[0],actors,at,camera:frame,line:()=>'',time:0,done:false};
 return at(0)
}
