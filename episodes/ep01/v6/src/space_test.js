const assert=require('node:assert/strict'),S=require('./space.js'),L=require('./layout.js'),Game=require('./state.js');
const A=S.audit();
for(const [id,v] of Object.entries(A.routes))assert.equal(v.pass,true,id);
assert.equal(A.patrol.pass,true);
assert(S.legal(S.P.safeToe));assert(S.inDanger(S.P.dangerToe));assert(S.legal(S.P.rescue));
for(const id of ['w_green','w_palm','w_sofa','w_table','w_chip2','w_cat','rescue'])assert(S.legal(S.P[id]),id);
for(let t=0;t<300;t+=.01){const a=S.robotPosition(t),b=S.robotPosition(t+.01);assert(Math.hypot(b[0]-a[0],b[1]-a[1])<.003001);}
for(const key of ['first','second','third']){assert.deepEqual(S.routePosition(key,0),S.P.w_green);let end=S.routePosition(key,1);assert(Math.hypot(end[0]-S.P.w_green[0],end[1]-S.P.w_green[1])<1e-8);}
function start(){const g=new Game();g.startPrep();assert(!g.deliverChip(1,'aye').ok);g.tick(10);assert.equal(g.phase,'running');return g}
let g=start();g.tick(480);assert(g.deliverChip(1,'aye').ok);assert(!g.deliverChip(1,'aye').ok);g.tick(210);assert(g.crossLine('aye').ok);assert(!g.deliverChip(2,'aye').ok);g.tick(20);assert(g.pressRescue('zhou').ok);g.tick(2);assert(g.releaseRescue().ok);assert.equal(g.getState().rescue.progress,0);g.tick(8);assert.equal(g.elapsed,720);assert(g.pressRescue('chen').ok);g.tick(44.999);assert(g.out.aye);g.tick(.001);assert(!g.out.aye);assert(Math.abs(g.elapsed-765)<1e-7);
g.tick(55);assert(g.deliverChip(2,'cheng').ok);g.tick(900);assert(g.deliverChip(3,'cheng').ok);assert(!g.pressPalm('chen').ok);g.tick(10);assert(g.takeKey('zhou').ok);g.tick(2);assert(!g.insertKey('lin').ok);assert(g.transferKey('zhou','lin').ok);assert(g.insertKey('lin').ok);
for(const [id,t] of [['zhou',1780],['lin',1784],['cheng',1788],['ji',1792],['aye',1795],['chen',1800]]){g.tick(t-g.elapsed);assert(g.pressPalm(id).ok)}
assert.equal(g.phase,'success');assert.equal(g.successAt,1800);
let late=start();late.tick(1801);assert.equal(late.phase,'failed');
let all=start();for(let id of Game.IDS)all.crossLine(id);assert.equal(all.phase,'failed');
let switched=start();switched.crossLine('aye');switched.pressRescue('chen');switched.tick(40);switched.pressRescue('lin');assert.equal(switched.getState().rescue.progress,0);
console.log(JSON.stringify({layout:A,script:{rescueStart:720,rescueEnd:765,lastPalm:1800,lateFails:true,allOutFails:true,interruptedRescueResets:true}},null,2))
