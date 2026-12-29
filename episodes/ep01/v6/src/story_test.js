const assert=require('node:assert/strict'),D=require('./story.js'),S=require('./space.js'),Game=require('./state.js');
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
let minPeople=Infinity,minStatic=Infinity,travels={},maxSpeed=0,n=0,robotGap=Infinity,spoolGap=Infinity,spoolMaxJump=0,chipMaxJump=0;
for(let id of D.ids){const a=D.tracks[id];travels[id]=a.slice(1).reduce((s,b,i)=>s+(b.cut?0:dist(a[i].p,b.p)),0);for(let i=1;i<a.length;i++)if(!a[i].cut)maxSpeed=Math.max(maxSpeed,dist(a[i].p,a[i-1].p)/(a[i].t-a[i-1].t));}
let last=null;
for(let i=0;i<=72440;i++){let t=-11+i*.025;if(t>1800+1e-8)break;const p=D.ids.map(id=>[id,D.at(id,t).p]),robot=S.robotPosition(t),sp=D.propSpool(t),props=D.propsAt(t);n++;
 for(let j=0;j<p.length;j++){
  let [id,q]=p[j],out=id==='aye'&&t>=690&&t<765,explicit=id==='aye'&&t>=688&&t<778;
  if(!out&&!explicit){let g=Math.min(S.obstacleClearance(q),S.beltClearance(q));minStatic=Math.min(minStatic,g);assert(g>=.012-1e-7,'illegal actor '+id+' at '+t+' '+q+' clearance '+g);}
  if(!out)robotGap=Math.min(robotGap,dist(q,robot)-S.robotRadius-.012);
  for(let k=0;k<j;k++){let d=dist(q,p[k][1]);minPeople=Math.min(minPeople,d);const pair=[id,p[k][0]].sort().join(',')==='aye,chen',intentional=pair&&t>=949&&t<=950.8;assert(d>=(intentional?.0154:.024)-1e-7,'actor overlap '+id+' '+p[k][0]+' '+t);}
 }
 spoolGap=Math.min(spoolGap,S.beltClearance(sp)-.023);assert(S.beltClearance(sp)>=.023-1e-6,'spool intersects hazard '+t);
 if(last){spoolMaxJump=Math.max(spoolMaxJump,dist(last.sp,sp));for(let j=0;j<3;j++)chipMaxJump=Math.max(chipMaxJump,dist(last.chips[j],props.chips[j]));}
 last={sp,chips:props.chips};
}
assert(robotGap>0);assert(spoolMaxJump<.012,'spool visual teleport '+spoolMaxJump);assert(chipMaxJump<.012,'chip jump '+chipMaxJump);
for(let t=0;t<468;t+=.13)assert(dist(S.robotPosition(t),S.robotPosition(t+12))<1e-6);
assert.deepEqual(D.ruleAt(710).rescue.holder,'zhou');assert.equal(D.ruleAt(712).rescue.progress,0);assert.equal(D.ruleAt(720).rescue.holder,'chen');assert.equal(D.ruleAt(764.999).out.aye,true);assert.equal(D.ruleAt(765).out.aye,false);
assert.equal(D.ruleAt(1754.999).chipsIn,2);assert.equal(D.ruleAt(1755).chipsIn,3);assert.equal(D.ruleAt(1760).keyTakenBy,'zhou');assert.equal(D.ruleAt(1763).keyTakenBy,'lin');assert.equal(D.ruleAt(1767).keyInserted,true);assert.equal(D.ruleAt(1798).palmCount,5);assert.equal(D.ruleAt(1800).successAt,1800);
function g(){let z=new Game();z.startPrep();z.tick(11);for(let i=1;i<=3;i++)assert(z.deliverChip(i,'aye').ok);assert(z.takeKey('zhou').ok);assert(!z.insertKey('lin').ok);assert(z.transferKey('zhou','lin').ok);assert(z.insertKey('lin').ok);return z}
let f=g();for(let id of ['aye','zhou','cheng','ji','lin'])f.pressPalm(id);let results=f.applyFrame([{op:'pressPalm',args:['chen']},{op:'crossLine',args:['chen']}]);assert.equal(results[0].op,'crossLine');assert(!results[1].ok&&f.phase!=='success');let late=g();late.tick(1801);assert(late.phase==='failed');let swapped=g();swapped.crossLine('aye');swapped.pressRescue('chen');swapped.tick(44);swapped.pressRescue('lin');swapped.tick(1);assert(swapped.out.aye&&swapped.getState().rescue.progress===1);
console.log(JSON.stringify({scope:'six actor tracks at 25ms, physical envelopes; actual triangle probe separate',samples:n,distancesM:travels,maxSpeedMps:maxSpeed,minPlayerCentreGapM:minPeople,minStaticClearanceM:minStatic,robotClearanceM:robotGap,spoolSweptBandClearanceM:spoolGap,spoolMax25msStepM:spoolMaxJump,chipMax25msStepM:chipMaxJump,rule:{rescue720to765:true,interruptionResets:true,firstHazardPriority:true,verifiedOwnerHandoff:true,lastPalm1800:true,late1801Fails:true}},null,2));
