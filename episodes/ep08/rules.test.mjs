import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {start,step,order}=Function(readFileSync(new URL('sequence.js',import.meta.url),'utf8')+'\nreturn {start:opening08,step:storyStep,order:signatureOrder}')();
let s,steps=0,routes=0;
function act(cmd){
 assert.equal(step(s,cmd,(s.who+1)%7),null);
 const next=step(s,cmd,s.who,{seconds:180});assert(next,[s.act,s.who,cmd]);steps++;s=next;
 assert(!s.seventh||s.marks.length===6&&s.marks.every(Boolean));
 assert(!s.doors.some(Boolean)||s.choices.every(Boolean));
 assert(s.doors.every((x,i)=>!x||s.choices[i]==='leave'))
}
s=start();act('begin');act('use');act('use');
for(let i of [4,0,3,2,1,5]){
 assert.equal(s.act,'gate');act(i);act('use');act('use');act('use');act('next');
 if(i!==5)assert.equal(step(s,i,s.who),null)
}
for(let i=0;i<6;i++){
 assert.equal(s.phase,2);assert.equal(s.who,i);
 for(let c of ['stay','leave','answer','next'])assert.equal(step(s,c,i),null);
 act('use');act('use');act('next')
}
const base=s;
for(let bits=0;bits<64;bits++){
 s=base;
 for(let i=0;i<6;i++){
  const leave=Boolean(bits&1<<i);
  assert.equal(s.act,'choice');assert.equal(s.who,i);
  act(leave?'leave':'stay');
  if(i<5)assert.equal(s.act,'choice')
 }
 const leaving=s.choices.flatMap((c,i)=>c==='leave'?[i]:[]);
 for(const i of leaving){
  assert.equal(s.act,'life');assert.equal(s.who,i);assert.equal(s.phase,4);
  act('use');act('use');act('next');assert.equal(s.act,'record');
  assert.deepEqual(s.returned,leaving.slice(0,s.returned.length));act('next')
 }
 assert.deepEqual(s.returned,leaving);assert.equal(s.act,'assemble');assert(!s.bookOpen);act('next');
 assert.equal(s.act,'unseal');assert.equal(s.who,0);assert.equal(step(s,'sign',s.who),null);act('use');assert(s.bookOpen);
 let ballot=s;
 for(let no=0;no<=6;no++){
  s=ballot;
  for(let j=0;j<=Math.min(5,no);j++){
   assert.equal(s.who,order[j]);assert.equal(s.act,'invite');assert.equal(step(s,'answer',s.who),null);act(j===no?'decline':'sign');assert.equal(s.act,'yieldPen');assert.equal(s.who,order[j]);act('use')
  }
  assert.equal(s.invited,no===6);
  if(s.invited){assert.equal(s.act,'offer');assert.equal(s.who,2);act('use');assert(s.offered)}
  if(bits&1){assert.equal(s.act,'sensor');assert(!s.doors.some(Boolean));act('use')}
  for(const i of leaving){assert.equal(s.act,'open');assert.equal(s.who,i);act('use')}
  if(bits){assert.equal(s.act,'lookback');assert(!s.passed.length);assert.equal(step(s,'use',s.who),null);act('next')}
  while(s.act==='pass')act('use');
  assert.equal(s.act,'teacher');assert.equal(s.who,6);
  assert.equal(s.passed.length,s.choices.filter(x=>x==='leave').length);
  assert.equal(s.exited,s.passed.length);
  let teacher=s;
  if(no!==6)assert.equal(step(s,'answer',6),null);
  for(let decision of no===6?['wait','decline','answer']:['wait']){
   s=teacher;act(decision);
   if(s.seventh&&bits===63){
    assert.equal(s.act,'withdraw');assert.equal(step(s,'elapsed',6),null);
    const other=step(s,'use',6,{takeTools:false});
    act('use');assert.equal(s.act,'observation');assert.equal(s.exited,7);
    for(const seconds of [undefined,NaN,Infinity,0,179.999])assert.equal(step(s,'elapsed',6,{seconds}),null);
    act('elapsed');assert.equal(s.observed,'received');
    const watch=step(other,'elapsed',6,{seconds:180});
    assert.equal(watch.observed,'untouched');assert.deepEqual(watch.passed,s.passed);assert.deepEqual(watch.choices,s.choices)
   }
   assert.equal(s.act,'closing');act('next');
   if(bits===63){assert.equal(s.act,'campus');assert.equal(s.who,0);act('use')}
   assert.equal(s.act,'end');assert.equal(s.seventh,decision==='answer');routes++
  }
 }
}
// Exhaust first-day permutations independently. Midnight starts only once
// everyone has seen their own room, then visits all six before any choice.
let dayOrders=0;
function visit(state,ids){
 if(ids.length===6){
  assert.deepEqual(state.dayDone,ids);
  for(let i=0;i<6;i++){
   assert.equal(state.act,'life');assert.equal(state.who,i);assert.equal(state.phase,2);
   for(const cmd of ['use','use','next'])state=step(state,cmd,i)
  }
  assert.equal(state.act,'choice');assert.deepEqual(state.nightDone,[0,1,2,3,4,5]);
  dayOrders++;return
 }
 assert.equal(state.act,'gate');
 for(let i=0;i<6;i++){
  const picked=step(state,i,state.who);
  if(ids.includes(i)){assert.equal(picked,null);continue}
  assert.equal(picked.who,i);assert.equal(picked.phase,0);
  let p=picked;for(const cmd of ['use','use','use','next'])p=step(p,cmd,i);
  visit(p,[...ids,i])
 }
}
let first=start();
for(const cmd of ['begin','use','use'])first=step(first,cmd,first.who);
visit(first,[]);assert.equal(dayOrders,720);
console.log(JSON.stringify({routes,steps,choices:64,dayOrders}));
