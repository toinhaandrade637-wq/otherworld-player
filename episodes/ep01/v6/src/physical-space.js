/* EP01 actual furniture collision slices for the observation body/camera.
 * Mesh triangles are clipped to vertical body space before projection into
 * a broadphase grid. A table top above a 3cm observer is not a solid wall;
 * its real supports are. No game hazard, decals, or moving cat treated as
 * static furniture. The conservative gameplay plan remains separate. */
(function(root){
'use strict';
const TAG=/^(sofaGlass|referencePart_(sofa|black1|black2|chair_black_1|chair_black_2|pink)|writingDeskStructure|deskStone|orangeTableStructure|sideTableStructure|glassTable|fruitTrayPedestal|realCane_|console(Inset|Lower|Top|Backing|Divider|WoodDoor)|entryBlueCabinet|coloredRackShelf|leatherChair|floorLampWeightedBase|openRedTinWall|redTinEngravedLid|sofaLoadFoot|sofaLowerBacking|pinkChairSupport|pinkChairFoot|ThirdChairFootSupport|ThirdChairBarb|eggChairStructure|eastDoubleLeafDoor|eastDoorConcreteLintel|deskConcreteBacking|eastEntryHall)/;
// Diagnostic: keep the native folded sheet, including genuine hem gaps.
const curtainWalkValues=new URLSearchParams(root.location?.search||'').getAll('curtainWalk');
const curtainWalkSolid=curtainWalkValues.length===1&&curtainWalkValues[0]==='solid';
const sq=x=>x*x,pointDist=(x,z,p)=>{let a=p[0],b=p[1],c=p[2],d=p[3],dx=c-a,dz=d-b,u=(sq(dx)+sq(dz))?Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(sq(dx)+sq(dz)))):0;return sq(x-a-u*dx)+sq(z-b-u*dz)};
function triDist(x,z,t){
 let [a,b,c,d,e,f]=t,cr=(p,q,r,s)=>(r-p)*(z-q)-(s-q)*(x-p),u=cr(a,b,c,d),v=cr(c,d,e,f),w=cr(e,f,a,b),area=(c-a)*(f-b)-(d-b)*(e-a);
 if(Math.abs(area)>1e-13&&((u>=0&&v>=0&&w>=0)||(u<=0&&v<=0&&w<=0)))return 0;
 return Math.min(pointDist(x,z,[a,b,c,d]),pointDist(x,z,[c,d,e,f]),pointDist(x,z,[e,f,a,b]));
}
function clip(poly,y,above){
 const out=[],inside=v=>above?v[1]>=y:v[1]<=y;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],aa=inside(a),bb=inside(b);
  if(aa)out.push(a);
  if(aa!==bb){let u=(y-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*u,y,a[2]+(b[2]-a[2])*u]);}
 }return out;
}
function named(o){for(let a=o;a;a=a.parent)if(TAG.test(a.name||'')||curtainWalkSolid&&a.name==='linenCurtainVolume')return a.name;return null}
class SceneOccupancy{
 constructor(T,world){
  this.T=T;this.world=world;this.bins={};this.lastHit=null;
  this.meshes=[];this.rescan();
 }
 rescan(){
  const T=this.T,world=this.world;this.bins={};this.lastHit=null;
  world.root.updateWorldMatrix(true,true);
  // Keep the array identity for the actual actor-follow camera.
  this.meshes.length=0;world.root.traverse(o=>{
    if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.userData.nonSolidDecal||!o.visible)return;
    const name=named(o);if(!name)return;
    let b=new T.Box3().setFromObject(o);if(b.isEmpty()||!o.geometry?.attributes.position)return;
    this.meshes.push({o,name,box:b});
  });
 }
 build(mode){
  if(this.bins[mode])return this.bins[mode];
  const micro=mode==='micro',low=micro?.002:.045,high=micro?.039:1.74,cell=micro?.10:.35,r=micro?.014:.20,grid=new Map(),tris=[];
  const key=(x,z)=>x+','+z,vec=new this.T.Vector3();
  function emit(t,name){
   const minX=Math.min(t[0],t[2],t[4])-r,maxX=Math.max(t[0],t[2],t[4])+r,minZ=Math.min(t[1],t[3],t[5])-r,maxZ=Math.max(t[1],t[3],t[5])+r;
   // No unbounded planes are indexed; tags identify only household props.
   const idx=tris.length;tris.push({t,name});
   for(let x=Math.floor(minX/cell);x<=Math.floor(maxX/cell);x++)for(let z=Math.floor(minZ/cell);z<=Math.floor(maxZ/cell);z++){let k=key(x,z),list=grid.get(k);if(!list){list=[];grid.set(k,list)}list.push(idx);}
  }
  let active=0;
  for(const a of this.meshes){
   if(a.box.max.y<low||a.box.min.y>high)continue;
   const o=a.o,g=o.geometry,pa=g.attributes.position,idx=g.index,pts=new Float32Array(pa.count*3);active++;
   for(let i=0;i<pa.count;i++){vec.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);pts[i*3]=vec.x;pts[i*3+1]=vec.y;pts[i*3+2]=vec.z}
   const p=i=>[pts[i*3],pts[i*3+1],pts[i*3+2]],n=idx?idx.count:pa.count;
   for(let j=0;j+2<n;j+=3){
    const a0=idx?idx.getX(j):j,a1=idx?idx.getX(j+1):j+1,a2=idx?idx.getX(j+2):j+2;
    const y0=pts[a0*3+1],y1=pts[a1*3+1],y2=pts[a2*3+1];
    if(Math.max(y0,y1,y2)<low||Math.min(y0,y1,y2)>high)continue;
    let poly=[p(a0),p(a1),p(a2)];if(Math.min(y0,y1,y2)<low)poly=clip(poly,low,true);if(poly.length<3)continue;
    if(Math.max(y0,y1,y2)>high)poly=clip(poly,high,false);if(poly.length<3)continue;
    for(let i=1;i+1<poly.length;i++){const v=poly[0],w=poly[i],u=poly[i+1];emit([v[0],v[2],w[0],w[2],u[0],u[2]],a.name)}
   }
  }
  return this.bins[mode]={grid,tris,cell,active,body:[low,high],scope:'actual static tagged mesh triangle slices; furniture only, conservative plan still supplies other boundaries'};
 }
 test(p,r,mode){
  const b=this.build(mode),c=b.cell,l=b.grid.get(Math.floor(p[0]/c)+','+Math.floor(p[1]/c))||[],r2=r*r;
  for(const i of l){const x=b.tris[i];let d2=triDist(p[0],p[1],x.t);if(d2<r2-1e-10){this.lastHit={name:x.name,p:p.slice(),mode,distance:Math.sqrt(Math.max(0,d2))};return false}}
  this.lastHit=null;return true;
 }
 info(){return{meshCount:this.meshes.length,types:Object.fromEntries(Object.entries(this.bins).map(([k,v])=>[k,{triangles:v.tris.length,bins:v.grid.size,activeMeshes:v.active,body:v.body,scope:v.scope}])),lastHit:this.lastHit}}
}
// Static low-height cloth body slices from the actual authored triangles.
// Independent of story hazards, doors and all other gameplay rules.
function staticClothClearance(T,objects){
 const tris=[],bounds=[],b=[Infinity,Infinity,-Infinity,-Infinity],v=new T.Vector3();
 for(const o of objects){if(!o?.isMesh)continue;o.updateWorldMatrix(true,false);const g=o.geometry,a=g.attributes.position,ix=g.index,pts=[];
  for(let i=0;i<a.count;i++)pts.push(v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).toArray());
  for(let i=0;i<(ix?ix.count:a.count);i+=3){let p=[pts[ix?ix.getX(i):i],pts[ix?ix.getX(i+1):i+1],pts[ix?ix.getX(i+2):i+2]];p=clip(clip(p,.002,true),.039,false);if(p.length<3)continue;for(let j=1;j+1<p.length;j++){let t=[p[0][0],p[0][2],p[j][0],p[j][2],p[j+1][0],p[j+1][2]];tris.push(t);bounds.push([Math.min(t[0],t[2],t[4]),Math.min(t[1],t[3],t[5]),Math.max(t[0],t[2],t[4]),Math.max(t[1],t[3],t[5])]);for(let k=0;k<6;k+=2){b[0]=Math.min(b[0],t[k]);b[1]=Math.min(b[1],t[k+1]);b[2]=Math.max(b[2],t[k]);b[3]=Math.max(b[3],t[k+1]);}}}
 }
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const segmentDist=(a,c,d,e)=>{const u=cross(a,c,d),v=cross(a,c,e),w=cross(d,e,a),z=cross(d,e,c);if(u*v<=0&&w*z<=0&&Math.max(Math.min(a[0],c[0]),Math.min(d[0],e[0]))<=Math.min(Math.max(a[0],c[0]),Math.max(d[0],e[0]))&&Math.max(Math.min(a[1],c[1]),Math.min(d[1],e[1]))<=Math.min(Math.max(a[1],c[1]),Math.max(d[1],e[1])))return 0;return Math.min(pointDist(a[0],a[1],[...d,...e]),pointDist(c[0],c[1],[...d,...e]),pointDist(d[0],d[1],[...a,...c]),pointDist(e[0],e[1],[...a,...c]));};
 return {triangles:tris.length,clear(p,r,from=null){if(!tris.length)return true;const a=from||p;if(Math.max(a[0],p[0])+r<b[0]||Math.min(a[0],p[0])-r>b[2]||Math.max(a[1],p[1])+r<b[1]||Math.min(a[1],p[1])-r>b[3])return true;const r2=r*r-1e-10,x0=Math.min(a[0],p[0])-r,x1=Math.max(a[0],p[0])+r,z0=Math.min(a[1],p[1])-r,z1=Math.max(a[1],p[1])+r;for(let i=0;i<tris.length;i++){const t=tris[i],q=bounds[i];if(x1<q[0]||x0>q[2]||z1<q[1]||z0>q[3])continue;if(triDist(p[0],p[1],t)<r2)return false;if(from&&(triDist(a[0],a[1],t)<r2||segmentDist(a,p,t.slice(0,2),t.slice(2,4))<r2||segmentDist(a,p,t.slice(2,4),t.slice(4,6))<r2||segmentDist(a,p,t.slice(4,6),t.slice(0,2))<r2))return false;}return true;}};
}
root.EP01PhysicalSpace={SceneOccupancy,triDist,clip,staticClothClearance};
})(window);
