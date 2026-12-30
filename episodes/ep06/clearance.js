// Continuous, double-sided collision against the assembled Three.js meshes.
// The scene owner updates matrixWorld after animating the rigs. No second
// collision model to keep in sync with shutters, benches, boats or tide.
import * as T from 'three';

const clamp=x=>Math.max(0,Math.min(1,x));
const u=new T.Vector3(),v=new T.Vector3(),w=new T.Vector3();
// Closest points of two finite segments, with parallel and zero-length cases.
function edges(a,b,c,d){
 u.subVectors(b,a);v.subVectors(d,c);w.subVectors(a,c);
 const A=u.lengthSq(),B=u.dot(v),C=v.lengthSq(),D=u.dot(w),E=v.dot(w);
 const det=A*C-B*B;
 let s=det>1e-14*A*C?clamp((B*E-C*D)/det):0;
 const t=C?clamp((B*s+E)/C):0;
 s=A?clamp((B*t-D)/A):0;
 return w.addScaledVector(u,s).addScaledVector(v,-t).lengthSq()
}
const ray=new T.Ray(),point=new T.Vector3();
function near(a,b,face,r2){
 const len=a.distanceToSquared(b);
 if(len){
  ray.origin.copy(a);ray.direction.subVectors(b,a).normalize();
  if(ray.intersectTriangle(face.a,face.b,face.c,false,point)&&point.distanceToSquared(a)<=len)return true
 }
 return face.closestPointToPoint(a,point).distanceToSquared(a)<r2||
  face.closestPointToPoint(b,point).distanceToSquared(b)<r2||
  edges(a,b,face.a,face.b)<r2||edges(a,b,face.b,face.c)<r2||edges(a,b,face.c,face.a)<r2
}
function crosses(face,patch,r2){
 const {a,b,c}=face;
 return near(a,b,patch,r2)||near(b,c,patch,r2)||near(c,a,patch,r2)
}
const put=(v,p)=>p.isVector3?v.copy(p):v.fromArray(p);
const gridThreshold=48*3;

export function clearance(k){
 const blocks=new WeakMap(),bounds=new WeakMap(),live=new Set((k.eyes||[]).map(e=>e.who));
 // route.clear owns character-to-character movement, carried baskets and
 // seating transitions. They remain solid for the independent camera.
 for(const name of ['借筐','秤铺凳','置换凳','亲登笔','纪衡 · 私人押条'])live.add(k.root.getObjectByName(name));
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),D=new T.Vector3(),end=new T.Vector3();
 const face=new T.Triangle(),left=new T.Triangle(A,B,C),right=new T.Triangle(A,C,D);
 const box=new T.Box3(),local=new T.Box3(),area=new T.Box3(),matrix=new T.Matrix4(),inverse=new T.Matrix4();
 const normal=new T.Vector3();
 let best,r2,walk,span,last,ignore;
 // The upright capsule axis sweeps a rectangle. Test its edges against the
 // triangle *and* vice versa, including large faces with no nearby vertices.
 function test(){
  if(walk){
   if(Math.max(face.a.y,face.b.y,face.c.y)<=.045)return;
   if(near(A,B,face,r2)||near(B,C,face,r2)||near(C,D,face,r2)||near(D,A,face,r2)||
      (span&&(crosses(face,left,r2)||crosses(face,right,r2))))best=0;
   return
  }
  if(!near(A,end.lerpVectors(A,B,best),face,r2))return;
  // A moving rig can contact a stationary lens. Allow a separating motion
  // without ever allowing motion through the other side of that face.
  face.closestPointToPoint(A,point);
  if(span&&A.distanceToSquared(point)<r2&&u.subVectors(A,point).dot(v.subVectors(B,A))>0)return;
  let lo=0,hi=best;
  for(let i=0;i<22&&span*(hi-lo)>.0001;i++){
   const mid=(lo+hi)*.5;
   if(near(A,end.lerpVectors(A,B,mid),face,r2))hi=mid;
   else lo=mid
  }
  best=lo;
  end.lerpVectors(A,B,best);face.closestPointToPoint(end,point);
  normal.subVectors(end,point).normalize()
 }
 // A second, local grid for long merged walls and decks. Keep indices
 // only, sharing the source positions across every instance. Very large
 // faces live in a short overflow list, never just their centre cell.
 function partition(p,ix,n){
  const row={version:p.version,cells:new Map(),wide:[]};
  for(let j=0;j<n;j+=3){
   const a=ix?ix[j]:j,b=ix?ix[j+1]:j+1,c=ix?ix[j+2]:j+2;
   const x0=bin(Math.min(p.getX(a),p.getX(b),p.getX(c))),x1=bin(Math.max(p.getX(a),p.getX(b),p.getX(c)));
   const z0=bin(Math.min(p.getZ(a),p.getZ(b),p.getZ(c))),z1=bin(Math.max(p.getZ(a),p.getZ(b),p.getZ(c)));
   if((x1-x0+1)*(z1-z0+1)>32){row.wide.push(j);continue}
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
    const id=key(x,z);
    if(!row.cells.has(id))row.cells.set(id,[]);
    row.cells.get(id).push(j)
   }
  }
  for(const [id,list] of row.cells)row.cells.set(id,Uint32Array.from(list));
  return row
 }
 function triangles(p,ix,n,list){
  for(let i=0;i<n&&best;i+=list?1:3){
   const j=list?list[i]:i,a=ix?ix[j]:j,b=ix?ix[j+1]:j+1,c=ix?ix[j+2]:j+2;
   if(list){
    const lo=local.min,hi=local.max;
    if(Math.min(p.getY(a),p.getY(b),p.getY(c))>hi.y||Math.max(p.getY(a),p.getY(b),p.getY(c))<lo.y||
       Math.min(p.getX(a),p.getX(b),p.getX(c))>hi.x||Math.max(p.getX(a),p.getX(b),p.getX(c))<lo.x||
       Math.min(p.getZ(a),p.getZ(b),p.getZ(c))>hi.z||Math.max(p.getZ(a),p.getZ(b),p.getZ(c))<lo.z)continue
   }
   face.a.fromBufferAttribute(p,a).applyMatrix4(matrix);
   face.b.fromBufferAttribute(p,b).applyMatrix4(matrix);
   face.c.fromBufferAttribute(p,c).applyMatrix4(matrix);
   if(box.makeEmpty().expandByPoint(face.a).expandByPoint(face.b).expandByPoint(face.c).intersectsBox(area))test()
  }
 }
 function inspect(g,p,ix,n){
  const b=g.boundingBox;
  if(n<=gridThreshold||Math.max(b.max.x-b.min.x,b.max.z-b.min.z)<3)return triangles(p,ix,n);
  let row=blocks.get(g);
  if(!row||row.version!==p.version){
   row=partition(p,ix,n);blocks.set(g,row)
  }
  local.copy(area).applyMatrix4(inverse.copy(matrix).invert()).expandByScalar(1e-6).intersect(b);
  triangles(p,ix,row.wide.length,row.wide);
  const x1=bin(local.max.x),z1=bin(local.max.z);
  for(let x=bin(local.min.x);x<=x1&&best;x++)for(let z=bin(local.min.z);z<=z1&&best;z++){
   const list=row.cells.get(key(x,z));if(list)triangles(p,ix,list.length,list)
  }
 }
 // Cache only rigid scenery. userData.live is also the batching boundary
 // used by kit.batch, so no moving prop ever ends up in a frozen cell.
 const cells=new Map(),moving=[],wide=[];
 const bin=v=>Math.floor(v/2),key=(x,z)=>x+65536*z;
 let epoch=0;
 function solid(o){
  const m=o.material;
  return o.isMesh&&o.geometry.attributes.position&&m.visible&&(!k.halo||m.map!==k.halo)&&!(m.alphaTest>.2)
 }
 function atInstance(o,i){
  if(o.isInstancedMesh){o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld)}
  else matrix.copy(o.matrixWorld)
 }
 function build(o){
  if(o.userData.live){moving.push(o);return}
  if(solid(o)){
   const g=o.geometry;
   if(!g.boundingBox)g.computeBoundingBox();
   for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
    atInstance(o,i);
    const b=g.boundingBox.clone().applyMatrix4(matrix),entry={o,i,b,seen:0};
    const x0=bin(b.min.x),x1=bin(b.max.x),z0=bin(b.min.z),z1=bin(b.max.z);
    if((x1-x0+1)*(z1-z0+1)>64){wide.push(entry);continue}
    for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
     const id=key(x,z);if(!cells.has(id))cells.set(id,[]);
     cells.get(id).push(entry)
    }
   }
  }
  for(const child of o.children)build(child)
 }
 build(k.root);
 function examine(o){
  const g=o.geometry,p=g.attributes.position,ix=g.index?.array,before=best;
  inspect(g,p,ix,ix?ix.length:p.count);
  if(best<before)last=o.name||o.parent?.name||o.id
 }
 function inView(o){
  for(let p=o;p;p=p.parent)if(!p.visible)return false;
  return true
 }
 function visitCell(entries){
  if(!entries)return;
  for(const e of entries){
   if(!best)return;
   if(e.seen===epoch)continue;
   e.seen=epoch;
   if(!area.intersectsBox(e.b)||!inView(e.o))continue;
   atInstance(e.o,e.i);examine(e.o)
  }
 }
 function visit(o){
  if(!best||!o.visible||ignore&&live.has(o))return;
  if(solid(o)){
   const g=o.geometry,p=g.attributes.position;
   if(!g.boundingBox||bounds.get(g)!==p.version){g.computeBoundingBox();bounds.set(g,p.version)}
   for(let i=0;i<(o.isInstancedMesh?o.count:1)&&best;i++){
    atInstance(o,i);
    if(box.copy(g.boundingBox).applyMatrix4(matrix).intersectsBox(area))examine(o)
   }
  }
  for(const child of o.children)visit(child)
 }
 function run(radius,body,follow=false){
  epoch++;ignore=body||follow;
  best=1;walk=body;last=null;span=A.distanceTo(B);r2=radius*radius;
  area.makeEmpty().expandByPoint(A).expandByPoint(B);
  if(body){
   C.copy(B);D.copy(A);D.y=C.y=1.89-radius;
   area.expandByPoint(C).expandByPoint(D)
  }
  area.expandByScalar(radius);
  if(body)area.min.y=.045; // Same board/nail allowance as audit-mesh.
  visitCell(wide);
  const x1=bin(area.max.x),z1=bin(area.max.z);
  for(let x=bin(area.min.x);x<=x1&&best;x++)for(let z=bin(area.min.z);z<=z1&&best;z++)visitCell(cells.get(key(x,z)));
  for(const o of moving)if(best&&inView(o))visit(o);
  return best
 }
 function camera(a,b,r=.1,follow=false){put(A,a);put(B,b);return run(r,false,follow)}
 function body(a,b){
  A.set(a[0],.30,a[1]);B.set(b[0],.30,b[1]);return run(.30,true)===1
 }
 function slide(a,b,r=.1,follow=false){
  const from=put(new T.Vector3(),a),to=put(new T.Vector3(),b),delta=new T.Vector3();
  for(let i=0;i<3;i++){
   const f=camera(from,to,r,follow);
   if(f===1)return to.toArray();
   from.lerp(to,Math.max(0,f-.0005/Math.max(span,1e-7)));
   delta.subVectors(to,from).projectOnPlane(normal);
   if(delta.lengthSq()<1e-8)break;
   to.addVectors(from,delta)
  }
  return from.toArray()
 }
 return {camera,body,slide,get obstacle(){return last}}
}
