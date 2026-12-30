// Destructive test harness for a disposable test_browser.py page only. Never loaded by the episode.
function testClassBranches08(){
 if(!disposed||preview!==null)throw Error('Expected a frozen standalone test page');
 // Controller-only dress rehearsal. Reuse original colliders from studio08 and a live classroom() for changing cast.
 const assert=(ok,q)=>{if(!ok)throw new Error(q+JSON.stringify({act:story.act,who:story.who,choices:story.choices,marks:story.marks,feet,focusPoint,declineAt,layout:layout?.start}))};
 let declineAt=-1,checks={walks:0,passes:0,visits:0,states:0,choices:0,signs:0,crossings:0,byRole:Array(6).fill(0)};
 const makeStory=mask=>({...opening08(),act:'assemble',who:0,phase:6,dayDone:[0,1,2,3,4,5],nightDone:[0,1,2,3,4,5],choices:names08.map((_,i)=>mask>>i&1?'leave':'stay'),returned:names08.flatMap((_,i)=>mask>>i&1?[i]:[])});
 const studio=studio08;let staticList;
 studio08=(...a)=>{if(!staticList){const start=obstacles.length;studio(...a);staticList=structuredClone(obstacles.slice(start))}else obstacles.push(...staticList)};
 story=makeStory(63);classCast=true;buildWorld();
 const sceneControls=JSON.stringify(obstacles);
 checks.sweep=testDoorSweep08(makeStory,assert);
 const stub=()=>({rotation:{},position:{},scale:{},material:{},userData:{}});
 clearWorld();
 clearWorld=()=>{focusPoint=null;obstacles=[];elapsed=0;moves=[]};
 mesh=oval=box=group=surface08=cyl=light=shade=panel=actor=prop=closedRoster08=path08=rod=stub;
 batch=motion=refresh=()=>{};
 room=opts=>layout=opts;
 story=makeStory(63);buildWorld();assert(JSON.stringify(obstacles)===sceneControls,'collider mismatch');
 const run=()=>{
   const act=story.act,i=story.who;
   if(act==="unseal")assert(distance(feet,{x:gatherX08[0],z:6.52})<.001,"wrong initial side for Lin");
   checks.states++;
   elapsed=2.12;
   const cmd=({assemble:'next',choice:'stay',invite:i===declineAt?'decline':'sign',lookback:'next',teacher:'wait'})[act]||'use';
   if(act==='choice')checks.choices++;
   if(act==='invite')checks.signs++;
   if(liveActs.includes(act)){
    if(act==='pass'){
     assert(Math.abs(feet.x-doorX[i])<.65&&feet.z>returnZ08-1.2,'wrong door position');
     checks.passes++;checks.byRole[i]++;
    }
    assert(stands(feet.x,feet.z),'illegal start');
    navigate();let n=0;
    while(path08Now&&n++<1200)frameWalk(.05);
    assert(n<1200&&nearby()&&facing()&&stands(feet.x,feet.z),'unreachable');
    checks.walks++
   }
   assert(issue(cmd),'cannot operate');
   if(crossing){
    assert(distance(crossing.end,returnExit08(i))<.001,'incorrect departure path');
    checks.crossings++;let n=0;
    while(crossing&&n++<90)frameWalk(.05);
    assert(n<90&&story.passed.includes(i),'crossing failure')
   }
 };
 story={...makeStory(0),act:'choice',choices:Array(6).fill(null)};buildWorld();
 for(let n=0;n<6;n++)run();
 for(let mask=0;mask<64;mask++){
  for(declineAt=-1;declineAt<6;declineAt++){
   marks08={class:[],station:[]};story=makeStory(mask);buildWorld();
   let n=0;
   while(story.act!=='closing'&&n++<46)run();
   assert(n<46&&story.exited===story.returned.length&&story.invited===(declineAt===-1),'incomplete');
   checks.visits++
  }
 }
 assert(checks.visits===448&&checks.crossings===1344&&checks.byRole.every(n=>n===224),'incomplete coverage');
 return checks
}

// Exercise real, unscaled leaf meshes before the controller-only branch sweep.
// A separating axis check avoids a false collision from the diagonal leaf's AABB.
function testDoorSweep08(makeStory,assert){
 const report={samples:0,minGapMM:Infinity,exitClearanceMM:Infinity,turns:0,propWidths:[]};
 const advance=t=>{elapsed=t;moves.forEach(f=>f(t,.02));world.updateMatrixWorld(true)};
 const inspectBook=closed=>{
  const b=layout.roster;
  assert(b?.userData.closed===closed&&b.userData.pen?.name==='红笔','register or pen missing');
  const bounds=new THREE.Box3().setFromObject(b,true);
  assert(Math.abs(bounds.min.y-.992)<.001&&b.position.z-.16>=-3.015,'unsupported register');
 };
 inspectBook(true);
 story={...makeStory(63),act:'lookback',doors:Array(6).fill(true),fresh:5,
  bookOpen:true,offered:true,covered:true,invited:true,marks:Array(6).fill(true)};
 buildWorld();advance(0);inspectBook(false);
 assert(layout.players.length===6&&layout.doorPivots.length===6,'missing actor or door');
 // Compute each item's footprint in the carrier's own coordinate system.
 for(const {j,object} of layout.players){
  const item=object.userData.keepsake,box=new THREE.Box3(),inv=object.matrixWorld.clone().invert();
  assert(item&&object.userData.holds.length,'lost item '+j);
  item.traverse(o=>{
   if(!o.isMesh||o.material===materials.get('shadow'))return;
   const m=inv.clone().multiply(o.matrixWorld),pos=o.geometry.attributes.position;
   for(let k=0;k<pos.count;k++)box.expandByPoint(v3().fromBufferAttribute(pos,k).applyMatrix4(m))
  });
  const exit=returnExit08(j),dx=exit.x-doorX[j],margin=returnActionRadius08;
  report.propWidths[j]=+(box.max.x-box.min.x).toFixed(4);
  assert(box.min.x+dx-margin>-.60&&box.max.x+dx+margin<.53,'item scrapes jamb '+j);
  assert(box.max.y<2.1&&box.min.y>-.001,'item floor or head collision '+j);
  const final=box.translate(v3(exit.x,0,exit.z));
  // Test against that specific doorway's scenery, including the bunk ladder.
  for(const o of layout.doorPivots[j].parent.children){
   if(!o.isMesh||o.position.z>-.5)continue;
   const fixed=new THREE.Box3().setFromObject(o,true);
   if(fixed.max.y>.05)assert(!fixed.intersectsBox(final),'item hits destination '+j)
  }
 }
 const extent=(o,inverse)=>{
  const b=o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox);
  const box=b.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld));
  return {c:box.getCenter(v3()),r:box.getSize(v3()).multiplyScalar(.5)}
 };
 for(const [j,pivot] of layout.doorPivots.entries()){
  const bay=pivot.parent,inv=bay.matrixWorld.clone().invert(),invP=pivot.matrixWorld.clone().invert();
  const frame=bay.children.filter(o=>o.isMesh).map(o=>extent(o,inv))
   .filter(({c,r})=>Math.abs(c.x)-r.x>.598&&Math.abs(c.x)-r.x<.8&&Math.abs(c.z)<.3&&r.y>.9);
  const parts=[];
  pivot.traverse(o=>{
   if(!o.isMesh)return;
   const rect=extent(o,invP);
   // Ignore the knuckles sharing their spindle with the stationary side.
   if(rect.c.x+rect.r.x>.05)parts.push(rect)
  });
  assert(frame.length>=6&&parts.length>20,'incomplete sweep '+j);
  for(let degree=0;degree<=90;degree++){
   const a=degree*PI/180,c=Math.cos(a),s=Math.sin(a);
   for(const {c:p,r} of parts){
    const x=pivot.position.x+c*p.x+s*p.z,z=-s*p.x+c*p.z;
    const beyond=returnExit08(j).z-radius08-returnZ08+z-s*r.x-c*r.z;
    report.exitClearanceMM=Math.min(report.exitClearanceMM,1000*beyond);
    for(const {c:q,r:f} of frame){
     const u=x-q.x,v=z-q.z;
     const gap=Math.max(Math.abs(u)-f.x-c*r.x-s*r.z,Math.abs(v)-f.z-s*r.x-c*r.z,
      Math.abs(c*u-s*v)-r.x-c*f.x-s*f.z,Math.abs(s*u+c*v)-r.z-s*f.x-c*f.z);
     report.minGapMM=Math.min(report.minGapMM,gap*1000);
     if(gap<=0)assert(false,'leaf/jamb overlap '+[j,degree,gap,p.x,p.z,q.x,q.z]);
    }
   }
   report.samples++
  }
 }
 report.minGapMM=+report.minGapMM.toFixed(2);
 report.exitClearanceMM=+report.exitClearanceMM.toFixed(2);
 assert(report.exitClearanceMM>0,'closing leaf strikes departing actor');
 const door=layout.doorPivots[5];
 advance(.24);
 assert(door.rotation.y===0&&door.userData.lever.rotation.z>.49,'leaf moved before lever');
 advance(.67);
 assert(Math.abs(door.rotation.y-PI*.25)<.001&&Math.abs(door.userData.lever.rotation.z)<.001,'half swing');
 // Step the real input gate and camera cut without starting a second render loop.
 const saved={frame:window.requestAnimationFrame,draw,prevTime};
 try{
  disposed=false;window.requestAnimationFrame=()=>0;draw=()=>{};
  advance(1.119);prevTime=5000;
  assert(shot===-2&&Math.abs(door.rotation.y-PI*.5)<.001&&!issue('next'),'turn began before opening');
  assert(layout.players.every(({object:o})=>Math.abs(o.rotation.y-.09)<.001),'premature turn');
  tick(5002);
  assert(shot===7&&$('actions').querySelector('button')?.disabled,'missing reverse shot or UI lock');
  tick(5500);assert(!issue('next'),'turn skipped');
  tick(5502)
 }finally{
  disposed=true;window.requestAnimationFrame=saved.frame;draw=saved.draw;prevTime=saved.prevTime
 }
 for(const {object:o} of layout.players){
  const bearing=Math.atan2(1.38-o.position.x,-3.253-o.position.z);
  assert(Math.cos(o.rotation.y-bearing)>.999,'missed teacher');
  report.turns++
 }
 const next=$('actions').querySelector('button');
 assert(next&&!next.disabled,'lookback button remained locked');next.click();
 assert(story.act==='pass'&&story.who===0,'lookback UI failed');
 story={...story,act:'teacher',who:6,passed:[0,1,2,3,4,5],lastThrough:5,exited:6};
 buildWorld();advance(0);inspectBook(false);
 const last=layout.doorPivots[5],key=new THREE.Box3().setFromObject(layout.key,true);
 assert(Math.abs(last.rotation.y-PI*.5)<.001&&Math.abs(key.min.y-.992)<.001,'last door or key');
 assert(!key.intersectsBox(new THREE.Box3().setFromObject(layout.roster,true)),'key overlaps register');
 advance(.81);assert(Math.abs(last.rotation.y)<.001,'door failed to close');
 return report
}
