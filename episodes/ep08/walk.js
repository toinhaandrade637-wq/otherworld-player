'use strict';
// Character navigation uses the same swept disc for manual control, path visibility and execution.
const radius08=.26;
function stands(x,z,exiting=false){
 const [l,r,b,t]=layout.bounds,R=radius08;
 if(!Number.isFinite(x+z)||x<l+R||x>r-R||z<b+R||z>t-R)return false;
 if(layout.departure&&z>4.32-radius08&&(!(exiting||crossing)||Math.abs(x)>.65))return false;
 if(layout.gateDelay&&elapsed<layout.gateDelay&&z>26.38)return false;
 if(layout.exitDelay&&elapsed<layout.exitDelay&&z< -4.62)return false;
 if(layout.terminal&&elapsed<1.02&&Math.abs(z+3.23)<.34)return false;
 if(layout.terminal&&z<-3.05&&Math.abs(x)>4.98)return false;
 for(const a of obstacles){
  const u=Math.max(Math.abs(x-a.x)-a.w*.5,0),v=Math.max(Math.abs(z-a.z)-a.d*.5,0);
  if(u*u+v*v<R*R-.0000001)return false
 }
 return true
}
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z),goalFoot=()=>focusPoint&&({x:focusPoint.a,z:focusPoint.b});
function segment(a,b,exiting=false){
 const n=Math.max(1,Math.ceil(distance(a,b)/.034));
 for(let j=1;j<=n;j++)if(!stands(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n,exiting))return false;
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
 push({...a,u:0,v:0,cost:0,score:0});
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
 const n=Math.ceil(Math.hypot(dx,dz)/.029);
 for(let k=0;k<n;k++){
  const x=feet.x+dx/n,z=feet.z+dz/n;
  if(stands(x,z)){feet.x=x;feet.z=z}
  else if(!slide)return false;
  else if(stands(x,feet.z))feet.x=x;
  else if(stands(feet.x,z))feet.z=z;
 }
 return true
}
