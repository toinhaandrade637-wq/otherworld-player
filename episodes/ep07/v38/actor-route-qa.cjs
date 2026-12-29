/* Rebuild director path geometry from exact current ship + darkbox + receiving balcony.
 * Run: node actor-route-qa.cjs [--emit]. Never claims full gameplay or six-island completion. */
const assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('./src/three.min.js');global.window=global;global.THREE=T;
const I=require('./src/island_nav.js'),R=require('./src/actor-route-motion.js'),Game=require('./src/state.js');
require('./src/ship.js');require('./src/darkbox.js');
const S=buildShip({THREE:T}),ship=S.group,boxes=[];
for(let sign of [1,-1]){
 const d=buildDarkBox({darkboxBackWall:true,textures:false});
 d.group.position.set(-2.4,sign===1?1.25:-2.45,5.9);d.group.rotation.y=Math.PI;
 if(sign===-1)d.group.scale.y=-1;ship.add(d.group);boxes.push(d);
}
const src=fs.readFileSync('src/main.js','utf8');
const bc=Function('T','ship',src.slice(src.indexOf('function installReceivingStage61()'),src.indexOf('function crewWindow61('))+';return installReceivingStage61()')(T,ship);
S.animation.setPassengerGate(true);for(let leaf of bc.leaves)leaf.rotation.z=0;
ship.updateMatrixWorld(true);
const routes={},rejected=[],report={routes:0,denseSteps:0,reverseSteps:0,triangleCount:0,interpolatedSamples:0,maxFootErrorM:0,maxSpeedMps:0,maxYawRateRadS:0,closedGuardChecks:0,closedDoorChecks:0,cellDoorChecks:0};
for(let face of ['A','B']){
 const lo=face==='B',sign=lo?-1:1,y=lo?-2.45:1.25,frame=new T.Group();frame.scale.y=sign;ship.add(frame);frame.updateWorldMatrix(true,true);
 const nav=I.create(T,frame,{extraGroups:[ship],radius:.25,height:1.79,minHeight:0,step:.085,maxSlope:38,cellSize:.9,bounds:[-13,5,-1,9]});
 report.triangleCount+=nav.stats.triangles;const a=S.anchors,desk=ship.worldToLocal(boxes[lo?1:0].group.localToWorld(new T.Vector3(0,0,.67))).toArray();
 for(let k=0;k<6;k++)for(let kind of ['sender','receiver']){
  const points=(lo?a.candidatePathLower:a.candidatePathUpper)[k].slice(0,4);
  if(kind==='receiver')points.push([3.77,y,2.25],[3.77,y,5.48],[3.85,y,6.53],[3.85,y+sign*.008,8.05],[1.96,y+sign*.008,8.05]);
  else points.push([-3.09,y,2.25],[-3.09,y,3.24],[-2.86,y,3.84],[-2.70,y,4.57],desk);
  const key=kind+'-'+face+'-'+k;
  const route=R.build(points,{project(p){const q=nav.legal(p[0],p[1]*sign,p[2]);if(!q.ok){rejected.push({key,p,q});return p;}return [q.position[0],q.position[1]*sign,q.position[2]]}});
  // Each successive position is smaller than 4cm, supported by real floor
  // triangle and with true capsule/foot-width query. Test inbound and return.
  for(let path of [route.points,route.points.slice().reverse()]){
   for(let j=1;j<path.length;j++){let p=path[j],prev=path[j-1],q=nav.legal(p[0],prev[1]*sign,p[2]);if(!q.ok)rejected.push({key,p,q});else assert(Math.abs(q.position[1]*sign-p[1])<.00001);assert(Math.hypot(p[0]-prev[0],p[2]-prev[2])<.04001);if(path===route.points)report.denseSteps++;else report.reverseSteps++;}
  }
  // Render sampler is continuous between checked 4cm nodes; independently
  // check mid-segment soles and capsule, not just the waypoints.
  for(let j=1;j<route.points.length;j++){let p=route.points[j],b=route.points[j-1],q=p.map((v,i)=>(v+b[i])/2),h=nav.legal(q[0],q[1]*sign,q[2]);if(!h.ok)rejected.push({key,q,h});else report.maxFootErrorM=Math.max(report.maxFootErrorM,Math.abs(h.position[1]*sign-q[1]));report.interpolatedSamples++;}
  const ar=kind==='sender'?-20:-3,de=kind==='sender'?48:30.65,roomYaw=points[0][2]>2.25?Math.PI:0,workYaw=kind==='sender'?0:-Math.PI/2;
  let last=null;for(let t=ar-R.timing(route.length).duration-.05;t<=de+R.timing(route.length).duration+.03;t+=1/60){let p=R.approach(route,t,ar,de,1.4,roomYaw,workYaw);
   if(last){let x=p.position,b=last.position;report.maxSpeedMps=Math.max(report.maxSpeedMps,Math.hypot(x[0]-b[0],x[2]-b[2])*60);report.maxYawRateRadS=Math.max(report.maxYawRateRadS,Math.abs(Math.atan2(Math.sin(p.yaw-last.yaw),Math.cos(p.yaw-last.yaw)))*60);}
   // Fixed balcony threshold: bridge apron is actually horizontal only in
   // [-13,-2.5] and [31.5,36]. Its door is reserved open for those intervals.
   // Tests reject a footprint in the unsupported apron or closed gate zone.
   if(kind==='receiver'){
    const [x,,z]=p.position;let full=(t>=-13&&t<=-2.5)||(t>=31.5&&t<=36);
    if(x>2.86&&x<4.70&&z>6.75&&z<8.55){report.closedGuardChecks++;if(!full)rejected.push({key,t,p,code:'wing_folded_under_walker'});}
    if(x>3.05&&x<4.65&&z>6.04&&z<6.80){report.closedDoorChecks++;if(!full)rejected.push({key,t,p,code:'gate_closed_on_walker'});}
   }
   if(kind==='sender'&&p.position[2]>3.69&&p.position[2]<4.26){report.cellDoorChecks++;const doorFull=(t<=-19.6||t>=47.8);if(!doorFull)rejected.push({key,t,p,code:'cell_door_closed_on_walker'});}
   last=p;
  }
  routes[key]=route.points.map(p=>p.map(v=>Math.round(v*10000)/10000));report.routes++;
 }
}
// Same-layer send/receive actors may not occupy each other's capsules.
let minimum=999;const ids=['aye','zhou','cheng','ji','chen','lin'];
for(let stop=0;stop<10;stop++){const [sender,receiver]=Game.PAIRS[stop%6];for(let face of ['A','B']){
 const a=R.routeFromSamples(routes['sender-'+face+'-'+ids.indexOf(sender)]),b=R.routeFromSamples(routes['receiver-'+face+'-'+ids.indexOf(receiver)]);
 for(let t=-34;t<=65;t+=1/60){const p=R.approach(a,t,-20,48,1.4,a.points[0][2]>2.25?Math.PI:0,0),q=R.approach(b,t,-3,30.65,1.4,b.points[0][2]>2.25?Math.PI:0,-Math.PI/2);
 const d=Math.hypot(p.position[0]-q.position[0],p.position[2]-q.position[2]);minimum=Math.min(minimum,d);if(d<.50)rejected.push({stop,face,t,code:'same_layer_capsule_overlap'});}
}}
report.minSameLayerCentreM=minimum;
console.log(JSON.stringify(report));if(rejected.length){console.log('FAIL',rejected.length,JSON.stringify(rejected.slice(0,8)));process.exit(1);}
if(process.argv.includes('--emit'))fs.writeFileSync('src/actor-route-data.js','/* Generated by actor-route-qa.cjs against real ship and receiving stage. */\n(function(g){g.EP07ActorRouteData='+JSON.stringify(routes)+';if(typeof module==="object"&&module.exports)module.exports=g.EP07ActorRouteData;})(globalThis);\n');
