const assert=require('node:assert/strict'),{advance}=require('../src/observed-step.js');
let clock=0,walk=0,frames=0;
function tick(h){clock+=h;walk+=Math.min(h,.075);frames++}
advance(.42,true,tick,()=>Infinity,()=>true);assert(Math.abs(clock-.42)<1e-9&&Math.abs(walk-.42)<1e-9&&frames===6);
advance(3,false,tick,()=>Infinity,()=>true);assert(Math.abs(clock-3.42)<1e-9&&Math.abs(walk-.495)<1e-9&&frames===7);
let remain=.023,phase='running',observations=0;
advance(.3,true,h=>{remain-=h;observations++;if(remain<=1e-9)phase='success'},()=>remain,()=>phase==='running');
assert.equal(observations,1);assert(Math.abs(remain)<1e-9);
let prep=0;advance(.3,true,h=>prep+=h,()=>Infinity,()=>true);assert(Math.abs(prep-.3)<1e-9);
console.log('PASS slow render substeps retain physical time, unobserved gap no fake contact, exact final due and preparation.');
