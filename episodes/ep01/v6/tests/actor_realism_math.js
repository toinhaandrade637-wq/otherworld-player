/* Scope: metrical gait/trajectory and director metadata; rendered bones and
 * cloth are verified separately by actor_realism_browser.py. */
const assert=require('node:assert/strict'),R=require('../src/actor-realism.js'),D=require('../src/story.js'),S=require('../src/space.js');
let phaseSlip=0,n=0;
for(const half of [.0068,.008,.0117])for(const reverse of [false,true])for(let step=0;step<5;step++){
 let base=step*half+half*.02,old=null;
 for(let j=0;j<97;j++){
  const d=step*half+half*(.02+j*.01),g=R.phaseFor(d,half,reverse),sign=g.stance==='L'?1:-1;
  const worldAlong=d+sign*Math.sin(g.phase)*half*.5*(reverse?-1:1);
  if(old!==null)phaseSlip=Math.max(phaseSlip,Math.abs(worldAlong-old));old=worldAlong;n++;
 }
}
assert(phaseSlip<1e-10,phaseSlip);
let reconstruct=0, samples=0;
for(let t=-10.9;t<1800;t+=.233){for(let id of D.ids){const a=D.at(id,t);if(!a.moving)continue;const b=D.atTravel(id,a.travel);reconstruct=Math.max(reconstruct,Math.hypot(a.p[0]-b.p[0],a.p[1]-b.p[1]));samples++;}}
assert(reconstruct<1e-7,reconstruct);
const fixed={aye:[-3.824,.321],cheng:[-3.849,.35],chen:[-3.847,.389]};
for(const [id,p] of Object.entries(fixed))assert.deepEqual(D.at(id,71).p,p);
const ring=[];
for(let i=0;i<=128;i++){const t=1146+i*.125,r=D.ringAt(t),h=r.p[1]-D.floorHeight(D.anchors.catHook);if(t>=1153&&t<1156)assert(h>=.020999);if(t>=1158){assert(r.engaged);assert(Math.abs(h-.01)<1e-9);assert(Math.abs(r.p[0]-1.50)<1e-9);}if(t>=1160)assert.equal(r.holder,null);ring.push({t,...r})}
let hookClearance=Infinity,pawGap=Infinity;for(let t=1128;t<1186;t+=.025){const a=D.at('ji',t).p,c=D.catAt(t).p;hookClearance=Math.min(hookClearance,S.obstacleClearance(a),S.beltClearance(a));pawGap=Math.min(pawGap,Math.hypot(a[0]-c[0],a[1]-c[1]));}
assert(hookClearance>=.012);assert(pawGap>=.07);
let bridge=D.sample(719.88).players.chen;assert(!bridge.target&&bridge.bridge?.target,'bridge is visual only before rule contact');assert(D.sample(720).players.chen.target,'authored contact remains exact');
let prep=D.sample(1149).players.ji,skill=D.sample(1152).players.ji,stop=D.sample(1160).players.ji;assert(prep.target&&prep.charges===2);assert(!skill.skill&&skill.charges===2&&skill.target);assert(!stop.skill&&stop.charges===2&&!stop.target);
const out={scope:'deterministic metrical gait, planted-stance math, story ring/route/bridge; no rendered mesh claim',phaseSamples:n,maxIdealPhaseSlipM:phaseSlip,travelLookupSamples:samples,maxTravelLookupErrorM:reconstruct,thirdHookClearanceM:hookClearance,thirdCatPawCentreGapM:pawGap,ring};
console.log(JSON.stringify(out,null,2));
