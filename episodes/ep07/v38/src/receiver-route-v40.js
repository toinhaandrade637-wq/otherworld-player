/* V40 director receiving-window choreography, no rule answers/scoring or
 * formal state mutation. Actual ship/bridge seam and two separate grips. */
(function(g,f){const api=f(g);g.EP07ReceiverRouteV40=api;if(typeof module==='object'&&module.exports)module.exports=api})(globalThis,function(g){'use strict';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const yawMix=(a,b,v)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*clamp(v,0,1);
const len=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
function makeRoute(points){const R=g.EP07ActorRouteMotion;if(!R)throw Error('receiver route requires metre path sampler');return R.build(points,{corner:.08,sampleStep:.04});}
function leg(route,t,start,end,reverse=false,yaw0=-Math.PI/2,yaw1=Math.PI,maxSpeed=1.65,nativeSmooth=false){
 const R=g.EP07ActorRouteMotion,tm=R.timing(route.length,maxSpeed,.25),window=end-start;
 if(tm.duration>window+1e-6)return {ok:false,code:'insufficient_real_walk_time',duration:tm.duration,window};
 const q=clamp((t-start)/window,0,1),cur=q*tm.duration,travel=tm.measure(cur),v=tm.velocity(cur)*tm.duration/window;
 const p=R.sample(route,reverse?route.length-travel:travel,reverse,nativeSmooth?.86:.42);
 if(nativeSmooth){
  const first=R.sample(route,reverse?route.length:0,reverse,.86).yaw,last=R.sample(route,reverse?0:route.length,reverse,.86).yaw;
  const turn=(a,b)=>Math.max(.24,1.5*Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))/2.85);
  // Blend fixed endpoint angle offsets rather than recalculating shortest
  // arc against the changing tangent. The latter flips sign at ±PI on
  // a real 180-degree return bend and creates a one-frame body snap.
  const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  p.yaw+=delta(first,yaw0)*(1-smooth((t-start)/turn(yaw0,first)));
  p.yaw+=delta(last,yaw1)*smooth(1-(end-t)/turn(last,yaw1));
 }else{
  p.yaw=yawMix(yaw0,p.yaw,smooth(travel/.28));p.yaw=yawMix(p.yaw,yaw1,smooth(1-(route.length-travel)/.28));
 }
 return {ok:true,...p,walking:q>0&&q<1,gaitTime:travel/1.1,gaitAmount:smooth(v/.4),speed:v,travel};
}
function still(position,yaw=Math.PI,extra={}){return {ok:true,position:position.slice(),yaw,walking:false,gaitTime:0,gaitAmount:0,speed:0,...extra};}
function translate(p,h){return [p[0],h,p[2]];}
const cache=new Map();
function paths(key,stage,grip,wet,nativeGrip=null){
 const R=g.EP07ActorRouteMotion,data=g.EP07ReceiverRouteData,native47=!!data?.[key+':native-grip47'];
 const cacheKey=key+(wet?'|wet':'')+(native47?'|native47':nativeGrip?'|native46':'');const cached=cache.get(cacheKey);if(cached)return cached;
 // Only the verified final approach legs change. Keep the real scripted
 // evidence positions (wet rail, dry impression and S4 neutral/side marks)
 // at their original measured path endpoints instead of moving them with
 // the grip, which would teleport the actor away from the evidence.
 const mk=(k,pts)=>{const native=native47?data?.[key+':native-'+k+'47']:null,old=data?.[key+':'+k];return native||old?R.routeFromSamples(native||old):makeRoute(pts);};
 const p={grip,stage,wet:wet||grip,toGrip:nativeGrip?R.routeFromSamples(nativeGrip):mk('grip',[stage,grip]),...(wet?{toWet:mk('wet',[stage,[.65,stage[1],7.90],wet]),wetToGrip:mk('wet-grip',[wet,grip])}:{})};
 if(key.startsWith('1-')){const nominal=[grip[0],grip[1],grip[2]+.47],toStep=mk('dry-step',[stage,nominal]),stepPoint=native47?toStep.points.at(-1).slice():nominal;
  Object.assign(p,{stepPoint,toStep,stepToGrip:mk('dry-grip',[stepPoint,grip])});}
 if(key.startsWith('4-')){
  const n=[.04,grip[1],grip[2]],s=[.60,grip[1],grip[2]],toNeutral=mk('neutral',[stage,n]),neutral=native47?toNeutral.points.at(-1).slice():n,step=mk('step',[neutral,s]),side=native47?step.points.at(-1).slice():s;
  Object.assign(p,{neutral,side,toNeutral,step,toGripAfterStep:mk('step-grip',[side,grip])});
 }
 cache.set(cacheKey,p);return p;
}
// For known director shot states only, never assign player result or hold state.
// Receiver physically remains at the berth until the script's confirm event.
function sample({station,face,visit,u,stage,grip,wet=null,circuit,sidestep=false,short=false}){
 if(![2,3,4].includes(station)&&!(short&&[1,5].includes(station)))return null;
 const key=station+'-'+face+'-'+circuit;
 // The native V41 grip assembly, not the old nominal station marker.
 // V47 data exists only for the actual supported active circuits. The
 // evidence legs retain their original starting marks and legal time windows.
 const native47=g.EP07ReceiverRouteData?.[key+':native-grip47'],nativeGrip=native47||(short&&station===1&&visit===1?g.EP07ReceiverRouteData?.[key+':native-grip46']:null);
 if(nativeGrip)grip=nativeGrip.at(-1).slice();
 const p=paths(key,stage,grip,wet,nativeGrip);
 if(native47&&wet&&len(p.toWet.points.at(-1),wet)>.025)return{ok:false,code:'native_wet_evidence_endpoint_changed'};
 let hold=still(grip);
 const isWet=station===2&&face==='A'&&visit===1&&!!wet,dryStep=short&&station===1&&visit===2,
   retreatStart=short?(station===1&&visit===1?24.5:26.05):(station===4?(visit===2?24.05:23.30):22.80),retreatEnd=short?28.85:26.14;
 const path=isWet?p.toWet:(dryStep?p.toStep:sidestep?p.toNeutral:p.toGrip);
 if(u<=4.25)return still(stage,-Math.PI/2);
 const arrive=isWet?7.10:6.45;if(u<arrive)return leg(path,u,4.25,arrive,false,-Math.PI/2,Math.PI,1.65,!!nativeGrip);
 if(u>=retreatEnd)return still(stage,-Math.PI/2);
 if(u>=retreatStart)return leg(p.toGrip,u,retreatStart,retreatEnd,true,Math.PI,-Math.PI/2,1.65,!!nativeGrip);
 if(isWet){
  if(u<=10.5)return still(p.wet,Math.PI,{wetContact:true});
  if(u<13.4)return leg(p.wetToGrip,u,10.5,13.4,false,Math.PI,Math.PI,1.65,!!native47);
 }else if(dryStep){
  if(u<=10.5)return still(p.stepPoint);
  if(u<11.22)return leg(p.stepToGrip,u,10.5,11.22,false,Math.PI,Math.PI,1.65,!!native47);
 }else if(sidestep){
  if(u<=8)return still(p.neutral);
  if(u<9.3)return leg(p.step,u,8,9.3,false,Math.PI,Math.PI,1.65,!!native47);
  if(u<=17.2)return still(p.side);
  if(u<18.75)return leg(p.toGripAfterStep,u,17.2,18.75,false,Math.PI,Math.PI,1.65,!!native47);
 }
 return hold;
}
return {sample,makeRoute,leg,still,paths,clearCache:()=>cache.clear()};
});
