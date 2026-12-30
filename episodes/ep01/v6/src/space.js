/* EP01 spatial contract. Coordinates are metres; the visual track is generated
 * from the same swept radius used by the collision detector and route audit. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./layout.js'):root.EP01Layout);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.EP01Space=api;
})(globalThis,function(L){
 const personRadius=L.SCALE.walkRadius, robotRadius=.17, beltRadius=.225;
 // V7.4.2. The first run approaches the west side of the green mat.
 // The connecting strip is traversed once, between 07:45 and 09:00.
 // The two crossed aisles, return lane and brown marking share one path.
 const stadium=(cx,north,south)=>{const r=.19,p=[];function arc(z,a,b,n){for(let i=0;i<=n;i++){let t=a+(b-a)*i/n;p.push([cx+r*Math.cos(t),z+r*Math.sin(t)])}}
  arc(north,-Math.PI/2,0,16);arc(south,0,Math.PI,32);arc(north,Math.PI,3*Math.PI/2,16);return p};
 const westLoop=[[-5.65,.04],[-5.65,2.10]],eastLoop=stadium(3.50,-.04,.86);
 for(let k=1;k<=16;k++){const a=Math.PI*.5*k/16;westLoop.push([-5.34-.31*Math.cos(a),2.1+.31*Math.sin(a)]);}
 westLoop.push([-4.91,2.41]);
 const transfer=[westLoop[0],[-5.65,-2.80],[3.50,-2.80],eastLoop[0]];
 const patrol=[...westLoop.slice().reverse(),...transfer.slice(1),...eastLoop.slice(1)];
 const P=Object.fromEntries(Object.entries(L.POINTS).map(([k,v])=>[k,[v.x,v.z]]));
 P.sofaMouth=[-3.82,.35]; P.cupSouth=[-.6,1.10]; P.catSafe=[.93,1.62]; P.deskNorth=[2.75,.94]; P.deskTurn=[3.08,1.50]; P.rescue=[4.24,1.55]; P.dangerToe=[3.50,1.259]; P.safeToe=[3.50,1.295];
 const routes={
  first:['w_green','w_palm','w_sofa','sofaMouth','w_sofa','w_palm','w_green'],
  second:['w_green','w_palm','w_sofa','w_round','w_table','w_south','deskNorth','deskTurn','w_pod','w_chip2','w_pod','deskTurn','deskNorth','w_south','w_table','w_round','w_sofa','w_palm','w_green'],
  third:['w_green','w_palm','w_sofa','w_round','w_table','w_south','catSafe','w_south','w_table','w_round','w_sofa','w_palm','w_green'],
  rescue:['w_pod','rescue','w_pod']
 };
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const lerp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 // These paths are immutable after construction. Cache cumulative lengths
 // for the renderer's repeated position and heading queries.
 const measured=new WeakMap();
 function lengths(pts){
  let len=measured.get(pts);
  if(!len){len=pts.slice(1).map((b,i)=>dist(pts[i],b));measured.set(pts,len);}
  return len;
 }
 const total=pts=>lengths(pts).reduce((a,b)=>a+b,0);
 function locate(pts,d){
  const len=lengths(pts);d=Math.max(0,Math.min(total(pts),d));
  for(let i=0;i<len.length;i++){if(d<=len[i]||i===len.length-1)return lerp(pts[i],pts[i+1],len[i]?d/len[i]:0);d-=len[i];}
  return pts[0];
 }
 function obstacleClearance(p,ignore=[]){
  const [x,z]=p,R=L.ROOM;
  let min=Math.min(x-R.x0,R.x1-x,z-R.z0,R.z1-z);
  for(const o of L.OBSTACLES){
   if(o.dynamic||ignore.includes(o.id))continue;
   let d=o.type==='circle'?dist(p,[o.x,o.z])-o.r:Math.hypot(Math.max(o.x0-x,0,x-o.x1),Math.max(o.z0-z,0,z-o.z1));
   min=Math.min(min,d);
  }
  return min;
 }
 // The 5 mm search grid touches this hundreds of thousands of times.
 // Keep the exact swept capsules without allocating a polyline per foot.
 const segments=patrol.slice(1).map(([x,z],i)=>{
  const [x0,z0]=patrol[i],dx=x-x0,dz=z-z0;
  return {x0,z0,dx,dz,inv:1/(dx*dx+dz*dz||1)};
 });
 function beltClearance(p){
  let min=Infinity;
  for(const s of segments){
   const x=p[0]-s.x0,z=p[1]-s.z0,u=Math.max(0,Math.min(1,(x*s.dx+z*s.dz)*s.inv));
   min=Math.min(min,(x-s.dx*u)**2+(z-s.dz*u)**2);
  }
  return Math.sqrt(min)-beltRadius;
 }
 const legal=p=>obstacleClearance(p)>=personRadius&&beltClearance(p)>=personRadius;
 const inDanger=p=>beltClearance(p)<personRadius;
 const pointsFor=key=>routes[key].map(id=>P[id]);
 function routePosition(key,progress){const pts=pointsFor(key);return locate(pts,total(pts)*Math.max(0,Math.min(1,progress)));}
 // The machine never teleports. It occupies a shortcut for 15 seconds
 // every 90, turns in place at second 12, then clears 56 cm in 2.2 s.
 // The 75 s between passes is outside the shortcut, on the return lane.
 const cadence={period:90,occupied:15,pivot:12,spin:.8,transferAfter:5};
 const eastHalf=eastLoop.length>>1,eastPasses=[eastLoop.slice(0,eastHalf+1),eastLoop.slice(eastHalf).reverse()];
 const passPaths=[westLoop,...eastPasses].map(path=>({path,length:total(path)}));
 const homeTransfer=[...westLoop.slice().reverse(),...transfer.slice(1)];
 const homeLength=total(homeTransfer);
 const blend=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
 function onTrack(path,length,direction,travel){
  const d=Math.min(length,Math.max(0,travel)),p=locate(path,d);
  const a=locate(path,d-.075),b=locate(path,d+.075);
  return {p,yaw:Math.atan2(direction*(b[0]-a[0]),direction*(b[1]-a[1]))};
 }
 function robotPose(seconds){
  const t=Math.max(0,seconds),cycle=Math.floor(t/cadence.period),s=t%cadence.period;
  const west=cycle<=cadence.transferAfter,pass=west?0:1+cycle%2,{path,length}=passPaths[pass];
  const crossing=seconds>=0&&s<cadence.occupied;
  let pose,phase;
  if(s<cadence.pivot){pose=onTrack(path,length,1,length*s/cadence.pivot);phase='approach';}
  else if(s<cadence.pivot+cadence.spin){
   pose=onTrack(path,length,1,length);phase='pivot';
   const u=(s-cadence.pivot)/cadence.spin;pose.yaw+=Math.PI*u*u*(3-2*u);
  }else if(s<cadence.occupied){
   pose=onTrack(path,length,-1,length-.56*(s-12.8)/2.2);phase='exit';
  }else if(cycle===cadence.transferAfter){
   pose=onTrack(homeTransfer,homeLength,1,.56+(homeLength-.56)*(s-15)/75);phase='transfer';
   if(s>88)pose.yaw=blend(pose.yaw,onTrack(eastPasses[0],passPaths[1].length,1,0).yaw,(s-88)/2);
  }else{
   pose=onTrack(path,length,-1,(length-.56)*Math.max(0,1-(s-15)/12));phase=s<27?'return':'standby';
   const next=passPaths[west?0:pass===1?2:1];
   if(s>87)pose.yaw=blend(pose.yaw,onTrack(next.path,next.length,1,0).yaw,(s-87)/3);
  }
  return {...pose,cycle,phase:seconds<0?'standby':phase,crossing,remaining:crossing?cadence.occupied-s:0,untilNext:seconds<0?-seconds:cadence.period-s};
 }
 function robotPosition(seconds){return robotPose(seconds).p;}
 function audit(){
  const out={routes:{},patrol:{length:total(patrol),minClearance:Infinity},personRadius,beltRadius,robotRadius};
  for(const key in routes){
   const pts=pointsFor(key);let furniture=Infinity,belt=Infinity;
   for(let i=1;i<pts.length;i++){let n=Math.ceil(dist(pts[i-1],pts[i])/.005);for(let j=0;j<=n;j++){const p=lerp(pts[i-1],pts[i],j/n);furniture=Math.min(furniture,obstacleClearance(p));belt=Math.min(belt,beltClearance(p));}}
   out.routes[key]={length:total(pts),furniture,belt,pass:furniture>=personRadius&&belt>=personRadius};
  }
  for(let d=0;d<=total(patrol);d+=.005)out.patrol.minClearance=Math.min(out.patrol.minClearance,obstacleClearance(locate(patrol,d)));
  out.patrol.pass=out.patrol.minClearance>=robotRadius;
  return out;
 }
 return{personRadius,robotRadius,beltRadius,patrol,westLoop,eastLoop,transfer,P,routes,pointsFor,routePosition,robotPosition,robotPose,cadence,obstacleClearance,beltClearance,legal,inDanger,audit};
});
