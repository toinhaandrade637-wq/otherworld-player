/* EP01 closed double-door emblem restoration. The user's authorized existing
 * local door crop depicts a satin silver four-point inlay, an outlined
 * horizontal infinity snake (slightly larger left loop, right hook/taper),
 * and narrow silver rails from both tips to the leaf ends.
 * Vector redraw only: no source-photo pixels, no external assets.
 * Existing motif mesh, its .452x.52m shape and pivot are preserved. Snake
 * is an inlay texture on the existing two halves; the thin physical rails
 * are inside the existing motif depth/envelope, one on each real leaf.
 */
(function(root){
 'use strict';
 const W=.452,H=.52;
 // The reference plate is satin grey silver, not near-white paint, and
 // the recessed outline is a dark oxide/graphite channel. Geometry,
 // contour widths and reference landmarks remain EXACTLY unchanged.
 const plate='#acafaa',border='#49453d',dark='#28241f';
 function createCanvas(size=1024){const c=document.createElement('canvas');c.width=size;c.height=size;return c;}
 // The coordinates below are metres in the existing motif's local plane.
 // Measured proportions from the user source: snake x -0.101..+0.087m,
 // y +/-0.029m; left lobe a little larger. No invented cartoon features.
 // Redrawn contours trace the distinctive original snake body edges:
 // the larger left double contour, the right outline, the short hooked
 // upper-inner tip and the asymmetric lower-inner taper. Coordinates
 // are traced landmarks expressed in the authorised crop's pixel scale,
 // then mapped to the real .188 x .050m motif region. No image pixels.
 const snakeContours=[
  {w:.00365,p:[['M',214,538.9],['C',195,527.5,177,524.8,163.4,531.9],['C',150.2,537.5,150,547,163.7,552.4],['C',180.5,559.1,198,552.1,214,544.0]]},
  {w:.00285,p:[['M',214,541.3],['C',197.3,532.1,181.6,529,168.9,533.5],['C',158,537.4,157.9,545.1,169.6,549.4],['C',182.9,554.2,199,548.3,214,541.6]]},
  {w:.00345,p:[['M',214,538.7],['C',230.5,528.7,246.4,526.9,256.2,531.5],['C',269,536.8,269,546.7,256,550.3],['C',245.7,554.5,229.9,549.9,214,544.0]]},
  {w:.00285,p:[['M',214,541.0],['C',230,533.1,245.6,530.4,253.5,534.4],['Q',258.1,536.9,257,539]]},
  {w:.00315,p:[['M',214,542.7],['C',228,546.6,238.5,548.2,244.8,548.4]]},
  {w:.00155,p:[['M',244.8,548.4],['Q',249.5,549.0,253,549.7]]}
 ];
 function snakePath(g,px,py,commands){
  const x=v=>px((v-214)*.00165),y=v=>py((541.5-v)*.00178);
  g.beginPath();for(const c of commands){if(c[0]==='M')g.moveTo(x(c[1]),y(c[2]));else if(c[0]==='C')g.bezierCurveTo(x(c[1]),y(c[2]),x(c[3]),y(c[4]),x(c[5]),y(c[6]));else if(c[0]==='Q')g.quadraticCurveTo(x(c[1]),y(c[2]),x(c[3]),y(c[4]));}
 }
 function platePath(g,px,py){
  g.beginPath();g.moveTo(px(0),py(.26));g.quadraticCurveTo(px(.038),py(.055),px(.226),py(0));g.quadraticCurveTo(px(.038),py(-.055),px(0),py(-.26));g.quadraticCurveTo(px(-.038),py(-.055),px(-.226),py(0));g.quadraticCurveTo(px(-.038),py(.055),px(0),py(.26));g.closePath();
 }
 function paint(T,kind){
  const c=createCanvas(),g=c.getContext('2d'),n=c.width,px=x=>(x/W+.5)*n,py=y=>(.5-y/H)*n;
  // Draw in physically scaled coordinates. Grain is the surface finish,
  // not copied image or baked perspective lighting.
  const unit=n/Math.sqrt(W*H);
  const ink=kind==='metal'?'#101010':kind==='rough'?'#f5f5f5':dark;
  const base=kind==='metal'?'#c9c9c9':kind==='rough'?'#d2d2d2':plate;
  g.fillStyle=base;g.fillRect(0,0,n,n);
  if(kind==='color'){
   const im=g.getImageData(0,0,n,n),a=im.data;
   let h=617;for(let y=0;y<n;y++)for(let x=0;x<n;x++){h=(Math.imul(1664525,h)+1013904223)>>>0;const f=(h/4294967296-.5)*2.3+.5*Math.sin(x*.093+y*.005);let i=(y*n+x)*4;a[i]+=f;a[i+1]+=f;a[i+2]+=f;}
   g.putImageData(im,0,0);
  }
  // Thin scribed border on the actual existing concave four-tip shape.
  platePath(g,px,py);g.strokeStyle=kind==='metal'?'#282828':kind==='rough'?'#e9e9e9':border;g.lineWidth=.0032*unit;g.stroke();
  // Trace separate dark engraving contours rather than a solid ribbon.
  // The actual reference's right interior lines terminate in a hook and
  // a taper. This avoids an invented arrow/head or circular overlap seam.
  g.strokeStyle=ink;g.lineCap='round';g.lineJoin='round';
  for(const contour of snakeContours){snakePath(g,px,py,contour.p);g.lineWidth=contour.w*unit;g.stroke();}
  const t=new T.CanvasTexture(c);t.name='EP01 original vector door emblem '+kind;t.colorSpace=kind==='color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
  // ExtrudeGeometry front UV is local shape metres. A single full-map
  // coordinate system is sampled by both halves; not two duplicated logos.
  t.repeat.set(1/W,1/H);t.offset.set(.5,.5);t.anisotropy=8;t.needsUpdate=true;return t;
 }
 function cloneMat(T,old){
  const m=old.isMeshPhysicalMaterial?old.clone():new T.MeshPhysicalMaterial({side:old.side,shadowSide:old.shadowSide,transparent:old.transparent,opacity:old.opacity,alphaTest:old.alphaTest,depthWrite:old.depthWrite,depthTest:old.depthTest,vertexColors:old.vertexColors});
  if(old.onBeforeCompile)m.onBeforeCompile=old.onBeforeCompile;
  if(old.customProgramCacheKey)m.customProgramCacheKey=old.customProgramCacheKey;
  m.name='EP01_satin_silver_snake_inlay';m.color.setHex(0xffffff);
  // Silver plate is satin; the separately mapped blackened contours are
  // nearly non-metallic and rougher. They must not pick up a pale broad
  // metallic highlight. Use existing room light, never an emissive decal.
  m.metalness=.52;m.roughness=.72;m.envMapIntensity=.30;
  m.ior=1.49;m.specularIntensity=.50;m.clearcoat=.04;m.clearcoatRoughness=.48;
  m.emissive.setHex(0x000000);m.emissiveIntensity=0;
  return m;
 }
 function railTexture(T){
  let c=createCanvas(128),g=c.getContext('2d'),n=c.width;
  let grad=g.createLinearGradient(0,0,n,0);
  // Thin engraved outer edge and satin nickel core as in the reference.
  grad.addColorStop(0,'#716f66');grad.addColorStop(.12,'#aaa9a1');grad.addColorStop(.28,'#c0c1bc');grad.addColorStop(.78,'#b5b6b0');grad.addColorStop(.93,'#a5a49c');grad.addColorStop(1,'#69665e');
  g.fillStyle=grad;g.fillRect(0,0,n,n);
  let t=new T.CanvasTexture(c);t.name='EP01 original nickel inlay rail';t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.needsUpdate=true;return t;
 }
 function apply(T,world){
  const group=world?.hooks?.entryDoor?.group||world?.root?.getObjectByName('eastDoubleLeafDoor'),leaves=world?.hooks?.entryDoor?.leaves||group?.children?.filter(o=>/^eastDoorPivot/.test(o.name||''));
  if(!group||leaves?.length!==2)return{ok:false,reason:'expected actual double door two pivots'};
  if(group.userData.ep01SnakeEmblem)return group.userData.ep01SnakeEmblem;
  const color=paint(T,'color'),metal=paint(T,'metal'),rough=paint(T,'rough'),railMap=railTexture(T);
  const railMat=new T.MeshPhysicalMaterial({name:'EP01_satin_nickel_vertical_inlay',color:0xffffff,map:railMap,metalness:.52,roughness:.55,ior:1.50,specularIntensity:.67,clearcoat:.08,clearcoatRoughness:.45,envMapIntensity:.39});
  const report={ok:true,version:'original-infinity-snake-door-v2-satin-engraving',source:'existing authorized EP01 door crop used solely as anatomical/vector reference; no copied photo pixels',snakeSizeMetres:[.188,.050],motifSizeMetres:[W,H],motifMeshes:[],rails:[],closedDegrees:group.userData.openDegrees,textureScope:'existing actual split four-tip motif; shared full planar UV',originalStructuralDoorGeometryChanged:false,decorativeRailMeshesAdded:4,railDepthWithinOriginalMotif:true};
  for(const pivot of leaves){
   const motif=pivot.getObjectByName('eastDoorSplitMotif'),leaf=pivot.getObjectByName('eastDoorLeafWood');
   if(!motif?.isMesh||!leaf?.isMesh){report.ok=false;report.reason='missing split motif/wood leaf';continue;}
   const old=Array.isArray(motif.material)?motif.material[0]:motif.material,m=cloneMat(T,old);
   m.map=color;m.metalnessMap=metal;m.roughnessMap=rough;m.bumpMap=null;m.bumpScale=0;m.needsUpdate=true;motif.material=m;
   const side=pivot.position.x<0?-1:1;
   // Door leaf's original local bounds determine true inlay rails. The
   // motif starts exactly at the free leaf's edge (not the group centre).
   leaf.geometry.computeBoundingBox();leaf.updateMatrix();const b=leaf.geometry.boundingBox.clone().applyMatrix4(leaf.matrix);
   const freeX=motif.position.x, width=.012, depth=.0007, cx=freeX+side*width*.5;
   // Rails lift only 0.00075m from leaf, below existing motif's 0.0035m.
   const z=b.max.z+.0004,cy=motif.position.y;
   const segments=[[b.min.y+.006,cy-H/2+.002,'Lower'],[cy+H/2-.002,b.max.y-.006,'Upper']];
   for(const [lo,hi,label] of segments){if(!(hi>lo))continue;
    const o=new T.Mesh(new T.BoxGeometry(width,hi-lo,depth),railMat);
    o.name='eastDoorSilverInlay'+(side<0?'North':'South')+label;
    o.position.set(cx,(lo+hi)/2,z);o.castShadow=false;o.receiveShadow=true;
    // An inlay is not an extra collider; its physical envelope is already
    // inside the existing leaf/raised motif. It turns with its true pivot.
    o.userData.nonSolidDecal=true;o.userData.doorInlay=true;pivot.add(o);
    report.rails.push({name:o.name,pivot:pivot.name,width,height:hi-lo,frontDepthAboveLeaf:z+depth*.5-b.max.z,localCenter:o.position.toArray()});
   }
   report.motifMeshes.push({side,pivot:pivot.name,name:motif.name,localPosition:motif.position.toArray(),sidePreserved:m.side===old.side});
  }
  report.ok=report.ok&&report.motifMeshes.length===2&&report.rails.length===4;
  group.userData.ep01SnakeEmblem=report;group.updateMatrixWorld(true);return report;
 }
 root.EP01DoorEmblem={apply};
})(window);
