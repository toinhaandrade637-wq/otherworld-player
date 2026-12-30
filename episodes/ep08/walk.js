'use strict';
// Character navigation uses the same swept disc for manual control, path visibility and execution.
const eye08=1.68,bodyHeight08=1.90,radius08=.26,clearanceSq08=radius08*radius08-1e-7;
function walkBounds08(x,z,exiting){
 const [l,r,b,t]=layout.bounds,R=radius08;
 if(!Number.isFinite(x+z)||x<l+R||x>r-R||z<b+R||z>t-R)return false;
 // Only a confirmed crossing may enter the strip beyond a story threshold.
 const confirmed=exiting||crossing;
 if(layout.departure&&z>4.32-R&&(!confirmed||Math.abs(x)>.65))return false;
 if(layout.gateDelay&&z>26.38&&(!confirmed||elapsed<layout.gateDelay))return false;
 if(roomID==='class'&&preview===null&&story.act==='pass'&&z>returnZ08-.67&&(!confirmed||elapsed<layout.exitDelay))return false;
 if(layout.campusExit&&story.act==='campus'&&preview===null&&z< -13.40&&!confirmed)return false;
 if(layout.terminal&&elapsed<1.02&&Math.abs(z+3.23)<.34)return false;

 return true
}
// A vertical cylinder moving over the level floor sweeps an extruded
// capsule. Intersect intervals first, then test sides, caps and all four corners.
const inBody08=o=>o.bottom<bodyHeight08&&o.top>.016;
function discHits08(x,z,o){
 const u=Math.max(Math.abs(x-o.x)-o.w*.5,0),v=Math.max(Math.abs(z-o.z)-o.d*.5,0);
 return u*u+v*v<clearanceSq08
}
function stands(x,z,exiting=false){
 if(!walkBounds08(x,z,exiting))return false;
 for(const o of obstacles)if(inBody08(o)&&discHits08(x,z,o))return false;
 return true
}
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z),goalFoot=()=>focusPoint&&({x:focusPoint.a,z:focusPoint.b});
function cornerHits08(x,z,dx,dz,lenSq){
 const along=x*dx+z*dz;
 if(along<=0||along>=lenSq)return false;
 const cross=x*dz-z*dx;
 return cross*cross<clearanceSq08*lenSq
}
function segment(a,b,exiting=false){
 if(!walkBounds08(a.x,a.z,exiting)||!walkBounds08(b.x,b.z,exiting))return false;
 const dx=b.x-a.x,dz=b.z-a.z,lenSq=dx*dx+dz*dz;
 const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z),z1=Math.max(a.z,b.z);
 // Check the waist of a narrowed corridor as well as both endpoints.
 if(layout.departure&&z0<=4.32-radius08&&z1>4.32-radius08&&Math.abs(a.x+dx*((4.32-radius08-a.z)/dz))>.65)return false;
 if(layout.terminal){
  if(elapsed<1.02&&z0< -3.23&&z1> -3.23)return false;

 }
 // Exact segment-to-box distance. First reject separated bounds. For a
 // disjoint segment the nearest pair includes an endpoint or a box corner.
 for(const o of obstacles){
  if(!inBody08(o))continue;
  const hw=o.w*.5,hd=o.d*.5,l=o.x-hw,r=o.x+hw,near=o.z-hd,far=o.z+hd;
  if(x0>=r+radius08||x1<=l-radius08||z0>=far+radius08||z1<=near-radius08)continue;
  if(discHits08(a.x,a.z,o)||discHits08(b.x,b.z,o))return false;
  if(x0<=r&&x1>=l&&z0<=far&&z1>=near&&
     Math.abs((o.x-a.x)*dz-(o.z-a.z)*dx)<=hw*Math.abs(dz)+hd*Math.abs(dx))return false;
  if(cornerHits08(l-a.x,near-a.z,dx,dz,lenSq)||cornerHits08(l-a.x,far-a.z,dx,dz,lenSq)||
     cornerHits08(r-a.x,near-a.z,dx,dz,lenSq)||cornerHits08(r-a.x,far-a.z,dx,dz,lenSq))return false
 }
 return true
}
function route(a,b){
 if(!b||!stands(a.x,a.z)||!stands(b.x,b.z))return null;
 if(segment(a,b))return [b];
 // Euclidean A*, with an exact end connection and line-of-sight smoothing.
 const step=.13,q=[],scores=new Map();
 function push(n){
  q.push(n);let at=q.length-1;
  while(at){let p=(at-1)>>1;if(q[p].score<=n.score)break;q[at]=q[p];at=p}
  q[at]=n
 }
 function pop(){
  const m=q[0],last=q.pop();if(!q.length)return m;let j=0;
  while(j*2+1<q.length){
   let k=j*2+1;if(k+1<q.length&&q[k+1].score<q[k].score)k++;
   if(q[k].score>=last.score)break;
   q[j]=q[k];j=k
  }
  q[j]=last;return m
 }
 scores.set(0,0);push({...a,u:0,v:0,cost:0,score:0});
 let seen=0;
 while(q.length&&++seen<65000){
  const p=pop();if(p.cost>scores.get(p.u*4096+p.v))continue;
  if((seen%14===0||distance(p,b)<step*2)&&segment(p,b)){
   let out=[b],t=p;
   while(t.prev){if(!segment(t.prev,out[0]))out.unshift({x:t.x,z:t.z});t=t.prev}
   return out
  }
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   if(!i&&!j)continue;
   const u=p.u+i,v=p.v+j,key=u*4096+v,cost=p.cost+Math.hypot(i,j)*step;
   if(cost>=(scores.get(key)??Infinity)-1e-6)continue;
   let n={u,v,x:a.x+step*u,z:a.z+step*v,cost,prev:p};if(!segment(p,n))continue;
   scores.set(key,cost);n.score=cost+distance(n,b);push(n)
  }
 }
 return null
}
function sweep(dx,dz,slide=true){
 const end={x:feet.x+dx,z:feet.z+dz};
 if(segment(feet,end)){feet.x=end.x;feet.z=end.z;return true}
 if(!slide||!Number.isFinite(dx+dz))return false;
 // Short steps control the feel of manual sliding. Every step is swept.
 const n=Math.ceil(Math.hypot(dx,dz)/.029);
 for(let k=0;k<n;k++){
  const x=feet.x+dx/n,z=feet.z+dz/n;
  if(segment(feet,{x,z})){feet.x=x;feet.z=z}
  else if(segment(feet,{x,z:feet.z}))feet.x=x;
  else if(segment(feet,{x:feet.x,z}))feet.z=z;
 }
 return true
}
