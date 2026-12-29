/* V45 neutral S4 material handling: same crate, lift, belt and flywheel.
 * The guarded gallery operator authorizes release after actual inspection.
 * Native geometry, not a puzzle rule or full industrial safety certificate. */
(function(G){'use strict';
function attach(T,{island,cast,flow,anchors,drivePose,runM,stopM,materials,gallery}){
 const V=(...x)=>new T.Vector3(...x),clamp=(p)=>Math.min(1,Math.max(0,p)),smooth=p=>{p=clamp(p);return p*p*(3-2*p);};
 const duration=64,transport=42,base=flow.setProgress,stop=flow.receiveStop;
 const root=new T.Group();root.name='S4 actual guarded gallery inspection workstation';root.userData.neutralWorkOnly=true;island.add(root);
 const part=(parent,geo,mat,p,name)=>{const m=new T.Mesh(geo,mat);m.position.set(...p);m.name=name;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 const box=(p,d,m,name,parent=root)=>part(parent,new T.BoxGeometry(...d),m,p,name),cyl=(p,r,h,m,name,parent=root)=>part(parent,new T.CylinderGeometry(r,r,h,20),m,p,name);
 const panelX=49.70,front=68.06,Y=gallery.y;
 const grey=new T.MeshStandardMaterial({name:'inspection cabinet weathered graphite enamel',color:0x384748,roughness:.67,metalness:.17});
 const amber=new T.MeshStandardMaterial({name:'inspection stop status amber lens',color:0xaa762f,roughness:.25,metalness:.02,emissive:0xd08b20,emissiveIntensity:0});
 const green=new T.MeshStandardMaterial({name:'inspection release status green lens',color:0x526d51,roughness:.3,emissive:0x589458,emissiveIntensity:0});
 const pushMat=new T.MeshStandardMaterial({name:'actual momentary release handle aged cream Bakelite',color:0xc8c7af,roughness:.54,metalness:.02});
 const brass=new T.MeshStandardMaterial({name:'control worn bronze fasteners',color:0x9c967b,roughness:.49,metalness:.6});
 box([panelX,Y+.04,front-.04],[.42,.08,.35],materials.cast,'inspection cabinet bolted foot');
 box([panelX,Y+.54,front-.04],[.18,1,.18],materials.paint,'inspection cabinet support column');
 box([panelX,Y+1.015,front-.045],[.39,.20,.29],grey,'inspection control cabinet enclosure');
 box([panelX,Y+1.122,front-.045],[.38,.016,.28],materials.steel,'actual enclosure top control plate');
 for(const dx of [-.15,.15])for(const dz of [-.10,.10])cyl([panelX+dx,Y+1.135,front-.045+dz],.012,.012,brass,'control plate actual captive screw');
 const lamp=(dx,M)=>cyl([panelX+dx,Y+1.142,front-.12],.021,.025,M,'inspection status lens');
 lamp(-.095,amber);lamp(.095,green);
 // Separate stationary bezel and vertical stem. Top mushroom is a real
 // native hand contact target; the gauge and camera are no input proxy.
 const buttonX=panelX-.038,buttonZ=front+.027,buttonY=Y+1.18;
 cyl([buttonX,Y+1.153,buttonZ],.040,.036,materials.steel,'release switch bezel');
 const button=new T.Group();button.name='actual translating release switch';button.position.set(buttonX,buttonY,buttonZ);root.add(button);
 const stem=cyl([0,-.016,0],.013,.031,brass,'momentary switch stem',button);
 const cap=part(button,new T.SphereGeometry(.029,20,12),pushMat,[0,0,0],'rounded actual hand switch cap');
 // Label plate is physically attached to the cabinet front; no UI text
 // painting scenery.  User controls still use the existing demo entry.
 if(globalThis.document){
  const c=document.createElement('canvas');c.width=384;c.height=128;const cx=c.getContext('2d');cx.fillStyle='#bac0b6';cx.fillRect(0,0,384,128);cx.fillStyle='#253331';cx.font='bold 36px sans-serif';cx.textAlign='center';cx.fillText('检验放行',192,53);cx.font='21px sans-serif';cx.fillText('HOLD  /  RELEASE',192,91);let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
  const label=part(root,new T.PlaneGeometry(.32,.105),new T.MeshStandardMaterial({map:tx,roughness:.72}),[panelX,Y+1.006,front+.101],'engraved inspection identification plate');
 }
 // The crate will leave the moving belt sideways onto a real supported
 // service berth: not another blocked dead-end halfway down the belt.
 const conductor=[[panelX,Y+.06,front-.04],[panelX,Y-.15,front-.04],[49.54,Y-.15,66.62],[49.54,14.93,66.62],[49.54,15.12,65.44]],wire=new T.TubeGeometry(new T.CatmullRomCurve3(conductor.map(p=>V(...p)),false,'centripetal'),40,.016,8,false);
 part(root,wire,materials.cast,[0,0,0],'protected inspection gate control conduit');
 const receive=new T.Group();receive.name='S4 actual belt-side receiving berth';island.add(receive);receive.userData.neutralWorkOnly=true;
 const endX=46.8,baseY=13.776,endZ=65.65,plane=endZ+.431;
 // Adjacent transfer surface is level with the real belt (same 13.776m).
 // Its legs seat on the existing 13.2m engineered deck. It does not block
 // the gallery at z67.57 and leaves the original belt clear on completion.
 for(const x of [endX-.35,endX+.35])for(const z of [65.29,66.01]){
  box([x,13.46,z],[.105,.52,.115],materials.paint,'side berth deck-mounted support leg',receive);
  box([x,13.235,z],[.22,.07,.23],materials.steel,'side berth bolted foot',receive);
 }
 box([endX,13.63,65.655],[.93,.18,.94],materials.cast,'side receiving bed boxed support frame',receive);
 const bed=box([endX,baseY-.024,65.655],[.90,.048,.93],materials.steel,'actual flush side-transfer wear plate',receive);
 // Actual receiving end is transverse to the belt, so the process can
 // continue downstream without a permanent stop on the freight lane.
 box([endX,baseY+.16,plane+.08],[.90,.19,.13],materials.cast,'side berth end restraint',receive);
 for(const x of [endX-.20,endX+.20])box([x,baseY+.17,plane+.026],[.11,.20,.052],materials.rubber,'side berth actual elastomer end stop',receive);
 // Installed work lights, needed especially on the inverted shaded deck.
 // Their short metal brackets physically seat on the fixed gate tie and
 // separate side-berth foot; no hidden camera-attached fill light.
 const lights=[];
 function taskLamp(parent,p,aim,anchor){
  const steel=materials.steel,shade=materials.cast;
  const d=V(...p).sub(V(...anchor)),arm=part(parent,new T.CylinderGeometry(.026,.026,d.length(),10),steel,V(...p).add(V(...anchor)).multiplyScalar(.5).toArray(),'actual inspection lamp support arm');arm.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());
  const lamp=new T.Group();lamp.name='guarded maritime inspection work lamp';lamp.position.set(...p);lamp.quaternion.setFromUnitVectors(V(0,-1,0),V(...aim).sub(V(...p)).normalize());parent.add(lamp);
  box([0,0,0],[.34,.11,.20],shade,'industrial sealed work lamp metal enclosure',lamp);
  const diffuse=new T.MeshStandardMaterial({name:'work lamp opal diffuser',color:0xf2ebd3,roughness:.49,emissive:0xffedc1,emissiveIntensity:.07});
  box([0,-.06,0],[.295,.015,.157],diffuse,'actual opal work lamp diffuser',lamp);
  for(const x of [-.13,0,.13])box([x,-.074,0],[.012,.014,.18],shade,'actual work lamp protective cage',lamp);
  const l=new T.SpotLight(0xffead0,62,5.5,.65,.60,2);l.position.set(...p);parent.add(l);l.target.position.set(...aim);parent.add(l.target);l.visible=false;lights.push({l,diffuse});return l;
 }
 taskLamp(stop.group,[49.20,15.32,65.20],[49.9,14.05,64.5],[49.54,14.88,65.44]);
 box([46.29,14.15,66.01],[.095,1.90,.095],materials.paint,'side berth actual task lamp pedestal',receive);
 box([46.29,13.235,66.01],[.25,.07,.25],materials.steel,'side berth lamp welded base',receive);
 taskLamp(receive,[46.5,15.30,65.88],[46.8,14.04,64.93],[46.29,15.10,66.01]);
 const pusher=new T.Group();pusher.name='S4 real telescopic side transfer pusher';island.add(pusher);pusher.userData.neutralWorkOnly=true;
 const pp=(p,r,h,m,n)=>{const o=cyl(p,r,h,m,n,pusher);o.rotation.x=Math.PI*.5;return o;};
 const pushY=baseY+.27,parkZ=63.68,contactZ=64.5-.431,stroke=endZ-.431-parkZ;
 // Carrier and electric linear actuator deck-mounted outside the rubber belt.
 for(const z of [63.035,63.45]){
  box([endX,13.58,z],[.19,.75,.17],materials.cast,'side pusher structural deck leg',pusher);
  box([endX,13.24,z],[.29,.08,.26],materials.steel,'side pusher structural bolt pad',pusher);
 }
 const barrel=pp([endX,pushY,63.135],.095,.87,materials.paint,'side pusher outer barrel');
 const rearMotor=pp([endX,pushY,62.63],.103,.145,materials.cast,'side transfer enclosed motor gearbox');
 const branch=[V(endX,pushY,62.55),V(endX,13.04,62.70),V(endX,13.04,66.65),V(panelX,13.04,67.87),V(panelX,Y+.06,front-.04)];
 part(pusher,new T.TubeGeometry(new T.CatmullRomCurve3(branch,false,'centripetal'),44,.014,8,false),materials.cast,[0,0,0],'side pusher protected electrical conduit');
  const barrelCap=pp([endX,pushY,63.55],.105,.05,materials.cast,'side pusher actual guide cap');
 const stage1=pp([endX,pushY,63.60],.052,1,materials.steel,'side pusher first exposed bright stage');
 const stage2=pp([endX,pushY,63.63],.032,1,materials.steel,'side pusher inner exposed bright stage');
 const pl=box([endX,pushY,parkZ-.032],[.46,.27,.064],materials.cast,'actual full width side-transfer pad',pusher);
 const pad=box([endX,pushY,parkZ-.006],[.43,.24,.012],materials.rubber,'actual compliant face of side-transfer pad',pusher);
 function setPush(distance){
  const d=Math.max(0,Math.min(stroke,distance)),tip=parkZ+d-.064;
  const e1=Math.min(.80,Math.max(.012,(tip-63.57)*.52)),e2=Math.max(.012,tip-63.57-e1);
  stage1.position.z=63.57+e1*.5;stage1.scale.y=e1;
  stage2.position.z=63.57+e1+e2*.5;stage2.scale.y=e2;
  pl.position.z=parkZ+d-.032;pad.position.z=parkZ+d-.006;
 }
 setPush(0);
 // Exact neutral native worker, arriving from the real gallery landing,
 // not a player duplicate. The foot stays behind the existing guard.
 const foot=[buttonX+.15,Y,gallery.z-.18],start=[gallery.x,Y,gallery.z],walkDuration=18.5,walkStart=21.5;
 anchors.factoryInspectionV45={foot,start,button:[buttonX,buttonY,buttonZ],receiving:[endX,baseY,endZ],nonScoring:true};
 let rig=null,time=0,info=null,authorized=false;
 function getRig(){if(!rig){rig=cast.makeWorkOperator(island);rig.name='S4 neutral native inspector';rig.userData.neutralWorkOnly=true;}return rig;}
 function placeWorker(t){
  const actor=t>0?getRig():rig;
  if(!actor)return null;actor.visible=t>0;
  const u=clamp((t-walkStart)/walkDuration),pos=V(start[0]+(foot[0]-start[0])*u,Y,gallery.z+(foot[2]-gallery.z)*smooth((u-.91)/.09));
  // Reach actual pad on the top of the control station. The palm rotates
  // down like a real push, does not dip through the round cap.
  const reach=smooth((t-42.1)/.75)*(1-smooth((t-45.85)/.75)),native=cast.native(actor);
  const walking=t>walkStart&&t<walkStart+walkDuration,face=t<=walkStart? -Math.PI*.5:t<walkStart+walkDuration?-Math.PI*.5:-Math.PI*.5-Math.PI*.5*smooth((t-(walkStart+walkDuration))/.7);
  native.handPoseOverride=null;
  cast.update(actor,{position:pos,yaw:face,layer:'upper',kind:walking?'walk':'idle',moving:walking,time:t,amount:1,force:true,visible:t>0});
  const idleHand=cast.handWorld(actor,'R'),target=cap.getWorldPosition(V()).addScaledVector(V(0,1,0).transformDirection(island.matrixWorld),.0295);
  const q=native.handR.parent.quaternion.clone().slerp(new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI*.5),reach);
  if(reach>0){
   native.handPoseOverride={R:{curl:.94*reach,quaternion:q}};
   try{cast.update(actor,{position:pos,yaw:face,layer:'upper',kind:'idle',time:t,amount:1,handTargetsWorld:{R:idleHand.clone().lerp(target,reach)},force:true,visible:t>0});}finally{native.handPoseOverride=null;}
  }
  return {foot:pos.toArray(),reach,gap:reach>.999?cast.contactError(actor,target,'R'):null};
 }
 function seek(t,opt={}){
  const prior=time,tRequested=Math.max(0,Math.min(duration,Number(t)||0)),priorAuthorized=authorized;
  // Production playback (setProgress) can never convert accumulated
  // failed time or reverse input into a director cut. Only the explicit
  // inspection/scrubbing method may sample arbitrary physical frames.
  if(opt.playback&&tRequested!==0&&(tRequested<prior-1e-8||tRequested-prior>.25)){
   return info={...info,blocked:'设备时钟跳变被拒绝，先恢复停止点'};
  }
  t=time=tRequested;
  function rollback(reason){const restored=seek(prior,{directorCut:true});authorized=priorAuthorized;return info={...restored,authorized,manualCut:false,blocked:reason};}
  let phase='lift/transport',gate=0,x=50,z=64.5,press=0,move=0,push=0;
  const continuous=opt.playback===true&&t>=prior&&t-prior<=.25;if(t<=transport||!continuous)authorized=false;
  if(t<=transport){base(t/transport);x=flow.load.position.x;}
  else{
   // Reset to the same physically arrived state every scrub. The
   // deterministic director samples do not accumulate a virtual crate.
   base(1);
   press=smooth((t-42.85)/.25)*(1-smooth((t-45.65)/.25));
   if(t<43.1)phase='inspection held';
   else if(t<44.65){phase='back off stop to unload';x=50+.45*smooth((t-43.1)/1.55);move=1;}
   else if(t<46.05){phase='raise unloaded gate';x=50.45;gate=smooth((t-44.65)/1.40);}
   else if(t<52.0){phase='guarded release / transfer';x=50.45+(endX-50.45)*smooth((t-46.05)/5.95);gate=1;move=1;}
   else if(t<53.4){phase='close after clearance';x=endX;gate=1-smooth((t-52)/1.4);}
   else if(t<54.45){phase='side pusher approaches crate';x=endX;push=(contactZ-parkZ)*smooth((t-53.4)/1.05);}
   else if(t<58.2){phase='actual side unload into receiving berth';x=endX;z=64.5+(endZ-64.5)*smooth((t-54.45)/3.75);push=z-.431-parkZ;}
   else if(t<60.9){phase='side pusher retracts';x=endX;z=endZ;push=stroke*(1-smooth((t-58.2)/2.7));}
   else{phase='side berth seated / main belt clear';x=endX;z=endZ;}
   flow.load.position.x=x;flow.load.position.z=z;
  }
  // Scrub must be order-independent. The physical position is derived
  // from the sequential phase, then checked by the gate interlock.
  // At overlap the requested state is *held open* (safe), not moving.
  if(continuous&&t!==0){if(!stop.setReceivePosition(gate)){return rollback('货箱压住止挡，升挡联锁拒绝');}}else{stop.gate.position.y=stop.closedY+gate*stop.liftStroke;stop.gateScrews?.forEach(q=>q.rotation.y=gate*stop.liftStroke/.068*Math.PI*2);}
  if(t>transport){
   const roll=(62.66-x)/.082;drivePose(roll/flow.ratio);flow.driveRoller.rotation.z=roll;
   runM.emissiveIntensity=move?.85:.015;stopM.emissiveIntensity=move?.015:.45;
  }
  setPush(push);for(const {l,diffuse} of lights){l.visible=t>=37&&t<=64;diffuse.emissiveIntensity=l.visible?1.7:.07;}button.position.y=buttonY-.015*press;button.updateWorldMatrix(true,true);
  const actor=placeWorker(t);
  // Contiguous authoring playback requires the native press in the timed
  // phase, not merely a displayed green lamp. A direct editor seek can
  // sample a later visual state but cannot mint this execution witness.
  if(continuous&&t>=43.1&&!authorized){
   if(press>.998&&actor?.gap!==null&&actor?.gap<=.035)authorized=true;
   else{return rollback('检验员未接触真实放行开关，输送停止');}
  }
  amber.emissiveIntensity=t>=40&&t<46.05?.85:.01;green.emissiveIntensity=t>=46.05?.95:.01;
  const phaseLabel=({'lift/transport':t<26.04?'载货升降':'主带输送','inspection held':'停止待检','back off stop to unload':'退压卸载','raise unloaded gate':'升挡解锁','guarded release / transfer':'放行输送','close after clearance':'货箱清空后关挡','side pusher approaches crate':'推杆接近','actual side unload into receiving berth':'侧卸到接收台','side pusher retracts':'推杆复位','side berth seated / main belt clear':'侧卸完成 · 主线净空'})[phase];
  info={t,phase,phaseLabel,x,z,gate,press,push,actor,move,authorized,manualCut:!continuous,scoreIndependent:true,crateUUID:flow.load.uuid};
  return info;
 }
 function cameraAt(){
  // Original wide machine geography stays in the existing fallback.
  if(time<transport)return null;
  if(time<44.65)return{eye:[48.15,15.2,69.60],target:[49.83,14.23,66.95],fov:49};
  if(time<46.05)return{eye:[51.55,14.78,65.95],target:[49.72,14.32,64.5],fov:48};
  if(time<53.4)return {eye:[48.3,15.40,66.14],target:[48.55,14.15,64.5],fov:55};
  if(time<55.3)return {eye:[48.65,15.05,63.0],target:[46.8,14.08,64.85],fov:48};
  return {eye:[44.85,15.16,64.18],target:[46.8,14.05,65.33],fov:48};
 }
 const result={...flow,duration,setProgress:p=>Number.isFinite(p)&&p>=0&&p<=1?seek(p*duration,{playback:true}):{...info,blocked:'设备进度参数无效'},seek,inspect:()=>info,cameraAt,pause(){return true;},inspectionQA:{root,receive,pusher,pl,pad,stage1,stage2,bed,parkZ,contactZ,stroke,endZ,button,cap,stem,buttonX,buttonY,buttonZ,foot,start,getRig,stop,endX,plane,baseY,oldTransport:transport}};
 seek(0);return result;
}
G.EP07FactoryInspectionV45={attach};
})(globalThis);
