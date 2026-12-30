'use strict';
// Browser-only regressions. Run with the animation loop suspended, as in test_browser.py.
function testNavigation08(){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg+' '+JSON.stringify({act:story.act,who:story.who,phase:story.phase,feet,goal:goalFoot()}))};
 const rates=[20,30,60],stats={rates,starts:0,walks:0,thresholds:[]};
 const load=(act,who=0,phase=0,extra={})=>{
  preview=null;crossing=null;blocking=false;
  story={...opening08(),act,who,phase,...extra};buildWorld();
  elapsed=3;moves.forEach(f=>f(elapsed,.016));
 };
 // Off-axis routes which used to pass approximate line-of-sight checks and
 // then jam on a rounded obstacle corner at one or more update rates.
 function walkFrom(x,z){
  assert(stands(x,z),'regression start is no longer legal: '+x+','+z);
  stats.starts++;
  for(const hz of rates){
   feet={x,z};viewpoint();navigate();
   let steps=0;
   while(path08Now&&steps++<90*hz){
    frameWalk(1/hz);
    assert(stands(feet.x,feet.z),'controller left walkable space');
   }
   assert(!path08Now&&!standby&&nearby()&&facing(),'navigation failed at '+hz+' Hz from '+x+','+z);
   stats.walks++
  }
 }
 // Try both a long move and repeated manual moves with no confirmation.
 // Only issuing the action at the approach marker may begin the crossing.
 function threshold(end){
  const start=goalFoot(),act=story.act,who=story.who;
  assert(end&&start&&stands(start.x,start.z),'invalid threshold setup');
  feet={...start};
  assert(!stands(end.x,end.z)&&!route(start,end)&&!segment(start,end),'unconfirmed walk through threshold');
  assert(segment(start,end,true),'confirmed route blocked');
  const dx=end.x-start.x,dz=end.z-start.z;
  assert(!sweep(dx,dz,false)&&!distance(feet,start),'large step crossed threshold');
  for(let k=0;k<100;k++)sweep(dx/100,dz/100);
  assert(distance(feet,end)>.1&&stands(feet.x,feet.z),'manual traversal bypassed confirmation');
  feet={...start};faceTarget();
  assert(issue('use')&&crossing&&story.act===act,'crossing failed to arm');
  let steps=0;
  while(crossing&&steps++<360){
   frameWalk(1/60);
   if(crossing)assert(stands(feet.x,feet.z)&&story.act===act&&story.who===who,'invalid mid-crossing state')
  }
  assert(!crossing&&(story.act!==act||story.who!==who),'crossing did not finish');
  if(act==='campus')assert(story.act==='end'&&stands(feet.x,feet.z)&&distance(feet,end)<.001,'illegal campus finish');
  stats.thresholds.push(act)
 }
 load('arrival');
 load('key');
 // Thin tibia, shoulder and head obstructions must stop a long sweep in
 // both directions. The 11 mm sill and the 2.10 m lintel are clear.
 const low={x:-.48,z:-5.35},high={x:.48,z:-5.35};
 assert(segment(low,high),'interior sweep baseline');
 for(const [bottom,top,blocked] of [[0,.011,false],[.02,.023,true],[1.25,1.41,true],[1.89,2.3,true],[2.1,3,false]]){
  block(0,-5.35,.004,1,bottom,top);
  assert(segment(low,high)!==blocked&&segment(high,low)!==blocked&&stands(0,-5.35)!==blocked,'swept cylinder band '+bottom);
  obstacles.pop()
 }
 const benchA={x:-2.609398072492332,z:-1.5644195186672736},benchB={x:-.5293980724923317,z:-.13441951866727342};
 assert(!segment(benchA,benchB)&&!segment(benchB,benchA),'bench corner missed');
 walkFrom(-5.859398072492332,-1.5644195186672736);
 load('gate',5);
 walkFrom(10.25587411429733,7.542238265178167);
 walkFrom(3.2727484025061138,4.7546572146518145);
 threshold({x:gates08[5],z:27.48});
 load('life',0,5);walkFrom(-2.1018175459466875,1.329470287519507);
 load('life',1,5);walkFrom(2.572369115995243,-7.088426132220775);
 load('life',2,0);walkFrom(-.8747119944542643,-2.962972565505188);
 for(const phase of [1,4]){
  load('life',2,phase);walkFrom(1.9848741444759064,.060279698192607256)
 }
 for(const phase of [0,1,4,5]){
  load('life',4,phase);
  if(phase<2)walkFrom(2.0006777746137234,.14745124641340235);
  walkFrom(1.25372256366536,-1.9981236920459196)
 }
 const all={choices:Array(6).fill('leave'),doors:Array(6).fill(true)};
 load('pass',0,6,all);
 threshold(layout.returnExit);
 const returned={...all,passed:[0,1,2,3,4,5],exited:6,invited:true,marks:Array(6).fill(true)};
 load('withdraw',6,6,{...returned,seventh:true});
 threshold({x:0,z:5.06});
 load('campus',0,6,returned);
 threshold(layout.campusExit);
 load('arrival');
 return stats
}
