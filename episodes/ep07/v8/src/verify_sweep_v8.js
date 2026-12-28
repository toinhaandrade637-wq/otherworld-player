// Conservative actual geometry sweep. Each pier/island triangle's projected
// radial interval is tested against the real vessel's full swept annulus;
// vertical interval overlaps must also exist. A reported hit means possible
// collision requiring inspection, never a false proof that all triangles hit
// the exact hull section at the same y. Zero candidates is a separation proof.
const fs=require('fs'),vm=require('vm'),T=require('./three.min.js');global.window=global;global.THREE=T;require('./materials.js');require('./ship.js');
const R=410,ship=buildShip({THREE:T}),root=ship.group;root.updateMatrixWorld(true,true);
const tmp=new T.Vector3(),im=new T.Matrix4(),mat=new T.Matrix4(),bb=new T.Box3();
const radial=(x,z)=>Math.hypot(x,R+z);
let outer=-Infinity,inner=Infinity,ymin=Infinity,ymax=-Infinity,outerAt=null,innerAt=null,shipVertices=0;
root.traverseVisible(o=>{if(!o.isMesh)return;const g=o.geometry,pa=g.attributes.position,n=o.isInstancedMesh?o.count:1;for(let j=0;j<n;j++){if(o.isInstancedMesh){o.getMatrixAt(j,im);mat.multiplyMatrices(o.matrixWorld,im);}else mat.copy(o.matrixWorld);for(let i=0;i<pa.count;i++){tmp.fromBufferAttribute(pa,i).applyMatrix4(mat);let r=radial(tmp.x,tmp.z);if(r>outer){outer=r;outerAt={name:o.name,p:tmp.toArray()}}if(r<inner){inner=r;innerAt={name:o.name,p:tmp.toArray()}}ymin=Math.min(ymin,tmp.y);ymax=Math.max(ymax,tmp.y);shipVertices++;}}});
const shipBounds={R,outer,inner,ymin,ymax,outerAt,innerAt,shipVertices,anchors:{length:ship.anchors.shipLength,beam:ship.anchors.shipBeam,offset:ship.anchors.physicalCenterLocal}};
console.log('SHIP',JSON.stringify(shipBounds));
function load(p){vm.runInThisContext(fs.readFileSync(require('path').join(__dirname,p),'utf8'),{filename:p});return buildIsland;}
const old=load('../v7_integrated/islands.js'),candidate=load('islands.js');
function segDist(ax,az,bx,bz){az+=R;bz+=R;let dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,-(ax*dx+az*dz)/(dx*dx+dz*dz||1)));return Math.hypot(ax+t*dx,az+t*dz);}
function minAR(b){let x=b.min.x>0?b.min.x:b.max.x<0?b.max.x:0,z=b.min.z+R>0?b.min.z+R:b.max.z+R<0?b.max.z+R:0;return Math.hypot(x,z);}
function maxAR(b){return Math.max(...[b.min.x,b.max.x].flatMap(x=>[b.min.z,b.max.z].map(z=>radial(x,z))));}
function audit(factory,s,face,tag){
 const o=factory({THREE:T},s,face),g=o.group;g.position.y=face==='A'?1.25:-2.45;g.rotation.z=face==='A'?0:Math.PI;g.updateMatrixWorld(true,true);
 let candidates=0,count=0,minClear=Infinity,first=null,examples=[],objects=0;
 g.traverseVisible(o=>{if(!o.isMesh||!o.geometry)return;const geo=o.geometry,pa=geo.attributes.position;if(!pa)return;geo.computeBoundingBox();const n=o.isInstancedMesh?o.count:1;
 for(let j=0;j<n;j++){
  if(o.isInstancedMesh){o.getMatrixAt(j,im);mat.multiplyMatrices(o.matrixWorld,im);}else mat.copy(o.matrixWorld);
  bb.copy(geo.boundingBox).applyMatrix4(mat);if(bb.min.y>ymax||bb.max.y<ymin)continue;
  const rr1=minAR(bb),rr2=maxAR(bb);if(rr2<inner){continue;}if(rr1>outer){minClear=Math.min(minClear,rr1-outer);continue;}
  candidates++;let ntri=0;const P=[];for(let i=0;i<pa.count;i++)P.push(tmp.fromBufferAttribute(pa,i).applyMatrix4(mat).toArray());
  const ix=geo.index,nn=ix?ix.count:pa.count;
  for(let k=0;k<nn;k+=3){let a=P[ix?ix.getX(k):k],b=P[ix?ix.getX(k+1):k+1],c=P[ix?ix.getX(k+2):k+2];const yy0=Math.min(a[1],b[1],c[1]),yy1=Math.max(a[1],b[1],c[1]);if(yy0>ymax||yy1<ymin)continue;
   let lo=Math.min(segDist(a[0],a[2],b[0],b[2]),segDist(b[0],b[2],c[0],c[2]),segDist(c[0],c[2],a[0],a[2])),hi=Math.max(radial(a[0],a[2]),radial(b[0],b[2]),radial(c[0],c[2]));if(lo>outer||hi<inner){if(lo>outer)minClear=Math.min(minClear,lo-outer);continue;}
   ntri++;count++;
  }
  if(ntri){objects++;if(examples.length<8)examples.push({name:o.name,material:o.material?.name||'',instance:j,center:bb.getCenter(new T.Vector3()).toArray(),bounds:{min:bb.min.toArray(),max:bb.max.toArray()},radial:[rr1,rr2],triangles:ntri});}
 }
 });
 let r={tag,s,face,candidates,potentialTriangles:count,potentialObjects:objects,minSeparatedClearance:minClear,examples};console.log(JSON.stringify(r));return r;
}
const results=[];for(let s=1;s<=6;s++)for(let face of ['A','B']){results.push(audit(candidate,s,face,'V8 integrated'));}
for(let face of ['A','B'])results.push(audit(old,3,face,'baseline3'));
console.log('RESULT',JSON.stringify({shipBounds,results}));
