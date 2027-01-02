// Offline geometry regression. Node 22.15+ uses the same Three.js as the player.
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
const vendor=new URL('../../assets/props/vendor/three-r170/three.module.min.js',import.meta.url);
registerHooks({resolve(s,ctx,next){return next(s==='three'?vendor.href:s,ctx)}});
const T=await import('three');
const {makeSerpent,section,suspension,length}=await import('./serpent.js');
const V=()=>new T.Vector3();
const at=(a,i)=>V().fromBufferAttribute(a,i);
const start=section(0),end=section(length);
assert(start.p.distanceTo(end.p)<1e-7&&start.tangent.dot(end.tangent)>.99999,'首尾中心线不连续');
assert(start.w.dot(end.w)<-.99999&&start.n.dot(end.n)<-.99999,'衔接处未转过半圈');

// Sample the swollen body, not just the centre line. Exclude neighbours
// less than 1/15th of a lap apart when measuring the two crossing runs.
const N=2400,frames=Array.from({length:N},(_,i)=>section(i*length/N));
let clearance=Infinity;
for(const [i,a] of frames.entries()){
 const b=frames[(i+1)%N];
 assert(a.width>=a.depth&&a.depth>0);
 assert(a.tangent.angleTo(b.tangent)*a.width<a.p.distanceTo(b.p),'弯曲半径小于横截面');
 for(let k=i+N/15;k<Math.min(N,i+N-N/15);k++){
  const f=frames[k];
  clearance=Math.min(clearance,a.p.distanceTo(f.p)-a.width-f.width);
 }
}
assert(clearance>.09,'交叉处间隔不足');
assert.equal(suspension.length,2);
const [left,right]=suspension.map(s=>s.surface);
assert(left.x<-.86&&right.x>.86&&right.y-left.y>.7,'两侧悬点失去高低差');
for(const {surface} of suspension){
 const cable=new T.Line3(surface.clone().setY(surface.y+.068),surface.clone().setY(7.32));
 for(const f of frames){
  const gap=cable.closestPointToPoint(f.p,true,V()).distanceTo(f.p)-f.width-.0045;
  assert(gap>.035,'吊绳碰到蛇身');
 }
}
console.log('悬点高差 %s m，交叉净距保守估值 %s m',(right.y-left.y).toFixed(3),clearance.toFixed(3));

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
for(const compact of [false,true]){
 const root=makeSerpent({compact});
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
 const box=new T.Box3().setFromObject(root.getObjectByName('衔尾蛇'),true);
 assert(box.min.y+3.96>3.25&&box.min.y*1.25+3.13>2.3,'吊饰净空不足');
 for(const [model,ceiling,centre] of [[root,11.28,3.96],[makeSerpent({compact,scale:1.25,drop:10.125-3.13}),10.125,3.13]]){
  assert(Math.abs(new T.Box3().setFromObject(model,true).max.y+centre-ceiling)<.0001,'顶座未贴合');
 }
 console.log(compact?'轻量':'精细','单首咬合、网格、半扭转接缝和悬挂净空通过');
}
