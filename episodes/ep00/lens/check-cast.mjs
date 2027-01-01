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

// Fixed hm08 landmarks on opposite sides of each joint approximate its centre.
// These ranges guard the seated, folded-arm resting pose. Recalibrate for a different rig.
const midpoint=(...ids)=>[0,1,2].map(k=>ids.reduce((v,i)=>v+ji[3*i+k],0)/ids.length);
const ear=midpoint(24805,52235);
const shoulder=midpoint(16968,16741,29902,8274);
const pelvis=midpoint(44136,4351,50802,10975);
const rise=ear[1]-shoulder[1],reach=ear[2]-shoulder[2];
const lean=Math.atan2(shoulder[2]-pelvis[2],shoulder[1]-pelvis[1])*180/Math.PI;
assert(rise>.022 && rise<.065 && reach>.154 && reach<.19,'纪衡伏臂时头颈高度或前伸幅度异常');
assert(lean>38 && lean<45,'纪衡前倾角超出坐姿范围');
for(const [a,b] of [[[16968,16741],[3393,3371]],[[29902,8274],[33984,33978]]]){
 const joint=midpoint(...a),elbow=midpoint(...b);
 const length=Math.hypot(...joint.map((c,i)=>c-elbow[i]));
 assert(length>.285 && length<.335,'纪衡上臂长度异常');
}
console.log('纪衡  lean %s°, ear rise %s mm, forward %s mm',
 lean.toFixed(1),(1000*rise).toFixed(0),(1000*reach).toFixed(0));

// Check the posterior contour without the chair or camera projection. The
// four samples in each ring follow the mid-back from the lumbar area to C7
// and the nape. The last segments flatten as the head rests on the arms.
const back=[
 [22167,50685,50686,4195], [21927,4148,43919,50536], [4016,21789,21816,21819],
 [21731,43858,50476,3974], [21644,3946,21674,21671], [17063,1599,1598,41411],
 [1596,17057,17060,17047], [1467,16802,16797,16800], [858,15432,15430,1017]
].map(ids=>midpoint(...ids));
const delta=(a,b)=>a.map((v,i)=>v-b[i]);
const spine=back.slice(1).map((p,i)=>delta(p,back[i]));
assert(back.every(p=>Math.abs(p[0])<.024),'纪衡背部中线侧移');
for(const [i,v] of spine.entries()){
 assert(v[2]>.020 && v[1]>(i < 6 ? .012 : -.015),'纪衡腰背或后颈折回');
 if(!i)continue;
 const prev=spine[i-1];
 const cosine=v.reduce((s,x,k)=>s+x*prev[k],0)/(Math.hypot(...v)*Math.hypot(...prev));
 assert(cosine>Math.cos(Math.PI/6),'纪衡腰背或后颈出现锐折');
}
const chest=Math.hypot(...delta(midpoint(17653,48320,41701,17663),back[4]));
const abdomen=Math.hypot(...delta(midpoint(21950,43942,50559,35207),back[2]));
assert(chest>.212 && chest<.25 && chest-abdomen>.012 && chest-abdomen<.052,'纪衡胸腹厚度偏离坐姿标定');

// Pairs of opposing surface vertices on the exported mesh, in metres.
// Distances are sample checks. Also run triangle intersection tests when posing.
for(const [above,below,limit] of [[5167,20891,.003],[20949,10173,.005]]){
 const offset=delta(midpoint(above),midpoint(below));
 assert(offset[1]>0 && Math.hypot(...offset)<limit,'纪衡下巴与交臂支撑点错位');
}
for(const [finger,arm] of [[2760,33895],[10572,20877]]){
 assert(Math.hypot(...delta(midpoint(finger),midpoint(arm)))<.004,'纪衡手指离开交臂位置');
}
