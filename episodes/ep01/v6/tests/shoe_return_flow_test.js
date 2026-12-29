/* Synthetic rule proof. Real geometry evidence for the fit is separate.
 * Worn remains false when any real mesh/hand/placement check is missing. */
const assert=require('assert'),{ReturnFlow,phases}=require('../src/shoe-return-flow.js'),flow=new ReturnFlow();let frame=1;
const proof={grounded:true,handContact:true,hand:'L',handGap:.0009,eye:[.8,.008,1.4],orientation:[0,0,0,1],floorGap:.00012,footCrossings:0,bodyCrossings:0,supportStable:true,aligned:true,matrixError:0,shoeIdentity:true,ownSoleGrounded:true,reached:true};
assert(!flow.start({world:proof.eye,orientation:proof.orientation,proof:{...proof,handGap:.003},frame}));assert(flow.start({world:proof.eye,orientation:proof.orientation,proof,frame}));
assert(!flow.advance(++frame,{...proof,footCrossings:1},.075));assert.equal(flow.state.u,0);assert(!flow.advance(frame,proof,.075));assert(!flow.state.worn);
for(let i=0;i<10;i++)flow.advance(++frame,{...proof,reached:false},.075);assert.equal(flow.state.phase,'lift');assert(!flow.state.worn);
flow.advance(++frame,proof,.075);assert.equal(flow.state.phase,'posture');assert(!flow.advance(++frame,{...proof,handContact:false},.075));assert.equal(flow.state.phase,'interrupted');assert(flow.release({to:[.8,.006,1.4],orientation:proof.orientation}));while(flow.state.phase==='fall')flow.fall(.005);assert.equal(flow.state.phase,'landing');assert(!flow.land(++frame,{...proof,grounded:false}));assert(flow.land(++frame,{...proof,eye:[.8,.006,1.4]}));assert(!flow.state.worn);
assert(flow.start({world:flow.state.world,orientation:proof.orientation,proof,frame:++frame}));
for(let p of phases){assert.equal(flow.state.phase,p);if(p==='seat'){for(let i=0;i<20;i++)assert(!flow.advance(++frame,{...proof,aligned:false},.075));assert(!flow.state.worn);}if(p==='lower'){for(let i=0;i<20;i++)assert(!flow.advance(++frame,{...proof,ownSoleGrounded:false},.075));assert(!flow.state.worn);}for(let i=0;i<80&&flow.state.phase===p;i++)flow.advance(++frame,proof,.075);}
assert(flow.state.worn&&flow.state.phase==='worn');console.log('PASS synthetic strict physical return phase/interrupt/gravity/current proof gate; no timer-only wear');
