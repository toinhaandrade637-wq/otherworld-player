/* 07-02, isolated director instructional sample, 3 seconds.
 * Actual as-built rails, shutters and a distinct demonstration key.
 * No formal Game object is read or modified. No real K1..K6 object is moved.
 * The cross-section is a director's technical view, NOT a player slit proof.
 */
(function(G){'use strict';
function create(T,{shipObj,centralTransfer,carriages=[]}={}){
 const root=shipObj?.group||shipObj,host=G.EP07V61CanonicalHost,rail=host?.rail;
 if(!root||!rail||!centralTransfer||!G.EP07V61PhysicalShuttle)return{ok:false,reason:'teaching rail not assembled'};
 if(rail.state.moving||root.getObjectByName('ship.key_demo'))return{ok:false,reason:'teaching mechanism already moving'};
 // The formal and rehearsal carriers are mounted at startup. Park only
 // verified idle assemblies. Their locks, material ownership and key state
 // must stay independent of the three-second instructional example.
 const known=new Set(carriages.filter(Boolean)),parked=[];
 const mounted=centralTransfer.group.getObjectsByProperty('name','real same-key gimballed shuttle');
 if([...known].some(o=>o.active)||mounted.some(o=>![...known].some(c=>c.group===o)))
  return {ok:false,reason:'restore prior inspection shuttle first'};
 function restoreParked(){
  for(const [parent,o,index] of parked.reverse()){
   parent.add(o);parent.children.splice(parent.children.indexOf(o),1);parent.children.splice(index,0,o);
  }
  parked.length=0;
 }
 const source=root.getObjectByName('ship.key_1');if(!source)return{ok:false,reason:'native key geometry absent'};
 const V=(...p)=>new T.Vector3(...p), originalKeys=Array.from({length:6},(_,i)=>root.getObjectByName('ship.key_'+(i+1)));
 if(originalKeys.some(k=>!k))return{ok:false,reason:'six native keys must exist'};
 const originalIds=originalKeys.map(k=>k.uuid);
 // Distinct non-game asset, explicitly marked; use the measured scale/profile
 // of the actual key but independent geometry and materials (including cord).
 const demo=source.clone(true);demo.name='ship.key_demo';demo.userData={instructionOnly:true,teachingOnly:true,keyId:'demo',attachedLanyard:source.userData.attachedLanyard,pickupVerticalRelease:source.userData.pickupVerticalRelease};demo.traverse(o=>{
  if(!o.isMesh)return;o.geometry=o.geometry.clone();
  const colorMat=m=>{let n=m.clone();if(o.name.startsWith('Key.')){if(n.color)n.color.setHex(0xb29452);if('roughness'in n)n.roughness=.48;}return n;};
  o.material=Array.isArray(o.material)?o.material.map(colorMat):colorMat(o.material);o.userData={...o.userData,teachingOnly:true};
 });demo.visible=false;root.add(demo);
 const shutterBefore=rail.housing.visible,oldInput=rail.state.source.original,oldOutput=rail.state.route[oldInput];
 for(const c of known)for(const o of [c.group,...Object.values(c.forkGates).flatMap(f=>[f.straight,f.cross])]){
  if(o?.parent){parked.push([o.parent,o,o.parent.children.indexOf(o)]);o.removeFromParent();}
 }
 let shuttle;
 try{shuttle=EP07V61PhysicalShuttle.create(T,{ship:shipObj,transfer:centralTransfer});}
 catch(e){restoreParked();demo.removeFromParent();throw e}
 const rootGroups=[shuttle.group,...Object.values(shuttle.forkGates).flatMap(f=>[f.straight,f.cross])];
 let configured='up',wrong='down',serial=0,last=0,disposed=false,wrongReturn=false;
 let st={active:false,elapsedSeconds:0,instructionOnly:true,usesDemoKey:true,visibleTrack:false,showsWrongReturn:false,noFormalMutation:true,physicalCertified:false};
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 function tryLoad(){
  ++serial;let now=serial*200;
  if(shuttle.start({face:'original',route:wrong,configuredRoute:configured,keyId:'demo',director:true,now}))return true;
  configured=configured==='up'?'down':'up';wrong=wrong==='up'?'down':'up';
  return shuttle.start({face:'original',route:wrong,configuredRoute:configured,keyId:'demo',director:true,now});
 }
 function restoreShuttle(){if(shuttle.active){shuttle.sample(shuttle.active.stopAt);if(shuttle.reject(serial*200)||shuttle.active.returning)shuttle.sampleReturn(1,serial*200);shuttle.restoreSource();}}
 function reset(){
  restoreShuttle();wrongReturn=false;last=0;
  if(!tryLoad())return false;
  const out=configured==='up'?'upper':'lower';
  // Teaching branch selected independently of any current trial answer.
  // Keep original marker object attached to its actual tongue.
  rail.setDockPermutation(rail.state.source.original,out);
  rail.housing.visible=false;centralTransfer.setInspection(true);
  shuttle.group.visible=false;return true;
 }
 if(!reset()){dispose();return{ok:false,reason:'physical wrong-route stop not found'};}
 const camera=new T.PerspectiveCamera(48,1,.015,30);
 function cameraAt(t){
  const branch=rail.branch[rail.state.source.original+'|'+rail.state.route[rail.state.source.original]],points=branch.points;
  // Physically connected steel path, not a claim it is visible through a slit.
  let target,eye,fov;
  if(t<.72){
   const a=points[0],b=points.at(-1),m=a.clone().lerp(b,.40+.20*ease(t/.72));target=m;
   eye=m.clone().add(V(-1.45,1.1,2.75));fov=48;
  }else{
   // Frame the actual demonstration key, not a distant parametric rail point.
   demo.updateWorldMatrix(true,false);const p=root.worldToLocal(demo.getWorldPosition(V()));
   target=p.clone();eye=p.clone().add(V(-1.18,.83,1.32));fov=40;
  }
  eye=root.localToWorld(eye);target=root.localToWorld(target);
  camera.position.copy(eye);camera.up.set(0,1,0);camera.fov=fov;camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return {eye,aim:target,fov,up:camera.up.clone(),quaternion:camera.quaternion.clone(),cameraMode:'teaching-section',space:'ship'};
 }
 function sample(t){
  if(disposed||!Number.isFinite(t))return null;t=Math.max(0,Math.min(3,t));
  if(t<last-1e-8&&!reset())return null;
  last=t;rail.housing.visible=false;centralTransfer.setInspection(true);shuttle.group.visible=t>=.72;
  let phase='connected-rail',motion=null;
  if(t>=.72&&t<1.65){phase='wrong-route-outbound';motion=shuttle.sample(shuttle.active.stopAt*ease((t-.72)/.93));}
  else if(t>=1.65){
   if(!shuttle.active.returning){shuttle.sample(shuttle.active.stopAt);if(!shuttle.reject(serial*200))return null;}
   phase=t<2.54?'actual-key-return':'wrong-return-lock-demo';
   motion=shuttle.sampleReturn(ease((t-1.65)/.89),serial*200);
   wrongReturn=!!shuttle.active.returnComplete;
  }
  const contacts=rail.contacts(),gaps=contacts.map(v=>[v.startGap,v.endGap]),connected=gaps.every(q=>q.every(v=>v<.002));
  const preserved=originalKeys.every((k,i)=>k.uuid===originalIds[i]&&k!==demo);
  const caption=phase==='connected-rail'?'剖视教学样片：实心原舱标连接实体轨道及扶手；不等于正式玩家可见视线。':phase==='wrong-route-outbound'?'示例钥进入错误支路，实际挡板阻挡。':phase==='actual-key-return'?'原示例钥沿实际轨道返回，不计分。':'正式规则：误交退钥、本窗本班末段录音删除、锁90秒、本班再推无效。此样片不操作真实记录。';
  st={active:t<3,running:t<3,complete:t>=3,serial:'sample-demo-'+demo.uuid,elapsedSeconds:t,phase,instructionOnly:true,usesDemoKey:!originalIds.includes(demo.uuid),visibleTrack:connected,showsWrongReturn:wrongReturn,noFormalMutation:preserved,physicalCertified:false,demoUUID:demo.uuid,gateHit:shuttle.active.gateHit,progress:shuttle.active.progress,routeGaps:gaps,caption};
  return {...cameraAt(t),...st,status:{...st}};
 }
 function dispose(){
  if(disposed)return;disposed=true;restoreShuttle();
  const isolatedMaterials=new Set();for(let o of rootGroups){o.removeFromParent();o.traverse(m=>{if(m.isMesh){m.geometry?.dispose();for(let mat of Array.isArray(m.material)?m.material:[m.material])isolatedMaterials.add(mat);}});}for(let mat of isolatedMaterials)mat.dispose();
  demo.removeFromParent();demo.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(let m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
  rail.housing.visible=shutterBefore;
  if(rail.state.source.original===oldInput&&!rail.state.moving)rail.setDockPermutation(oldInput,oldOutput);
  centralTransfer.setInspection(false);restoreParked();st.active=false;
 }
 return{ok:true,duration:3,group:shuttle.group,sample,dispose,status:()=>({...st}),demo};
}
G.EP07PreflightSample={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07PreflightSample;
})(typeof window!=='undefined'?window:globalThis);
