// G1. Inspect actual preset near planes and the calibrated eye on the untextured set.
function testFraming08(){
 const report=[],hits=[],eyeErrors=[];
 const tmp=v3(),axis=v3(),cameraRay=new THREE.Raycaster();
 // Filter large static batches once before the nine actual raycasts. A
 // triangle is rejected only if all three vertices lie on the same side.
 function restrictToLens(o,eye){
  const g=o.geometry,attr=g.attributes.position;
  if(attr.count<1024)return o;
  const inv=o.matrixWorld.clone().invert(),p=eye.clone().applyMatrix4(inv),r=.135*inv.getMaxScaleOnAxis();
  const list=[],v=attr.array,f=g.index?.array,mask=new Uint8Array(attr.count);
  for(let i=0,k=0;i<attr.count;i++,k+=3){
   const x=v[k]-p.x,y=v[k+1]-p.y,z=v[k+2]-p.z;
   mask[i]=(x>r?1:x< -r?2:0)|(y>r?4:y< -r?8:0)|(z>r?16:z< -r?32:0)
  }
  for(let k=0;k<(f?f.length:attr.count);k+=3){
   let a=f?f[k]:k,b=f?f[k+1]:k+1,c=f?f[k+2]:k+2;
   if(!(mask[a]&mask[b]&mask[c]))list.push(a,b,c)
  }
  if(!list.length)return null;
  const clipped=new THREE.BufferGeometry();clipped.setAttribute('position',attr);clipped.setIndex(list);
  const copy=new THREE.Mesh(clipped,o.material);copy.matrixWorld.copy(o.matrixWorld);return copy
 }
 const dirs=[-1,0,1].flatMap(u=>[-1,0,1].map(v=>[u,v]));
 mono=true;showSet08(true);
 for(let id=0;id<previewList.length;id++){
  previewScene(id);elapsed=4;moves.forEach(m=>m(elapsed,.01));world.updateMatrixWorld(true);
  const S=sun.position.clone().sub(sun.target.position).normalize();
  const cells=[];
  let meshCount=0,faces=0;
  world.traverseVisible(o=>{
   if(!o.isMesh)return;
   meshCount++;faces+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)
  });
  function visit(o){
   if(o.userData.performer||!o.visible)return;
   if(o.isMesh&&(!o.material.transparent||o.material.userData?.lowIron)&&!o.material.isShaderMaterial&&!o.isInstancedMesh){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    cells.push([o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).expandByScalar(.105),o]);
   }
   o.children.forEach(visit)
  }
  visit(world);
  const lenses=[];
  layout.shots.forEach(([label],i)=>{
   if(!setCamera(i))throw Error('unavailable camera '+label);
   camera.updateMatrixWorld(true);
   const position=camera.position.clone(),near=cells.filter(([b])=>b.containsPoint(position)).map(([b,o])=>restrictToLens(o,position)).filter(Boolean);
   // Inspect both sides, including the back of single-sided panels.
   const sides=new Map(near.map(o=>[o.material,o.material.side]));
   sides.forEach((_,m)=>m.side=THREE.DoubleSide);
   let min=Infinity;
   for(const [x,y] of dirs){
    tmp.set(x,y,-1).unproject(camera).sub(position);
    const reach=tmp.length();
    cameraRay.set(position,axis.copy(tmp).normalize());cameraRay.near=0;cameraRay.far=reach+.013;
    const hit=cameraRay.intersectObjects(near,false)[0];
    if(hit)min=Math.min(min,hit.distance);
   }
   sides.forEach((side,m)=>m.side=side);
   if(isFinite(min))hits.push({id,i,label,metres:+min.toFixed(5)});
   lenses.push(label)
  });
  if(!layout.flyOnly){
   survey(true);
   if(Math.abs(camera.position.y-eye08)>.001||!stands(feet.x,feet.z))eyeErrors.push(id)
  }
  report.push({id,meshCount,faces,bounds:layout.bounds,eye:layout.flyOnly?null:camera.position.y,
   elevation:+(Math.asin(S.y)*180/PI).toFixed(2),azimuth:+(Math.atan2(S.x,S.z)*180/PI).toFixed(2),
   shadowMetresPerMetre:+(Math.hypot(S.x,S.z)/S.y).toFixed(3),lenses})
 }
 return {report,hits,eyeErrors}
}
