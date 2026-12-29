/* Pure controller contract only, with injected deterministic probes; real browser
 * test separately verifies skeletal hands, rays, actual shoe and rendered mesh. */
const assert=require('node:assert/strict'),D=require('../src/story.js'),S=require('../src/space.js'),{FirstLive}=require('../src/first-live.js');
let m,invalidContact=false;
m=new FirstLive({contact:()=>invalidContact?.003:0,visible:()=>true,hand:id=>m.hands[id]?.target,reflection:()=>({cosine:1}),pawContact:()=>true});
const routeOps=new Set(['sofa','green','chip','slot','desk','lever','safeToe','dangerToe','axle','deskTail','deskDrive','deskBuckle','secondChip','secondSlot','reflector']);
const log=[],a=(id,op,expect=true,options={})=>{let r=routeOps.has(op)?m.moveTo(id,op):m.request(id,op,options);if(r.ok&&r.pending)r=m.afterRender();else m.afterRender();assert.equal(r.ok,expect,id+' '+op+': '+m.message);log.push([id,op,expect,m.second.stage,m.game.getState().chipsIn]);return r;};
const tick=n=>{for(let i=0;i<Math.round(n/.075);i++){m.tick(.075);m.afterRender()}return m.snapshot();};
const continueFirst=process.env.CONTINUE_FIRST==='1';
if(continueFirst){
 m.reset('local');
 a('aye','lift');a('cheng','flip');tick(3);a('cheng','sight');a('cheng','skillStop');
 for(let id of ['chen','zhou','ji'])a(id,'hold');
 a('cheng','reflector');tick(5);a('cheng','light');tick(3);
 a('aye','probeIn');tick(3);a('aye','probeBack');tick(3);a('aye','loadIn');tick(4);a('aye','loadBack');tick(3);
 for(let id of ['chen','zhou','ji'])a(id,'release');a('aye','gripAxle');tick(1);a('aye','green');tick(48);a('aye','release');a('aye','chip');tick(3);a('aye','takeChip');a('aye','green');tick(4);
 a('zhou','green');tick(48);a('aye','passChip',true,{to:'zhou'});tick(.5);a('zhou','slot');tick(3);a('zhou','deposit');tick(.8);assert.deepEqual(m.game.getState().chips,[true,false,false]);
 a('aye','axle');tick(3);a('aye','gripAxle');tick(1);a('aye','desk');tick(150);a('aye','release');
 for(let id of ['zhou','cheng','ji','chen','lin']){a(id,'desk');tick(150);}
}else m.reset('desk');
const baseline=continueFirst?1:0;
assert.equal(m.game.getState().chipsIn,baseline);
a('aye','depositSecond',false);a('chen','deskFlip',false);a('ji','deskTighten',false);
a('zhou','deskTail');tick(6);invalidContact=true;a('zhou','deskHold',false);assert.equal(m.second.active,false);invalidContact=false;a('zhou','deskHold');
a('ji','deskTail');tick(6);a('ji','deskTighten');tick(1.2);a('zhou','release');
let p=m.spool.p.slice();tick(2);assert.deepEqual(m.spool.p,p);
a('zhou','deskHold');tick(14);assert.equal(m.second.stage,'risk');assert(S.beltClearance(m.spool.p)>.023);
a('aye','deskPush',false);a('zhou','release');a('ji','release');a('aye','deskDrive');tick(12);a('aye','deskPush');tick(2.5);assert.equal(m.second.stage,'safe');
const safe=m.spool.p.slice();a('aye','safeToe');tick(2);a('aye','dangerToe');tick(1.5);assert.equal(m.game.getState().outCount,1);assert.deepEqual(m.spool.p,safe);a('aye','deskPush',false);a('zhou','pressRescue',false);
a('ji','deskDrive');tick(12);a('ji','deskUnwind');let spin=m.spool.spin;tick(1.2);a('ji','release');let turns=m.second.turns;assert(turns>0&&turns<2);tick(2);assert.equal(m.second.turns,turns);a('ji','deskUnwind');tick(4);assert.equal(m.second.turns,2);assert.equal(m.second.stage,'marked');
assert.equal(m.game.getState().chipsIn,baseline);a('chen','deskFlip',false);
a('zhou','lever');tick(6);a('zhou','pressRescue');tick(2);a('zhou','release');assert.equal(m.game.rescue.progress,0);a('zhou','desk');tick(5);a('chen','lever');tick(6);a('chen','pressRescue');tick(47);assert.equal(m.game.getState().outCount,0);a('chen','desk');tick(6);a('aye','exitPod');tick(3);
a('chen','deskBuckle');tick(12);a('chen','deskFlip');tick(2);assert.equal(m.second.stage,'flipped');
a('aye','deskHaul',false);a('ji','deskTail');tick(12);a('ji','deskGuide');a('aye','deskDrive');tick(12);a('aye','deskHaul');tick(7);a('ji','release');p=m.second.p.slice();tick(2);assert.deepEqual(m.second.p,p);
a('ji','deskGuide');a('aye','deskHaul');tick(36);assert.equal(m.second.state,'onAxle');assert.equal(m.game.getState().chipsIn,baseline);
a('aye','gripAxle',false);a('ji','release');a('chen','desk');tick(12);a('aye','gripAxle');tick(2);a('aye','green');tick(160);
a('aye','release');a('aye','secondChip');tick(2);a('aye','takeSecond');assert.equal(m.second.owner,'aye');a('aye','gripAxle',false);invalidContact=true;a('aye','depositSecond',false);invalidContact=false;
a('aye','secondSlot');tick(4);a('aye','depositSecond');assert.equal(m.game.getState().chipsIn,baseline);tick(.8);assert.deepEqual(m.game.getState().chips,[continueFirst,true,false]);assert.equal(m.second.state,'slotted');a('aye','depositSecond',false);
console.log('PASS',log.length,'actions, interruption/identity/risk/actual-slot contract. Probes mocked; no browser/render claim.');
