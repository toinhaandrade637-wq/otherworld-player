/* Read-only sampled connectivity of the actual running observer collision method.
 * Choose human/micro through public controls first. This does not teleport,
 * override state, or prove continuous clearance between arbitrary points.
 * Real input regressions remain separately required. */
(mode)=>{
 const A=window.EP01,L=window.EP01Layout,w=A.walkView,st=w.state();
 if(!st.active||st.mode!==mode)throw Error('enter selected public walk mode first');
 const room=L.ROOM,entry=L.ENTRY,step=mode==='human'?.10:.04;
 const minX=room.x0,minZ=room.z0,maxX=mode==='human'?entry.hallEndX:room.x1,maxZ=room.z1;
 const nx=Math.floor((maxX-minX)/step)+1,nz=Math.floor((maxZ-minZ)/step)+1,n=nx*nz;
 const legal=new Uint8Array(n),seen=new Int32Array(n),q=new Int32Array(n);
 const point=i=>[minX+(i%nx)*step,minZ+Math.floor(i/nx)*step];
 let count=0;for(let i=0;i<n;i++)if(w.canStand(point(i))){legal[i]=1;count++}
 const closest=(p,limit=Infinity,region=null)=>{let best=-1,d=limit*limit;for(let i=0;i<n;i++){if(!legal[i]||(region!==null&&seen[i]!==region))continue;const v=point(i),a=(v[0]-p[0])**2+(v[1]-p[1])**2;if(a<d){best=i;d=a}}return best};
 const seed=closest(st.p,step*2.4);if(seed<0)throw Error('walk start missing nearest legal sample');
 const edge=(i,j)=>{const a=point(i),b=point(j);const div=Math.max(2,Math.ceil(step/(mode==='human'?.015:.0025)));for(let k=1;k<div;k++)if(!w.canStand([a[0]+(b[0]-a[0])*k/div,a[1]+(b[1]-a[1])*k/div]))return false;return true;};
 let comp=0;const components=[];
 function flood(first){let front=0,end=0;comp++;seen[first]=comp;q[end++]=first;while(front<end){const i=q[front++],x=i%nx,z=(i/nx)|0;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz;if(a<0||a>=nx||b<0||b>=nz)continue;const j=b*nx+a;if(!legal[j]||seen[j]||!edge(i,j))continue;seen[j]=comp;q[end++]=j}}components.push({id:comp,count:end,seed:point(first)});}
 flood(seed);for(let i=0;i<n;i++)if(legal[i]&&!seen[i])flood(i);
 const nearestZone=(id,p)=>{const any=closest(p),reachable=closest(p,Infinity,1);return{id,requested:p,nearestLegal:any<0?null:point(any),nearestLegalComponent:any<0?null:seen[any],nearestReachable:reachable<0?null:point(reachable),reachableDistance:reachable<0?null:Math.hypot(point(reachable)[0]-p[0],point(reachable)[1]-p[1])};};
 const zones=Object.entries(L.ZONES).map(([id,z])=>nearestZone(id,[z.x,z.z]));const locations=Object.entries(L.POINTS).filter(([,p])=>Number.isFinite(p.x)&&Number.isFinite(p.z)).map(([id,p])=>nearestZone(id,[p.x,p.z]));
 const hall=mode==='human'?[nearestZone('entry-throat',[room.x1,entry.centerZ]),nearestZone('foyer-end',[entry.hallEndX-.35,1.82])]:[];
 return{mode,scope:'real canStand for one static current-world sample and edge subdivisions; not dynamic actor trajectory, not all continuous space, no state injection',step,edgeSubstepMax:mode==='human'?.015:.0025,radius:st.radius,origin:st.p,seed:point(seed),n,legalSamples:count,connectedSamples:components[0].count,components:components.sort((a,b)=>b.count-a.count),zones,locations,hall,door:A.entryDoor.state(),world:A.walkView.actualOccupancy(),gameClock:A.getState().clock};
}
