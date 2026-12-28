// CPU half-space mesh cut at shared water datum. Only continuous bedrock.
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EP07BedrockCut=api})(globalThis,function(){'use strict';
function trim(T,g,plane){
 const src=g.attributes.position,attrs=g.attributes,ix=g.index;if(!ix)throw Error('indexed bedrock expected');
 let cutY=Math.fround(plane);if(cutY<plane)cutY=Math.fround(plane+Math.abs(plane)*1.2e-7); // inward ≤ submicron
 const out={},sizes={},index=[],edgeCache=new Map(),used=new Map(),segs=[];
 for(const [k,a] of Object.entries(attrs)){out[k]=[];sizes[k]=a.itemSize;}
 function srcPt(i){return Object.fromEntries(Object.entries(attrs).map(([k,a])=>[k,Array.from(a.array.slice(i*a.itemSize,(i+1)*a.itemSize))]));}
 function add(v){const i=out.position.length/3;for(const k in attrs)out[k].push(...v[k]);return i;}
 function copy(i){if(!used.has(i))used.set(i,add(srcPt(i)));return used.get(i);}
 function crossing(i,j){const key=i<j?i+','+j:j+','+i;if(edgeCache.has(key))return edgeCache.get(key);
   let a=srcPt(i),b=srcPt(j),t=(plane-a.position[1])/(b.position[1]-a.position[1]),v={};for(const k in attrs)v[k]=a[k].map((x,l)=>x+(b[k][l]-x)*t);v.position[1]=cutY;
   let id=add(v);edgeCache.set(key,id);return id;
 }
 const pos=i=>out.position.slice(3*i,3*i+3);
 for(let j=0;j<ix.count;j+=3){let ids=[ix.getX(j),ix.getX(j+1),ix.getX(j+2)],p=[],hit=[];for(let k=0;k<3;k++){let a=ids[k],b=ids[(k+1)%3],av=src.getY(a)>=plane,bv=src.getY(b)>=plane;if(av)p.push(copy(a));if(av!==bv){let id=crossing(a,b);p.push(id);hit.push(id);}}
   if(hit.length===2&&Math.hypot(pos(hit[0])[0]-pos(hit[1])[0],pos(hit[0])[2]-pos(hit[1])[2])>1e-5)segs.push(hit);
   for(let k=1;k+1<p.length;k++){let a=new T.Vector3(...pos(p[0])),b=new T.Vector3(...pos(p[k])),c=new T.Vector3(...pos(p[k+1]));if(b.sub(a).cross(c.sub(a)).lengthSq()>1e-14)index.push(p[0],p[k],p[k+1]);}
 }
 // Join actual section edges by geometric seam coordinate. Only duplicate seam vertices weld.
 let nodes=new Map(),edges=new Set(),key=id=>{let p=pos(id);return [Math.round(p[0]*1e5),Math.round(p[2]*1e5)].join(',');};
 for(let [a,b] of segs){let A=key(a),B=key(b);if(A===B)continue;let ek=[A,B].sort().join('|');if(edges.has(ek))continue;edges.add(ek);
  for(let [x,y,id] of [[A,B,a],[B,A,b]]){if(!nodes.has(x))nodes.set(x,{id,neighbors:[]});nodes.get(x).neighbors.push(y);}
 }
 let bad=[...nodes].filter(([k,v])=>v.neighbors.length!==2);if(bad.length)throw Error('non-manifold shoreline '+JSON.stringify(bad.slice(0,8)));
 let seen=new Set(),loops=[];for(const start of nodes.keys()){if(seen.has(start))continue;let list=[],cur=start,prev=null;do{if(seen.has(cur))throw Error('shoreline loop splits');seen.add(cur);list.push(nodes.get(cur).id);let n=nodes.get(cur).neighbors;let nx=n[0]===prev?n[1]:n[0];prev=cur;cur=nx;}while(cur!==start);loops.push(list);}
 // Existing islands are a single actual shoreline loop. Refuse holes/multiple loops instead of filling wrong terrain.
 if(loops.length!==1)throw Error('expected one waterline loop; actual '+loops.length);
 const capStart=index.length;
 for(let loop of loops){const v=loop.map(i=>{let p=pos(i);return new T.Vector2(p[0],p[2]);}),faces=T.ShapeUtils.triangulateShape(v,[]),ids=loop.map(i=>{let d={};for(const k in attrs)d[k]=out[k].slice(i*sizes[k],(i+1)*sizes[k]);d.normal=[0,-1,0];return add(d);});
  for(let f of faces){let a=v[f[0]],b=v[f[1]],c=v[f[2]],cross=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);if(cross<0)f=[f[0],f[2],f[1]];index.push(...f.map(i=>ids[i]));}
 }
 const dst=new T.BufferGeometry();for(const k in attrs)dst.setAttribute(k,new T.Float32BufferAttribute(out[k],sizes[k],attrs[k].normalized));dst.setIndex(index);dst.computeBoundingBox();dst.computeBoundingSphere();
 // Keep actual section edge indices from the clipped surface; used directly for foam instead of guessing a polygon.
 dst.userData={...g.userData,ep07WaterlineEdges:segs,ep07CutPlane:plane,ep07CapStart:capStart,ep07WaterlineLoop:loops[0]};
 return dst;
}
return{trim};});
