global.window=global;const T=global.THREE=require('./src/three.min.js');require('./src/characters');require('./src/water-gate');const assert=require('node:assert/strict');
const W=EP07OpeningWaterGate,cast=EP07Characters.create(T),frame=new T.Group(),world=new T.Group();
const actors=W.IDs.flatMap(id=>['orig:','mirror:'].map(s=>cast.make(s+id,world)));const c=W.create(T,frame,actors),stairMesh=W.build(T,frame),ray=new T.Raycaster();frame.updateWorldMatrix(true,true);const surfaces={upper:[],lower:[]};for(let f of ['upper','lower'])stairMesh.getObjectByName(f+' real water-entry flight').traverse(o=>{if(o.isMesh&&o.name.startsWith('tread '))surfaces[f].push(o)});c.start();
let n=0,nVert=0,penetration=0,stanceFloat=0,move=0,rayCount=0,rayFail=0,maxRay=0,rec={},minHead=Infinity,previous=new Map(),gaps=[];
for(let i=0;i<=552;i++){let t=i/30;let q=c.sample(t);
for(let r of q.rows){let rig=c.actor(r.id);W.applyActor(T,cast,rig,r,t);
const f=r.roll>Math.PI/2?'lower':'upper',sg=f==='lower'?-1:1,a=W.stair(f),active=W.stairFootOverride(T,r)!==null,native=cast.native(rig);
if(active){let dir=Math.cos(r.yaw)>=0?1:-1,g=dir*(r.local[2]-a.z0)/.32,k=Math.floor(g),stance=Math.abs(k)%2===0?1:-1;
 for(let side of [1,-1]){let foot=side===1?native.footL:native.footR,min=Infinity,where;foot.traverse(o=>{if(!o.visible||!o.isMesh)return;let p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){let v=o.localToWorld(new T.Vector3().fromBufferAttribute(p,j));if(v.z<a.z0)continue;let d=sg*(v.y-W.footHeight(f,v.z));nVert++;if(d<min){min=d;where=v.toArray()}}});
 if(min===Infinity)continue;n++;if(-min>penetration){penetration=-min;rec.pen={t,id:r.id,face:f,side,where,stance,min}}
 if(side===stance&&min>stanceFloat){stanceFloat=min;rec.float={t,id:r.id,face:f,side,where,stance,min}}
 if(side===stance&&Math.abs(min)>.012)gaps.push({t,id:r.id,sg,min,where});
 if(side===stance&&where[2]<20-.005){const p=new T.Vector3(...where);ray.set(p.clone().add(new T.Vector3(0,sg*.10,0)),new T.Vector3(0,-sg,0));ray.near=0;ray.far=.20;const hit=ray.intersectObjects(surfaces[f],false)[0];rayCount++;if(hit){const d=p.distanceTo(hit.point);maxRay=Math.max(maxRay,d);if(d>.002)rayFail++;}else rayFail++;}
 const w=foot.getWorldPosition(new T.Vector3()),key=r.id+side,old=previous.get(key);if(old&&i-old.i===1&&old.sg===sg){let d=w.distanceTo(old.w);if(d>move){move=d;rec.move={t,id:r.id,face:f,side,d,old:old.w.toArray(),now:w.toArray()}}}previous.set(key,{w,i,sg});
 }
}
}
}
console.log(JSON.stringify({footFrames:n,vertices:nVert,penetration,stanceFloat,move,rayCount,rayFail,maxRay,stanceGaps:gaps.length,examples:gaps.slice(0,5),rec}));
assert(penetration<.012,'actual shoe penetration exceeds12mm');assert(stanceFloat<.025,'stance foot not grounded');assert(move<.20,'adjacent foot step too large');assert(rayFail===0,'actual triangle tread support missing');
