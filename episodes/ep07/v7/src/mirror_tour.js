/* EP07 continuous mirror tour: physical camera path, no scene/ship/world swap.
   The certified approach lies in ship-local exterior sea, aft corridor or
   in the same measured sternward ship/quay passage as waterCamPath. */
(function(){
'use strict';
const api={};
const ease=u=>u*u*u*(10-15*u+6*u*u);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
api.create=function(T,config){
 const {camera,ship,mode,waterCamPath}=config;
 if(!T||!camera||!ship||typeof waterCamPath!=='function')return {ok:false,reason:'缺少真实摄影机或船坐标。'};
 if(mode==='section')return {ok:false,reason:'剖面是检查视图。请先选择水上或倒面，再连续穿水。'};
 if(camera.isOrthographicCamera)return {ok:false,reason:'请先切到透视船外机位。'};
 const side=mode==='lower'?-1:1,reverse=side<0;
 const length=Number(config.length)||44,beam=Number(config.beam)||13.2,shoreZ=Number(config.shoreZ)||20,aimZ=Number.isFinite(config.aimZ)?config.aimZ:7,half=length*.5,halfBeam=beam*.5;
 // A rigid transform frozen at the actual docked ship position.
 ship.updateWorldMatrix?.(true,false);
 const m=ship.matrixWorld.clone(),inv=m.clone().invert();
 const descriptor={matrixWorld:m,length,beam,shoreZ,aimZ};
 const crossing=t=>waterCamPath(descriptor,t,reverse);
 const p0=crossing(0),p1=crossing(12),src=camera.position.clone(),local=src.clone().applyMatrix4(inv);
 const currentQ=camera.quaternion.clone().normalize(),srcTarget=config.target?.clone?.()||src.clone().add(new T.Vector3(0,0,-10).applyQuaternion(currentQ));
 const currentDistance=Math.max(.25,src.distanceTo(srcTarget));
 const sameStart=src.distanceTo(p0.position)<1e-6&&currentQ.angleTo(p0.quaternion)<1e-6&&Math.abs(camera.fov-p0.fov)<1e-6;
 if(side*local.y<1.05||Math.hypot(local.x,local.z)>180)return {ok:false,reason:'当前机位不在可连续穿水的船外半空间；请先切靠泊或远景机位。'};
 // Begin in ocean-facing water, or an unobstructed aft pocket of the
 // ship/quay corridor. A free camera inside a cabin/land/bridge is rejected
 // rather than snapped through a hull. Nothing changes on rejection.
 const ocean=local.z<=-halfBeam-1.5;
 const stern=local.x<=-half-4.5&&local.z<=shoreZ-1.5;
 const passage=local.z>=halfBeam+1.5&&local.z<=shoreZ-1.5&&local.x<=-9.8;
 if(!sameStart&&!ocean&&!stern&&!passage)return {ok:false,reason:'当前机位在船内、桥边或岸上；请先切靠泊或远景机位，穿水不会穿过实体。'};
 const segs=[];
 let prev={position:src,quaternion:currentQ,target:srcTarget,distance:currentDistance,fov:camera.fov};
 const poseAtLocal=(v)=>{
   const pos=v.clone().applyMatrix4(m),aim=new T.Vector3(-7,side*1.4,0).applyMatrix4(m),qcam=new T.PerspectiveCamera();
   qcam.position.copy(pos);qcam.up.set(0,side,0);qcam.lookAt(aim);
   return {position:pos,target:aim,quaternion:qcam.quaternion.clone(),distance:pos.distanceTo(aim),fov:52};
 };
 function add(next){
   const distance=prev.position.distanceTo(next.position),angle=prev.quaternion.angleTo(next.quaternion);
   if(distance<.006&&angle<.001&&Math.abs(prev.fov-next.fov)<.001){prev=next;return;}
   // quintic ease reaches ~1.875*average speed; duration limits max speed
   // to ~9m/s and angular velocity to ~42deg/s. Stop velocity at each waypoint.
   const duration=Math.max(.70,distance/4.8,angle/.39,Math.abs(prev.fov-next.fov)/12);
   segs.push({from:prev,to:next,duration});prev=next;
 }
 const corridorZ=p0.localPos.z,sternX=-half-7.5,clearY=side*clamp(Math.abs(local.y),Math.abs(p0.localPos.y),12);
 if(!sameStart){
  if(ocean){
   // From the actual camera, move only through ocean-side water.
   add(poseAtLocal(new T.Vector3(sternX,clearY,-halfBeam-4)));
   // Go around, never through, the one hull.
   add(poseAtLocal(new T.Vector3(sternX,clearY,corridorZ)));
  }else if(stern&&!passage){
   add(poseAtLocal(new T.Vector3(sternX,clearY,local.z)));
   add(poseAtLocal(new T.Vector3(sternX,clearY,corridorZ)));
  }
  add({...p0,distance:p0.position.distanceTo(p0.target)});
 }
 const approach=segs.reduce((a,s)=>a+s.duration,0),total=approach+12;
 function sample(time){
  const t=clamp(Number(time)||0,0,total);
  if(t===0)return {...(segs[0]?.from||p0),up:new T.Vector3(0,1,0).applyQuaternion(currentQ),mode:side>0?'upper':'lower',phase:approach>0?'approach':'cross',time:t,progress:0};
  if(t<approach){
   let localTime=t;
   for(const s of segs){
     if(localTime>s.duration){localTime-=s.duration;continue;}
     const u=ease(localTime/s.duration),position=s.from.position.clone().lerp(s.to.position,u),quaternion=s.from.quaternion.clone().slerp(s.to.quaternion,u).normalize();
     const focus=s.from.distance+(s.to.distance-s.from.distance)*u;
     return {position,quaternion,up:new T.Vector3(0,1,0).applyQuaternion(quaternion),target:position.clone().add(new T.Vector3(0,0,-focus).applyQuaternion(quaternion)),fov:s.from.fov+(s.to.fov-s.from.fov)*u,mode:side>0?'upper':'lower',phase:'approach',time:t,progress:t/total};
   }
  }
  const cross=clamp(t-approach,0,12),p=crossing(cross);
  return {...p,mode:t>=total?(reverse?'upper':'lower'):'transit',phase:t>=total?'complete':'cross',time:t,progress:t/total};
 }
 return {ok:true,side,reverse,total,approach,sample,endpoint:p1,segments:segs.map(s=>({duration:s.duration,from:s.from.position.clone(),to:s.to.position.clone()}))};
};
// Advance only when a real display render is submitted, not on skipped RAFs.
// On slow devices the demonstration takes longer, but never leaps past the
// critical water line. Hidden tabs may pause; resume cannot advance >0.0833s.
api.advance=function(tour,now){
 let delta=tour.lastNow===null?0:clamp((now-tour.lastNow)/1000,0,1/12);
 tour.lastNow=now;tour.time=Math.min(tour.plan.total,tour.time+delta);return tour.plan.sample(tour.time);
};
window.EP07MirrorTour=api;
})();
