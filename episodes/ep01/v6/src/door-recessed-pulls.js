/* Separate native 47mm timber-leaf pocket candidate; after EP01DoorEmblem v3.
 * No change to aperture, pivot, hall-side pull or hinge. Each room-side
 * surface pull is replaced by a genuine 40x146x23mm finger recess with
 * dark satin metal liner and internal retaining lip. Not a painted slot.
 * Structural wood is continuous 24mm back plus front face around pocket.
 */
(function(root){
'use strict';
function apply(T,world){
 const leaves=world?.hooks?.entryDoor?.leaves;
 if(!leaves||leaves.length!==2)return {ok:false,reason:'actual door required'};
 const report={ok:true,version:'recessed-room-finger-pull-v1-candidate',leaves:[],hallPullsPreserved:true,hingesPreserved:true};
 const liner=new T.MeshPhysicalMaterial({name:'EP01_dark_satin_recessed_pull',color:0x554c40,metalness:.72,roughness:.61,envMapIntensity:.30});
 for(const pivot of leaves){
  const leaf=pivot.getObjectByName('eastDoorLeafWood');
  if(!leaf?.isMesh||leaf.geometry.type!=='BoxGeometry'){report.ok=false;continue;}
  const side=pivot.position.x<0?-1:1;
  const {width:w,height:h,depth:d}=leaf.geometry.parameters,face=d*.5;
  const px=side*(.390-w*.5),py=1.05-leaf.position.y,pw=.040,ph=.146,pd=.023;
  const xl=px-pw/2,xr=px+pw/2,yb=py-ph/2,yt=py+ph/2;
  const P=[],N=[],UV=[];
  // One closed boundary surface with no internal duplicate faces. All
  // outward triangle winding is computed from its real surface normal.
  function quad(corners,normal){
   const a=new T.Vector3(...corners[0]),b=new T.Vector3(...corners[1]),c=new T.Vector3(...corners[2]);
   const n=new T.Vector3(...normal),forward=b.sub(a).cross(c.sub(a)).dot(n)>0;
   for(const i of(forward?[0,1,2,0,2,3]:[0,2,1,0,3,2])){
    const [x,y,z]=corners[i],[nx,ny,nz]=normal;
    P.push(x,y,z);N.push(nx,ny,nz);
    if(Math.abs(nz)>.5)UV.push(.5+(nz>0?x:-x)/w,.5+y/h);
    else if(Math.abs(nx)>.5)UV.push(.5+(nx>0?-z:z)/d,.5+y/h);
    else UV.push(.5+x/w,.5+(ny>0?-z:z)/d);
   }
  }
  const zf=face,zb=-face,zc=face-pd,X=-w/2,R=w/2,Y=-h/2,U=h/2;
  const xy=(a,b,c,d,z,n)=>quad([[a,b,z],[c,b,z],[c,d,z],[a,d,z]],[0,0,n]);
  const yz=(a,b,c,d,x,n)=>quad([[x,a,b],[x,c,b],[x,c,d],[x,a,d]],[n,0,0]);
  const xz=(a,b,c,d,y,n)=>quad([[a,y,b],[c,y,b],[c,y,d],[a,y,d]],[0,n,0]);
  xy(X,Y,R,U,zb,-1);
  xy(X,Y,xl,U,zf,1);xy(xr,Y,R,U,zf,1);xy(xl,Y,xr,yb,zf,1);xy(xl,yt,xr,U,zf,1);
  yz(Y,zb,U,zf,X,-1);yz(Y,zb,U,zf,R,1);
  xz(X,zb,R,zf,Y,-1);xz(X,zb,R,zf,U,1);
  xy(xl,yb,xr,yt,zc,1);
  yz(yb,zc,yt,zf,xl,1);yz(yb,zc,yt,zf,xr,-1);
  xz(xl,zc,xr,zf,yb,1);xz(xl,zc,xr,zf,yt,-1);
  const geo=new T.BufferGeometry();geo.name='nativeLeafWithPhysicalRecess';geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));geo.setAttribute('uv',new T.Float32BufferAttribute(UV,2));geo.computeBoundingBox();geo.computeBoundingSphere();
  leaf.geometry=geo;
  // Physical thin metal plate anchored INSIDE the hollow, not just a
  // decorative plane on the face. The inner lip is a grip for fingers.
  const pocket=new T.Group();pocket.name='eastDoorRoomSideRecessedFingerPull';pocket.position.copy(leaf.position);pivot.add(pocket);
  const o=(name,ww,hh,dd,x,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(ww,hh,dd),liner);m.name=name;m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;pocket.add(m);return m;};
  o('recessedPullBacking',pw-.001,ph-.001,.0015,px,py,face-pd+.00075);
  for(const sign of [-1,1])o('recessedPullSideReturn',.0015,ph-.001,pd-.002,px+sign*(pw/2-.00075),py,face-pd/2-.001);
  for(const sign of [-1,1])o('recessedPullEndReturn',pw-.003,.0015,pd-.002,px,py+sign*(ph/2-.00075),face-pd/2-.001);
  // 7mm rolled retaining edge is inside cavity, 4mm below room face.
  o('recessedPullFingerLip',.007,ph-.010,.004,px-side*(pw/2-.0035),py,face-.006);
  const hx=-side*(w-.270),removed=[];
  for(const m of [...pivot.children]){
   if(!m.isMesh||m.position.z<=face||Math.abs(m.position.x-hx)>.006)continue;
   if(/eastDoorHandleBackplate|eastDoorPullHandle/.test(m.name)||(!m.name&&m.geometry.type==='CylinderGeometry'&&Math.abs(m.position.y-1.05)<.10)){
    removed.push(m.name||'roomSidePullReturnPost');pivot.remove(m);
   }
  }
  report.leaves.push({pivot:pivot.name,removedRoomSideHardware:removed,leafDepth:d,backingWoodThickness:d-pd,openingMetres:[pw,ph,pd],pocketCenterFromFreeSeam:.390,frontFaceUnchanged:face,actualRecessMesh:pocket.name});
  if(removed.length<2)report.ok=false;
 }
 world.hooks.entryDoor.group.updateMatrixWorld(true);
 return report;
}
// Independent UV-only fit after the actual V4 veneer/recess geometry.
// The source oak has horizontal grain; V4 already rotates it vertically
// and authors different crop offsets. Preserve both exact texture
// matrices/crop centres and the full-height original V physical scale,
// while correcting the actual sampled texture metric (not merely raw UV).
function fitWoodUV(T,world){
 const leaves=world?.hooks?.entryDoor?.leaves;
 if(!leaves||leaves.length!==2)return {ok:false,reason:'two actual door leaves required'};
 const transform=t=>{if(!t||!t.image?.width||t.image.width!==t.image.height||t.wrapS!==T.RepeatWrapping||t.wrapT!==T.RepeatWrapping)return null;
  const m=t.matrixAutoUpdate?new T.Matrix3().setUvTransform(t.offset.x,t.offset.y,t.repeat.x,t.repeat.y,t.rotation,t.center.x,t.center.y):t.matrix.clone(),e=m.elements;
  const u=Math.hypot(e[0],e[1]),v=Math.hypot(e[3],e[4]),dot=e[0]*e[3]+e[1]*e[4];
  if(!e.every(Number.isFinite)||!(u>0&&v>0)||Math.abs(dot)>u*v*1e-8)return null;
  return {m,u,v,centre:new T.Vector2(.5,.5).applyMatrix3(m).toArray()};
 };
 const inputs=[];
 for(const pivot of leaves){const leaf=pivot.getObjectByName('eastDoorLeafWood'),g=leaf?.geometry,p=g?.attributes?.position,n=g?.attributes?.normal,uv=g?.attributes?.uv;
  if(!leaf||!p||!n||!uv||p.count!==n.count||p.count!==uv.count||Array.isArray(leaf.material))return {ok:false,reason:'actual wood position/normal/UV required'};
  const maps=['map','normalMap','roughnessMap'].map(k=>transform(leaf.material[k]));
  if(maps.some(x=>!x)||maps.some(x=>x.m.elements.some((v,i)=>Math.abs(v-maps[0].m.elements[i])>1e-9)))return {ok:false,reason:'matching square oak color/normal/roughness texture matrices required'};
  leaf.updateWorldMatrix(true,false);g.computeBoundingBox();const d=g.boundingBox.getSize(new T.Vector3()),scale=leaf.getWorldScale(new T.Vector3());
  const h=d.y*scale.y,w=d.x*scale.x,thick=d.z*scale.z;
  if(![h,w,thick].every(Number.isFinite)||!(h>0&&w>0&&thick>0)||g.boundingBox.min.clone().add(g.boundingBox.max).length()>1e-6)return {ok:false,reason:'symmetric native leaf dimensions required'};
  for(let i=0;i<p.count;i++){const normal=[n.getX(i),n.getY(i),n.getZ(i)].map(Math.abs);if(![p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i),...normal].every(Number.isFinite)||Math.max(...normal)<.99999)return {ok:false,reason:'native planar wood faces required'};}
  const tile=h/maps[0].v,uPerMetre=maps[0].v/(h*maps[0].u);
  inputs.push({pivot,leaf,p,n,uv,h,w,thick,scale,tile,uPerMetre,tex:maps[0]});
 }
 if(Math.abs(inputs[0].tile-inputs[1].tile)>1e-8)return {ok:false,reason:'unequal original physical veneer pitch'};
 const report={ok:true,version:'metric-oak-door-uv-candidate-v2',tileMetres:inputs[0].tile,sourceOrientation:'unchanged authored texture matrix; original full-height V and independent veneer crop centres',geometryChanged:false,materialChanged:false,leaves:[]};
 for(const f of inputs){const {pivot,leaf,p,n,uv,h,w,thick,scale,uPerMetre,tex}=f,half=thick/2;
  for(let i=0;i<p.count;i++){const x=p.getX(i)*scale.x,y=p.getY(i)*scale.y,z=p.getZ(i)*scale.z,nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);let u,v;
   if(Math.abs(nz)>.5){u=.5+(nz>0?x:-x)*uPerMetre;v=.5+y/h;}
   else if(Math.abs(nx)>.5){u=.5+(x+(nx>0?half-z:z-half))*uPerMetre;v=.5+y/h;}
   else {u=.5+x*uPerMetre;v=.5+(y+(ny>0?half-z:z-half))/h;}
   uv.setXY(i,u,v);
  }
  uv.needsUpdate=true;
  report.leaves.push({pivot:pivot.name,vertices:p.count,width:w,height:h,thickness:thick,frontU:[.5-w*uPerMetre/2,.5+w*uPerMetre/2],frontV:[0,1],authoredCropCentre:tex.centre,textureRotation:leaf.material.map.rotation,textureRepeat:leaf.material.map.repeat.toArray(),textureOffset:leaf.material.map.offset.toArray()});
 }
 return report;
}
root.EP01DoorRecessedPull={apply,fitWoodUV};
})(window);
