// Run only via the verification harness, on the standalone staging page.
function rehearse(path='script'){
 const trace=[],fail=msg=>{throw new Error(msg+' '+JSON.stringify({story,feet,focusPoint,shot,route:path08Now}))};
 const check=(a,label)=>{if(!a)fail(label)};
 const test=(condition,label)=>{if(!condition)fail(label)};
 preview=null;story=opening08();blocking=false;classCast=path==='script'||path==='rule';buildWorld();
 for(let k=0;k<149;k++){
  elapsed=3;moves.forEach(f=>f(elapsed,.016));
  let {act,who,phase}=story,cmd=({arrival:'begin',cut:'next',record:'next',assemble:'next',lookback:'next',closing:'next',choice:path==='stay'||(path==='mixed'&&who%2)?'stay':'leave',invite:path==='mixed'&&who===4?'decline':'sign',teacher:path==='rule'?'answer':'wait',observation:'elapsed'})[act]||'use';
  if(act==='end')return trace;
  if(act==='observation'){
   check(roomID==='watch'&&story.exited===7,'observation eligibility');
   check(!issue('elapsed'),'premature observation');
   observe=179.999;check(!issue('elapsed'),'premature observation at boundary');observe=180
  }
  if(act==='choice'){
   const [x,z]=layout.desks[who];
   check(Math.abs(feet.z-z-.673)<.002&&Math.abs(Math.abs(feet.x-x)-1.046)<.002,'wrong chair-side start')
  }
  if(act==='choice')check(!layout.bays&&layout.rosterStatus==='absent'&&story.returned.length===0,'premature prop or handle');
  if(act==='cut'&&phase===4)check(shot===layout.nightShot&&!focusPoint,'missing night threshold');
  if(act==='assemble'){
   check(layout.bays&&layout.rosterStatus==='closed','register open on arrival');
   if(classCast)check(layout.players.length===6&&layout.players.every(x=>!!x.object.userData.keepsake===story.returned.includes(x.j)),'wrong keepsake')
  }
  if(act==='lookback')check(!story.passed.length&&layout.doorPivots.every((o,j)=>Math.abs(o.rotation.y-(story.choices[j]==='leave'?PI/2:0))<.0001),'door sequence');
  if(act==='teacher')check(!layout.players.length&&layout.doorPivots.every(o=>!o.rotation.y),'student stayed in empty classroom');
  const row={act,who,phase,cmd,m:0};trace.push(row);
  if(storyStep(story,cmd,(who+1)%7)!==null)fail('wrong actor');
  function trackSchool(dt){
   elapsed+=dt;moves.forEach(f=>f(elapsed,dt));row.frames=(row.frames||0)+1;
   const group=layout.graduates;
   for(let i=0;i<6;i++){
    const p=group[i].student.position;
    if(story.act==='end')check(p.z< -14,'student stayed inside the gate');
    for(let j=0;j<i;j++)check(distance(p,group[j].student.position)>.63,'graduates intersected');
   }
   const {student,suitcase}=group[3];
   check(student.userData.grip.getWorldPosition(v3()).distanceTo(suitcase.userData.grip.getWorldPosition(v3()))<.001,'lost luggage');
   check(stands(feet.x,feet.z),'camera hit a walking student')
  }
  if(liveActs.includes(act)){
   let start={...feet};
   row.start=[+feet.x.toFixed(3),+feet.z.toFixed(3)];
   if(act==='pass')check(Math.abs(feet.x-doorX[who])<.65&&feet.z>returnZ08-1.2,'another actor inherited this door');
   if(act==='unseal')check(Math.abs(feet.x-gatherX08[0])<.01&&Math.abs(feet.z-6.52)<.01,'Lin lost his return position');
   if(act==='invite')check(!nearby(),'signing from previous actor');
   if(act==='campus')check(who===0,'wrong role on campus');
   if(!nearby())test(!issue(cmd),'remote access');
   navigate();let counter=0;
   while(path08Now&&counter++<2400){
    const prev={...feet};frameWalk(.05);if(act==='campus')trackSchool(.05);row.m+=distance(prev,feet);
    if(!stands(feet.x,feet.z))fail('out of bounds');
   }
   test(counter<2400&&nearby()&&facing(),'could not reach '+JSON.stringify(start));
   row.m=+row.m.toFixed(3);row.reach=+distance(feet,focusPoint).toFixed(3);
  }
  if(act==='campus')check(!stands(0,-14)&&layout.graduates.length===6,'premature campus exit');
  if(act==='withdraw')check(!stands(0,4.6)&&segment(feet,{x:0,z:5.06},true)&&!stands(1.6,4.6,true),'control line');
  if(!issue(cmd))fail('action refused '+cmd);
  if(act==='withdraw')check(crossing&&story.exited===6&&story.act==='withdraw','observation before crossing');
  let n=0;const endPoint=crossing?.end;
  while(crossing&&n++<190){const p={...feet},before=story;frameWalk(.04);if(act==='campus')trackSchool(.04);if(story===before)row.m+=distance(p,feet);else row.m+=distance(p,endPoint)}
  test(!crossing,'door crossing timed out');
  if(act==='campus')check(feet.z< -14&&distance(feet,endPoint)<.001&&shot===-1,'campus reset at gate');
  row.m=+row.m.toFixed(3)
 }
 fail('unfinished')
}

function testGates08(){
 const check=(c,label)=>{if(!c)throw Error(label)};
 preview=null;blocking=false;
 story={...opening08(),act:'key'};buildWorld();elapsed=.96;
 check(!stands(0,-3.21),'early train');elapsed=1.04;
 check(stands(0,-3.21)&&!stands(.82,-3.21),'train edge');
 const out=route(feet,goalFoot());check(out&&route(goalFoot(),feet),'return train');
 // Every role vs every entry: closed, in motion, open, and wrong owner.
 for(let owner=0;owner<6;owner++){
  story={...opening08(),act:'gate',who:owner};buildWorld();
  for(let i=0;i<6;i++){
   elapsed=.945;check(!stands(gates08[i],26.92,true),'early life');
   elapsed=1.22;check(!stands(gates08[i],26.92)&&stands(gates08[i],26.92,true)===(i===owner),'wrong life door')
  }
  story={...opening08(),act:'pass',who:owner,choices:names08.map((_,i)=>i===owner?'leave':'stay'),doors:names08.map((_,i)=>i===owner),fresh:owner};
  buildWorld();
  for(let i=0;i<6;i++){
   elapsed=1.10;check(!stands(doorX[i],returnZ08+.12,true),'early return');
   elapsed=1.2;check(!stands(doorX[i],returnZ08+.12)&&stands(doorX[i],returnZ08+.12,true)===(i===owner),'wrong return door')
  }
 }
 story.act='teacher';story.who=6;buildWorld();check(layout.shots.every(a=>a.slice(1).every(Number.isFinite)),'invalid teacher shot');
 story=opening08();buildWorld();
 for(let i=0;i<previewList.length;i++){
  previewScene(i);
  check(layout.shots.every(a=>a.slice(1).every(Number.isFinite)),'invalid camera');
  check(!issue('use')&&story.act==='arrival','preview advanced story');
 }
 resume();
 return {train:true,life:36,return:36,preview:previewList.length}
}

function testContact08(){
 let frames=0,held=0;
 for(let accept of [false,true]){
  story={...opening08(),who:6,act:'observation',takeTools:accept,seventh:true,exited:7};
  observe=0;buildWorld();
  if(layout.shots.length!==4||layout.contacts.length!==2)throw Error('missing watch props');
  for(let sample=0;sample<=180;sample++){
   observe=sample<=170?sample/10:17+(sample-170)*16.3;
   moves.forEach(f=>f(observe,.1));
   for(let [k,item] of layout.contacts.entries()){
    const {error,grip,held:joined}=item,handle=item.item.position;
    if(!Number.isFinite(error)||error>.0001)throw Error('arm length changed');
    if(joined!==(accept&&observe>=5+k*5))throw Error('incorrect pickup');
    if(!joined&&Math.abs(handle.y-1.06)>.0001)throw Error('prop floating before contact');
    if(joined){
     if(grip.getWorldPosition(v3()).distanceTo(handle)>.001)throw Error('lost grip');held++
    }
   }
   frames++
  }
  observe=130;previewScene(3);if(issue('elapsed'))throw Error('preview affected clock');
  resume();if(observe!==130||roomID!=='watch'||story.takeTools!==accept)throw Error('observation lost');
 }
 story=opening08();observe=0;buildWorld();return {frames,held}
}
