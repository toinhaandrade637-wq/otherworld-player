'use strict';
// Coordinate BOTH actual bridge packages through one shared pressure gate.
module.exports=function(A,B,makePlan){
 const a=makePlan(A),b=makePlan(B),cut=p=>p.segments.slice(0,7).reduce((s,q)=>s+q.dt,0);
 const ca=cut(a),cb=cut(b),order=[{id:'B',from:0,to:cb},{id:'A',from:0,to:ca},{id:'A',from:ca,to:a.total},{id:'B',from:cb,to:b.total}];
 let total=0;for(let p of order){p.duration=p.to-p.from;p.start=total;total+=p.duration;}
 function sample(t){let ta=0,tb=0,active=null;for(let q of order){let u=Math.max(0,Math.min(q.duration,t-q.start));if(q.id==='A')ta=q.from+u;else tb=q.from+u;if(t>=q.start&&t<q.start+q.duration){active=q.id;break;}}return {A:a.sample(ta),B:b.sample(tb),active,ta,tb};}
 // Important: when active sequence leaves a pkg parked, its time remains at
 // completed first half, not reset to zero. The same pkg object continues later.
 function pose(t){let ta=0,tb=0,active=null;for(let q of order){if(t<q.start)break;let u=Math.min(q.duration,t-q.start);if(q.id==='A')ta=q.from+u;else tb=q.from+u;if(u<q.duration){active=q.id;break;}}return {A:a.sample(ta),B:b.sample(tb),active,ta,tb};}
 return {pose,total,order,ca,cb};
}
