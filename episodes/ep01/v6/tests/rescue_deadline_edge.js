/* State-only exact time boundary: deliberately no geometry claim. */
const assert=require('node:assert/strict'),Game=require('../src/state.js');
function run(at,dt){
 const g=new Game();g.startPrep();g.tick(11);g.tick(at);g.crossLine('aye');g.pressRescue('chen');g.tick(44.95);g.tick(dt);return g.getState()
}
let a=run(1755,.05);assert.equal(a.rescue.completed,1);assert(Math.abs(a.rescue.lastCompletedAt-1800)<1e-7);assert.equal(a.out.aye,false);
let b=run(1755,.075);assert.equal(b.phase,'failed');assert.equal(b.rescue.completed,1);assert(Math.abs(b.rescue.lastCompletedAt-1800)<1e-7);
let c=run(1755.001,.075);assert.equal(c.phase,'failed');assert.equal(c.rescue.completed,0);assert.equal(c.out.aye,true);
console.log('PASS exact 45s rescue at deadline, oversized frame, late rescue rejected; independent rule fixture.');
