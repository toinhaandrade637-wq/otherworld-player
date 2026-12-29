/* Physically connected, non-scoring island route network. No synthetic
 * surfaces or warps. Graph aids entry and QA; WASD remains unconstrained on
 * actual mesh through EP07IslandNav.move. */
(function(g,f){const m=f();g.EP07IslandRouteNetwork=m;if(typeof module==='object'&&module.exports)module.exports=m;})(globalThis,function(){'use strict';
const horizontal=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function legalSegment(nav,a,b,step=.065,strictElevation=true){
 const n=Math.max(1,Math.ceil(horizontal(a,b)/step));let last=a.slice(),positions=[];
 for(let i=1;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[2]+(b[2]-a[2])*i/n,r=nav.legal(x,last[1],z);if(!r.ok)return {ok:false,last,blocked:r,positions};last=r.position;positions.push(last.slice());}
 if(strictElevation&&Math.abs(last[1]-b[1])>.18)return {ok:false,last,positions,blocked:{code:'wrong_elevation'}};
 return {ok:true,last,positions};
}
function build(nav,paths,options={}){
 const cell=options.cell||.8,sample=options.sample||.65,join=options.join||.75,nodes=[],adj=[],uf=[],grid=new Map(),exact=new Map(),outcomes=[];
 function find(i){while(uf[i]!==i){uf[i]=uf[uf[i]];i=uf[i];}return i;}
 function key(x,z){return Math.floor(x/cell)+','+Math.floor(z/cell);}
 function add(p){const k0=p.map(v=>Math.round(v*1000)).join(',');if(exact.has(k0))return exact.get(k0);const n=nodes.length;exact.set(k0,n);nodes.push(p.slice());adj.push([]);uf.push(n);const k=key(p[0],p[2]),a=grid.get(k)||[];a.push(n);grid.set(k,a);return n;}
 function edge(i,j){if(i===j||adj[i].some(x=>x.to===j))return;const w=horizontal(nodes[i],nodes[j]);adj[i].push({to:j,w});adj[j].push({to:i,w});uf[find(i)]=find(j);}
 function point(p){return Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);}
 for(let {name,points} of paths){
  const result={name,points:[],blocked:null};outcomes.push(result);
  if(!points?.every(point)||points.length<2){result.blocked={code:'invalid_route'};continue;}
  let r=nav.legal(points[0][0],points[0][1],points[0][2],true);if(!r.ok){result.blocked=r;continue;}
  let previous=r.position,id=add(previous);result.points.push(id);
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(horizontal(a,b)/sample));let fail=false;
   for(let j=1;j<=n;j++){const target=a.map((v,k)=>v+(b[k]-v)*j/n),seg=legalSegment(nav,previous,target,.065,j===n);
    if(!seg.ok){result.blocked={...seg.blocked,point:target,last:seg.last};fail=true;break;}
    const next=add(seg.last);edge(id,next);result.points.push(next);id=next;previous=seg.last;
   }if(fail)break;
  }
  result.end=result.points.length?result.points.at(-1):null;
 }
 // Link physically intersecting/adjacent route lines, never connect merely by
 // a matching x/z coordinate on different levels. Both ways must walk.
 let joins=0;
 for(let i=0;i<nodes.length;i++){
  const a=nodes[i],gx=Math.floor(a[0]/cell),gz=Math.floor(a[2]/cell);
  for(let x=gx-1;x<=gx+1;x++)for(let z=gz-1;z<=gz+1;z++)for(let j of grid.get(x+','+z)||[]){
   if(j<=i||find(i)===find(j)||adj[i].some(v=>v.to===j))continue;const b=nodes[j];if(horizontal(a,b)>join||Math.abs(a[1]-b[1])>.20)continue;
   const f=legalSegment(nav,a,b),r=legalSegment(nav,b,a);if(f.ok&&r.ok){edge(i,j);joins++;}
  }
 }
 function nearest(p,maxDistance=Infinity){let best=null;for(let i=0;i<nodes.length;i++){const d=dist(p,nodes[i]);if(d<=maxDistance&&(!best||d<best.d))best={id:i,d,p:nodes[i]};}return best;}
 function component(start){const visited=new Set([start]),parent=new Map(),q=[start];for(let i=0;i<q.length;i++)for(let e of adj[q[i]])if(!visited.has(e.to)){visited.add(e.to);q.push(e.to);parent.set(e.to,q[i]);}return {visited,parent};}
 function route(from,to,comp=component(from)){if(!comp.visited.has(to))return null;let ids=[to];while(ids[0]!==from){let prev=comp.parent.get(ids[0]);if(prev===undefined)return null;ids.unshift(prev);}return ids.map(i=>nodes[i]);}
 return{nodes,adj,outcomes,joins,nearest,component,route};
}
function walk(nav,points){
 if(!nav.position||!points?.length)return {ok:false,code:'missing_spawn'};
 let count=0,distance=0,maxError=0;
 for(let i=0;i<points.length;i++){
  const p=points[i],old=nav.position,dx=p[0]-old[0],dz=p[2]-old[2],l=Math.hypot(dx,dz);
  if(l<1e-8){if(Math.abs(old[1]-p[1])>.035)return{ok:false,code:'wrong_level',at:p};continue;}
  const r=nav.move(dx,dz);count++;distance+=r.moved;maxError=Math.max(maxError,dist(r.position,p));
  if(!r.ok||horizontal(r.position,p)>.003||Math.abs(r.position[1]-p[1])>.035)return {ok:false,code:r.blocked?.code||'support_mismatch',at:p,result:r,count,distance,maxError};
 }
 return {ok:true,count,distance,maxError};
}
// The authored routes supplied here have a separately executed dock-rooted
// continuous-walk QA. This only nominates their nearby *actual* valid foot
// points; it never creates new support or constrains subsequent free movement.
function connectedSpawn(nav,paths,preferred,opt={}){
 const candidates=[],seen=new Set(),stride=opt.stride||.55;
 for(let r of paths){const p=r.points||r;if(!Array.isArray(p)||p.length<2)continue;
  for(let j=1;j<p.length;j++){let a=p[j-1],b=p[j];if(!Array.isArray(a)||!Array.isArray(b)||a.length!==3||b.length!==3)continue;let n=Math.max(1,Math.ceil(horizontal(a,b)/stride));
   for(let i=0;i<=n;i++){let q=a.map((v,k)=>v+(b[k]-v)*i/n),key=q.map(v=>Math.round(v*100)).join(',');if(seen.has(key))continue;seen.add(key);candidates.push({q,d:Math.hypot(q[0]-preferred[0],q[2]-preferred[2],(q[1]-preferred[1])*1.6)});}
  }
 }
 candidates.sort((a,b)=>a.d-b.d);
 const wanted=nav.legal(preferred[0],preferred[1],preferred[2],true),limit=opt.limit||80;
 for(const {q} of candidates.slice(0,limit)){
  const r=nav.legal(q[0],q[1],q[2],true);if(!r.ok||Math.abs(r.position[1]-q[1])>.23)continue;
  // A manually positioned on-foot camera may stay where it is only if the
  // current real mesh supports both directions to the nearby connected route.
  if(wanted.ok&&Math.abs(wanted.position[1]-preferred[1])<.23&&horizontal(r.position,wanted.position)<(opt.maxLink||6.0)
   &&legalSegment(nav,r.position,wanted.position).ok&&legalSegment(nav,wanted.position,r.position).ok)return{...wanted,connectedEntry:true,exact:true};
  return {...r,connectedEntry:true,exact:false};
 }
 return{ok:false,code:'no_verified_connected_entrance'};
}
return {legalSegment,build,walk,connectedSpawn};
});
