/* Injected phase fixture solely measures audit scheduling; no game score,
 * movement, or physical-contact claim. Public exact reader remains available. */
const assert=require('node:assert/strict'),D=require('../src/story.js'),{FirstLive}=require('../src/first-live.js'),Baseline=process.env.FIRST_REFERENCE?require(process.env.FIRST_REFERENCE).FirstLive:null;
function scenario(Controller){let calls=0;const proof={contact:true,clear:false,discGap:.00012,clearance:.00012};let c=new Controller({thirdPaw:()=>{calls++;return{...proof};},contact:()=>0,visible:()=>true});c.reset('third');let t=sec=>{for(let i=0;i<Math.round(sec/.075);i++){c.tick(.075);c.afterRender();}};t(2);let before=calls;assert(before>0,'linked hidden disc remains observed');
 // Actual bound stage fixture: even loaded cargo still has a support holder.
 c.third.state='onAxle';c.third.stage='loaded';c.spool.cargo=3;c.spool.binding='cat';c.third.held.chen='thirdHold';c.hands.chen={action:'thirdHold',target:[1.045,.01,1.625]};t(2);let bound=calls-before;assert(bound>0,'attached cargo with supporting contact must still be observed');
 c.release('chen');assert.equal(c.spool.binding,null);let detachedAt=calls;t(100);let detached=calls-detachedAt;
 let phase=c.third.pawAuditScope||null,current=c.third.pawAuditCurrent??null;const direct=c.probes.thirdPaw(c.thirdMechanism.pos(),c.third.paw);assert(direct.contact,'explicit current public physical query still calls the probe');let manual=calls-detachedAt-detached;assert.equal(manual,1);
 // A detached disc actually returning near the front paw remains relevant.
 c.spool.p=[1.20,1.68];let backAt=calls;t(2);let returnNear=calls-backAt;assert(returnNear>0,'nearby detached physical prop must regain observation');
 return {before,bound,detached,manual,returnNear,phase,current};}
const optimized=scenario(FirstLive);assert.equal(optimized.detached,0);assert.equal(optimized.current,false);assert.match(optimized.phase,/not a current/);const baseline=Baseline?scenario(Baseline):null;if(baseline)assert(baseline.detached>0);console.log(JSON.stringify({optimized,baseline,scope:'100 simulated seconds, actual controller decisions, physical probe mocked for call counts only'},null,2));console.log('PASS no suppression while linked/held/nearby; detached far only periodic paused; explicit probe alive.');
