/* Independent actual load-path replacement for the two original visible
 * side hinge assemblies. Existing door leaf pivots/axes, wood panels,
 * clear opening and jamb remain the same. Bottom thrust bearing transfers
 * moving weight into threshold/foundation; upper guide bearing resists
 * lateral load/moment into the solid timber header. Replaces old hinge
 * geometry only after both actual coaxial sockets and moving pins exist.
 * Not a force certification or actual hardware installation.
 */
(function(root){
'use strict';
function drilledBox(T,mesh,holes){
 const {width:w,height:h,depth:d}=mesh.geometry.parameters;
 const sh=new T.Shape();sh.moveTo(-w/2,-d/2);sh.lineTo(w/2,-d/2);sh.lineTo(w/2,d/2);sh.lineTo(-w/2,d/2);sh.closePath();
 for(const [x,z,r] of holes){const q=new T.Path();q.absarc(x,-z,r,0,Math.PI*2,true);sh.holes.push(q);}
 const g=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:40});g.rotateX(-Math.PI/2);g.translate(0,-h/2,0);
 // Preserve box-like world-facing grain UVs on all visible faces.
 const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i);
  if(Math.abs(ny)>.8)uv.setXY(i,x/w+.5,z/d+.5);
  else if(Math.abs(nz)>.8)uv.setXY(i,nz>0?x/w+.5:.5-x/w,y/h+.5);
  else uv.setXY(i,z/d+.5,y/h+.5);
 }
 uv.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function apply(T,world,options={}){
 const hook=world?.hooks?.entryDoor,g=hook?.group,pivots=hook?.leaves,metrics=g?.userData?.entryMetrics;
 if(!g||pivots?.length!==2||!metrics)return{ok:false,reason:'two actual pivot leaves required'};
 if(g.userData.ep01ConcealedPivot)return g.userData.ep01ConcealedPivot;
 const header=g.getObjectByName('eastDoorFrameHeader'),threshold=g.getObjectByName('eastDoorFlushThreshold');
 if(header?.geometry?.type!=='BoxGeometry'||threshold?.geometry?.type!=='BoxGeometry'||!pivots.every(p=>p.getObjectByName('eastDoorLeafWood')))return{ok:false,reason:'original physical header, threshold and leaves required'};
 const E=metrics.clearHeight,steel=new T.MeshPhysicalMaterial({name:'EP01_recessed_dark_satin_steel',color:0x514940,metalness:.88,roughness:.56,envMapIntensity:.34});
 const bronze=new T.MeshPhysicalMaterial({name:'EP01_thrust_phosphor_bronze_bushing',color:0x8d7757,metalness:.75,roughness:.58,envMapIntensity:.34});
 const baseMat=new T.MeshStandardMaterial({name:'EP01_pivot_structural_embedded_base',color:0x57504a,roughness:.94});
 const report={ok:true,version:'native-offset-concealed-pivot-candidate-v1',clearOpening:[metrics.clearWidth,metrics.clearHeight],sameAxis:true,leaves:[],removedVisibleSideAssembly:[],mechanicalLoadPath:'bottom pin/thrust collar/annular bearing/embedded plate; upper pin/annular guide/header; original jamb/wood thickness unchanged',headerActualSocketHole:true,thresholdActualSocketHole:true};
 // Hole centers follow the existing true hinge axis, not a guessed axis.
 const holes=(m)=>pivots.map(p=>[p.position.x-m.position.x,p.position.z-m.position.z,.0195]);
 const newHeader=drilledBox(T,header,holes(header)),newThreshold=drilledBox(T,threshold,holes(threshold));
 const ring=(r0,r1,h)=>new T.LatheGeometry([new T.Vector2(r0,-h/2),new T.Vector2(r1,-h/2),new T.Vector2(r1,h/2),new T.Vector2(r0,h/2),new T.Vector2(r0,-h/2)],48);
 function mesh(parent,n,geo,mat,x,y,z){const o=new T.Mesh(geo,mat);o.name=n;o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 function cyl(parent,n,r,h,mat,x,y,z){return mesh(parent,n,new T.CylinderGeometry(r,r,h,40),mat,x,y,z);}
 function box(parent,n,w,h,d,mat,x,y,z){return mesh(parent,n,new T.BoxGeometry(w,h,d),mat,x,y,z);}
 // The actual drilled wood header and flush threshold keep precisely their
 // previous bounding envelopes. Their apertures receive the metal casing.
 header.geometry=newHeader;threshold.geometry=newThreshold;
 for(const pivot of pivots){
  const sign=Math.sign(pivot.position.x),x=pivot.position.x,z=pivot.position.z,top=E;
  // Fixed annular bearing. Its bore has 0.5mm radial pin clearance. The
  // lower thrust cup rests on an embedded support plate below finished
  // floor; the top sleeve is housed fully within the existing top frame.
  const base=box(g,'eastDoorPivotEmbeddedThresholdFoundation',.084,.024,.067,baseMat,x,-.027,z);
  const lower=mesh(g,'eastDoorConcealedLowerThrustBearing',ring(.008,.0192,.024),bronze,x,-.009,z);
  const upper=mesh(g,'eastDoorConcealedUpperGuideBearing',ring(.008,.0192,.052),bronze,x,top+.027,z);
  // Moving shaft pins and leaf-end straps: same pivot (0,0,0), rotate
  // rigidly with leaf. Straps are mortised between door faces, not pasted
  // on the visible front; solid connections with bearing/collar.
  const lowPin=cyl(pivot,'eastDoorMovingLowerPivotPin',.0075,.040,steel,0,.011,z-pivot.position.z);
  const highPin=cyl(pivot,'eastDoorMovingUpperPivotPin',.0075,.044,steel,0,top,.0);
  const washer=mesh(pivot,'eastDoorMovingThrustCollar',ring(.00745,.016,.004),steel,0,.00505,0);
  const lowStrap=box(pivot,'eastDoorLowerMortisedLoadStrap',.072,.006,.033,steel,-sign*.028,.012,0);
  const highStrap=box(pivot,'eastDoorUpperMortisedGuideStrap',.072,.006,.033,steel,-sign*.028,top-.012,0);
  // Small structural fastener shanks are embedded in the actual leaf.
  // These extend from the strap into the wood, never through visible faces.
  for(const dx of [.024,.054])for(const zz of [-.010,.010]){
   cyl(pivot,'eastDoorLowerPivotAnchor',.0025,.021,steel,-sign*dx,.0195,zz);
   cyl(pivot,'eastDoorUpperPivotAnchor',.0025,.021,steel,-sign*dx,top-.0195,zz);
  }
  // Once the new load path exists, replace old surface hinges, including
  // the three old exposed barrels and plates per leaf. Timber remains.
  const ys=[.245,top*.50,top-.243];
  for(const o of [...pivot.children]){
   if(!o.isMesh)continue;const old=/^eastDoorHingeBarrel$|^eastDoorLeafHingePlate$/.test(o.name||'');
   const cap=!o.name&&o.geometry?.type==='CylinderGeometry'&&Math.abs(o.position.x)<.001&&Math.abs(o.position.z)<.001&&ys.some(y=>Math.abs(o.position.y-y-.051)<.0001);
   if(old||cap){report.removedVisibleSideAssembly.push({pivot:pivot.name,name:o.name||'old barrel cap'});pivot.remove(o);}
  }
  report.leaves.push({pivot:pivot.name,axis:[x,z],bearingInnerRadius:.008,pinRadius:.0075,radialClearance:.0005,lowerPinEngagement:.012,upperPinEngagement:.022,lowerBearingRange:[-.021,.003],baseRange:[-.039,-.015],upperBearingRange:[top+.001,top+.053],lowerThrustClearance:.00005,embeddedStrap:[.072,.006,.033],pinOnExactOriginalAxis:true});
 }
 for(const o of [...g.children])if(o.isMesh&&o.name==='eastDoorJambHingePlate'){report.removedVisibleSideAssembly.push({name:o.name,parent:g.name});g.remove(o);}
 // Optional cosmetic-only physical finish: real cavity stays as built;
 // low-contrast satin bronze, no glow. Existing veneer remains original
 // licensed grain/normal maps; diffuse warmer, neutral env fill preserved.
 if(options.finishes===true){
  for(const p of pivots){
   const pull=p.getObjectByName('eastDoorRoomSideRecessedFingerPull');
   pull?.traverse(o=>{if(o.isMesh){const m=o.material.clone();m.color.setHex(0x8b6c50);m.metalness=.40;m.roughness=.76;m.envMapIntensity=.42;m.needsUpdate=true;o.material=m;}});
   const leaf=p.getObjectByName('eastDoorLeafWood'),m=leaf.material.clone();
   m.color.setHex(0xc18c50);m.roughness=.92;m.envMapIntensity=.45;m.onBeforeCompile=leaf.material.onBeforeCompile;m.customProgramCacheKey=leaf.material.customProgramCacheKey;m.needsUpdate=true;leaf.material=m;
  }
  report.finishes={pull:'warm lower-contrast satin bronze candidate',wood:'warmer vertical licensed oak veneer, no baked height gradient'};
 }
 g.updateMatrixWorld(true);g.userData.ep01ConcealedPivot=report;return report;
}
root.EP01ConcealedPivotDoor={apply};
})(window);
