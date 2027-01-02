// Offline geometry regression. Node 22.15+ uses the same Three.js as the player.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const vendor=new URL('../../assets/props/vendor/three-r170/three.module.min.js',import.meta.url);
registerHooks({resolve(s,ctx,next){return next(s==='three'?vendor.href:s,ctx)}});
const T=await import('three');
const {makeSerpent,section,suspension,length,along,vertical,hallY,stageY,stands,standFov}=await import('./serpent.js');
const V=()=>new T.Vector3();
const at=(a,i)=>V().fromBufferAttribute(a,i);
const start=section(0),end=section(length);
assert(start.p.distanceTo(end.p)<1e-7&&start.tangent.dot(end.tangent)>.99999,'首尾中心线不连续');
assert(start.w.dot(end.w)<-.99999&&start.n.dot(end.n)<-.99999,'衔接处未转过半圈');

// Sample the swollen body, not just the centre line. Exclude neighbours
// less than 1/15th of a lap apart when measuring the two crossing runs.
const N=2400,frames=Array.from({length:N},(_,i)=>section(i*length/N));
let clearance=Infinity,curvature=0,roll=0;
const transport=new T.Quaternion(),transported=start.w.clone();
for(const [i,a] of frames.entries()){
 // Use the final frame at the seam. Its axes are reversed after a half-turn.
 const b=frames[i+1]??end;
 const carried=a.w.clone().applyQuaternion(transport.setFromUnitVectors(a.tangent,b.tangent));
 transported.applyQuaternion(transport);
 const delta=Math.atan2(V().crossVectors(carried,b.w).dot(b.tangent),carried.dot(b.w));
 assert(delta>=-1e-6&&delta<.01,'蛇身有回扭或突转');
 roll+=delta;
 curvature=Math.max(curvature,a.tangent.angleTo(b.tangent)/a.p.distanceTo(b.p));
 assert(a.width>=a.depth&&a.depth>0);
 if(i/N>=.15&&i/N<=.81)assert(a.width>2*a.depth&&a.width<2.6*a.depth,'主干未保留宽背和窄侧');
 assert(a.tangent.angleTo(b.tangent)*a.width<a.p.distanceTo(b.p),'弯曲半径小于横截面');
 for(let k=i+N/15;k<Math.min(N,i+N-N/15);k++){
  const f=frames[k];
  clearance=Math.min(clearance,a.p.distanceTo(f.p)-a.width-f.width);
 }
}
// A non-planar closed spine also rotates the transported frame. Remove
// that contribution before counting the intentional half-twist.
const phase=Math.atan2(V().crossVectors(transported,start.w).dot(start.tangent),transported.dot(start.w));
assert(Math.abs(roll-phase-Math.PI)<1e-3,'半扭转圈数异常');
assert(curvature<3.1,'外圈或交叉转弯过急');
assert(clearance>.125,'交叉净距不足');
const waist=frames.filter((f,i)=>f.p.x*frames[(i+1)%N].p.x<0).sort((a,b)=>b.p.z-a.p.z);
assert.equal(waist.length,2);
const [near,far]=waist;
assert(near.p.z-far.p.z>.35 && far.p.y-near.p.y>.14,'交叉未前低后高');
assert(near.tangent.x*far.tangent.x<0,'两段应从相反方向穿过中线');
assert(start.p.x>.8 && start.p.y<-.16 && start.p.z<-.36,'咬合点应在右圈下行回弯');
assert.equal(suspension.length,2);
const [left,right]=suspension.map(s=>s.surface);
assert(left.x<-1.24&&right.x>1.24&&Math.max(Math.abs(left.z),Math.abs(right.z))<.2,'吊点应横跨桌宽');
assert(stands.table.pos[2]>3.05&&stands.far.pos[2]>stands.table.pos[2]&&stands.back.pos[2]<0,'桌边与对侧机位反向');
assert(left.dot(along)<-1.24&&right.dot(along)>1.24,'两根吊索应分别落在两圈外端');
assert(right.y-left.y>.45&&right.y-left.y<.65,'外侧吊点高差异常');
const across=V().crossVectors(along,vertical);
for(const sign of [-1,1]){
 const half=frames.map(f=>f.p).filter(p=>sign*p.dot(along)>0);
 const span=Math.max(...half.map(p=>sign*p.dot(along)));
 const depths=half.map(p=>p.dot(across)),depth=Math.max(...depths)-Math.min(...depths);
 assert(Math.abs(span-1.3)<.02&&depth>1.08&&depth<1.21,'两圈的跨度或进深异常');
}
// Approximate a uniform casting by section area, bracketing the extra
// material at the head. Its mass centre should hang below the support axis.
const axis=new T.Line3(left.clone().setY(0),right.clone().setY(0));
for(const extra of [0,.005,.01]){
 const mass=V();let total=0;
 for(const [i,f] of frames.entries()){
  const slice=f.width*f.depth+(i/N<.042?extra:0);
  mass.addScaledVector(f.p,slice);total+=slice;
 }
 mass.divideScalar(total);
 const xy=mass.clone().setY(0),u=axis.closestPointToPointParameter(xy,true);
 assert(u>.4&&u<.6&&xy.distanceTo(axis.at(u,V()))<.018,'重心偏离双吊点');
 assert(mass.y+.2<T.MathUtils.lerp(left.y,right.y,u),'重心高于支点');
}
// Check the actual swept mesh at both resolutions. Include face interiors,
// edges and the origin of the upward ray just above each metal connector.
function checkCords(body){
 const tri=new T.Triangle(),hit=V();
 for(const {surface} of suspension){
  const start=surface.clone().addScaledVector(vertical,.068),ray=new T.Ray(start,vertical);
  let d2=Infinity;
  body.traverse(o=>{
   if(!o.isMesh)return;
   const {attributes:{position},index}=o.geometry;
   for(let i=0;i<index.count;i+=3){
    tri.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2));
    const {a,b,c}=tri;
    a.applyMatrix4(o.matrixWorld);b.applyMatrix4(o.matrixWorld);c.applyMatrix4(o.matrixWorld);
    if(Math.min(a.x,b.x,c.x)>start.x+.12 || Math.max(a.x,b.x,c.x)<start.x-.12)continue;
    assert(!ray.intersectTriangle(a,b,c,false,hit),'吊绳穿过蛇身');
    d2=Math.min(d2,tri.closestPointToPoint(start,hit).distanceToSquared(start),
     ray.distanceSqToSegment(a,b),ray.distanceSqToSegment(b,c),ray.distanceSqToSegment(c,a));
   }
  });
  assert(Math.sqrt(d2)-.0062>.04,'吊绳碰到蛇身');
 }
}
console.log('吊点高差 %s m，交叉净距保守估值 %s m',(right.y-left.y).toFixed(3),clearance.toFixed(3));

// Follow the projected spine in curve order, including all overlapping returns.
// D is the median body diameter. Two adjacent D/2 arcs turn by a and b.
// |a+b| measures the bend over D. |b-a| is zero on a constant-radius arc.
function checkProjectedTurns(samples){
 const n=samples.length,half=samples.map(f=>f.width).sort((a,b)=>a-b)[n>>1];
 const failed=[];
 const views=[['顶','x','z',1,-1],['底','x','z',1,1],['正','x','y',1,1],
  ['后','x','y',-1,1],['左','z','y',1,1],['右','z','y',-1,1]];
 for(const [name,x,y,sx,sy] of views){
  const s=[0],angle=[0];
  const heading=t=>Math.atan2(sy*t[y],sx*t[x]);
  for(let i=0;i<n;i++){
   const p=samples[i],q=samples[(i+1)%n];
   const d=Math.hypot(q.p[x]-p.p[x],q.p[y]-p.p[y]);
   assert(d>0,name+'视中心线投影退化');
   const turn=heading(q.tangent)-heading(p.tangent);
   s.push(s[i]+d);
   angle.push(angle[i]+Math.atan2(Math.sin(turn),Math.cos(turn)));
  }
  // Interpolate the unwrapped tangent by screen distance, including the seam.
  function at(t){
   const lap=Math.floor(t/s[n]);
   t-=lap*s[n];
   let lo=0,hi=n;
   while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(s[mid]<=t)lo=mid;else hi=mid;
   }
   return lap*angle[n]+angle[lo]+(angle[hi]-angle[lo])*(t-s[lo])/(s[hi]-s[lo]);
  }
  let bend=0,jump=0;
  for(let j=0;j<n;j++){
   const t=s[n]*j/n,h=at(t),a=h-at(t-half),b=at(t+half)-h;
   bend=Math.max(bend,Math.abs(a+b)*180/Math.PI);
   jump=Math.max(jump,Math.abs(a-b)*180/Math.PI);
  }
  // Side projections foreshorten four returns along the long axis.
  const side=x==='z';
  console.log('%s视一个身径内最大转角 %s°，相邻两段最大转角差 %s°',name,bend.toFixed(1),jump.toFixed(1));
  if(!(bend<(side?135:45)&&jump<(side?60:10)))failed.push(name);
 }
 assert(!failed.length,failed.join('、')+'视蛇身折返过急');
}
checkProjectedTurns(frames);

// Keep the opposite-side eye fixed. Measure the visible bend in screen space,
// omitting the central crossover. The projected width normalises for zoom.
{
 const view=stands.back;
 assert.deepEqual(view.pos,[-.08,1.63,-10.65]);
 assert.deepEqual(view.look,[0,hallY,0]);
 const cam=new T.PerspectiveCamera(standFov(view,1),1,.083,204);
 cam.position.fromArray(view.pos);cam.lookAt(...view.look);cam.updateMatrixWorld();
 const line=frames.map(({p})=>new T.Vector2().copy(p.clone().setY(p.y+hallY).project(cam)));
 const xs=line.map(p=>p.x),min=Math.min(...xs),max=Math.max(...xs);
 const span=max-min,mid=(max+min)/2;
 // Equal aperture areas can hide unequal widths. Find the crossing in
 // projection by intersecting non-neighbouring portions of the centreline.
 const crossings=[];
 for(const [i,p] of line.entries()){
  const u=line[(i+1)%N].clone().sub(p);
  for(let j=i+N/4;j<Math.min(N,i+3*N/4);j++){
   const q=line[j],r=line[(j+1)%N];
   if(Math.abs(q.x-p.x)>Math.abs(u.x)+Math.abs(r.x-q.x))continue;
   const v=r.clone().sub(q),d=q.clone().sub(p),det=u.cross(v);
   if(!det)continue;
   const t=d.cross(v)/det,s=d.cross(u)/det;
   if(t>=0&&t<1&&s>=0&&s<1)crossings.push(p.x+t*u.x);
  }
 }
 assert.equal(crossings.length,1,'对侧应只有一处交叉');
 const offset=(crossings[0]-mid)/span;
 assert(Math.abs(offset)<.03,'对侧两圈横向跨度失衡');
 console.log('对侧交叉点相对中心偏移 %s%',(offset*100).toFixed(2));
 for(const side of [-1,1]){
  const label=side<0?'对侧左圈':'对侧右圈';
  let cw=0,ccw=0,radius=Infinity;
  for(const [i,p] of line.entries()){
   if(side*p.x<.05*span)continue;
   const a=line[(i+N-1)%N],b=line[(i+1)%N];
   const u=p.clone().sub(a),v=b.clone().sub(p);
   const angle=Math.atan2(u.cross(v),u.dot(v));
   if(angle>0)ccw+=angle;else cw-=angle;
   // Circumradius of the three consecutive projected centreline points.
   radius=Math.min(radius,a.distanceTo(b)/(2*Math.abs(Math.sin(angle))*span));
  }
  const reverse=Math.min(cw,ccw)*180/Math.PI;
  console.log('%s累计回弯 %s°，最小半径占全宽 %s%',label,reverse.toFixed(2),(radius*100).toFixed(2));
  assert(Number.isFinite(radius)&&radius>.06&&reverse<2,label+'出现急折或回弯');
 }
}

// Measure projected openings from the walkable marks. Rasterize the
// meshes directly to include the head, the roll and the full thickness.
function openings(model,view,aspect){
 const c=view.up?new T.OrthographicCamera(-2,2,2,-2,.01,25)
  :new T.PerspectiveCamera(standFov(view,aspect),aspect,.083,204);
 if(view.up)c.up.fromArray(view.up);
 c.position.set(...view.pos);c.position.y-=hallY;
 c.lookAt(V().fromArray(view.look).sub(V().set(0,hallY,0)));c.updateMatrixWorld();
 const meshes=[];
 model.traverse(m=>{if(m.isMesh)meshes.push(m)});
 const W=768,H=W,N=W*H,mat=new T.Matrix4(),xyz=V();
 const xy=[];
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
 for(const m of meshes){
  mat.copy(c.projectionMatrix).multiply(c.matrixWorldInverse).multiply(m.matrixWorld);
  const {position}=m.geometry.attributes,U=new Float64Array(position.count),B=new Float64Array(position.count);
  for(let i=0;i<position.count;i++){
   xyz.fromBufferAttribute(position,i).applyMatrix4(mat);
   U[i]=xyz.x;B[i]=xyz.y;
   x0=Math.min(x0,xyz.x);x1=Math.max(x1,xyz.x);y0=Math.min(y0,xyz.y);y1=Math.max(y1,xyz.y);
  }
  xy.push([U,B,m.geometry.index.array]);
 }
 assert(x0>-.95&&x1<.95&&y0>-.84&&y1<.84,'全景机位切到蛇身');
 const scale=(W-4)/Math.max(x1-x0,y1-y0),mask=new Uint8Array(N);
 for(const [A,B,F] of xy){
  for(let i=0;i<A.length;i++){A[i]=(A[i]-x0)*scale+2;B[i]=(B[i]-y0)*scale+2}
  for(let i=0;i<F.length;i+=3){
   const a=F[i],b=F[i+1],c=F[i+2];
   const ux=A[b]-A[a],uy=B[b]-B[a],vx=A[c]-A[a],vy=B[c]-B[a];
   const det=ux*vy-uy*vx;if(det<=0)continue;
   const lim=Math.min(A[a],A[b],A[c]),right=Math.max(A[a],A[b],A[c]);
   for(let j=Math.ceil(Math.min(B[a],B[b],B[c]));j<=Math.max(B[a],B[b],B[c]);j++)for(let k=Math.ceil(lim);k<=right;k++){
    const z=k-A[a],t=j-B[a],p=z*vy-t*vx,q=t*ux-z*uy;
    if(p>=0&&q>=0&&p+q<=det)mask[j*W+k]=1;
   }
  }
 }
 // Discard the connected background, then measure the enclosed regions.
 const stack=new Uint32Array(N),areas=[];
 let total=0;
 for(let i=0;i<N;i++){
  if(mask[i])continue;
  let n=0;stack[n++]=i;mask[i]=2;
  for(let j=0;j<n;j++){
   const k=stack[j];
   for(const l of [k-W,k+W,k-1,k+1])if(l>=0&&l<N&&!mask[l]){mask[l]=2;stack[n++]=l}
  }
  if(!i)total=N-n;
  else if(n>32){
   let x=0,y=0;
   for(let j=0;j<n;j++){x+=stack[j]%W;y+=Math.floor(stack[j]/W)}
   areas.push({area:n/total*100,x:x/n,y:y/n});
  }
 }
 // The two holes, not the two ferrules, define the tilt seen from the room.
 const lobes=areas.sort((a,b)=>b.area-a.area).slice(0,2);
 assert.equal(lobes.length,2,'未能分辨两圈');
 const [l,r]=[...lobes].sort((a,b)=>a.x-b.x);
 // Undo viewport normalisation before measuring the line through their centroids.
 const slope=Math.atan2(r.y-l.y,(r.x-l.x)*aspect)*180/Math.PI;
 return [lobes[0].area,lobes[1].area,slope];
}

function checkBite(root){
 const teeth=root.getObjectByName('牙尖'),a=teeth.geometry.attributes.position;
 // Each side has a main fang followed by a smaller tooth. Project their
 // actual vertices into the local tail ellipse, on either side of s=0.
 const per=a.count/4;
 assert(Number.isInteger(per));
 for(let k=0;k<4;k++){
  let min=Infinity,max=-Infinity;
  for(let i=k*per;i<(k+1)*per;i++){
   const p=at(a,i).applyMatrix4(teeth.matrixWorld);
   let lo=-.14,hi=.02;
   for(let j=0;j<18;j++){
    const s=(lo+hi)/2,f=section(s<0?s+length:s);
    if(f.tangent.dot(p.clone().sub(f.p))>0)lo=s;else hi=s;
   }
   const f=section(hi<0?hi+length:hi),d=p.sub(f.p);
   const x=d.dot(f.w),y=d.dot(f.n);
   const gap=Math.hypot(x,y)*(1-1/Math.hypot(x/f.width,y/f.depth));
   min=Math.min(min,gap);max=Math.max(max,gap);
  }
  assert(k%2?min>.001:min<-.002&&min>-.007&&max>.008,'牙尖未夹住尾部或穿入过深');
 }
}
function checkMesh(mesh){
 const {index,attributes:{position,normal}}=mesh.geometry;
 const tri=new T.Triangle(),sum=V(),tmp=V();
 for(let i=0;i<index.count;i+=3){
  const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
  tri.setFromAttributeAndIndices(position,a,b,c);
  sum.fromBufferAttribute(normal,a).add(tmp.fromBufferAttribute(normal,b)).add(tmp.fromBufferAttribute(normal,c));
  assert(tri.getArea()>1e-16&&tri.getNormal(tmp).dot(sum)>=0,mesh.name+' 三角面退化或翻转');
 }
}
// Fixed framing throughout a revolution. Test the actual vertices, including
// both jaws and tail. A side view may hide the openings by foreshortening.
function turntable(snake){
 const points=[],rad=Math.PI/180,p=V();
 snake.traverse(mesh=>{
  if(!mesh.isMesh)return;
  const a=mesh.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
   points.push(p.x,p.y,p.z);
  }
 });
 const v=Float64Array.from(points);
 for(const pitch of [-32,0,65]){
  const s=Math.sin(pitch*rad),c=Math.cos(pitch*rad);
  let previous,first,minHeight=Infinity,minWidth=Infinity;
  for(let az=0;az<=360;az++){
   const C=Math.cos(rad*az),S=Math.sin(rad*az);
   let x1=Infinity,y1=Infinity,x2=-Infinity,y2=-Infinity;
   for(let k=0;k<v.length;k+=3){
    const x=C*v[k]-S*v[k+2],y=c*v[k+1]-s*(S*v[k]+C*v[k+2]);
    x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y);
   }
   const bounds=[x1,x2,y1,y2];
   minHeight=Math.min(minHeight,y2-y1);minWidth=Math.min(minWidth,x2-x1);
   // Even seen edge-on the projected span must exceed the trunk diameter.
   assert(bounds.every(x=>Math.abs(x)<1.52)&&Math.min(minWidth,minHeight)>2*frames[N/2].width,'转台投影超出画幅或退化');
   if(az===0)first=bounds;
   else assert(bounds.every((x,i)=>Math.abs(x-previous[i])<.026),'相邻方位的外轮廓跳动');
   if(az===360)assert(bounds.every((x,i)=>Math.abs(x-first[i])<1e-10),'整周没有回到初始轮廓');
   previous=bounds;
   if(az===360)console.log('%s° 投影最小宽度 %s m，最小高度 %s m',pitch,minWidth.toFixed(3),minHeight.toFixed(3));
  }
 }
 console.log('仰视、平视、俯视各 360 个方位的外轮廓与整周闭合通过');
}
for(const compact of [false,true]){
 const root=makeSerpent({compact,centred:true});
 root.updateMatrixWorld(true);
 assert.equal(root.getObjectsByProperty('name','单首 · 衔尾').length,1);
 const body=root.getObjectByName('单面半扭转 · 鳞身');
 const sides=compact?24:40,last=body.geometry.attributes.position.count-sides-1;
 for(const a of [body.geometry.attributes.position,body.geometry.attributes.normal]){
  for(let j=0;j<=sides;j++){
   assert(at(a,j).distanceTo(at(a,last+(j+sides/2)%sides))<1e-6,'半圈错位后的接缝未焊合');
  }
 }
 root.traverse(o=>{if(o.isMesh)checkMesh(o)});
 checkBite(root);
 checkCords(root.getObjectByName('衔尾蛇'));
 turntable(root.getObjectByName('衔尾蛇'));
 // Equal reach alone doesn't guarantee equally sized visible openings.
 // Measure the two apertures from both sides, in plan and in elevation.
 const ortho={顶:[0,10,0],正:[0,0,10],后:[0,0,-10],底:[0,-10,0],
  斜视:[-3,-4,8],全貌:[...stands.table.pos]};
 for(const [id,[x,y,z]] of Object.entries(ortho)){
  const pos=id==='全貌'?[x*3,hallY+3*(y-stands.table.look[1]),z*3]:[x,y+hallY,z];
  const view={pos,look:[0,hallY,0],up:z?[0,1,0]:[0,0,-Math.sign(y)]};
  const [large,small,slope]=openings(root.getObjectByName('衔尾蛇'),view,1);
  assert(small>20&&large/small<((id==='正'||id==='后')?1.08:1.28),id+' 正交开口失衡 '+[large,small]);
  if(id==='正'||id==='后'){
   const angle=id==='正'?slope:-slope;
   console.log(id+'视两圈中心连线倾角',slope.toFixed(1)+'°');
   assert(angle>10&&angle<25,'正背倾角异常');
  }
  console.log(id+' · 开口面积比',(large/small).toFixed(4));
 }
 assert.deepEqual(stands.far.pos,[.264,1.63,6.32]);
 assert.deepEqual(stands.far.look,[0,hallY,0]);
 for(const [id,view] of Object.entries(stands)){
  if(id==='bite')continue;
  for(const aspect of [16/9,390/844]){
   const [large,small,slope]=openings(root.getObjectByName('衔尾蛇'),view,aspect);
   assert(small>22&&large/small<(id==='hall'?1.08:1.31),view.label+' 两圈开口失衡 '+[large,small]);
   const angle=id==='back'?-slope:slope;
   if(aspect>1)console.log(view.label,'两圈中心连线倾角',slope.toFixed(1)+'°');
   assert(angle>8&&angle<30,view.label+' 两圈倾角异常 '+slope);
   if(aspect>1)console.log(view.label,'两孔占轮廓面积',large.toFixed(2)+'%',small.toFixed(2)+'%');
  }
 }
 const box=new T.Box3().setFromObject(root.getObjectByName('衔尾蛇'),true);
 assert(box.min.y+hallY>3.25&&box.min.y+stageY>2.3,'吊饰净空不足');
 for(const [model,ceiling,centre,expectedY] of [[makeSerpent({compact}),11.28,3.96,hallY],[makeSerpent({compact,drop:10.125-3.13}),10.125,3.13,stageY]]){
  const installed=model.getObjectByName('衔尾蛇');
  assert(Math.abs(installed.position.y+centre-expectedY)<1e-6,'悬挂高度偏移');
  assert(Math.abs(new T.Box3().setFromObject(installed,true).min.y+centre-box.min.y-expectedY)<1e-5,'实景与单体净空不同');
  assert(Math.abs(new T.Box3().setFromObject(model,true).max.y+centre-ceiling)<.0001,'顶座未贴合');
 }
 console.log(compact?'轻量':'精细','单首咬合、网格、半扭转接缝和悬挂净空通过');
}
