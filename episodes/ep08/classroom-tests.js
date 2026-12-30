// Destructive test harness for a disposable test_browser.py page only. Never loaded by the episode.
function testClassBranches08(){
 if(!disposed||preview!==null)throw Error('Expected a frozen standalone test page');
 // Controller-only dress rehearsal. Reuse original colliders from studio08 and a live classroom() for changing cast.
 const assert=(ok,q)=>{if(!ok)throw new Error(q+JSON.stringify({act:story.act,who:story.who,choices:story.choices,marks:story.marks,feet,focusPoint,declineAt,layout:layout?.start}))};
 let declineAt=-1,checks={walks:0,passes:0,visits:0,states:0,choices:0,signs:0,crossings:0,byRole:Array(6).fill(0)};
 const makeStory=mask=>({...opening08(),act:'assemble',who:0,phase:6,dayDone:[0,1,2,3,4,5],nightDone:[0,1,2,3,4,5],choices:names08.map((_,i)=>mask>>i&1?'leave':'stay'),returned:names08.flatMap((_,i)=>mask>>i&1?[i]:[])});
 const studio=studio08;let staticList;
 studio08=(...a)=>{if(!staticList){const start=obstacles.length;studio(...a);staticList=structuredClone(obstacles.slice(start))}else obstacles.push(...staticList)};
 story=makeStory(63);buildWorld();
 const sceneControls=JSON.stringify(obstacles);
 const stub=()=>({rotation:{},position:{},scale:{},material:{},userData:{}});
 clearWorld();
 clearWorld=()=>{focusPoint=null;obstacles=[];elapsed=0;moves=[]};
 mesh=oval=box=group=cyl=light=shade=panel=actor=prop=closedRoster08=path08=rod=stub;
 batch=motion=refresh=()=>{};
 room=opts=>layout=opts;
 buildWorld();assert(JSON.stringify(obstacles)===sceneControls,'collider mismatch');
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
