/* Standalone NON-SCORING real-time A22.08 director keyframe sequence. No
 * game reference, game seek/advance, synthetic actor, automatic scoring, or
 * direct seek into rod stroke. Initial isolated scene cut to real room/desk is
 * explicit; thereafter Ji Heng walks continuously on the physical nav. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP07PaperDirector=api;})(globalThis,function(){'use strict';
function create(o){
 const T=o.THREE,ship=o.shipObj?.group,P=o.paper,cast=o.castFactory,ji=o.ji,lin=o.lin;
 if(!T||!ship||!P?.control||!cast?.native(ji)||ji.name!=='orig:ji'||!cast.native(lin)||lin.name!=='mirror:lin'||typeof o.allowed!=='function'||typeof o.makeShipNav!=='function'||typeof o.makeIslandNav!=='function')throw Error('paper director requires original Ji Heng, upper mirror Lin Xu, and both actual nav providers');
 const v=(...p)=>new T.Vector3(...p),V=p=>v(...p),record=[],speed=1.30,footGoal=[-.915,1.25,5.8];
 let active=false,phase='idle',elapsed=0,stage=0,nav=null,path=[],way=0,foot=null,walkYaw=0,linFoot=null,holdP=0,stoneTouched=false,snapshots=null,error=null,finished=false;
 const H=()=>cast.native(ji).handR,LH=()=>cast.native(lin).handR;
 const snap=a=>({position:a.position.clone(),quaternion:a.quaternion.clone(),visible:a.visible});
 function event(name,data={}){record.push({t:elapsed,phase,name,...data});}
 function inspect(){return{active,phase,elapsed,walkPosition:foot?.slice(),waypoint:way,rodProgress:holdP,stoneTouched,finished,error,physicalPaper:P.inspect(),events:record.slice(),nonScoring:true};}
 function restore(){if(snapshots)for(const [a,s] of [[ji,snapshots.ji],[lin,snapshots.lin]]){a.position.copy(s.position);a.quaternion.copy(s.quaternion);a.visible=s.visible;a.updateMatrixWorld(true);}snapshots=null;o.onRestore?.();}
 function stop(reason='stopped'){if(!active&&!snapshots)return false;active=false;phase='stopped';P.pause();P.reset();restore();o.onStop?.({reason,finished,error});return true;}
 function fail(msg){error=String(msg);event('failed',{error});stop('physical_failure');return false;}
 function start(){
  if(active||!o.allowed()||!P.control.root.visible)return false;
  finished=false;error=null;phase='walk';elapsed=stage=holdP=0;way=1;stoneTouched=false;record.length=0;
  const room=o.shipObj.anchors.candidatePathUpper?.[3],entry=o.shipObj.anchors.upperHandoffEntry;
  if(!room||!entry)return fail('missing physical room path');
  nav=o.makeShipNav();const ash=o.makeIslandNav(),g=o.islandGroup;if(!nav||!ash||!g)return fail('missing actual island nav');
  path=room.slice(0,4).map(p=>p.slice()).concat([[entry[0],1.25,o.shipObj.anchors.upperCorridor[2]],[entry[0],1.25,entry[2]+.35],[-3.09,1.25,4.30],[-.915,1.25,4.30],footGoal.slice()]);
  const s=nav.spawn(path[0][0],path[0][2],path[0][1]);if(!s.ok)return fail('actual candidate room spawn failed: '+JSON.stringify(s));foot=nav.position.slice();
  // Actual upper shore paper-table worker. Initial setup is an isolated
  // director cut, not a live actor teleport or a scored game move.
  P.reset();const stone=P.stoneGrip.getWorldPosition(v()),localStone=g.worldToLocal(stone.clone()),table=g.worldToLocal(P.group.localToWorld(v(0,0,-.72)));const spawn=ash.spawn(localStone.x,table.z,0);
  if(!spawn.ok)return fail('actual upper paper-table stand failed '+JSON.stringify(spawn));
  linFoot=ash.worldPose().position.clone();snapshots={ji:snap(ji),lin:snap(lin)};active=true;event('isolated_director_cut_to_room_and_stone_table');applyPose();return true;
 }
 function poseJi(){
  if(!active||!foot)return false;
  let handTarget=null,kind=phase==='walk'?'walk':'idle',yaw=walkYaw+ship.rotation.y;
  if(['grasp','stroke','release'].includes(phase)){handTarget=P.controlGripAt(holdP);kind='hold';}
  cast.update(ji,{position:ship.localToWorld(V(foot)),layer:'upper',yaw,kind,hand:'R',handTargetWorld:handTarget,faceTarget:!!handTarget,motionPosition:V(foot),motionFrame:'ship',force:true,visible:true,time:elapsed});
  return true;
 }
 function poseLin(){
  if(!active||!linFoot)return false;
  const pap=P.inspect(),touch=pap.index===2||(!stoneTouched&&pap.t>=2.98&&pap.index===1),stoneTarget=P.stoneGrip.getWorldPosition(v());
  cast.update(lin,{position:linFoot,layer:'upper',yaw:Math.atan2(stoneTarget.x-linFoot.x,stoneTarget.z-linFoot.z),kind:touch?'hold':'idle',hand:'R',handTargetWorld:touch?stoneTarget:null,faceTarget:touch,force:true,visible:true,time:elapsed});
  return true;
 }
 function applyPose(){return poseJi()&&poseLin();}
 function advanceWalk(dt){
  let travel=speed*dt;
  while(travel>1e-6&&way<path.length){const q=path[way],a=nav.position,dx=q[0]-a[0],dz=q[2]-a[2],d=Math.hypot(dx,dz);if(d<.006){way++;continue;}let t=Math.min(d,travel);walkYaw=Math.atan2(dx,dz);const r=nav.move(dx*t/d,dz*t/d);if(!r.ok)return fail('actual corridor movement blocked '+JSON.stringify(r));foot=nav.position.slice();const moved=Math.hypot(foot[0]-a[0],foot[2]-a[2]);if(moved<t*.97)return fail('incomplete physical movement');travel-=moved;if(Math.hypot(q[0]-foot[0],q[2]-foot[2])<.006)way++;}
  if(way>=path.length){phase='wait_maps';stage=0;event('window_foot_reached',{foot:foot.slice()});}
  return true;
 }
 function environmental(dt){
  const curr=P.inspect();if(curr.t>=6.7)return true;
  // Only pre-rod environmental stages may be time-sampled. The moving stone
  // is followed by the actual Lin Xu hand at true anchor and must be touched.
  const to=Math.min(6.7,curr.t+dt);
  if(!stoneTouched&&to>=3.1){P.seek(3.099);poseLin();if(!P.touchPressureStone(LH()))return fail('physical stone contact missing');stoneTouched=true;event('actual_lin_stone_touch',{error:cast.contactError(lin,P.stoneGrip.getWorldPosition(v()),'R')});}
  P.seek(to);if(P.inspect().index===2){poseLin();if(cast.contactError(lin,P.stoneGrip.getWorldPosition(v()),'R')>.045)return fail('actual Lin Xu lost moving stone contact');}
  return true;
 }
 function one(dt){
  if(!active)return false;if(!o.allowed()||!P.control.root.visible){stop('director_no_longer_authorized');return false;}
  elapsed+=dt;stage+=dt;
  if(['walk','wait_maps'].includes(phase)&&!environmental(dt))return false;
  if(phase==='walk'){if(!advanceWalk(dt))return false;return true;}
  if(phase==='wait_maps'){if(P.inspect().index===4&&stoneTouched){phase='grasp';stage=0;holdP=0;poseJi();if(!P.pullByHand(H()))return fail('real Ji Heng window grip rejected');event('actual_ji_grip',{error:cast.contactError(ji,P.controlGripAt(0),'R')});phase='stroke';}return true;}
  if(phase==='stroke'){holdP=Math.min(1,stage/1.25);poseJi();const err=cast.contactError(ji,P.controlGripAt(holdP),'R');if(err>.045||!P.pushByHand(holdP,H()))return fail('real Ji Heng rod increment failed '+err);if(holdP>=1){phase='release';stage=0;event('actual_full_rod_stroke');}return true;}
  if(phase==='release'){poseJi();if(!P.releaseAndReturn(H()))return fail('same actual hand release rejected');event('actual_ji_release');phase='return_maps';stage=0;return true;}
  if(phase==='return_maps'){P.update(dt);if(P.inspect().returned&&!P.active){const a=P.inspect();if(!a.realHandReturn||a.paperCount!==2||a.paperPositions.some(q=>q.caught))return fail('paper return not physically complete');phase='finished';finished=true;event('two_original_maps_returned');o.onFinish?.(inspect());}return true;}
  return true;
 }
 function update(dt){if(!active||phase==='finished')return inspect();let remain=Math.min(.25,Math.max(0,Number(dt)||0));while(remain>1e-7&&active&&phase!=='finished'){const step=Math.min(1/60,remain);if(!one(step))break;remain-=step;}return inspect();}
 return{start,stop,update,applyPose,inspect,get active(){return active;},get finished(){return finished;}};
}
return{create};});
