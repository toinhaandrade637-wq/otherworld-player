/* Pure controller only, optical/hand/foot probes injected. Browser test
 * separately verifies actual mesh rays and hand/sole positions. */
const assert=require('node:assert/strict'),D=require('../src/story.js'),Third=require('../src/third-mechanism.js'),{FirstLive}=require('../src/first-live.js');let c;
let optical=true,contact=true,loopContact=true,pawClear=true,pawPressed=true,hookCatch=true,hookLace=true;
c=new FirstLive({
 contact:()=>contact?0:.004,visible:()=>true,hand:id=>c.hands[id]?.target||[c.actors[id].p[0],D.floorHeight(c.actors[id].p)+.018,c.actors[id].p[1]],
 cupReflection:(id,e)=>optical?{eye:e,hit:[.73,.025,1.345],edge:[1.196,.009,1.676],normal:[1,0,0],cosine:.99999}:null,
 shoeEye:(id,side)=>[c.actors[id].p[0]+.003,D.floorHeight(c.actors[id].p)+.005,c.actors[id].p[1]+.002],
 shoeLight:()=>optical?{mirror:c.third.shoe.world,hit:[1.497,.015,1.64],normal:[0,1,0],cosine:1,hitNormal:[-1,0,0]}:null,
 loopSeated:(p,seat)=>loopContact&&Math.hypot(...p.map((v,i)=>v-seat[i]))<.001,
 laceCatch:()=>hookCatch,hookLace:()=>hookLace,footCatch:()=>false,
 thirdPaw:(p,paw)=>({contact:pawPressed&&paw<.001,clear:pawClear&&paw>.55,clearance:paw>.55?.020:0})
});
const log=[],a=(id,op,want=true,opts={})=>{let r=Third.moves.some(x=>x[0]===op)||['green','axle','desk'].includes(op)?c.moveTo(id,op):c.request(id,op,opts);if(r.ok&&r.pending)r=c.afterRender();else c.afterRender();assert.equal(r.ok,want,id+' '+op+' '+c.message);log.push([id,op,want,c.third.stage,c.game.getState().chipsIn]);return r;};
const t=sec=>{for(let i=0;i<Math.round(sec/.075);i++){c.tick(.075);c.afterRender()}};
const move=(id,op,sec=5)=>{a(id,op);t(sec);assert.equal(c.actors[id].path.length,0,id+' '+op+' incomplete');};
c.reset('third');assert.deepEqual(c.game.getState().chips,[false,false,false]);
a('aye','cupSight',false);a('ji','loopAbility',false);pawPressed=false;a('cheng','cupSight',false);assert.equal(c.charges.cheng,2);pawPressed=true; optical=false;a('cheng','cupSight',false);assert.equal(c.charges.cheng,2);optical=true;
a('cheng','cupSight');assert.equal(c.charges.cheng,2);a('cheng','skillStop');a('ji','loopAbility');t(.15);a('ji','skillStop');t(1);assert.equal(c.third.loop.seated,false);assert.equal(c.charges.ji,2);
a('ji','loopAbility');t(3);assert.equal(c.third.loop.seated,true);assert.equal(c.skill,null);assert.equal(c.charges.ji,2);
a('cheng','loanShoe');
move('ji','thirdShoeMeet',12);a('ji','loanPad');t(.8);
move('aye','thirdShoeMeet');a('cheng','tossShoe');t(.8);assert.equal(c.third.shoe.holder,null);assert(c.third.shoe.world);move('aye','thirdShoePick');a('aye','catchShoe');assert.equal(c.third.shoe.holder,'aye');
move('aye','thirdLight');a('aye','shineShoe');t(1);assert(c.third.paw>.025&&c.third.paw<.1);a('aye','thirdPull',false);assert.equal(c.game.getState().chipsIn,0);
move('chen','thirdHook',60);hookCatch=false;a('chen','testSnag',false);hookCatch=true;a('chen','testSnag');assert(!c.game.out.chen);a('chen','green',false);
move('aye','thirdHook',60);a('aye','laceUnlock',false);a('aye','wristPull');a('aye','freeWrist');move('aye','thirdHook',3);a('aye','laceUnlock');hookLace=false;t(.3);assert(!c.third.hook.released);hookLace=true;a('aye','laceUnlock');t(1);assert(c.third.hook.released);
move('aye','thirdPullPoint',60);move('chen','thirdPullPoint',60);a('aye','shineShoe');t(3);assert(c.third.paw>.55);a('chen','thirdHold');
pawClear=false;t(.15);a('aye','thirdPull',false);pawClear=true;t(.15);a('aye','thirdPull');t(.35);a('chen','release');let pp=c.third.p.slice(),n=c.third.pulses;t(1);assert.deepEqual(c.third.p,pp);assert.equal(c.third.pulses,n);a('chen','thirdHold');a('aye','thirdPull');t(4);assert.equal(c.third.pulses,1);
a('aye','thirdPull');t(4);assert.equal(c.third.pulses,2);a('aye','thirdPull');t(4);assert.equal(c.third.pulses,3);assert.equal(c.third.state,'onAxle');assert.equal(c.game.getState().chipsIn,0);
a('chen','release');a('aye','gripAxle',false);
// Completed hauling is restoration-only; no more reaction cycles.
const beforeFinish=JSON.stringify(c.third.shoe);
a('aye','shineShoe',false);assert.equal(JSON.stringify(c.third.shoe),beforeFinish);
move('cheng','thirdShoeMeet');a('aye','returnShoe');t(.6);assert.equal(c.third.shoe.holder,'cheng');
// The two-party return has transferred the same shoe, but Cheng has not
// yet put it on. Re-throwing at this point used to undo the restoration.
const returned=JSON.stringify(c.third.shoe);
a('cheng','tossShoe',false);assert.equal(JSON.stringify(c.third.shoe),returned);
a('cheng','wearShoe');assert(c.third.shoe.returned);
const worn=JSON.stringify(c.third.shoe);
a('cheng','loanShoe',false);assert.equal(JSON.stringify(c.third.shoe),worn);
move('ji','thirdPad');a('ji','returnPad');
move('aye','axle');a('aye','gripAxle');t(2);a('aye','green');t(140);assert(d(c.spool.p,D.anchors.green)<.22,'real transport did not return');
a('aye','release');move('aye','thirdChip');a('aye','takeThird');assert.equal(c.third.owner,'aye');move('aye','thirdSlot');a('aye','depositThird');assert.equal(c.game.getState().chipsIn,0);t(.6);assert.deepEqual(c.game.getState().chips,[false,false,true]);
a('aye','depositThird',false);
// No prop lifecycle can reopen after the recorded third-slot completion.
const settled=JSON.stringify(c.third.shoe);
a('cheng','loanShoe',false);assert.equal(JSON.stringify(c.third.shoe),settled);
assert(!c.third.shoe.detached&&!c.third.shoe.jiPad&&c.third.shoe.returned);
assert.deepEqual(c.game.getState().chips,[false,false,true]);
console.log('PASS',log.length,'third controller actions: optical/range/skills, fall/seat, shoe, snag, release, interrupted pulses, transport, real slot. Injected probes only; browser geometry separate.');
function d(a,b){return Math.hypot(...a.map((v,i)=>v-b[i]))}
