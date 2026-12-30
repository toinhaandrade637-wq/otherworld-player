import {startState,start,advance,act,next,cast,sign,buy,stamp,clearDebt,release,settle,close} from './rules.js';
import {way,dist,route,tours,clear,legal} from './route.js';
import assert from 'node:assert/strict';
let samples=0,len=0;
function walk(a,b,s={},i=-1){
 let path=route(a,b,s,i);
 assert(path,'blocked '+[a,b,i,s.index,legal(...a,s,i),legal(...b,s,i)]+' '+JSON.stringify(s.people));
 for(let j=1;j<path.length;j++){
  let u=path[j-1],v=path[j],d=dist(u,v),n=Math.ceil(d/.025);
  assert(clear(u,v,s,i));len+=d;
  for(let p=0;p<=n;p++){assert(legal(u[0]+(v[0]-u[0])*p/n,u[1]+(v[1]-u[1])*p/n,s,i));samples++}
 }
}
for(let [name,r] of tours)for(let seq of [r,r.slice().reverse()])for(let j=1;j<seq.length;j++)walk(way[seq[j-1]],way[seq[j]]);
console.log('Tours',samples,len);samples=len=0;
let states=new Map();let s=startState();start(s);advance(s,12.999);assert(!next(s));advance(s,.01);
while(next(s)){
 let [i,key,id]=next(s);
 const prev=structuredClone(s);
 walk(s.people[i],way[key],s,i);s.people[i]=way[key].slice();
 assert(!act(s,(i+1)%6,id));assert(act(s,i,id),id);states.set(id+'-'+prev.index,structuredClone(s));advance(s,4);if(s.closing)advance(s,720);if(s.watching)advance(s,177);
}
assert(s.end&&s.won&&s.redeemed);
console.log('Sequence',samples,len,s.index);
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
const take=id=>structuredClone(states.get(id));
let loss=take('sign-28');advance(loss,720);assert(loss.won&&loss.lost&&!loss.redeemed);
assert.deepEqual(loss.names,cast);
const wait=take('watch-31');
advance(wait,59);assert(!wait.seated);advance(wait,1);assert(wait.seated);
advance(wait,112);assert.equal(wait.watch,172);assert(!act(wait,5,'take'));
advance(wait,7.999);assert(!wait.stub&&wait.watching);assert(release(wait));assert.equal(wait.watch,0);
assert(act(wait,4,'watch'));advance(wait,45);wait.people[4]=way.fold;
advance(wait,.01);assert(!wait.watching&&wait.watch===0);
const time=take('watch-31');time.elapsed=540;advance(time,180);
assert(time.closed&&time.won&&time.lost&&!time.stub);
const short=take('take-32');short.people[5]=way.pawn;assert(!act(short,5,'redeem'));
const torn=take('compare-33');assert(!act(torn,5,'redeem'));
const aligned=take('flip-34');assert(!act(aligned,0,'redeem'));
advance(aligned,720);assert(!act(aligned,5,'redeem')&&aligned.lost);
const full=take('redeem-35');advance(full,720);assert(full.redeemed&&!full.lost&&full.won);
const end=take('touch-39');assert(end.hand&&end.touch&&end.closed&&end.redeemed);
console.log('PASS — preparation, tickets, stamps, watch, expiry, owner, glass, shutters');
