// Run only via the verification harness, on the standalone staging page.
function rehearse(path='script'){
 const trace=[],fail=msg=>{throw new Error(msg+' '+JSON.stringify({story,feet,focusPoint,shot,route:path08Now}))};
 const check=(a,label)=>{if(!a)fail(label)};
 const test=(condition,label)=>{if(!condition)fail(label)};
 preview=null;story=opening08();blocking=false;buildWorld();
 for(let k=0;k<149;k++){
  elapsed=3;moves.forEach(f=>f(elapsed,.016));
  let {act,who,phase}=story,cmd=({arrival:'begin',cut:'next',record:'next',closing:'next',choice:path==='stay'||(path==='mixed'&&who%2)?'stay':'leave',invite:path==='mixed'&&who===4?'decline':'sign',teacher:path==='rule'?'answer':'wait',observation:'elapsed'})[act]||'use';
  if(act==='end')return trace;
  if(act==='observation'){check(!issue('elapsed'),'premature observation');observe=180}
  const row={act,who,phase,cmd,m:0};trace.push(row);
  if(storyStep(story,cmd,(who+1)%7)!==null)fail('wrong actor');
  if(liveActs.includes(act)){
   let start={...feet};
   if(!nearby())test(!issue(cmd),'remote access');
   navigate();let counter=0;
   while(path08Now&&counter++<2400){
    const prev={...feet};frameWalk(.05);row.m+=distance(prev,feet);
    if(!stands(feet.x,feet.z))fail('out of bounds');
   }
   test(counter<2400&&nearby()&&facing(),'could not reach '+JSON.stringify(start));
   row.m=+row.m.toFixed(3);row.reach=+distance(feet,focusPoint).toFixed(3);
  }
  if(!issue(cmd))fail('action refused '+cmd);
  let n=0;
  while(crossing&&n++<80){const p={...feet},before=story;frameWalk(.04);if(story===before)row.m+=distance(p,feet);else row.m+=distance(p,act==='gate'?{x:gates08[who],z:27.48}:{x:doorX[who],z:-6.18})}
  test(!crossing,'door crossing timed out');row.m=+row.m.toFixed(3)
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
 story.act='gate';buildWorld();
 for(let i=0;i<6;i++){
  elapsed=.945;check(!stands(gates08[i],26.92),'early life');
  elapsed=1.22;check(stands(gates08[i],26.92)===(i===0),'wrong life door')
 }
 story={...opening08(),act:'pass',choices:['leave',...Array(5).fill('stay')],doors:[true,...Array(5).fill(false)],fresh:0};
 buildWorld();
 for(let i=0;i<6;i++){
  elapsed=1.10;check(!stands(doorX[i],-5.41),'early return');
  elapsed=1.2;check(stands(doorX[i],-5.41)===(i===0),'wrong return door')
 }
 story.act='teacher';story.who=6;buildWorld();check(layout.shots.every(a=>a.slice(1).every(Number.isFinite)),'invalid teacher shot');
 story=opening08();buildWorld();
 for(let i=0;i<previewList.length;i++){
  previewScene(i);
  check(layout.shots.every(a=>a.slice(1).every(Number.isFinite)),'invalid camera');
  check(!issue('use')&&story.act==='arrival','preview advanced story');
 }
 resume();
 return {train:true,life:6,return:6,preview:previewList.length}
}
