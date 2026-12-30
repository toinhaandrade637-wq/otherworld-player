import {startState,start,advance,act,next,cast,sign,buy,stamp,clearDebt,release,settle,playingBeat,script} from './rules.js';
import {fishSale,marks,placeVisitors,way,dist,route,tours,clear,legal,scaleSeat,seat,basketHome,basketPosition,benchCenter,chairZ} from './route.js';
import assert from 'node:assert/strict';
import {preview} from './plan.js';
let samples=0,len=0,restarts=0;
function walk(a,b,s={},i=-1){
 let path=route(a,b,s,i);
 assert(path,'blocked '+[a,b,i,s.index,legal(...a,s,i),legal(...b,s,i)]+' '+JSON.stringify(s.people));
 for(let j=1;j<path.length;j++){
  let u=path[j-1],v=path[j],d=dist(u,v),n=Math.max(1,Math.ceil(d/.025));
  assert(clear(u,v,s,i));len+=d;
  for(let p=0;p<=n;p++){assert(legal(u[0]+(v[0]-u[0])*p/n,u[1]+(v[1]-u[1])*p/n,s,i));samples++}
 }
 return path
}
for(let [name,r] of tours)for(let seq of [r,r.slice().reverse()])for(let j=1;j<seq.length;j++)walk(way[seq[j-1]],way[seq[j]]);
console.log('Tours',samples,len);samples=len=0;
// A visitor looking at a stall must not be teleported when the cast is revealed.
for(const p of marks){
 const people=placeVisitors(p);
 assert(legal(...p,{people}));
 assert.deepEqual(placeVisitors(p,people),people);
 for(const [i,q] of people.entries())assert(clear(marks[i],q,{people:marks},i));
 for(const [i,q] of people.entries())assert(legal(...q,{people},i));
}
for(const [,r] of tours)for(const seq of [r,r.slice().reverse()]){
 const people=placeVisitors();
 for(let j=1;j<seq.length;j++){
  const a=route(way[seq[j-1]],way[seq[j]],{people});
  assert(a);for(let k=1;k<a.length;k++)assert(clear(a[k-1],a[k],{people}));
 }
}
let states=new Map();let s=startState();start(s);advance(s,12.999);assert(!next(s));advance(s,.01);
while(next(s)){
 let [i,key,id]=next(s);
 const path=walk(s.people[i],way[key],s,i);
 const before=structuredClone(s),plan=preview(s);
 if(dist(s.people[i],way[key])>.001){
  assert.deepEqual(plan.points,path,'preview '+id);
  assert(!plan.exchange);
  const paused=path.map(p=>p.slice());
  assert.equal(preview(s,paused).points,paused)
 }
 if(id==='swap'){
  const arrival=structuredClone(s);arrival.people[i]=way.swap;
  assert.deepEqual(preview(arrival),{actor:5,exchange:true,points:[way.swap,way.stool]})
 }
 assert.deepEqual(s,before);
 // Replan from both ends and several interior points of every leg. Include
 // the turn onto the cartographer's boat, where a shifted lattice can fail.
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j];
  if(dist(a,b)<.04)continue;
  for(const t of [.02,.235,.5,.765,.98]){
   const stop=a.map((x,k)=>x*(1-t)+b[k]*t);
   const interrupted=structuredClone(s);interrupted.people[i]=stop;interrupted.moving=-1;
   interrupted.yaw[i]=Math.atan2(b[0]-a[0],b[1]-a[1]);
   const resume=route(stop,way[key],interrupted,i);
   assert(resume&&resume.every((p,k)=>!k||clear(resume[k-1],p,interrupted,i)),'restart '+id+' at '+stop);
   restarts++;
  }
 }
 if(id==='atGate'){
  assert.deepEqual(path.slice(-2),[way.approach,way.west]);
  assert(!s.closed&&s.inside&&!s.boarded);
  assert.deepEqual(route([-2.5,.5],way.west,s,i),[[-2.5,.5],way.west]);
 }
 if(id==='pass'){
  assert(s.boarded&&s.closed&&s.gate===3);
  assert.deepEqual(path,[way.west,way.pass]);
  assert(way.pass[0]>1.76+.30);
  for(const resume of [[-1,2.61],[.4,2.61]]){
   const resumed=route(resume,way.pass,s,i);
   assert(resumed?.every(([x,z])=>z>=resume[1]&&x>=resume[0]));
  }
 }
 s.people[i]=way[key].slice();
 s.yaw[i]=['map','repair','pier','outer','pass','exit','bench','basket'].includes(key)?0:key==='swap'?2.52:Math.PI;
 // Stopping 8 cm short cannot operate a prop, even with the right owner.
 const short=structuredClone(s);short.people[i][0]+=.08;
 assert(!act(short,i,id),'stopped short '+id);
 assert(!act(s,(i+1)%6,id));assert(act(s,i,id),id);states.set(id,structuredClone(s));advance(s,4);if(s.closing){advance(s,720);advance(s,4)}if(s.watching)advance(s,177);
}
assert(s.end&&s.won&&s.redeemed);assert.equal(s.index,script.length);
console.log('Sequence',samples,len,s.index);
console.log('Resumed walks',restarts);
assert.deepEqual(s.names,cast);assert.equal(s.charges[5],1);
assert.equal(s.watch,180);assert(s.closed&&!s.lost);advance(s,4);assert.equal(s.gate,3);
assert(s.coins.every(c=>c===0)&&s.tickets.every(t=>!t));
assert(!clear([23.84,4.53],[27.6,-.65],{})); // Cannot walk over the four-metre gap.
assert(!clear([0,2.61],[0,3.79],{}));
assert(!clear([0,-.9],[0,2.63],{closed:true}));
for(const i of [-2.5,0,2.5])assert(!legal(i,1,{closed:true}));
assert(legal(5.22,-3.4,{chairs:3})&&!legal(5.22,-3.4,{chairs:0}));
let prep=startState();assert(!next(prep));start(prep);assert(!start(prep));
advance(prep,3);assert.equal(prep.prep,10);
assert(!stamp(prep,'loan',true));assert(!act(prep,0,'chair'));
assert.equal(prep.charges.reduce((n,c)=>n+c,0),0);advance(prep,10);
assert.equal(prep.elapsed,0);assert(prep.charges.every(c=>c===2));
assert(!act(prep,0,'chair')); // right actor, too far
const fresh=()=>structuredClone(prep);
const one=fresh();one.people[0]=way.book;one.coins[0]=9;assert(!buy(one,0));
one.coins[0]++;assert(buy(one,0));assert.equal(one.coins[0],0);
one.tickets[1]=true;assert(!sign(one,0,1));assert(one.tickets[1]);assert(sign(one,0));
one.tickets[0]=true;assert(!sign(one,0));assert.equal(one.names.length,1);
assert(!sign(one,1));assert(!settle(one));advance(one,720);assert(!one.won&&one.closed);
assert(!stamp(one,'promise',true));one.people[1]=way.book;assert(!sign(one,1));
for(const id of ['promise','loan']){
 const both=fresh();assert(stamp(both,id,false));assert.equal(both[id],1);
 const single=structuredClone(both);single.names=[...cast];assert(settle(single));
 assert(stamp(both,id,true));assert.equal(both[id],2);both.names=[...cast];
 assert(!settle(both));const failure=structuredClone(both);advance(failure,720);
 assert(!failure.won&&failure.closed);assert(!clearDebt(failure,id));
 assert(clearDebt(both,id));assert(both.won);assert(!clearDebt(both,id))
}
const take=id=>{assert(states.has(id),id);return structuredClone(states.get(id))};
const swap=take('swap');
assert.deepEqual(swap.people[5],way.stool);assert.deepEqual(seat(swap),way.swap);
assert(dist(swap.people[0],seat(swap))<.80&&dist(way.swap,way.stool)<10);
assert(!legal(...seat(swap),swap,-1));assert(!legal(...basketHome,{}));
const borrowed=take('loan'),hoist=take('winch');
assert.deepEqual(basketPosition(hoist),[19.24,-.55]);
assert(!legal(...basketPosition(borrowed),borrowed,0));
assert(!clear([11,-.92],[11,-.43],borrowed,1),'basket overhang');
assert(!clear([10,-.65],[14,-.65],{...borrowed,people:[[14.8,-.65],[10,-.65]]},1),'basket hits actor');
assert(clear([10,-.65],[14,-.65],{...borrowed,people:[[14.8,-.65],[10,-.65]],loan:0},1));
const paid=take('joint');
assert.deepEqual(paid.names,[cast[0]]);assert(paid.tickets[1]&&!paid.tickets[0]);
const bench=take('bench');
assert.deepEqual(benchCenter(bench),[.05,5.17]);advance(bench,1.2);
assert.deepEqual(benchCenter(bench),[1.1,5.09]);assert(!legal(1.1,5,bench,0));
assert.equal(chairZ({chairs:1},0),-4.12);
const meet=take('handshake');
assert(meet.won&&meet.pawn&&!meet.redeemed&&playingBeat(meet));
assert.deepEqual(meet.people[0],way.greet);assert.deepEqual(meet.people[5],way.book);
assert.equal(meet.yaw[5],0);assert.equal(meet.yaw[0],Math.PI);
const skipped=structuredClone(meet);skipped.people[5]=[...way.see];
assert(!act(skipped,5,'show'));advance(skipped,3);assert(act(skipped,5,'show'));
assert(take('show').showSlip&&take('support').sealBack);
for(let t=0;t<=180;t+=.125){
 const p=scaleSeat({watch:t});
 assert(dist(p,way.scale)>.6&&dist(p,way.support)>.6);
 assert(legal(...way.scale,{watch:t})&&legal(...way.support,{watch:t}));
 assert(!legal(...p,{watch:t}));
 if(t>=60&&t<=178)assert(dist(p,way.see)<1e-5);
 if(t===180)assert(dist(p,way.see)>.6&&dist(p,way.counter)>.6);
}
let loss=take('sign');advance(loss,720);assert(loss.won&&loss.lost&&!loss.redeemed);
assert.deepEqual(loss.names,cast);
const wait=take('watch');
// The line at 60 s belongs to a standing customer. He sits only after
// the fish has been handed over, and rises before offering to help.
advance(wait,60);assert(!wait.seated);
advance(wait,2.4);assert(!wait.seated);
advance(wait,1.4);assert(wait.seated);
advance(wait,56.2);assert(wait.seated);
advance(wait,52);assert(!wait.seated);assert.equal(wait.watch,172);assert(!act(wait,5,'take'));
advance(wait,7.999);assert(!wait.stub&&wait.watching);assert(release(wait));assert.equal(wait.watch,0);
assert(act(wait,4,'watch'));advance(wait,45);wait.people[4]=way.fold;
advance(wait,.01);assert(!wait.watching&&wait.watch===0);
// A reset restarts only the continuous grip challenge. Fish do not
// respawn. A customer already holding a purchase walks out as usual.
for(const [t,sold] of [[61.5,1],[91.45,2],[125,3]]){
 const order=take('watch');advance(order,t);
 assert.equal(order.sold,sold);assert(fishSale(order));
 order.hidePeople=false;const posed=structuredClone(order);
 order.hidePeople=true;
 assert(!fishSale(order));order.hidePeople=false;
 assert.deepEqual(order,posed);
 const buyer=fishSale(order),seatMark=scaleSeat(order),sitting=order.seated;assert(release(order));
 assert.deepEqual(scaleSeat(order),seatMark);assert.equal(order.seated,sitting);
 assert.equal(order.watch,0);assert.deepEqual(fishSale(order),buyer);
 advance(order,6);assert(!fishSale(order));assert.equal(order.sold,sold);
 assert(act(order,4,'watch'));advance(order,t);assert.equal(order.sold,sold);
 assert(!fishSale(order),'same fish sold twice');
 advance(order,180-t);assert.equal(order.sold,3);assert.equal(order.watch,180);
}
const time=take('watch');time.elapsed=540;advance(time,180);
assert(time.closed&&time.won&&time.lost&&!time.stub);
const atScale=take('watch');
let buyerSamples=0;
for(let i=0;i<=180*30;i++){
 const t=i/30;atScale.watch=t;
 const sale=fishSale(atScale);
 if(!sale)continue;
 assert(legal(...sale.position,atScale),'buyer path '+t);
 assert(!fishSale({...atScale,hidePeople:true}));
 buyerSamples++;
}
assert(buyerSamples>650);
console.log('Buyer positions',buyerSamples);
const drained=take('drain');
assert.equal(drained.watch,180);assert.deepEqual(drained.people[4],way.drain);
assert(dist(way.drain,way.scale)>1.1&&dist(way.drain,way.scale)<1.5);
assert.deepEqual(take('take').people[4],way.drain);
const jointScene=take('redeem');
assert.deepEqual(jointScene.people[0],way.witness);
assert(dist(jointScene.people[0],jointScene.people[5])<1);
const turnBack=take('flip');advance(turnBack,2);turnBack.people[0]=way.support;
assert(act(turnBack,5,'redeem'),'the bystander is a staging choice, not a condition of redemption');
const short=take('take');short.people[5]=way.pawn;assert(!act(short,5,'redeem'));
const torn=take('compare');assert(!act(torn,5,'redeem'));
const aligned=take('flip');advance(aligned,1);aligned.people[0]=way.pawn;assert(!act(aligned,0,'redeem'));
advance(aligned,720);assert(!act(aligned,5,'redeem')&&aligned.lost);
const full=take('redeem');advance(full,720);assert(full.redeemed&&!full.lost&&full.won);
// Arriving before the line and waiting in real time must not skip 06-12.
const natural=take('board');
natural.people[0]=way.west.slice();
advance(natural,720);assert.equal(natural.elapsed,720);assert(natural.closed&&natural.boarded);assert.equal(next(natural)[2],'pass');
assert(!act(natural,0,'pass'));advance(natural,3.5);natural.people[0]=way.pass;assert(act(natural,0,'pass'));
for(const x of [-2.5,0,2.5])for(const z of [.51,.89,1,1.34,1.495]){
 const cutoff=take('board');cutoff.people[0]=[x,z];
 advance(cutoff,720);assert(cutoff.closed&&!cutoff.boarded&&!next(cutoff));
 assert.equal(cutoff.gate,0);advance(cutoff,.19);
 assert.equal(cutoff.gate,0);assert(Math.abs(cutoff.people[0][1]-z)<=.256);
 advance(cutoff,.19);assert.equal(cutoff.gate,0);
 assert(legal(...cutoff.people[0],cutoff,0));assert.equal(cutoff.people[0][0],x);
 advance(cutoff,4);assert.equal(cutoff.gate,3)
}
const waiting=take('atGate');
assert(waiting.closing&&!waiting.closed&&waiting.boarded);
waiting.people[0]=way.pass;assert(!act(waiting,0,'pass'));
advance(waiting,720);assert(waiting.closed&&!act(waiting,0,'pass'));
advance(waiting,3.1);assert(!act(waiting,0,'pass'));
advance(waiting,.2);assert(act(waiting,0,'pass'));
const end=take('touch');assert(end.hand&&end.touch&&end.closed&&end.redeemed);
console.log('PASS — preparation, tickets, stamps, watch, expiry, owner, glass, shutters');
