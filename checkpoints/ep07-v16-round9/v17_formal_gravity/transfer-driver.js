'use strict';
// Clocked physical human-only adapter. Uses actual camera-agent ship/cell
// prototype and existing NavWorld. No Game score calls or answer UI.
// Explicit commands are private stage authorisations, not player solutions.
module.exports=function make({T,game,Game,W,nav,ship,shipObj,cell,gates,cast,rigs,shipPose,phaseClock=null}){
 const V=(...v)=>new T.Vector3(...v),dt=1/60,grid=.05,refs=new Map(nav.actors),uuids=new Map([...rigs].map(([id,r])=>[id,r.uuid]));
 let stats={steps:0,navSteps:0,boardSteps:0,maxNav:0,maxBoard:0,supportMiss:0,gateHits:0,pairMin:Infinity,probeCount:0};
 let physicalElapsed=game.elapsed;
 function clockNow(){return phaseClock?phaseClock.now():game.elapsed;}
 function tick(fn){if(phaseClock){if(fn&&!phaseClock.permitsMotion())throw Error('physical preparation closed during countdown');phaseClock.advance(dt);}else game.advance(dt);physicalElapsed+=dt;shipPose(game.currentState());stats.steps++;if(fn)fn();}
 function same(id){let a=nav.actors.get(id);if(!a||a!==refs.get(id)||rigs.get(id)?.uuid!==uuids.get(id))throw Error('actor/rig identity reset '+id);return a;}
 const toWorld=p=>W.localToWorld(nav.frames.get('ship'),p);
 const localWorld=p=>W.worldToLocal(nav.frames.get('ship'),p);
 const localVec=p=>ship.worldToLocal(p.clone());
 const dirWorld=v=>v.clone().transformDirection(cell.group.matrixWorld);
 function updateNative(a,force=false){cast.updateFromNav(rigs.get(a.id),nav,a,{kind:'walk',time:physicalElapsed,force});}
 function buildRoute(a,goal){let y=a.foot.y,layer=a.layer,key=(x,z)=>x+','+z,round=p=>[Math.round(p.x/grid),Math.round(p.z/grid)];
  function free(x,z){let p={x:x*grid,y,z:z*grid},w=toWorld(p);if(!nav.support(w,layer,'ship')||nav.obstructed(w,layer,a.radius,a.height))return false;
   return ![...nav.actors.values()].some(b=>b!==a&&b.layer===layer&&!b.exited&&b.frame==='ship'&&Math.hypot(p.x-b.foot.x,p.z-b.foot.z)<a.radius+b.radius+.015);}
  const st=round(a.foot),gd=round(goal),seen=new Map([[key(...st),null]]),q=[st];
  for(let i=0;i<q.length&&i<100000;i++){let p=q[i];if(key(...p)===key(...gd))break;for(let d of [[1,0],[-1,0],[0,1],[0,-1]]){let b=[p[0]+d[0],p[1]+d[1]],k=key(...b);if(seen.has(k)||!free(...b))continue;seen.set(k,p);q.push(b);}}
  if(!seen.has(key(...gd)))throw Error('no physical ship route '+a.id+' '+JSON.stringify({from:a.foot,goal,layer}));
  let ps=[];for(let p=gd;p;p=seen.get(key(...p)))ps.push({x:p[0]*grid,y,z:p[1]*grid});ps.reverse();ps.push(goal);
  // Remove collinear intermediate points; every actual move still checks
  // supports and collision and clips each step at physical speed.
  let simple=[ps[0]];for(let i=1;i<ps.length-1;i++){let a=ps[i-1],b=ps[i],c=ps[i+1];if(Math.abs((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x))>1e-8)simple.push(b);}simple.push(ps.at(-1));return simple;
 }
 function followMany(items){let routes=items.map(x=>({a:same(x.id),goal:x.goal,route:buildRoute(same(x.id),x.goal),index:0,steps:0}));
  let count=0;while(routes.some(q=>q.index<q.route.length)&&count<4200){tick(()=>{
   for(let x of routes){let a=x.a,p=x.route[x.index];while(p&&Math.hypot(p.x-a.foot.x,p.z-a.foot.z)<.022){x.index++;p=x.route[x.index];}if(!p)continue;let dx=p.x-a.foot.x,dz=p.z-a.foot.z,d=Math.hypot(dx,dz),den=Math.max(d,nav.speed*dt),prev={...a.foot},frame=nav.frames.get('ship'),pose=typeof frame.pose==='function'?frame.pose():frame.pose,yaw=pose.yaw||0;
    nav.move(a.id,(dx*Math.cos(yaw)+dz*Math.sin(yaw))/den,(-dx*Math.sin(yaw)+dz*Math.cos(yaw))/den,dt,{peerCollision:true});a.yaw=Math.atan2(dx,dz);let dd=Math.hypot(a.foot.x-prev.x,a.foot.z-prev.z);stats.maxNav=Math.max(stats.maxNav,dd);if(dd>nav.speed*dt+.00002)throw Error('nav step teleport');x.steps++;stats.navSteps++;if(count%6===0)updateNative(a);}});
   count++;
  }
  if(!routes.every(q=>q.index>=q.route.length))throw Error('real path blocked or timeout '+JSON.stringify(routes.map(q=>({id:q.a.id,goal:q.goal,foot:q.a.foot,index:q.index}))));
  for(let q of routes){updateNative(q.a,true);if(Math.hypot(q.a.foot.x-q.goal.x,q.a.foot.z-q.goal.z)>.05)throw Error('goal not actually reached');}
  return {frames:count,actors:routes.map(q=>({id:q.a.id,steps:q.steps,end:{...q.a.foot}}))};
 }
 function poseTransfer(x,foot,up,forward){
  let a=same(x.id),local=localVec(foot),prev=a.foot,dd=Math.hypot(local.x-prev.x,local.y-prev.y,local.z-prev.z);stats.maxBoard=Math.max(stats.maxBoard,dd);x.maxStep=Math.max(x.maxStep,dd);
  // Mechanical board follows 1.2m/s and rotates body around actual track.
  // Boarding/exit ramps are 0.51m in 31 steps; maximum displacement bounded.
  if(dd>.045)throw Error('transfer foot discontinuity '+x.id+' '+dd);
  a.foot={x:local.x,y:local.y,z:local.z};a.layer='transition';let rig=rigs.get(x.id);rig.position.copy(foot);rig.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(up,forward).normalize(),up,forward));rig.updateMatrixWorld(true);stats.boardSteps++;
 }
 function sampleSupport(x,foot,up,forward,boarding){
  let side=V().crossVectors(up,forward).normalize(),targets=boarding?[...gates.ramps,cell.treads[x.lane],ship.getObjectByName('deck.upper.walk'),ship.getObjectByName('deck.lower.walk')].filter(Boolean):[cell.treads[x.lane]];
  for(let m of targets)m.updateWorldMatrix(true,false);
  for(let dx of [-.20,0,.20]){let origin=foot.clone().addScaledVector(side,dx).addScaledVector(up,.025);let ray=new T.Raycaster(origin,up.clone().negate(),0,.075);let hit=ray.intersectObjects(targets,false)[0];stats.probeCount++;if(!hit){x.miss++;stats.supportMiss++;}}
  let meshes=[];for(let g of gates.gates){g.root.updateWorldMatrix(true,true);g.root.traverse(o=>{if(o.isMesh&&o.name!=='actual_46mm_boarding_ramp')meshes.push(o)});}
  for(let dx of [-.25,0,.25]){let origin=foot.clone().addScaledVector(side,dx).addScaledVector(up,.03);let hit=new T.Raycaster(origin,up,0,Math.max(1.7,cast.profile(x.id).height)).intersectObjects(meshes,false)[0];if(hit){x.gateHits++;stats.gateHits++;}}
 }
 function pairGap(x,y){let a=same(x.id).foot,b=same(y.id).foot;let d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);stats.pairMin=Math.min(stats.pairMin,d);}
 function transferPair(requests){
  if(requests.length!==2)throw Error('exact original/mirror pair required');
  const begin=clockNow(),rows=requests.map((r,lane)=>{let a=same(r.id);if(a.layer!==r.from||a.frame!=='ship'||a.hold||r.from===r.to||r.actor!==a||r.rig!==rigs.get(r.id))throw Error('invalid physical transfer request '+r.id);
   const dir=r.from==='upper'?1:-1,q=cell.sample(lane,0,dir),foot=cell.group.localToWorld(q.foot.clone()),fw=dirWorld(q.forward),start=localVec(foot.clone().addScaledVector(fw,-.51));return {...r,lane,dir,start,miss:0,gateHits:0,maxStep:0,boardUUID:cell.treads[lane].uuid};});
  // Exit must be clear before entry. A transfer batch must vacate the
  // chamber before the next pair, never overlap existing waiting actors.
  for(let x of rows){let q=cell.sample(x.lane,cell.total,x.dir),end=localVec(cell.group.localToWorld(q.foot.clone()).addScaledVector(dirWorld(q.forward),.51)),a=same(x.id);
   if([...nav.actors.values()].some(b=>b!==a&&!rows.some(r=>r.id===b.id)&&b.layer===x.to&&b.frame==='ship'&&!b.exited&&Math.hypot(end.x-b.foot.x,end.z-b.foot.z)<a.radius+b.radius+.015))throw Error('physical destination gate occupied '+x.id);
  }
  const approach=followMany(rows.map(x=>({id:x.id,goal:x.start})));
  // No gate opens in transit without the actual correct physical actor at ingress.
  for(let x of rows){gates.get(x.lane,x.from).set(1);gates.get(x.lane,x.to).set(0);cell.moveTread(x.lane,0,x.dir);}
  const boardN=31;
  for(let i=0;i<=boardN;i++){tick(()=>{cell.group.updateWorldMatrix(true,true);for(let x of rows){let q=cell.sample(x.lane,0,x.dir),p=cell.group.localToWorld(q.foot.clone()),fw=dirWorld(q.forward),up=dirWorld(q.up),d=.51*i/boardN,h=.046*Math.min(1,d/.28),foot=p.clone().addScaledVector(fw,-.51+d).addScaledVector(up,h);poseTransfer(x,foot,up,fw);sampleSupport(x,foot,up,fw,true);}pairGap(...rows);});}
  const n=Math.ceil(cell.total/1.2*60);
  for(let i=0;i<=n;i++){tick(()=>{let d=cell.total*i/n;cell.group.updateWorldMatrix(true,true);for(let x of rows){gates.get(x.lane,x.from).set(1-Math.max(0,Math.min(1,(d-.65)/.60)));gates.get(x.lane,x.to).set(Math.max(0,Math.min(1,(d-(cell.total-1.25))/.60)));let q=cell.moveTread(x.lane,d,x.dir),up=dirWorld(q.up),fw=dirWorld(q.forward),foot=cell.group.localToWorld(q.foot.clone()).addScaledVector(up,.046);poseTransfer(x,foot,up,fw);sampleSupport(x,foot,up,fw,false);}pairGap(...rows);});}
  for(let i=0;i<=boardN;i++){tick(()=>{cell.group.updateWorldMatrix(true,true);for(let x of rows){let q=cell.sample(x.lane,cell.total,x.dir),p=cell.group.localToWorld(q.foot.clone()),fw=dirWorld(q.forward),up=dirWorld(q.up),d=.51*i/boardN,h=.046*Math.min(1,(.51-d)/.28),foot=p.clone().addScaledVector(fw,d).addScaledVector(up,h);poseTransfer(x,foot,up,fw);sampleSupport(x,foot,up,fw,true);}pairGap(...rows);});}
  for(let x of rows){let a=same(x.id),q=cell.sample(x.lane,cell.total,x.dir),fw=dirWorld(q.forward),w=toWorld(a.foot),support=nav.support(w,x.to,'ship'),blocked=nav.obstructed(w,x.to,a.radius,a.height);if(!support||blocked||x.miss||x.gateHits)throw Error('transfer exit/support/gate failed '+JSON.stringify({id:x.id,support:!!support,blocked,miss:x.miss,gate:x.gateHits}));
   a.layer=x.to;let sf=nav.frames.get('ship'),p=typeof sf.pose==='function'?sf.pose():sf.pose;a.yaw=Math.atan2(fw.x,fw.z)-(p.yaw||0);updateNative(a,true);gates.get(x.lane,x.to).set(0);
   if(cell.treads[x.lane].uuid!==x.boardUUID)throw Error('board replaced');
  }
  return {begin,end:clockNow(),gameElapsed:game.elapsed,approachFrames:approach.frames,boardFrames:2*(boardN+1)+n+1,actors:rows.map(x=>({id:x.id,from:x.from,to:x.to,boardUUID:x.boardUUID,rigUUID:uuids.get(x.id),maxStep:x.maxStep,supportMiss:x.miss,gateHits:x.gateHits,foot:{...same(x.id).foot}}))};
 }
 function cabinGoal(id,layer){let who=id.split(':')[1],i=['aye','zhou','cheng','ji','chen','lin'].indexOf(who),p=shipObj.anchors[layer==='upper'?'candidateUpper':'candidateLower'][i];return{x:p[0],y:p[1],z:p[2]};}
 return{followMany,transferPair,cabinGoal,tick,stats,same};
};
