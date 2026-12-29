/* Actual native hand/control surface witness, V41 meter-rigid candidate.
 * Both directions use the actual vertex buffers (not a shadowed hand buffer).
 * BVH prunes exact triangle distances and tests closed connected shell volumes.
 * Open decorative surfaces contribute distance but not fictitious interior.
 */
(function(G){'use strict';function create(T,blade){
 const V=(...a)=>new T.Vector3(...a),Q=V(),ray=new T.Ray(V(),V(.925,.289,.238).normalize()),hit=V(),cache=new WeakMap();
 function topology(geo){let old=cache.get(geo);if(old)return old;const a=geo.attributes.position,I=geo.index,N=I?I.count:a.count,vs=[],lookup=new Map(),f=[],link=[],edges=new Map();const key=p=>p.toArray().map(x=>Math.round(x*1e7)).join('/');
  function vertex(j){const p=V().fromBufferAttribute(a,j),k=key(p);if(lookup.has(k))return lookup.get(k);const n=vs.length;vs.push(p);lookup.set(k,n);return n;}
  function root(i){while(link[i]!==i){link[i]=link[link[i]];i=link[i];}return i;}
  function join(a,b){a=root(a);b=root(b);if(a!==b)link[a]=b;}
  for(let i=0;i<N;i+=3){const ids=[0,1,2].map(j=>vertex(I?I.getX(i+j):i+j));if(new Set(ids).size<3)continue;const t=new T.Triangle(...ids.map(j=>vs[j]));if(t.getArea()<1e-12)continue;const n=f.length;link.push(n);f.push({ids});for(let k=0;k<3;k++){const i=ids[k],j=ids[(k+1)%3],e=i<j?i+'|'+j:j+'|'+i;let ar=edges.get(e);if(!ar)edges.set(e,ar=[]);if(ar.length)join(n,ar[0]);ar.push(n);}}
  const closed=new Map();for(let i=0;i<f.length;i++){f[i].comp=root(i);closed.set(f[i].comp,true);}for(const ar of edges.values())if(ar.length!==2)closed.set(root(ar[0]),false);
  old={vs,f,closed,closedCount:[...closed.values()].filter(Boolean).length};cache.set(geo,old);return old;
 }
 function makeTree(tris){if(!tris.length)return null;const B=new T.Box3().makeEmpty();for(const t of tris)B.union(t.b);if(tris.length<=9)return{b:B,items:tris};const ext=B.getSize(V()),ax=ext.x>ext.y&&ext.x>ext.z?'x':ext.y>ext.z?'y':'z';tris.sort((a,b)=>(a.b.min[ax]+a.b.max[ax])-(b.b.min[ax]+b.b.max[ax]));const k=tris.length>>1;return{b:B,L:makeTree(tris.slice(0,k)),R:makeTree(tris.slice(k))};}
 function build(top,m=null){const v=top.vs.map(x=>m?x.clone().applyMatrix4(m):x),rows=top.f.map(o=>{const t=new T.Triangle(...o.ids.map(i=>v[i]));return{t,b:new T.Box3().setFromPoints([t.a,t.b,t.c]),comp:o.comp};});return{v,tree:makeTree(rows),closed:top.closed,closedCount:top.closedCount};}
 function boxD(B,p){let dx=Math.max(B.min.x-p.x,0,p.x-B.max.x),dy=Math.max(B.min.y-p.y,0,p.y-B.max.y),dz=Math.max(B.min.z-p.z,0,p.z-B.max.z);return dx*dx+dy*dy+dz*dz;}
 function nearest(n,p,best=Infinity){if(!n||boxD(n.b,p)>=best)return best;if(n.items){for(const q of n.items){if(boxD(q.b,p)>=best)continue;q.t.closestPointToPoint(p,Q);best=Math.min(best,p.distanceToSquared(Q));}return best;}const l=boxD(n.L.b,p),r=boxD(n.R.b,p);return l<r?nearest(n.R,p,nearest(n.L,p,best)):nearest(n.L,p,nearest(n.R,p,best));}
 function inside(b,p){if(!b.tree?.b.containsPoint(p)||!b.closedCount)return false;ray.origin.copy(p);const hits=new Map();function go(n){if(!n||!ray.intersectsBox(n.b))return;if(n.items){for(const q of n.items){if(!b.closed.get(q.comp)||!ray.intersectsBox(q.b))continue;const h=ray.intersectTriangle(q.t.a,q.t.b,q.t.c,false,hit);if(!h)continue;const d=p.distanceTo(h);if(d<=1e-7)continue;let ar=hits.get(q.comp);if(!ar)hits.set(q.comp,ar=[]);if(!ar.some(x=>Math.abs(x-d)<1e-6))ar.push(d);}}else{go(n.L);go(n.R);}}go(b.tree);return [...hits.values()].some(q=>q.length%2===1);}
 const tool=build(topology(blade.geometry)),poseCache=new WeakMap();
 function direction(A,B){let gap=Infinity,pen=0,nearN=0,insideN=0,closestP=null;
  for(const p of A.v){const box=boxD(B.tree.b,p),needInterior=box===0;if(box>Math.max(.003*.003,gap*gap)&&!needInterior)continue;
   const d=Math.sqrt(nearest(B.tree,p));if(d<gap){gap=d;closestP=p.toArray();}if(d<.003)nearN++;if(needInterior&&d>1e-6&&inside(B,p)){insideN++;pen=Math.max(pen,d);}}
  return {gap,pen,nearN,insideN,closestP};}
 function measure(mesh){if(!mesh?.geometry||!tool.tree)return{gap:Infinity,maxPenetration:Infinity,reversePenetration:Infinity,insideN:0,nearN:0,reason:'actual mesh absent'};
  mesh.updateWorldMatrix(true,false);blade.updateWorldMatrix(true,false);
  const scale=blade.getWorldScale(V());if(Math.max(Math.abs(Math.abs(scale.x)-1),Math.abs(Math.abs(scale.y)-1),Math.abs(Math.abs(scale.z)-1))>.0001)return{gap:Infinity,maxPenetration:Infinity,reversePenetration:Infinity,insideN:0,nearN:0,reason:'tool geometry not meter-rigid'};
  const m=blade.matrixWorld.clone().invert().multiply(mesh.matrixWorld),cached=poseCache.get(mesh),version=mesh.geometry.attributes.position.version;
  // Repeat samples reuse an exact geometric result only when the actual
  // native relative pose and geometry are unchanged to 10 nanometres.
  if(cached?.geometry===mesh.geometry&&cached.version===version&&m.elements.every((x,i)=>Math.abs(x-cached.m[i])<1e-8))return cached.value;
  const hand=build(topology(mesh.geometry),m),a=direction(hand,tool),b=direction(tool,hand);
  const value={gap:Math.min(a.gap,b.gap),forwardGap:a.gap,reverseGap:b.gap,maxPenetration:a.pen,reversePenetration:b.pen,insideN:a.insideN,nearN:a.nearN,reverseInsideN:b.insideN,reverseNearN:b.nearN,closestP:a.closestP,closedToolShells:tool.closedCount,closedHandShells:hand.closedCount};poseCache.set(mesh,{geometry:mesh.geometry,version,m:m.elements.slice(),value});return value;
 }
 function hand(native,side='R'){const p=native?.[side==='L'?'handL':'handR']?.parent;if(!p)return{ok:false};const ms=p.children.filter(o=>o.isMesh),palm=ms.find(o=>/palm$/.test(o.name)),finger=ms.find(o=>/fingers$/.test(o.name));if(!palm||!finger)return{ok:false};const a=measure(palm),b=measure(finger);return{ok:a.closedToolShells>0&&a.closedHandShells>0&&b.closedHandShells>0&&a.gap<=.003&&b.gap<=.003&&Math.max(a.maxPenetration,b.maxPenetration,a.reversePenetration,b.reversePenetration)<=.0025,palm:a,fingers:b};}
 return{measure,hand};
}
G.EP07KeyContactV40={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07KeyContactV40})(typeof window!=='undefined'?window:globalThis);
