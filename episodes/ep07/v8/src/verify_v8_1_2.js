const path=require('path'),base=__dirname,T=require(path.join(base,'three.min.js'));global.window=global;global.THREE=T;require(path.join(base,'scan_rocks.js'));require(path.join(__dirname,'islands.js'));
for(let id of [1,2])for(let face of ['A','B']){
 const o=buildIsland({THREE:T},id,face),g=o.group;g.updateMatrixWorld(true);
 // Exact actual meshes, spatially indexed by XZ; no bounding box used as collision itself.
 // Shared instanced meshes are expanded into CPU-only raycast proxies referencing original geometry.
 const cells=new Map(),triCells=new Map(),size=2.0,pp=new T.Matrix4(),box=new T.Box3(),v0=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3(),key=(x,z)=>x+','+z;
 const addGrid=(grid,obj,a,b,c,d)=>{for(let ix=Math.floor(a/size);ix<=Math.floor(b/size);ix++)for(let iz=Math.floor(c/size);iz<=Math.floor(d/size);iz++){const K=key(ix,iz);let set=grid.get(K);if(!set)grid.set(K,set=[]);set.push(obj);}};
 g.traverse(m=>{
  if(!m.isMesh)return;
  const geo=m.geometry;geo.computeBoundingBox();
  if(/continuous coastal bedrock/.test(m.name)||m.material?.userData?.ep07ScanBlend){
   const pos=geo.attributes.position,I=geo.index?.array,N=I?I.length:pos.count;
   for(let i=0;i<N;i+=3){let A=new T.Vector3().fromBufferAttribute(pos,I?I[i]:i).applyMatrix4(m.matrixWorld),B=new T.Vector3().fromBufferAttribute(pos,I?I[i+1]:i+1).applyMatrix4(m.matrixWorld),C=new T.Vector3().fromBufferAttribute(pos,I?I[i+2]:i+2).applyMatrix4(m.matrixWorld);let minX=Math.min(A.x,B.x,C.x),maxX=Math.max(A.x,B.x,C.x),minZ=Math.min(A.z,B.z,C.z),maxZ=Math.max(A.z,B.z,C.z);
    if(maxZ<17||minZ>65||maxX<-45||minX>45||Math.min(A.y,B.y,C.y)>8)continue;
    addGrid(triCells,{A,B,C,object:m},minX,maxX,minZ,maxZ);}
   return;
  }
  let N=m.isInstancedMesh?m.count:1;
  for(let i=0;i<N;i++){let M=m.matrixWorld.clone();if(m.isInstancedMesh){m.getMatrixAt(i,pp);M.multiply(pp);}
   let bb=geo.boundingBox.clone().applyMatrix4(M);if(bb.max.z<17||bb.min.z>65||bb.max.x<-45||bb.min.x>45||bb.min.y>8)continue;
   let proxy=new T.Mesh(geo,m.material);proxy.name=m.name;proxy.matrixAutoUpdate=false;proxy.matrixWorld.copy(M);
   addGrid(cells,{proxy,bb},bb.min.x,bb.max.x,bb.min.z,bb.max.z);
  }
 });
 let supportMiss=0,clearFail=0,samples=0,detail=[];
 const ray=(p,d,far)=>{const origin=new T.Vector3(...p),direction=new T.Vector3(...d),R=new T.Raycaster(origin,direction,0,far),end=origin.clone().addScaledVector(direction,far),entries=new Set(),triangles=new Set(),hits=[];
   for(let ix=Math.floor(Math.min(origin.x,end.x)/size);ix<=Math.floor(Math.max(origin.x,end.x)/size);ix++)for(let iz=Math.floor(Math.min(origin.z,end.z)/size);iz<=Math.floor(Math.max(origin.z,end.z)/size);iz++){
   for(let e of cells.get(key(ix,iz))||[])entries.add(e);for(let e of triCells.get(key(ix,iz))||[])triangles.add(e);}
   for(let e of entries){let q=R.ray.intersectBox(e.bb,v0);if(!q||q.distanceTo(origin)>far+1e-7&&!e.bb.containsPoint(origin))continue;e.proxy.raycast(R,hits);}
   for(let e of triangles){let q=R.ray.intersectTriangle(e.A,e.B,e.C,false,v1);if(q&&q.distanceTo(origin)<=far)hits.push({point:q.clone(),distance:q.distanceTo(origin),object:e.object});}
   return hits.sort((a,b)=>a.distance-b.distance);
 };
 function test(a,b,l){let dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);if(len<.001)return;let N=Math.max(1,Math.ceil(len/.24)),ux=dx/len,uz=dz/len;
 for(let j=0;j<=N;j++){let f=j/N,x=a[0]+f*dx,y=a[1]+f*(b[1]-a[1]),z=a[2]+f*dz;
 let down=ray([x,y+.32,z],[0,-1,0],.85);if(!down.length||Math.abs(down[0].point.y-y)>.23){supportMiss++;if(detail.length<30)detail.push({type:'support',l,x,y,z,h:down[0]?.point.y,mat:down[0]?.object.material?.name,point:down[0]?.point?.toArray()});}
 // body radius 0.23m sampled in 4 directions at waist and head. All real geometry included, excluding feet/support.
 for(let h of [.85,1.45])for(let [vx,vz] of [[ux,uz],[-ux,-uz],[-uz,ux],[uz,-ux]]){let hit=ray([x,y+h,z],[vx,0,vz],.23);if(hit.length){clearFail++;if(detail.length<30)detail.push({type:'blocked',l,x,y,z,h,mat:hit[0].object.material?.name,point:hit[0].point?.toArray()});}}
 samples++;}
 }
 for(let [k,route] of [o.anchors.paths,...o.anchors.servicePaths].entries())for(let i=1;i<route.length;i++)test(route[i-1],route[i],k+':'+i);
 console.log(JSON.stringify({id,face,homes:o.anchors.buildingDoors.length,routes:o.anchors.servicePaths.length,samples,supportMiss,clearFail,detail}));
 if(supportMiss||clearFail)process.exitCode=1;
}
