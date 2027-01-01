// No graphics context is needed. Check the packed geometry actually displayed in both views.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const source=await readFile(new URL('./cast.js',import.meta.url));
const {decodeCast,names,seatDepths}=await import('data:text/javascript;base64,'+source.toString('base64'));
assert.equal(new Set(names).size,7);
const N=53514;
const {topology:t}=decodeCast(0);
const edges=new Map(),parent=Int32Array.from({length:N},(_,i)=>i);
function root(i){
 while(i!==parent[i])i=parent[i]=parent[parent[i]];
 return i;
}
let faces=0;
for(let k=0;k<t.length;k+=3){
 const tri=t.subarray(k,k+3);
 if(tri.every(x=>x>=N))continue; // the two eyeballs are distinct surfaces
 assert(tri.every(x=>x<N));
 faces++;
 for(let i=0;i<3;i++){
  const a=tri[i], b=tri[(i+1)%3];
  assert.notEqual(a,b);
  const key=Math.min(a,b)*N+Math.max(a,b);
  const dir=a<b?1:-1;
  const last=edges.get(key);
  if(last===undefined)edges.set(key,dir);
  else{assert.equal(last,-dir,'Non-manifold or reversed edge');edges.set(key,0)}
  parent[root(a)]=root(b);
 }
}
for(const v of edges.values())assert.equal(v,0,'Open boundary');
for(let i=1;i<N;i++)assert.equal(root(i),root(0),'Detached part');
console.log('One closed body per seat, %d vertices, %d triangles',N,faces);
for(let i=0;i<7;i++){
 const {positions:p,colors}=decodeCast(i);
 assert.equal(p.length,colors.length);
 assert(p.every(Number.isFinite));
 let foot=Infinity,touch=0,largest=0,hip=Infinity;
 const feet=[Infinity,Infinity],palms=[0,0];
 for(let k=0;k<3*N;k+=3){
  const x=p[k],y=p[k+1],z=p[k+2],side=Number(x>=0);
  feet[side]=Math.min(feet[side],y);
  if(Math.abs(x)<.126 && Math.abs(z)<.05 && y>.30)hip=Math.min(hip,y);
  foot=Math.min(y,foot);
  if(z>seatDepths[i]&&y>.63){
   assert(y>=.76495,'Table penetration '+names[i]);
   if(y<.7656){
    touch++;
    if(Math.abs(x)>.20)palms[side]++;
   }
  }
 }
 assert(feet.every(y=>Math.abs(y)<.0001),'Foot above or below ground '+names[i]);
 if(i<6)assert(Math.abs(hip-.45)<.002,'Seat contact '+names[i]);
 else assert(palms.every(n=>n>=10),'Both hands must bear on the desk');
 assert(touch>0,'Missing contact '+names[i]);
 for(let k=0;k<t.length;k+=3){
  const a=3*t[k],b=3*t[k+1],c=3*t[k+2];
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
  const X=p[c]-p[a],Y=p[c+1]-p[a+1],Z=p[c+2]-p[a+2];
  largest=Math.max(largest,Math.hypot(x,y,z),Math.hypot(X,Y,Z),Math.hypot(X-x,Y-y,Z-z));
  assert(Math.hypot(y*Z-z*Y,z*X-x*Z,x*Y-y*X)>0,'Collapsed triangle '+names[i]);
 }
 assert(largest<.045,'Elongated edge '+names[i]);
 console.log('%s  floor %s mm, %d table contact samples, max edge %s mm',
   names[i],(1000*foot).toFixed(1),touch,(largest*1000).toFixed(1));
}

// The arm can stay watertight while pinching into a sharp fold on the front
// deltoid. Track the same 29 faces on either side of Ji Heng's crossed pose.
// hm08 rest pose: faces on edges with midpoints inside a 21 mm ball centred
// at (+/-194,553,40) mm. Each patch covers 1812.67 mm² before posing.
const deltoids=[
 [4297,4300,4301,4302,4303,4304,4307,4581,4584,4585,4586,4587,4591,5432,5433,57812,57813,57814,57815,57816,58094,58096,58097,58098,58099,58100,58103,58944,58945],
 [30784,30785,30786,30787,30788,31066,31068,31069,31070,31071,31072,31073,31908,31911,84295,84296,84297,84298,84299,84300,84301,84579,84580,84581,84582,84583,84585,85420,85423]
];
const {positions:ji}=decodeCast(names.indexOf('纪衡'));
for(const patch of deltoids){
 const adjacent=new Map();
 let area=0,cosine=1;
 for(const face of patch){
  const corners=t.subarray(3*face,3*face+3);
  const delta=i=>[0,1,2].map(k=>ji[3*corners[i]+k]-ji[3*corners[0]+k]);
  const [x,y,z]=delta(1),[u,v,w]=delta(2);
  const cross=[y*w-z*v,z*u-x*w,x*v-y*u],length=Math.hypot(...cross);
  area+=length*5e5;
  const normal=cross.map(c=>c/length);
  for(let j=0;j<3;j++){
   const a=corners[j],b=corners[(j+1)%3],key=Math.min(a,b)*N+Math.max(a,b);
   const prev=adjacent.get(key);
   if(prev)cosine=Math.min(cosine,normal.reduce((sum,c,i)=>sum+c*prev[i],0));
   adjacent.set(key,normal);
  }
 }
 const degrees=Math.acos(cosine)*180/Math.PI;
 console.log('纪衡  deltoid %s mm², largest adjacent normal angle %s°',area.toFixed(1),degrees.toFixed(1));
 assert(area>1812.67*.30 && degrees<35,'Compressed or sharply folded shoulder on 纪衡');
}
