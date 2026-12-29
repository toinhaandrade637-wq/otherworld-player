/* Static local finer refinement, not proof of categorical unreachability. */
({from,goal,mode})=>{
 const w=EP01.walkView,delta=mode==='human'?.025:.010,pad=mode==='human'?.35:.12,edge=mode==='human'?.015:.0025;
 const lo=[Math.min(from[0],goal[0])-pad,Math.min(from[1],goal[1])-pad],hi=[Math.max(from[0],goal[0])+pad,Math.max(from[1],goal[1])+pad],nx=Math.ceil((hi[0]-lo[0])/delta)+1,nz=Math.ceil((hi[1]-lo[1])/delta)+1,n=nx*nz;
 if(n>60000)return{status:'local-grid-cap',n,delta,lo,hi};
 const legal=new Uint8Array(n),seen=new Uint8Array(n),pr=new Int32Array(n),queue=new Int32Array(n);pr.fill(-1);
 const pt=i=>[lo[0]+i%nx*delta,lo[1]+Math.floor(i/nx)*delta],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const line=(a,b)=>{let k=Math.max(1,Math.ceil(d(a,b)/edge));for(let i=1;i<=k;i++)if(!w.canStand([a[0]+(b[0]-a[0])*i/k,a[1]+(b[1]-a[1])*i/k]))return false;return true};
 let seed=-1,seedD=Infinity;for(let i=0;i<n;i++){let a=pt(i);if(w.canStand(a)){legal[i]=1;let k=d(a,from);if(k<seedD&&k<delta*2&&line(from,a)){seed=i;seedD=k}}}
 if(seed<0)return{status:'no-refined-seed',n,delta,lo,hi};
 let front=0,end=0,best=seed,bestD=d(pt(seed),goal);seen[seed]=1;queue[end++]=seed;
 while(front<end){let i=queue[front++],x=i%nx,z=(i/nx)|0,pi=pt(i),dd=d(pi,goal);if(dd<bestD){best=i;bestD=dd}if(dd<=delta*1.4&&line(pi,goal)){best=i;bestD=dd;break}for(let [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){let a=x+dx,b=z+dz;if(a<0||a>=nx||b<0||b>=nz)continue;let j=b*nx+a;if(!legal[j]||seen[j]||!line(pi,pt(j)))continue;seen[j]=1;pr[j]=i;queue[end++]=j}}
 let path=[];for(let j=best;j>=0;j=pr[j])path.push(pt(j));path.reverse();let out=[];for(let p of path){if(out.length>=2){let a=out.at(-2),b=out.at(-1);if(Math.abs((b[0]-a[0])*(p[1]-b[1])-(b[1]-a[1])*(p[0]-b[0]))<1e-10){out[out.length-1]=p;continue}}out.push(p)}
 if(bestD<=delta*1.4&&line(pt(best),goal)){out.push(goal);return{status:'refined-route-to-nearest-legal',n,delta,lo,hi,visited:end,path:out,dist:bestD}}
 return{status:'unresolved-local-sampling',n,delta,lo,hi,visited:end,closest:pt(best),dist:bestD,scope:'no categorical claim of physical unreachability; further local search and real movement needed'};
}
