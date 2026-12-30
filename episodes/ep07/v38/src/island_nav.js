/* EP07 independent island walking. Actual static triangle mesh in island-local
 * gravity coordinates. Broad phase grid is acceleration only; no AABB support,
 * collision, teleport, answer reveal, or rule engine mutation. */
(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EP07IslandNav=api})(globalThis,function(){'use strict';
const EPS=1e-7,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),sq=x=>x*x;
function create(T,group,opt={}){
 if(!T||!group)throw Error('island-nav requires actual island mesh');
 const radius=opt.radius??.25,height=opt.height??1.79,step=opt.step??.205,maxSlope=opt.maxSlope??38,cosSlope=Math.cos(maxSlope*Math.PI/180),cellSize=opt.cellSize??1.8;
 const grid=new Map(),raw=[],norm=[],range=[],stats={triangles:0,meshes:0,instances:0},bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
 // buildIsland attaches a stable provider to every generated face. Keep its
 // authored walk surfaces and obstacles alongside the compiled triangle mesh.
 // The mesh remains authoritative for support and slope, while this metadata
 // gives route-aware callers stable IDs and lets physical obstacles participate
 // in body collision without introducing a synthetic floor.
 const walkProvider=opt.provider||group.userData?.ep07WalkProvider||null;
 const copyWalkRows=kind=>{const rows=walkProvider?.[kind]?.();return Array.isArray(rows)?rows.map(x=>{const r=typeof x?.rect==='function'?x.rect():x?.rect;return {...x,rect:r&&{...r}};}).filter(x=>x?.rect):[];};
 const walkSurfaces=copyWalkRows('getWalkSurfaces'),walkObstacles=copyWalkRows('getWalkObstacles');
 const rectOf=x=>{const r=typeof x?.rect==='function'?x.rect():x?.rect;if(!r)return null;const q={...r,x0:r.x0??r.xMin,x1:r.x1??r.xMax,z0:r.z0??r.zMin,z1:r.z1??r.zMax,y0:r.y0??r.yMin,y1:r.y1??r.yMax};return Number.isFinite(q.x0)&&Number.isFinite(q.x1)&&Number.isFinite(q.z0)&&Number.isFinite(q.z1)?q:null;};
 const routeAt=(x,z,y)=>{let best=null,score=Infinity;for(const s of walkSurfaces){const r=rectOf(s);if(!r||x<r.x0||x>r.x1||z<r.z0||z>r.z1)continue;const sy=Number.isFinite(s.y)?s.y:(Number.isFinite(r.y)?r.y:null);if(sy!=null&&Math.abs(y-sy)>.42)continue;const d=sy==null?0:Math.abs(y-sy);if(d<score){score=d;best=s;}}return best;};
 const key=(i,j)=>i+','+j,ci=x=>Math.floor(x/cellSize);
 group.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(group.matrixWorld).invert(),m4=new T.Matrix4(),im=new T.Matrix4(),v=new T.Vector3();
 function triangle(ax,ay,az,bx,by,bz,cx,cy,cz){
  const e=[bx-ax,by-ay,bz-az],f=[cx-ax,cy-ay,cz-az],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],nl=Math.hypot(...n);
  if(nl<EPS)return;
  let x0=Math.min(ax,bx,cx),x1=Math.max(ax,bx,cx),y0=Math.min(ay,by,cy),y1=Math.max(ay,by,cy),z0=Math.min(az,bz,cz),z1=Math.max(az,bz,cz);
  // Optional region only excludes triangles entirely outside; no false floor.
  if(opt.bounds&&(x1<opt.bounds[0]||x0>opt.bounds[1]||z1<opt.bounds[2]||z0>opt.bounds[3]))return;
  let id=stats.triangles++;raw.push(ax,ay,az,bx,by,bz,cx,cy,cz);norm.push(n[1]/nl);range.push(y0,y1);
  for(let i=ci(x0-EPS);i<=ci(x1+EPS);i++)for(let j=ci(z0-EPS);j<=ci(z1+EPS);j++){let k=key(i,j),a=grid.get(k);if(!a)grid.set(k,a=[]);a.push(id);}
  for(let k=0;k<3;k++){bounds.min[k]=Math.min(bounds.min[k],[x0,y0,z0][k]);bounds.max[k]=Math.max(bounds.max[k],[x1,y1,z1][k]);}
 }
 function addGeometry(geometry,mat){
  const p=geometry?.attributes?.position;if(!p)return;
  // Respect geometry's actual draw range (all generated static meshes normally full).
  const tr=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mat);tr[3*i]=v.x;tr[3*i+1]=v.y;tr[3*i+2]=v.z}
  const idx=geometry.index,start=Math.max(0,geometry.drawRange?.start||0),end=Math.min(idx?.count??p.count,start+(geometry.drawRange?.count??Infinity));
  const flip=mat.determinant()<0;
  for(let i=start;i+2<end;i+=3){let a=(idx?idx.getX(i):i)*3,b=(idx?idx.getX(i+(flip?2:1)):i+(flip?2:1))*3,c=(idx?idx.getX(i+(flip?1:2)):i+(flip?1:2))*3;
   triangle(tr[a],tr[a+1],tr[a+2],tr[b],tr[b+1],tr[b+2],tr[c],tr[c+1],tr[c+2]);}
 }
 const collected=new Set();
 for(const body of [group,...(opt.extraGroups||[])]){if(!body?.traverseVisible)continue;body.updateWorldMatrix(true,true);body.traverseVisible(o=>{if(collected.has(o)||!o.isMesh||o.isSkinnedMesh||o.material?.visible===false||o.userData?.navExclude)return;collected.add(o);let base=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);stats.meshes++;
  if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,im);m4.multiplyMatrices(base,im);addGeometry(o.geometry,m4);stats.instances++;}}
  else addGeometry(o.geometry,base);
 });}
 stats.extraGroups=(opt.extraGroups||[]).length;
 const triangles=new Float32Array(raw),ny=new Float32Array(norm),yr=new Float32Array(range),stamp=new Uint32Array(stats.triangles);raw.length=norm.length=range.length=0;let ticket=0;stats.cells=grid.size;
 function each(x0,x1,z0,z1,fn){if(++ticket===0xffffffff){stamp.fill(0);ticket=1;}const tick=ticket;
  for(let i=ci(x0);i<=ci(x1);i++)for(let j=ci(z0);j<=ci(z1);j++){const a=grid.get(key(i,j));if(!a)continue;for(let id of a){if(stamp[id]===tick)continue;stamp[id]=tick;if(fn(id)===false)return false;}}return true;
 }
 // Positive parametric intersection with the *actual* triangle.
 function intersect(id,px,py,pz,dx,dy,dz,far){
  const k=id*9,a=triangles[k],b=triangles[k+1],c=triangles[k+2],ex=triangles[k+3]-a,ey=triangles[k+4]-b,ez=triangles[k+5]-c,fx=triangles[k+6]-a,fy=triangles[k+7]-b,fz=triangles[k+8]-c;
  let hx=dy*fz-dz*fy,hy=dz*fx-dx*fz,hz=dx*fy-dy*fx,det=ex*hx+ey*hy+ez*hz;if(Math.abs(det)<EPS)return Infinity;
  let ix=px-a,iy=py-b,iz=pz-c,u=(ix*hx+iy*hy+iz*hz)/det;if(u<-EPS||u>1+EPS)return Infinity;
  let qx=iy*ez-iz*ey,qy=iz*ex-ix*ez,qz=ix*ey-iy*ex,w=(dx*qx+dy*qy+dz*qz)/det;if(w<-EPS||u+w>1+EPS)return Infinity;
  let t=(fx*qx+fy*qy+fz*qz)/det;return t>=-EPS&&t<=far+EPS?Math.max(0,t):Infinity;
 }
 function trace(p,d,far){let near=far+EPS,id=-1,xe=p[0]+d[0]*far,ze=p[2]+d[2]*far;
  each(Math.min(p[0],xe)-EPS,Math.max(p[0],xe)+EPS,Math.min(p[2],ze)-EPS,Math.max(p[2],ze)+EPS,i=>{let t=intersect(i,...p,...d,near);if(t<near){near=t;id=i;}});
  return id<0?null:{id,t:near,y:p[1]+d[1]*near,normalY:ny[id]};
 }
 function floor(x,z,y,extra=0){const h=trace([x,y+step+.025+extra,z],[0,-1,0],2*step+.06+extra);if(!h||h.normalY<cosSlope)return null;const route=routeAt(x,z,h.y);if(route)h.walkSurface=route.id;return h;}
 // Minimum segment-to-segment squared distance (capsule axis vs triangle edges).
 function edgeD2(p,q,a,b){let ux=q.x-p.x,uy=q.y-p.y,uz=q.z-p.z,vx=b.x-a.x,vy=b.y-a.y,vz=b.z-a.z,wx=p.x-a.x,wy=p.y-a.y,wz=p.z-a.z;
  let A=ux*ux+uy*uy+uz*uz,B=ux*vx+uy*vy+uz*vz,C=vx*vx+vy*vy+vz*vz,D=ux*wx+uy*wy+uz*wz,E=vx*wx+vy*wy+vz*wz,den=A*C-B*B,s=0,t=0;
  if(C<EPS){s=cl(-D/A,0,1);t=0;}else if(A<EPS){t=cl(E/C,0,1);}else{s=den>EPS?cl((B*E-C*D)/den,0,1):0;t=(B*s+E)/C;if(t<0){t=0;s=cl(-D/A,0,1);}else if(t>1){t=1;s=cl((B-D)/A,0,1);}}
  return sq(wx+s*ux-t*vx)+sq(wy+s*uy-t*vy)+sq(wz+s*uz-t*vz);
 }
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),P=new T.Vector3(),Q=new T.Vector3(),tmp=new T.Vector3(),tri=new T.Triangle(A,B,C);
 function bodyCollision(x,y,z){
  // Foot contact zone below standard riser height is deliberately permitted.
  // All remaining body/head space is a real swept-width capsule test.
  P.set(x,y+step+radius,z);Q.set(x,y+height-radius,z);let rr=sq(radius-.006),hit=-1;
  // Provider obstacles are measured local rectangles. They supplement, and do
  // not replace, the mesh capsule test above.
  for(const o of walkObstacles){const r=rectOf(o);if(!r||x<r.x0-radius||x>r.x1+radius||z<r.z0-radius||z>r.z1+radius)continue;const lo=r.y0??-Infinity,hi=r.y1??Infinity;if(y+height>lo&&y+step<hi)return -2;}
  each(x-radius,x+radius,z-radius,z+radius,id=>{
   if(yr[id*2+1]<=y+step-.004||yr[id*2]>=y+height+.005)return;
   let k=id*9;A.fromArray(triangles,k);B.fromArray(triangles,k+3);C.fromArray(triangles,k+6);
   if(intersect(id,P.x,P.y,P.z,0,1,0,Q.y-P.y)!==Infinity){hit=id;return false;}
   let d2=Math.min(tri.closestPointToPoint(P,tmp).distanceToSquared(P),tri.closestPointToPoint(Q,tmp).distanceToSquared(Q),edgeD2(P,Q,A,B),edgeD2(P,Q,B,C),edgeD2(P,Q,C,A));
   if(d2<rr){hit=id;return false;}
  });return hit;
 }
 function legal(x,y,z,spawn=false){
  let h=floor(x,z,y,spawn?.35:0);if(!h)return{ok:false,code:'no_climbable_support',at:[x,y,z]};
  let Y=h.y;if(Number.isFinite(opt.minHeight)&&Y<opt.minHeight)return{ok:false,code:'waterline',at:[x,Y,z]};if(!spawn&&(Y-y>step+.005||y-Y>step+.005))return{ok:false,code:'excessive_step',at:[x,Y,z]};
  // True foot-width support samples; tolerate a single adjacent normal stair tread,
  // never float half of the foot across an edge or water gap.
  for(const [dx,dz] of [[radius*.71,0],[-radius*.71,0],[0,radius*.71],[0,-radius*.71]]){
   let q=floor(x+dx,z+dz,Y);if(!q||(Number.isFinite(opt.minHeight)&&q.y<opt.minHeight)||Math.abs(q.y-Y)>step+.012)return{ok:false,code:'unsupported_footprint',at:[x+dx,Y,z+dz]};
  }
  let id=bodyCollision(x,Y,z);if(id===-2)return{ok:false,code:'walk_provider_obstacle',at:[x,Y,z]};if(id>=0)return{ok:false,code:'mesh_capsule_collision',at:[x,Y,z],triangle:id,triangleY:[yr[id*2],yr[id*2+1]]};
  return{ok:true,position:[x,Y,z],normalY:h.normalY,walkSurface:h.walkSurface||null};
 }
 let foot=null,last=null;
 // Find a real legal foot point near a camera or a verified location. Search
 // only nominated ground/route points. Never place a person on a roof merely
 // because a downward ray found one, never create a synthetic floor.
 function findSpawn(preferred,candidates=[]){
   const P0=Array.isArray(preferred)?preferred:[0,0,20.6], pool=[];
   const routeCandidates=[];for(const s of walkSurfaces){const r=rectOf(s);if(!r)continue;const y=Number.isFinite(s.y)?s.y:(Number.isFinite(r.y)?r.y:0);routeCandidates.push([(r.x0+r.x1)/2,y,(r.z0+r.z1)/2]);}
   for(const q of [...candidates,...routeCandidates]){if(!Array.isArray(q)||q.length<3||q.some(x=>!Number.isFinite(x)))continue;
     for(const [dx,dz] of [[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3],[.42,.42],[-.42,.42],[.42,-.42],[-.42,-.42],[.75,0],[-.75,0],[0,.75],[0,-.75]]){
       const r=legal(q[0]+dx,q[1],q[2]+dz,true);if(r.ok){const p=r.position;pool.push({p,score:Math.hypot(p[0]-P0[0],p[2]-P0[2],(p[1]-P0[1])*.85)+Math.hypot(dx,dz)*.2});}
     }
   }
   pool.sort((a,b)=>a.score-b.score);return pool.length?{ok:true,position:pool[0].p}:{ok:false,code:'no_verified_footpoint'};
 }
 function spawn(x,z,expectedY=0){if(foot)throw Error('island nav already initialized; use continuous movement');let r=legal(x,expectedY,z,true);last=r;if(r.ok)foot=r.position.slice();return r;}
 // A frozen, compiled island mesh can be visited repeatedly by the same
 // continuous inspection actor. The previously inactive navigation cursor
 // may be rebound only to the incoming ACTUAL world footpoint, at exact
 // matching X/Z and real ground height. UI also compares both world poses.
 function resumeAtWorld(world){if(!world?.clone)return{ok:false,code:'invalid_world_footpoint'};group.updateWorldMatrix(true,false);const p=group.worldToLocal(world.clone()),r=legal(p.x,p.y,p.z,true);if(!r.ok)return r;const q=group.localToWorld(new T.Vector3(...r.position));if(q.distanceTo(world)>.035)return{ok:false,code:'mismatched_world_footpoint',at:r.position};foot=r.position.slice();last=r;return r;}
 function move(dx,dz){if(!foot)throw Error('spawn first');if(!Number.isFinite(dx)||!Number.isFinite(dz))throw Error('finite motion required');let length=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(length/.065)),sx=dx/n,sz=dz/n,moved=0;
  for(let i=0;i<n;i++){let r=legal(foot[0]+sx,foot[1],foot[2]+sz);last=r;if(!r.ok)break;foot=r.position.slice();moved+=Math.hypot(sx,sz);}return{ok:moved>=length-EPS,moved,position:foot.slice(),blocked:last?.ok?null:last};
 }
 function worldPose(){if(!foot)return null;/* Only the active rigid frame is needed; the compiled triangles/children are static. */group.updateWorldMatrix(true,false);let f=new T.Vector3(...foot),up=new T.Vector3(0,1,0).transformDirection(group.matrixWorld),w=group.localToWorld(f.clone());return{position:w,up,eye:w.clone().addScaledVector(up,height-.13)};}
 return {spawn,resumeAtWorld,findSpawn,move,worldPose,legal,trace,bodyCollision,get position(){return foot?.slice()||null},get last(){return last},walkProvider,walkSurfaces,walkObstacles,routeAt,stats:{...stats,walkSurfaces:walkSurfaces.length,walkObstacles:walkObstacles.length},bounds,profile:{radius,height,step,maxSlope}};
}
return{create};});
