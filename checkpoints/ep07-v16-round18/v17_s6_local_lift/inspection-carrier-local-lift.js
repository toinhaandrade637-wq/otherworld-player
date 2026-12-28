/* A22.08 same inspection bucket, two photographed local rails. The unseen
 * inter-island transport route is deliberately NOT modeled or represented
 * as continuous movement. No score, route or identity outcome is emitted. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP07InspectionCarrier=api;})(globalThis,function(){'use strict';
function create(T){
 const steel=new T.MeshStandardMaterial({name:'weathered inspection rail',color:0x536266,roughness:.71,metalness:.58}), iron=new T.MeshStandardMaterial({name:'oxidized steel',color:0x40484a,roughness:.85,metalness:.55}), floor=new T.MeshStandardMaterial({name:'wet bucket bottom',color:0x686f71,roughness:.76,metalness:.45}), painted=new T.MeshStandardMaterial({name:'physically transferred red pigment',color:0xca322b,roughness:.7,metalness:0});
 const v=(...p)=>new T.Vector3(...p),stations=new Map();let owner=0,p=1,pigment=false,trace=[],sign=null,transport=null;
 const body=new T.Group();body.name='A22.08 unique inspection bucket';
 const mesh=(g,geo,mat,pos)=>{let o=new T.Mesh(geo,mat);o.position.set(...pos);o.castShadow=o.receiveShadow=true;g.add(o);return o;};
 const box=(g,pos,dim,mat=steel)=>mesh(g,new T.BoxGeometry(...dim),mat,pos);
 const beam=(g,a,b,w,d=w,mat=steel)=>{let A=v(...a),B=v(...b),D=B.clone().sub(A),o=box(g,A.clone().lerp(B,.5).toArray(),[w,D.length(),d],mat);o.quaternion.setFromUnitVectors(v(0,1,0),D.normalize());return o;};
 const marker=(g,name,pos)=>{let o=new T.Object3D();o.name=name;g.add(o);o.position.set(...pos);return o;};
 const railY=5.05, bottomY=2.584, lipZ=.63, floorW=1.20,floorD=1.26,floorY=bottomY+.039+.085;
 // One adult maintenance carrier. 1.20 × 1.26 m floor, 1.06m high
 // guards and 0.44m seat; open side at the boarding end is a real hinged gate.
 // Rail center now aligned with the center of mass, not at the paint lip.
 const plate=box(body,[0,bottomY+.039+.0425,0],[floorW,.085,floorD],floor);plate.name='adult load bearing floor';
 for(let z of [-.49,.49])box(body,[0,bottomY+.039+.11,z],[1.14,.055,.07],iron).name='underside frame beam embedded in deck';
 for(let x of [-.54,.54])box(body,[x,bottomY+.039+.11,0],[.06,.055,1.15],steel);
 // Real supported trolley: flanged running wheels either side of web.
 box(body,[0,railY-.23,0],[.51,.19,.39],iron).name='adult trolley crossmember';
 const wheelMeshes=[];for(const z of [-.057,.057])for(const x of [-.18,.18]){let w=mesh(body,new T.CylinderGeometry(.055,.055,.026,24),iron,[x,railY+.012,z]);w.rotation.x=Math.PI/2;w.name='inspection_wheel';wheelMeshes.push({w,side:z,axle:x});}
 for(const z of [-.17,.17])box(body,[0,railY-.105,z],[.52,.19,.028],iron);
 const axles=[];for(let x of [-.18,.18])for(let side of [-1,1]){let bar=beam(body,[x,railY+.012,.037*side],[x,railY+.012,.171*side],.018,.018,iron);bar.name='outside stub wheel axle';axles.push({x,side,bar});}
 // Rigid swing frame/yoke reaches side posts, leaving headroom in middle.
 for(let x of [-.52,.52])for(let z of [-.55,.55]){beam(body,[x,floorY,z],[x,floorY+1.06,z],.045,.045,iron);beam(body,[x,floorY+1.06,z],[x*.34,railY-.31,z*.28],.045,.045,iron);}
 for(let z of [-.55,.55]){
  for(let h of [.56,1.06])beam(body,[-.52,floorY+h,z],[.52,floorY+h,z],.042,.042,steel);
  box(body,[0,floorY+.095,z],[1.08,.19,.035],steel);
 }
 for(let h of [.56,1.06])beam(body,[-.52,floorY+h,-.55],[-.52,floorY+h,.55],.042,.042,steel);
 box(body,[-.52,floorY+.095,0],[.035,.19,1.10],steel);
 // Seat on the closed end of this one carrier; front approach keeps a
 // useable 0.72m clear standing/turning bay.
 box(body,[-.415,floorY+.388,0],[.225,.055,.62],floor).name='adult fold-style service seat';
 const frontSeat=box(body,[-.264,floorY+.366,0],[.12,.052,.62],floor);frontSeat.rotation.z=-.22;frontSeat.name='adult rounded front seat lip';
 for(let z of [-.24,.24]){beam(body,[-.47,floorY+.035,z],[-.47,floorY+.36,z],.035,.035,iron);beam(body,[-.47,floorY+.12,z],[-.22,floorY+.34,z],.035,.035,iron);}
 box(body,[-.535,floorY+.67,0],[.05,.37,.58],steel).name='adult seat back';
 const gate=new T.Group();gate.name='actual hinged inspection gate';gate.position.set(.52,floorY,-.55);body.add(gate);
 for(let h of [.56,1.06])beam(gate,[0,h,0],[0,h,1.10],.042,.042,steel);
 for(let z of [0,1.10])beam(gate,[0,.08,z],[0,1.06,z],.042,.042,steel);
 box(gate,[0,.12,.55],[.035,.15,1.08],steel);box(gate,[0,.86,1.08],[.095,.08,.13],iron).name='gate positive latch';
 box(body,[0,bottomY+.0195,.596],[.115,.039,.068],iron).name='replaceable paint-contact steel toe shoe';
 const contact=marker(body,'bucket_bottom_actual_contact',[0,bottomY,lipZ]);
 const red=box(body,[0,bottomY-.0008,.596],[.105,.0016,.067],painted);red.visible=false;red.name='contact acquired red trace only';
 const localPaths={
  // Offset predecessor origin .392m away from board to preserve the exact
  // existing contact on the north edge while widening the carrier.
  5:[[5.08,0,20.918],[8.65,0,20.918],[9.89,0,22.16],[9.892,0,27.35]],
  6:[[5.45,0,27.45],[5.45,0,22.75],[4.7,0,22.0],[2.85,0,20.90]]
 };
 function curveOf(points){const V=points.map(q=>v(...q));let parts=[];for(let i=0;i<V.length-1;i++){let A=V[i],B=V[i+1];if(i===0){};parts.push(new T.LineCurve3(A,B));}return parts;}
 function at(s,p){let d=stations.get(s).curve.getPointAt(Math.max(0,Math.min(1,p)));return d;}
 function register(s,m){
  if(stations.has(s))return stations.get(s);if(![5,6].includes(s)||!m?.group)throw Error('actual stage geometry required');
  let g=new T.Group();g.name='A22.08_inspection_rail_B_'+s;g.position.y=-2.45;g.rotation.z=Math.PI;m.group.add(g);
  const curve=new T.CatmullRomCurve3(localPaths[s].map(q=>v(...q)),false,'centripetal');
  // One curved rail and underside running flange. Constant center height.
  const segments=[];for(let i=0;i<72;i++)segments.push([curve.getPointAt(i/72),curve.getPointAt((i+1)/72)]);
  segments.unshift([curve.getPointAt(0).addScaledVector(curve.getTangentAt(0),-.31),curve.getPointAt(0)]);segments.push([curve.getPointAt(1),curve.getPointAt(1).addScaledVector(curve.getTangentAt(1),.31)]);
  for(const [A,B] of segments){const d=B.clone().sub(A),mid=A.clone().lerp(B,.5),a=-Math.atan2(d.z,d.x);
   for(const [y,h,w] of [[railY,.11,.028],[railY-.065,.043,.155],[railY+.065,.035,.135]]){const b=box(g,[mid.x,y,mid.z],[d.length()+.006,h,w],steel);b.rotation.y=a;b.name=y<railY?'inspection_running_flange':y>railY?'inspection_upper_flange':'inspection_vertical_web';}
  }
  // Heavy column outside sign turning/bypass and the maintenance stairs.
  let columns=s===5?[[11.2,22.55],[11.2,27.85]]:[[6.9,22.75],[6.9,27.8]];
  for(const [x,z] of columns){box(g,[x,.06,z],[.58,.12,.58],floor).name='rail footing';box(g,[x,(railY+.40)*.5,z],[.19,railY+.40,.22],iron).name='rail upright';beam(g,[x,railY+.28,z],[x-1.45,railY+.28,z],.16,.19);beam(g,[x,railY-.8,z],[x-.65,railY+.23,z],.09,.11);beam(g,[x-1.45,railY+.25,z],[x-1.45,railY+.081,z],.07,.09);}
  if(s===5){beam(g,[11.2,railY+.30,22.55],[5.08,railY+.30,20.918],.19,.21);beam(g,[11.2,railY+.10,22.55],[7.75,railY+.30,21.85],.12,.12);beam(g,[5.08,railY+.30,20.918],[5.08,railY+.081,20.918],.12,.10);}
  else{beam(g,[6.9,railY+.30,22.75],[2.85,railY+.30,20.9],.17,.19);beam(g,[2.85,railY+.30,20.9],[2.85,railY+.081,20.9],.12,.10);}
  // Actual stationary access platform at the local rail endpoint. No
  // spanning track between islands. It is physically separate from scoring.
  const end=curve.getPointAt(1),dir=curve.getTangentAt(1),norm=v(-dir.z,0,dir.x),landing=new T.Group();landing.name='adult carrier fixed landing';landing.position.set(end.x,0,end.z);landing.rotation.y=-Math.atan2(dir.z,dir.x);g.add(landing);
  box(landing,[1.241,floorY-.075,0],[1.281,.15,1.40],floor).name='fixed landing top deck';
  const threshold=new T.Group();threshold.name='hinged bridge sill';threshold.position.set(.665,floorY,0);landing.add(threshold);box(threshold,[-.052,.009,0],[.104,.018,.94],iron).name='real fold-over threshold plate';threshold.rotation.z=-Math.PI/2;
  for(let side of [-1,1]){if(s===6&&side===-1)continue;for(let h of [.55,1.04])beam(landing,[.66,floorY+h,side*.67],[1.87,floorY+h,side*.67],.036,.036,steel);for(let x of [.74,1.81])beam(landing,[x,floorY,side*.67],[x,floorY+1.04,side*.67],.043,.043,iron);}
  const localPoint=(x,z)=>[end.x+dir.x*x+norm.x*z,0,end.z+dir.z*x+norm.z*z];
  const landCenter=localPoint(1.24,0);
  // Two landing columns founded in actual shore, avoiding the carrier
  // running envelope. At six the small service stair turns landwards.
  let stairStart=s===5?localPoint(1.88,0):[landCenter[0]-.40,0,landCenter[2]+.68],stairDir=s===5?[dir.x,dir.z]:[.21,Math.sqrt(1-.21*.21)],normal=[-stairDir[1],stairDir[0]];
  if(s===6){
   // Northward turn: this patch is joined to the landing's north edge,
   // not a free-standing plate in the water.
   box(g,[stairStart[0],floorY-.075,stairStart[2]-.18],[1.27,.15,.70],floor).name='six landing turn plate';
  }
  // Fixed landing deck carried by steel underframe tied into stair posts.
  for(let sign of [-1,1]){let a=localPoint(1.0,sign*.55),b=[stairStart[0]+normal[0]*.55*sign,0,stairStart[2]+normal[1]*.55*sign];
   beam(g,[a[0],floorY-.19,a[2]],[b[0],floorY-.19,b[2]],.12,.18,iron).name='landing carrying underframe';
   if(s===5){box(g,[a[0],(floorY-.20)*.5,a[2]],[.12,floorY-.20,.12],iron).name='landing foundation post';box(g,[a[0],.045,a[2]],[.29,.09,.29],floor);}
  }
  const stairWidth=1.12,ny=s===5?.10:0,steps=Math.ceil((floorY-ny)/.175),riser=(floorY-ny)/steps,tread=.29;
  for(let j=0;j<steps;j++){let d=(j+.5)*tread,Y=floorY-j*riser,xx=stairStart[0]+stairDir[0]*d,zz=stairStart[2]+stairDir[1]*d;
   let o=box(g,[xx,Y-.065,zz],[stairWidth,.13,tread+.012],floor);o.rotation.y=Math.atan2(stairDir[0],stairDir[1]);o.name='adult landing stair tread';
  }
  for(let sign of [-1,1]){const a=[stairStart[0]+normal[0]*.55,floorY,stairStart[2]+normal[1]*.55],b=[a[0]+stairDir[0]*steps*tread,ny,a[2]+stairDir[1]*steps*tread];
   beam(g,[a[0],a[1]-.15,a[2]],[b[0],b[1]-.06,b[2]],.13,.22,iron);
   for(let h of [.55,1.05])beam(g,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.035,.035,steel);
   for(let j=0;j<=steps;j+=4){let x=a[0]+stairDir[0]*j*tread,z=a[2]+stairDir[1]*j*tread,Y=floorY-j*riser;beam(g,[x,Y,z],[x,Y+1.05,z],.042,.042,iron);}
   for(let j of [0,steps-5]){let x=a[0]+stairDir[0]*j*tread,z=a[2]+stairDir[1]*j*tread,Y=floorY-j*riser;box(g,[x,Y*.5,z],[.09,Y,.12],iron).name='landing stair support';box(g,[x,.03,z],[.30,.06,.30],floor);}
  }
  // Landing guard on six's unused side, its north side remains open.
  let endPts={gate:localPoint(.60,0),landing:landCenter,stairStart,stairEnd:[stairStart[0]+stairDir[0]*steps*tread,ny,stairStart[2]+stairDir[1]*steps*tread],floorY};
  stations.set(s,{g,curve,landing,threshold,endPts});if(s===5)sign=m.stationSign;return stations.get(s);
 }
 function carriageWheelPose(s,p){return carriageWheelPoseCurve(stations.get(s).curve,p);}
 function carriageWheelPoseCurve(curve,p){
  const L=curve.getLength(),centre=curve.getPointAt(p),inverse=body.quaternion.clone().invert();
  // Individual bogie axles sample true rail arclength, including terminal
  // extensions, so their narrow treads cannot side-scrub at the corner.
  function sample(distance){let t=distance/L,cl=Math.min(1,Math.max(0,t)),a=curve.getPointAt(cl),dir=curve.getTangentAt(cl);a.addScaledVector(dir,distance-L*cl);return{a,dir};}
  for(let a of axles){const {a:q,dir}=sample(p*L+a.x),perp=v(-dir.z,0,dir.x),axis=perp.clone().applyQuaternion(inverse),local=q.clone().addScaledVector(perp,.104*a.side).sub(centre).applyQuaternion(inverse);a.bar.position.set(local.x,railY+.012,local.z);a.bar.quaternion.setFromUnitVectors(v(0,1,0),axis);}
  for(let {w,side,axle} of wheelMeshes){let {a:q,dir}=sample(p*L+axle),perp=v(-dir.z,0,dir.x),axis=perp.clone().applyQuaternion(inverse),loc=q.addScaledVector(perp,side).sub(centre).applyQuaternion(inverse);w.position.set(loc.x,railY+.012,loc.z);w.quaternion.setFromUnitVectors(v(0,1,0),axis);w.rotateY((p*L)/.055);}
 }
 function place(s,q){if(!stations.has(s))return false;owner=s;p=Math.max(0,Math.min(1,q));const g=stations.get(s).g;if(body.parent!==g)g.add(body);body.position.copy(at(s,p));let tangent=stations.get(s).curve.getTangentAt(p);body.rotation.set(0,-Math.atan2(tangent.z,tangent.x),0);carriageWheelPose(s,p);gate.rotation.y=0;for(let r of stations.values())r.threshold.rotation.z=-Math.PI/2;body.visible=g.visible;g.updateWorldMatrix(true,true);return true;}
 function setGate(open){if(!owner||open&&p<.999999)return false;gate.rotation.y=open?-Math.PI/2:0;stations.get(owner).threshold.rotation.z=open?0:-Math.PI/2;stations.get(owner).g.updateWorldMatrix(true,true);body.updateWorldMatrix(true,true);return true;}
 function reset(){transport=null;gate.rotation.y=0;for(let r of stations.values()){r.threshold.rotation.z=-Math.PI/2;r.g.updateWorldMatrix(true,true);}owner=0;p=1;pigment=false;red.visible=false;trace=[];body.removeFromParent();return true;}
 function start(){if(owner!==0)return false;return place(5,1);}
 function travel(q){if(transport||!owner||Math.abs(q-p)>.050001||!Number.isFinite(q)||q<0||q>1)return false;return place(owner,q);}
 function rub(){if(owner!==5||p>1e-6||!sign?.state.text||sign.state.flip<.999||!sign.state.stamped)return false;const a=contact.getWorldPosition(v()),b=sign.paintEdge.getWorldPosition(v());const distance=a.distanceTo(b);if(distance>.008)return false;pigment=true;red.visible=true;trace.push({kind:'paint_contact',station:5,entity:body.uuid,distance,point:a.toArray()});return true;}
 function cutToSix(){if(transport||owner!==5||p<.999||!pigment||!stations.has(6))return false;trace.push({kind:'editorial_cut_unseen_transport_not_simulated',from:5,to:6,entity:body.uuid});return place(6,0);}
 // Isolated continuous transport candidate. Gate on actual pose and wheel
 // contact. This API never calls Game or writes scoring/answer state.
 function transportPose(frame,curve,q){let at=curve.getPointAt(q),tangent=curve.getTangentAt(q),rot=new T.Quaternion().setFromAxisAngle(v(0,1,0),-Math.atan2(tangent.z,tangent.x));frame.updateWorldMatrix(true,false);return{local:at,rotation:rot,world:frame.localToWorld(at.clone()),worldQ:frame.getWorldQuaternion(new T.Quaternion()).multiply(rot)};}
 function samePose(frame,curve,q){body.updateWorldMatrix(true,true);let d=transportPose(frame,curve,q),pos=body.getWorldPosition(v()).distanceTo(d.world),angle=body.getWorldQuaternion(new T.Quaternion()).angleTo(d.worldQ);return {ok:pos<=.003&&angle<=.025,pos,angle};}
 function beginTransport(frame,curve,verify){if(transport||owner!==5||!pigment||Math.abs(p-(stations.get(5).branchEntryP??.25))>.00001||!frame?.isObject3D||!curve||typeof verify!=='function')return false;let seam=samePose(frame,curve,0);if(!seam.ok||!verify(body))return false;frame.attach(body);transport={frame,curve,q:0,verify};trace.push({kind:'actual_branch_begin',entity:body.uuid,seam});return true;}
 function changeTransport(frame,curve,q,verify){if(!transport||!verify||!frame?.isObject3D||q<0||q>1)return false;let seam=samePose(frame,curve,q);if(!seam.ok||!verify(body))return false;frame.attach(body);transport={frame,curve,q,verify,canMove:transport.canMove};trace.push({kind:transport.canMove?'actual_local_six_frame_seam':'actual_transport_frame_seam',entity:body.uuid,seam});return true;}
 function beginLocalSix(frame,curve,verify,canMove){if(transport||owner!==6||!pigment||p<.999999||!canMove?.()||!frame?.isObject3D||!curve||typeof verify!=='function')return false;let seam=samePose(frame,curve,0);if(!seam.ok||!verify(body))return false;frame.attach(body);transport={frame,curve,q:0,verify,canMove};trace.push({kind:'actual_local_six_branch',entity:body.uuid,seam});return true;}
 function setLocalSixGate(open,frame,canOpen){return setLocalSixGatePosition(open?1:0,frame,canOpen);}
 function setLocalSixGatePosition(q,frame,canOpen){if(owner!==6||!transport||transport.frame!==frame||transport.q<.999999||!transport.canMove?.()||!canOpen?.()||!Number.isFinite(q)||q<0||q>1)return false;gate.rotation.y=-Math.PI/2*q;body.updateWorldMatrix(true,true);return true;}
 function transportMove(q,dt){if(!transport||transport.canMove&&!transport.canMove()||q<0||q>1||!Number.isFinite(q)||!(dt>0)||Math.abs(q-transport.q)*transport.curve.getLength()>1.6*dt+.001)return false;let old=body.position.clone(),rot=body.quaternion.clone(),previous=transport.q,pose=transportPose(transport.frame,transport.curve,q);body.position.copy(pose.local);body.quaternion.copy(pose.rotation);carriageWheelPoseCurve(transport.curve,q);body.updateWorldMatrix(true,true);if(!transport.verify(body)){body.position.copy(old);body.quaternion.copy(rot);carriageWheelPoseCurve(transport.curve,previous);body.updateWorldMatrix(true,true);return false;}transport.q=q;return true;}
 function finishTransport(verify){if(!transport||!pigment||!stations.has(6)||typeof verify!=='function')return false;const d=stations.get(6),seam=samePose(d.g,d.curve,0);if(!seam.ok||!verify(body))return false;trace.push({kind:'actual_transport_arrival_same_bucket',entity:body.uuid,seam});transport=null;return place(6,0);}
 return {register,start,travel,rub,cutToSix,reset,beginTransport,changeTransport,transportMove,finishTransport,beginLocalSix,setLocalSixGate,setLocalSixGatePosition,body,contact,red,gate,setGate,stations,dimensions:{floorW,floorD,floorY,bottomY,railY,lipZ},setVariant(text){for(const q of stations.values())q.g.visible=!!text;body.visible=!!text;},inspect(){return {owner,progress:p,pigment,entity:body.uuid,trace:trace.slice(),nonScoring:true,interIslandRouteModeled:trace.some(t=>t.kind==='actual_transport_arrival_same_bucket'),localTransport:transport?{q:transport.q}:null};}};
}
return{create};});
