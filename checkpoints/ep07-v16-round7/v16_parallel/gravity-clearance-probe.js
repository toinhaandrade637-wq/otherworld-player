'use strict';
// Physical feasibility probe only. Existing ship meshes, no new gravity
// lore, no camera teleport, no movement/score. Candidate half-turn corridor
// would preserve identity and continuously rotate support normal.
// The 1.72m capsule extends away from the water gravity plane at each end.
const path=require('node:path'),base=path.resolve(process.argv[2]||'../v15_integrated'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;require(base+'/ship.js');
const ship=buildShip({THREE:T}).group;ship.updateMatrixWorld(true);
let cells=new Map(),triangles=0;const cell=.45;
function add(t,bb){let ix0=Math.floor(bb.min.x/cell),ix1=Math.floor(bb.max.x/cell),iy0=Math.floor(bb.min.y/cell),iy1=Math.floor(bb.max.y/cell),iz0=Math.floor(bb.min.z/cell),iz1=Math.floor(bb.max.z/cell);for(let x=ix0;x<=ix1;x++)for(let y=iy0;y<=iy1;y++)for(let z=iz0;z<=iz1;z++){let k=x+','+y+','+z;(cells.get(k)||cells.set(k,[]).get(k)).push(t);}}
ship.traverse(o=>{if(!o.isMesh||!o.geometry||!o.visible)return;let p=o.geometry.attributes.position,idx=o.geometry.index;if(!p)return;let count=idx?idx.count:p.count;
 for(let i=0;i+2<count;i+=3){let get=k=>new T.Vector3().fromBufferAttribute(p,idx?idx.getX(k):k).applyMatrix4(o.matrixWorld),a=get(i),b=get(i+1),c=get(i+2);let bb=new T.Box3().setFromPoints([a,b,c]);if(bb.max.y<-4.3||bb.min.y>3.2||bb.max.z<-1.5||bb.min.z>6.1)continue;
  const tri=new T.Triangle(a,b,c);if(tri.getArea()<1e-10)continue;add({tri,name:o.parent?.name||o.name||'unnamed'},bb);triangles++;
 }
});
let scratch=new T.Vector3();
function hit(p,r=.235){let ix0=Math.floor((p.x-r)/cell),ix1=Math.floor((p.x+r)/cell),iy0=Math.floor((p.y-r)/cell),iy1=Math.floor((p.y+r)/cell),iz0=Math.floor((p.z-r)/cell),iz1=Math.floor((p.z+r)/cell);
 let seen=new Set();
 for(let x=ix0;x<=ix1;x++)for(let y=iy0;y<=iy1;y++)for(let z=iz0;z<=iz1;z++)for(let t of cells.get(x+','+y+','+z)||[]){if(seen.has(t))continue;seen.add(t);if(t.tri.closestPointToPoint(p,scratch).distanceToSquared(p)<r*r-1e-7)return t.name;}return null;
}
let rows=[];for(let x0 of [-12,-9,-6,-3,0,3,6,9,12])for(let zc of [1.6,2.25,3.1])for(let sign of [-1,1]){
 let blocked=0,first=null;for(let i=0;i<=60;i++){let u=i/60,theta=Math.PI*u,up=new T.Vector3(0,Math.cos(theta),sign*Math.sin(theta)),foot=new T.Vector3(x0+2.8*u,-.60+1.85*up.y,zc+1.85*up.z);
  let responsible=null;for(let h of [.28,.48,.68,.88,1.08,1.28,1.45]){let p=foot.clone().addScaledVector(up,h),n=hit(p);if(n){responsible=n;break;}}
  if(responsible){blocked++;if(!first)first={u,foot:foot.toArray(),responsible};}
 }
 rows.push({x0,zc,sign,blocked,first});
}
rows.sort((a,b)=>a.blocked-b.blocked);console.log(JSON.stringify({triangles,paths:rows.length,samplePerPath:61,bodySphereSamples:7,clearPaths:rows.filter(r=>r.blocked===0).length,best:rows.slice(0,12)},null,2));
