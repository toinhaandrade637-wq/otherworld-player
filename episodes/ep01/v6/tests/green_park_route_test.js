/* Exact real QA coordinates, pure controller route acceptance (not browser). */
const assert=require('node:assert/strict'),D=require('../src/story.js'),{FirstLive}=require('../src/first-live.js');let c=new FirstLive({contact:()=>0,visible:()=>true});c.reset('full');c.tick(11);c.spool.p=[-3.754,2.81];c.spool.yaw=-3.007676741568523;c.first.state='held';c.first.owner='aye';c.first.world=[-3.74508,.0176,2.808798];
for(let id of D.ids)c.actors[id].p=(id==='aye'?[-3.7389576451724214,2.794016283408647]:(D.liveAt||D.at)(id,71).p).slice();const preferred=(D.liveAt||D.at)('aye',477).p;assert(c.shaftDistance(preferred)<.015);let r=c.moveTo('aye','green');assert(r.ok,c.message);let q=c.actors.aye.routeOutcome;assert(q.alternate&&q.preferred.every((v,i)=>v===preferred[i]));for(let i=0;i<80;i++){c.tick(.075);c.afterRender();}q=c.actors.aye.routeOutcome;assert.equal(q.status,'arrived');assert(c.shaftDistance(q.target)>.0153);for(let id of D.ids.filter(k=>k!=='aye'))assert(Math.hypot(q.target[0]-(D.liveAt||D.at)(id,477).p[0],q.target[1]-(D.liveAt||D.at)(id,477).p[1])>=.0259-1e-8);console.log({preferred,actual:q.target,shaftClearance:c.shaftDistance(q.target),status:q.status,held:c.first.owner});
// Another role with a clear nominal mark must still use that exact mark.
const z=c.moveTo('zhou','green');assert(z.ok,c.message);assert(!c.actors.zhou.routeOutcome.alternate);console.log('PASS safe fallback without changing nominal clear marks; isolated exact QA fixture.');
// A receiver can come closer without moving the parked shaft or crediting a chip.
assert(!c.moveTo('aye','meetChip').ok);
assert(!c.moveTo('lin','meetChip').ok);
for(let n=0;n<720;n++){c.tick(.075);c.afterRender()}
const shaft=c.spool.p.slice();
assert.equal(c.actors.zhou.routeOutcome.status,'arrived');
assert(c.moveTo('zhou','meetChip').ok,c.message);
for(let n=0;n<8;n++){c.tick(.075);c.afterRender()}
const foot=c.actors.zhou.p;
assert.equal(c.actors.zhou.routeOutcome.status,'arrived');
assert(Math.hypot(foot[0]+3.710,foot[1]-2.811)<1e-6);
assert.deepEqual(c.spool.p,shaft);
assert.equal(c.first.owner,'aye');
assert.equal(c.game.getState().chipsIn,0);
console.log('PASS receiving mark and unchanged custody');
