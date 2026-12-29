/* EP01 spatial contract. Coordinates are metres; the visual track is generated
 * from the same swept radius used by the collision detector and route audit. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./layout.js'):root.EP01Layout);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.EP01Space=api;
})(globalThis,function(L){
 const personRadius=L.SCALE.walkRadius, robotRadius=.17, beltRadius=.225;
 // The master reference expands the old 4.8x4m proposal to 16x9m.
 // A domestic 33cm vacuum cannot traverse the entire room in twelve seconds.
 // Two actual ~3m local stadium passes preserve the script cadence; the SAME
 // machine transfers around the outer furniture-free path between chip trips.
 const stadium=(cx,north,south)=>{const r=.19,p=[];function arc(z,a,b,n){for(let i=0;i<=n;i++){let t=a+(b-a)*i/n;p.push([cx+r*Math.cos(t),z+r*Math.sin(t)])}}
  arc(north,-Math.PI/2,0,16);arc(south,0,Math.PI,32);arc(north,Math.PI,3*Math.PI/2,16);return p};
 const westLoop=stadium(-5.65,.11,1.01),eastLoop=stadium(3.50,-.04,.86);
 const transfer=[westLoop[0],[-5.65,-2.80],[3.50,-2.80],eastLoop[0]];
 const patrol=[...westLoop,...transfer.slice(1),...eastLoop.slice(1)];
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
 function segmentDistance(p,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],dd=dx*dx+dz*dz;
  const t=dd?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/dd)):0;
  return dist(p,lerp(a,b,t));
 }
 const lengths=pts=>pts.slice(1).map((b,i)=>dist(pts[i],b));
 const total=pts=>lengths(pts).reduce((a,b)=>a+b,0);
 function locate(pts,d){
  const len=lengths(pts);d=Math.max(0,Math.min(total(pts),d));
  for(let i=0;i<len.length;i++){if(d<=len[i]||i===len.length-1)return lerp(pts[i],pts[i+1],len[i]?d/len[i]:0);d-=len[i];}
  return pts[0];
 }
 function obstacleClearance(p,ignore=[]){
  const [x,z]=p,R=L.ROOM;
  let min=Math.min(x-R.x0,R.x1-x,z-R.z0,R.z1-z);
  for(const o of L.OBSTACLES.filter(o=>!o.dynamic&&!ignore.includes(o.id))){
   let d=o.type==='circle'?dist(p,[o.x,o.z])-o.r:Math.hypot(Math.max(o.x0-x,0,x-o.x1),Math.max(o.z0-z,0,z-o.z1));
   min=Math.min(min,d);
  }
  return min;
 }
 function beltClearance(p){return Math.min(...patrol.slice(1).map((b,i)=>segmentDistance(p,patrol[i],b)))-beltRadius;}
 const legal=p=>obstacleClearance(p)>=personRadius&&beltClearance(p)>=personRadius;
 const inDanger=p=>beltClearance(p)<personRadius;
 const pointsFor=key=>routes[key].map(id=>P[id]);
 function routePosition(key,progress){const pts=pointsFor(key);return locate(pts,total(pts)*Math.max(0,Math.min(1,progress)));}
 // Ping-pong patrol, no teleportation at turnaround, maximum 0.30 m/s.
 function robotPosition(seconds){let t=Math.max(0,seconds),wd=total(westLoop),ed=total(eastLoop),speed=wd/12,travel=total(transfer)/speed;
  if(t<480)return locate(westLoop,(t%12)*speed);
  if(t<480+travel)return locate(transfer,(t-480)*speed);
  return locate(eastLoop,((t-480-travel)%12)*ed/12);
 }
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
 return{personRadius,robotRadius,beltRadius,patrol,westLoop,eastLoop,transfer,P,routes,pointsFor,routePosition,robotPosition,obstacleClearance,beltClearance,legal,inDanger,audit};
});
