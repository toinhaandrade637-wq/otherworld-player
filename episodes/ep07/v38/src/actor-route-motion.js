/* EP07 director physical route sampler. Maps metres to motion time, not wall time.
 * Non-scoring: no answer/identity inference. Geometry QA verifies each rounded
 * trajectory against the existing real paired hull, darkbox and receiving stage. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;root.EP07ActorRouteMotion=a;})(globalThis,function(){'use strict';
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
 const mix=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
 const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const angle=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;
 // Arc-limited corner cuts, sampled only within small adjacent corridors.
 // Do not add broad Catmull-Rom overshoots to narrow candidate-room doorways.
 function build(points,opt={}){
  const input=points.map(p=>Array.isArray(p)?p.slice():p.toArray());
  const q=[input[0]];const maxStep=opt.sampleStep||.04,corner=opt.corner??.14;
  for(let i=1;i<input.length-1;i++){
   const a=input[i-1],b=input[i],c=input[i+1],before=dist(a,b),after=dist(b,c);
   if(before<1e-5||after<1e-5){q.push(b);continue;}
   const r=Math.min(corner,before*.32,after*.32);
   const enter=mix(b,a,r/before),exit=mix(b,c,r/after);
   q.push(enter);
   const n=Math.max(3,Math.ceil(2*r/maxStep));
   for(let k=1;k<n;k++){const u=k/n;q.push(enter.map((x,j)=>(1-u)**2*x+2*(1-u)*u*b[j]+u*u*exit[j]));}
   q.push(exit);
  }
  q.push(input.at(-1));
  const dense=[q[0]];for(let i=1;i<q.length;i++){
   const a=q[i-1],b=q[i],n=Math.ceil(dist(a,b)/maxStep);
   for(let k=1;k<=n;k++)dense.push(mix(a,b,k/n));
  }
  // Exact thresholds from actual triangle QA fixture. Lower and upper are in
  // separate gravity frames; there are only two fully formed real door sills.
  const projected=dense.map(p=>opt.project?.(p.slice())||p.slice());
  return routeFromSamples(projected);
 }
 function routeFromSamples(points){const cumulative=[0];for(let i=1;i<points.length;i++)cumulative.push(cumulative.at(-1)+dist(points[i-1],points[i]));return {points,cumulative,length:cumulative.at(-1)};}
 function at(route,m){
  const {points,cumulative,length}=route;m=clamp(m,0,length);let lo=0,hi=cumulative.length-1;
  while(hi-lo>1){let q=(lo+hi)>>1;if(cumulative[q]>m)hi=q;else lo=q;}
  return mix(points[lo],points[hi],(m-cumulative[lo])/Math.max(1e-9,cumulative[hi]-cumulative[lo]));
 }
 // Ease over half a normal human step rather than accelerate instantaneously.
 // At a far distance from a turn, walk at the commanded maximum speed.
 function timing(length,speed=1.4,ramp=.35){
  const a=speed/ramp;let v=Math.min(speed,Math.sqrt(length*a)),tr=v/a;
  const d=v*tr/2,steady=Math.max(0,(length-2*d)/v),duration=2*tr+steady;
  const measure=t=>{t=clamp(t,0,duration);if(t<tr)return a*t*t/2;if(t<tr+steady)return d+v*(t-tr);return length-a*(duration-t)**2/2};
  const velocity=t=>{if(t<=0||t>=duration)return 0;return Math.min(v,a*t,a*(duration-t));};
  return {duration,measure,velocity};
 }
 function sample(route,m,backward=false,lookAround=.42){
  m=clamp(m,0,route.length);let x=at(route,m),a=at(route,m-lookAround),b=at(route,m+lookAround);
  let yaw=Math.atan2(b[0]-a[0],b[2]-a[2])+(backward?Math.PI:0);
  return {position:x,yaw};
 }
 // Endpoint poses are explicit. Turning in the candidate room or landing is
 // blended over distance, never snaps through 180 degrees at a cut in motion.
 function approach(route,t,arrival,departure,speed,roomYaw,workYaw){
  const profile=timing(route.length,speed);
  let forwardStart=sample(route,0).yaw,forwardEnd=sample(route,route.length).yaw,
   reverseStart=forwardEnd+Math.PI,reverseEnd=forwardStart+Math.PI;
  const dur=(a,b)=>Math.max(.20,Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))/2.6*1.5);
  const approachTurn1=dur(roomYaw,forwardStart),approachTurn2=dur(forwardEnd,workYaw),
   returnTurn1=dur(workYaw,reverseStart),returnTurn2=dur(reverseEnd,roomYaw);
  const start=arrival-approachTurn2-profile.duration-approachTurn1,
   end=departure+returnTurn1+profile.duration+returnTurn2;
  const still=(m,yaw,phase)=>({position:at(route,m),yaw,walking:false,amount:0,gaitTime:m/1.1,length:route.length,distance:m,phase});
  if(t<=start||t>=end)return still(0,roomYaw,'room');
  if(t>=arrival&&t<=departure)return still(route.length,workYaw,'work');
  if(t<start+approachTurn1)return still(0,angle(roomYaw,forwardStart,smooth((t-start)/approachTurn1)),'room-turn');
  if(t<arrival&&t>=arrival-approachTurn2)return still(route.length,angle(forwardEnd,workYaw,smooth((t-arrival+approachTurn2)/approachTurn2)),'work-turn');
  if(t>departure&&t<departure+returnTurn1)return still(route.length,angle(workYaw,reverseStart,smooth((t-departure)/returnTurn1)),'work-turn');
  if(t>end-returnTurn2)return still(0,angle(reverseEnd,roomYaw,smooth((t-end+returnTurn2)/returnTurn2)),'room-turn');
  const returning=t>departure,elapsed=t-(returning?departure+returnTurn1:start+approachTurn1),
   travel=profile.measure(elapsed),v=profile.velocity(elapsed),m=returning?route.length-travel:travel;
  const p=sample(route,m,returning);
  return {...p,walking:true,amount:smooth(v/.40),gaitTime:travel/1.1,length:route.length,distance:m,speed:v,phase:returning?'return':'approach'};
 }
 // Memoize the 24 small routes in the rigid ship frame; don't rebuild on every
 // GPU frame or allocate scene geometry. Layer changes use a distinct cache key.
 const cache=new Map();
 function cached(key,points,opt={}){
  if(!cache.has(key)){const data=globalThis.EP07ActorRouteData?.[key];cache.set(key,data?routeFromSamples(data):build(points,opt));}
  return cache.get(key);
 }
 return {build,routeFromSamples,at,sample,timing,approach,cached};
});
