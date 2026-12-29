/* Pure controller contract only, with injected deterministic probes; real browser
 * test separately verifies skeletal hands, rays, actual shoe and rendered mesh. */
const assert=require('node:assert/strict'),D=require('../src/story.js'),S=require('../src/space.js'),{FirstLive}=require('../src/first-live.js');
let m,invalidContact=false;
m=new FirstLive({contact:()=>invalidContact?.003:0,visible:()=>true,hand:id=>m.hands[id]?.target,reflection:()=>({cosine:1}),pawContact:()=>true});
const routeOps=new Set(['sofa','green','chip','slot','desk','lever','safeToe','dangerToe','axle','deskTail','deskDrive','deskBuckle','secondChip','secondSlot','reflector']);
const log=[],a=(id,op,expect=true,options={})=>{let r=routeOps.has(op)?m.moveTo(id,op):m.request(id,op,options);if(r.ok&&r.pending)r=m.afterRender();else m.afterRender();assert.equal(r.ok,expect,id+' '+op+': '+m.message);log.push([id,op,expect,m.second.stage,m.game.getState().chipsIn]);return r;};
const tick=n=>{for(let i=0;i<Math.round(n/.075);i++){m.tick(.075);m.afterRender()}return m.snapshot();};
// Wait for physical completion, not fixed idle times. A blocked route is
// a test failure unless this case explicitly exercises lawful recovery.
const until=(test,n,label)=>{for(let i=0;i<Math.ceil(n/.075)&&!test();i++)tick(.075);assert(test(),label+': '+m.message)};
const walk=(id,op,n=20)=>{a(id,op);until(()=>!m.actors[id].path.length&&!m.actors[id].moving&&(m.spool.holder!==id||m.spool.dockYaw==null),n,id+' '+op+' timeout');assert.equal(m.actors[id].routeOutcome.status,'arrived',JSON.stringify(m.actors[id].routeOutcome));};
const continueFirst=process.env.CONTINUE_FIRST==='1';
if(continueFirst){
 m.reset('local');
 a('aye','lift');a('cheng','flip');tick(3);a('cheng','sight');a('cheng','skillStop');
 for(let id of ['chen','zhou','ji'])a(id,'hold');
 walk('cheng','reflector',12);a('cheng','light');tick(3);
 a('aye','probeIn');tick(3);a('aye','probeBack');tick(3);a('aye','loadIn');tick(4);a('aye','loadBack');tick(3);
 for(let id of ['chen','zhou','ji'])a(id,'release');a('aye','gripAxle');tick(1);walk('aye','green',48.0);a('aye','release');walk('aye','chip',12);a('aye','takeChip');walk('aye','green',20);
 walk('zhou','green',48.0);a('aye','passChip',true,{to:'zhou'});tick(.5);walk('zhou','slot',12);a('zhou','deposit');tick(.8);assert.deepEqual(m.game.getState().chips,[true,false,false]);
 walk('aye','axle',12);a('aye','gripAxle');tick(1);walk('aye','desk',190);a('aye','release');walk('aye','desk',20);
 // Stagger group approach and replan blocked real routes. The older
 // sequential long waits accepted path.length==0 even when obstructed.
 const team=['zhou','cheng','lin','chen','ji'];
 for(let id of team){if(Math.hypot(...m.actors[id].p.map((v,i)=>v-(D.liveAt||D.at)(id,630).p[i]))<.006)continue;m.moveTo(id,'desk');tick(3);}
 until(()=>team.every(id=>!m.actors[id].path.length&&!m.actors[id].moving),190,'desk group initial settle');
 for(let attempt=0;attempt<3;attempt++){let missed=team.filter(id=>Math.hypot(...m.actors[id].p.map((v,i)=>v-(D.liveAt||D.at)(id,630).p[i]))>=.008);if(!missed.length)break;for(let id of missed){m.moveTo(id,'desk');until(()=>!m.actors[id].path.length&&!m.actors[id].moving,190,id+' desk retry');}}
 for(let id of team)assert(Math.hypot(...m.actors[id].p.map((v,i)=>v-(D.liveAt||D.at)(id,630).p[i]))<.008,JSON.stringify(m.actors[id].routeOutcome));

}else m.reset('desk');
const baseline=continueFirst?1:0;
assert.equal(m.game.getState().chipsIn,baseline);
a('aye','depositSecond',false);a('chen','deskFlip',false);a('ji','deskTighten',false);
walk('zhou','deskTail',12);invalidContact=true;a('zhou','deskHold',false);assert.equal(m.second.active,false);invalidContact=false;a('zhou','deskHold');
walk('ji','deskTail',12);a('ji','deskTighten');tick(1.2);a('zhou','release');
let p=m.spool.p.slice();tick(2);assert.deepEqual(m.spool.p,p);
a('zhou','deskHold');until(()=>m.second.stage==='risk',20,'axis reaches risk');assert.equal(m.second.stage,'risk');assert(S.beltClearance(m.spool.p)>.023);
a('aye','deskPush',false);a('zhou','release');a('ji','release');walk('aye','deskDrive',12.0);a('aye','deskPush');until(()=>m.second.stage==='safe',3,'axis reaches safe');assert.equal(m.second.stage,'safe');
const safe=m.spool.p.slice();a('aye','safeToe');tick(2);a('aye','dangerToe');tick(1.5);assert.equal(m.game.getState().outCount,1);assert.deepEqual(m.spool.p,safe);a('aye','deskPush',false);a('zhou','pressRescue',false);
walk('ji','deskDrive',12.0);a('ji','deskUnwind');let spin=m.spool.spin;tick(1.2);a('ji','release');let turns=m.second.turns;assert(turns>0&&turns<2);tick(2);assert.equal(m.second.turns,turns);a('ji','deskUnwind');until(()=>m.second.turns===2,4,'2 exact turns');assert.equal(m.second.turns,2);assert.equal(m.second.stage,'marked');
assert.equal(m.game.getState().chipsIn,baseline);a('chen','deskFlip',false);
walk('zhou','lever',12);a('zhou','pressRescue');tick(2);a('zhou','release');assert.equal(m.game.rescue.progress,0);walk('zhou','desk',20);walk('chen','lever',12);a('chen','pressRescue');tick(47);assert.equal(m.game.getState().outCount,0);walk('chen','desk',20);a('aye','exitPod');tick(3);
walk('chen','deskBuckle',12.0);a('chen','deskFlip');tick(2);if(m.second.stage!=='flipped'){assert(m.second.flip>0&&m.second.flip<1);let heldFlip=m.second.flip;tick(1);assert.equal(m.second.flip,heldFlip);walk('ji','deskTail',12.0);a('chen','deskFlip');tick(2);}assert.equal(m.second.stage,'flipped');walk('chen','desk',20);
a('aye','deskHaul',false);walk('ji','deskTail',12.0);a('ji','deskGuide');walk('aye','deskDrive',12.0);a('aye','deskHaul');tick(7);a('ji','release');p=m.second.p.slice();tick(2);assert.deepEqual(m.second.p,p);
a('ji','deskGuide');a('aye','deskHaul');until(()=>m.second.state==='onAxle',40,'actual carrier on axle');assert.equal(m.second.state,'onAxle');assert.equal(m.game.getState().chipsIn,baseline);
a('aye','gripAxle',false);a('ji','release');walk('chen','desk',20);a('aye','gripAxle');tick(2);walk('aye','green',160.0);
a('aye','release');walk('aye','secondChip',12);a('aye','takeSecond');assert.equal(m.second.owner,'aye');a('aye','gripAxle',false);invalidContact=true;a('aye','depositSecond',false);invalidContact=false;
walk('aye','secondSlot',12);a('aye','depositSecond');assert.equal(m.game.getState().chipsIn,baseline);tick(.8);assert.deepEqual(m.game.getState().chips,[continueFirst,true,false]);assert.equal(m.second.state,'slotted');a('aye','depositSecond',false);
console.log('PASS',log.length,'actions, interruption/identity/risk/actual-slot contract. Probes mocked; no browser/render claim.');
