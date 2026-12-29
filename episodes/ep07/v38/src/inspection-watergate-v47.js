/* Ordinary ship inspection only. Reuses the actual paired watergate geometry
 * and certified 4.4s body orientation/foot path. No cast update, no clock,
 * no scoring, no island warp, no alternate shell. */
(function(G){'use strict';
const FLOOR={A:1.25,B:-2.45},other=f=>f==='A'?'B':'A',face=f=>f==='A'?'upper':'lower';
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x))};
function threshold(local,f){return !!FLOOR.hasOwnProperty(f)&&Number.isFinite(local?.x)&&Math.abs(local.x-3.85)<=.18&&local.z>=5.95&&local.z<=6.27&&Math.abs(local.y-FLOOR[f])<=.025;}
function create(T,{shipObj,actors,sourceFace,sourceFoot,sourceCamera,height=1.79,eyeHeight=1.66}){
 const ship=shipObj?.group;if(!ship||!G.EP07ShipWaterSwap||!sourceFoot||!sourceCamera)return{ok:false,reason:'watergate_unavailable'};
 ship.updateWorldMatrix(true,false);const V=(...x)=>new T.Vector3(...x),start=ship.worldToLocal(sourceFoot.clone()),toFace=other(sourceFace);
 if(!threshold(start,sourceFace))return{ok:false,reason:'at_real_corridor_threshold_required'};
 // The same outer route used by original Cheng in the existing stage. Other
 // scene actors are never moved by this inspection mechanism.
 const g=EP07ShipWaterSwap.create(T,shipObj,actors,{height:()=>height,schedule:[['cheng',2.2]],fromFaces:{cheng:face(sourceFace)}});
 if(!g.ok||!g.start())return{ok:false,reason:g.reason||'watergate_start_failed'};
 const membrane=g.group.getObjectByName('water curtain / transparent physical transition plane');
 function visualSample(t){const frame=g.sample(t);const uniforms=membrane?.material?.uniforms;for(const key of ['contact0','contact1']){const v=uniforms?.[key]?.value;if(v&&v.x>0)v.z=0;}return frame;}
 const p=g.phases.find(x=>x.role==='cheng'),lane=p?.fromA?.lane; if(!p||!(lane>3.4&&lane<4.3)){g.dispose();return{ok:false,reason:'invalid_actual_gate_route'};}
 const end=start.clone();end.y=FLOOR[toFace]; const path=[start.clone(),V(3.85,FLOOR[sourceFace],6.40),V(lane,FLOOR[sourceFace],6.61),V(lane,FLOOR[sourceFace],7.93)];
 const lengths=[0];for(let i=1;i<path.length;i++)lengths.push(lengths.at(-1)+path[i].distanceTo(path[i-1]));
 const length=lengths.at(-1),open=2.2,approach=length/1.15+.35,turn=4.4,returnT=approach,close=2.55,total=open+approach+turn+returnT+close;
 const qship=ship.getWorldQuaternion(new T.Quaternion()),reverseCamera=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI),qSource=qship.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,0,sourceFace==='B'?Math.PI:0,'YXZ'))).multiply(reverseCamera);
 let current=0,qEnd=null,dead=false;
 function pathAt(d,side){let i=1;while(i<path.length-1&&lengths[i]<d)i++;const u=(d-lengths[i-1])/Math.max(.00001,lengths[i]-lengths[i-1]),r=path[i-1].clone().lerp(path[i],Math.max(0,Math.min(1,u)));if(side==='B'||side==='A')r.y=FLOOR[side]+(side===sourceFace?start.y-FLOOR[sourceFace]:0)*(1-Math.min(1,d/.55));return r;}
 function out(t,phase,foot,q,visual){const world=ship.localToWorld(foot.clone()),up=phase==='crossing'?V(0,1,0).applyQuaternion(q):V(0,(phase==='opening'||phase==='approach'?sourceFace:toFace)==='A'?1:-1,0),eye=world.clone().addScaledVector(up,eyeHeight);return {t,phase,foot:world,local:foot.clone(),eye,quaternion:q.clone(),up,target:eye.clone().add(V(0,0,-1).applyQuaternion(q)),visual};}
 function sample(t){if(dead)return null;t=Math.max(0,Math.min(total,t));current=t;let v,q,foot,phase;
   if(t<=open){v=t;phase='opening';foot=start.clone();q=sourceCamera.clone().slerp(qSource,ease(t/2.0));}
   else if(t<=open+approach){const u=(t-open)/approach;phase='approach';v=open+(p.entry-open)*u;foot=pathAt(length*ease(u),sourceFace);q=qSource;}
   else if(t<=open+approach+turn){const u=(t-open-approach)/turn;phase='crossing';v=p.entry+turn*Math.min(.999999999,u);const frame=visualSample(v),a=frame.rows.find(x=>x.id==='orig:cheng');if(!a||!a.airborne)return null;foot=V(...a.local);q=a.quaternion.clone().multiply(reverseCamera);qEnd=q.clone();return out(t,phase,foot,q,v);}
   else if(t<=open+approach+turn+returnT){const u=(t-open-approach-turn)/returnT;phase='return';v=p.exit+(p.finish-p.exit)*u;foot=pathAt(length*(1-ease(u)),toFace);q=qEnd||(visualSample(p.exit-1e-8).rows.find(x=>x.id==='orig:cheng').quaternion.clone().multiply(reverseCamera));}
   else{phase='closing';const u=(t-(total-close))/close;v=p.finish+(g.duration-p.finish)*u;foot=end.clone();q=qEnd||(visualSample(p.exit-1e-8).rows.find(x=>x.id==='orig:cheng').quaternion.clone().multiply(reverseCamera));}
   visualSample(v);return out(t,phase,foot,q,v);
 }
 function dispose(){if(dead)return false;dead=true;g.dispose();return true;}
 return {ok:true,sourceFace,toFace,start:start.clone(),end:end.clone(),endWorld:ship.localToWorld(end.clone()),open,approach,turn,returnT,close,total,group:g.group,sample,dispose,threshold,advance(dt){return sample(current+Math.min(.05,Math.max(0,dt)));},get elapsed(){return current;}};
}
G.EP07InspectionWatergateV47={create,threshold};if(typeof module==='object'&&module.exports)module.exports=G.EP07InspectionWatergateV47;
})(globalThis);
