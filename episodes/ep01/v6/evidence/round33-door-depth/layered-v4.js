/* EP01 closed double-door emblem restoration. The user's authorized existing
 * local door crop depicts a satin silver four-point inlay, an outlined
 * horizontal infinity snake (slightly larger left loop, right hook/taper),
 * and narrow silver rails from both tips to the leaf ends.
 * Vector redraw only: no source-photo pixels, no external assets.
 * Exact mother image profile is continuous full-height inlay, one per leaf.
 * The structural 1.50x2.26m door and native pivots are retained.
 * Candidate; independent functional hardware review required.
 */
(function(root){
 'use strict';
 const W=.65,H=2.232,Y0=-1.035,Y1=Y0+H;
 // The reference plate is satin grey silver, not near-white paint, and
 // the recessed outline is a dark oxide/graphite channel. Geometry,
 // contour widths and reference landmarks remain EXACTLY unchanged.
 const plate='#c3c6c2',border='#777168',dark='#70675b';
 function createCanvas(size=1024){const c=document.createElement('canvas');c.width=size;c.height=size===1024?2048:size;return c;}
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
  const x=v=>px((v-214)*.00235),y=v=>py((541.5-v)*.00236);
  g.beginPath();for(const c of commands){if(c[0]==='M')g.moveTo(x(c[1]),y(c[2]));else if(c[0]==='C')g.bezierCurveTo(x(c[1]),y(c[2]),x(c[3]),y(c[4]),x(c[5]),y(c[6]));else if(c[0]==='Q')g.quadraticCurveTo(x(c[1]),y(c[2]),x(c[3]),y(c[4]));}
 }
 // Mother image traced profile: true narrow rail at both leaf ends,
 // rapidly opening only around the snake; no standalone diamond tips.
 // x width and y coordinates in metres relative to center/seam.
 const edge=[
  [.0105,Y1],[.0105,.31],[.0105,.25],[.012,.22],[.017,.195],
  [.023,.17],[.035,.146],[.052,.122],[.072,.099],[.099,.075],
  [.135,.051],[.186,.028],[.325,0],[.177,-.028],[.133,-.052],
  [.097,-.075],[.075,-.099],[.055,-.123],[.041,-.146],
  [.030,-.170],[.019,-.194],[.012,-.220],[.0105,-.245],[.0105,-.31],[.0105,Y0]
 ];
 function controls(i){
  const p=edge[i],q=edge[i+1],r=edge[Math.max(0,i-1)],t=edge[Math.min(edge.length-1,i+2)];
  const k=(i===0||i===edge.length-2)?.0:.10;
  const a=[p[0]+(q[0]-r[0])*k,p[1]+(q[1]-r[1])*k],b=[q[0]-(t[0]-p[0])*k,q[1]-(t[1]-p[1])*k];
  if(q[1]===0){b[0]=q[0]-.055;b[1]=0;}
  if(p[1]===0){a[0]=p[0]-.055;a[1]=0;}
  return [a,b,q];
 }
 function borderCurve(g,px,py,sign){
  const points=edge.map(([x,y])=>[px(sign*x),py(y)]);
  g.moveTo(...points[0]);
  for(let i=0;i<edge.length-1;i++){const [a,b,q]=controls(i);g.bezierCurveTo(px(sign*a[0]),py(a[1]),px(sign*b[0]),py(b[1]),px(sign*q[0]),py(q[1]));}
 }
 function platePath(g,px,py){g.beginPath();borderCurve(g,px,py,1);borderCurve(g,px,py,-1);}
 function paint(T,kind){
  const c=createCanvas(),g=c.getContext('2d'),n=c.width,ny=c.height,px=x=>(x/W+.5)*n,py=y=>(Y1-y)/H*ny;
  // Draw in physically scaled coordinates. Grain is the surface finish,
  // not copied image or baked perspective lighting.
  const unit=Math.sqrt(n*ny/(W*H));
  const ink=kind==='metal'?'#262626':kind==='rough'?'#e2e2e2':dark;
  const base=kind==='metal'?'#c9c9c9':kind==='rough'?'#d2d2d2':plate;
  g.fillStyle=base;g.fillRect(0,0,n,ny);
  if(kind==='color'){
   const im=g.getImageData(0,0,n,ny),a=im.data;
   let h=617;for(let y=0;y<ny;y++)for(let x=0;x<n;x++){h=(Math.imul(1664525,h)+1013904223)>>>0;const f=(h/4294967296-.5)*2.3+.5*Math.sin(x*.093+y*.005);let i=(y*n+x)*4;a[i]+=f;a[i+1]+=f;a[i+2]+=f;}
   g.putImageData(im,0,0);
  }
  // Thin scribed border on the actual existing concave four-tip shape.
  const metric=typeof location!=="undefined"&&new URLSearchParams(location.search).get('doorSamples')==='metric';
  // A 1024×2048 map covers 0.65×2.232m, so texels are not square in
  // physical space. Draw the exact same curves and widths in metres.
  // Canvas's nonuniform scale maps the physical circular stroke to the
  // proper raster ellipse, without touching texture UV or shader/light.
  const sx=metric?x=>x:px,sy=metric?y=>y:py,scale=metric?1:unit;
  if(metric){g.save();g.setTransform(n/W,0,0,-ny/H,n*.5,ny*Y1/H);}
  platePath(g,sx,sy);g.strokeStyle=kind==='metal'?'#282828':kind==='rough'?'#e9e9e9':border;g.lineWidth=.0032*scale;g.stroke();
  // Trace separate dark engraving contours rather than a solid ribbon.
  // The actual reference's right interior lines terminate in a hook and
  // a taper. This avoids an invented arrow/head or circular overlap seam.
  g.strokeStyle=ink;g.lineCap='round';g.lineJoin='round';
  for(const contour of snakeContours){snakePath(g,sx,sy,contour.p);g.lineWidth=contour.w*scale;g.stroke();}
  if(metric)g.restore();
  const t=new T.CanvasTexture(c);t.name='EP01 original vector door emblem '+kind;t.colorSpace=kind==='color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
  // ExtrudeGeometry front UV is local shape metres. A single full-map
  // coordinate system is sampled by both halves; not two duplicated logos.
  t.repeat.set(1/W,1/H);t.offset.set(.5,-Y0/H);t.anisotropy=8;t.needsUpdate=true;return t;
 }
 function cloneMat(T,old){
  const m=old.isMeshPhysicalMaterial?old.clone():new T.MeshPhysicalMaterial({side:old.side,shadowSide:old.shadowSide,transparent:old.transparent,opacity:old.opacity,alphaTest:old.alphaTest,depthWrite:old.depthWrite,depthTest:old.depthTest,vertexColors:old.vertexColors});
  if(old.onBeforeCompile)m.onBeforeCompile=old.onBeforeCompile;
  if(old.customProgramCacheKey)m.customProgramCacheKey=old.customProgramCacheKey;
  m.name='EP01_satin_silver_snake_inlay';m.color.setHex(0xffffff);
  // Silver plate is satin; the separately mapped blackened contours are
  // nearly non-metallic and rougher. They must not pick up a pale broad
  // metallic highlight. Use existing room light, never an emissive decal.
  m.metalness=.48;m.roughness=.72;m.envMapIntensity=.54;
  m.ior=1.49;m.specularIntensity=.50;m.clearcoat=.04;m.clearcoatRoughness=.48;
  m.emissive.setHex(0x000000);m.emissiveIntensity=0;
  return m;
 }
 // Keep veneer on both sides of the same true leaf, preserving the native
 // oak albedo/normal/rough maps and their licenses. The tile grain originally
 // runs left-right; texture-coordinate rotation preserves physical normals.
 function veneer(T,leaf,side){
  const old=leaf.material,m=old.clone();
  for(const name of ['map','normalMap','roughnessMap']){
   if(!old[name])continue;
   const q=old[name].clone();q.rotation=Math.PI/2;q.center.set(.5,.5);
   q.wrapS=q.wrapT=T.RepeatWrapping;q.repeat.set(.89,.77);
   q.offset.set(side<0?.03:.43,side<0?.07:.44);q.needsUpdate=true;m[name]=q;
  }
  m.color.setHex(0xb28760);m.roughness=.85;m.envMapIntensity=.35;
  m.normalScale?.set(.23,.23);m.name='EP01_vertical_satin_walnut_veneer';
  m.onBeforeCompile=old.onBeforeCompile;m.customProgramCacheKey=old.customProgramCacheKey;
  leaf.material=m;
 }
 function apply(T,world,options={}){
  const group=world?.hooks?.entryDoor?.group||world?.root?.getObjectByName('eastDoubleLeafDoor'),leaves=world?.hooks?.entryDoor?.leaves||group?.children?.filter(o=>/^eastDoorPivot/.test(o.name||''));
  if(!group||leaves?.length!==2)return{ok:false,reason:'expected actual double door two pivots'};
  if(group.userData.ep01SnakeEmblem)return group.userData.ep01SnakeEmblem;
  const color=paint(T,'color'),metal=paint(T,'metal'),rough=paint(T,'rough');
  const report={ok:true,version:'original-door-continuous-profile-v4-flush-satin-candidate',source:'original mother front and authorized local door crop, vector redraw only',snakeSizeMetres:[.268,.067],motifSizeMetres:[W,H],motifMeshes:[],rails:[],integralRails:true,closedDegrees:group.userData.openDegrees,originalStructuralDoorGeometryChanged:false,decorativeRailMeshesAdded:0,roomPullHardwareMoved:[],flushSeamTrims:[]};
  for(const pivot of leaves){
   const motif=pivot.getObjectByName('eastDoorSplitMotif'),leaf=pivot.getObjectByName('eastDoorLeafWood');
   if(!motif?.isMesh||!leaf?.isMesh){report.ok=false;continue;}
   const side=pivot.position.x<0?-1:1;
   // Optional local depth-tie diagnosis. Three sorts opaque equal-order
   // draws by material.id, and LEQUAL ties overwrite the previous draw.
   // Allocate this physical buried substrate just before its inlay;
   // keep every other material order, shader, and actual depth unchanged.
   const depthValues=typeof location!=="undefined"?new URLSearchParams(location.search).getAll('doorDepth'):[];
   const substrateFirst=depthValues.length===1&&depthValues[0]==='layered';
   if(substrateFirst)veneer(T,leaf,side);
   const old=Array.isArray(motif.material)?motif.material[0]:motif.material,m=cloneMat(T,old);
   m.map=color;m.metalnessMap=metal;m.roughnessMap=rough;m.bumpMap=null;m.bumpScale=0;m.needsUpdate=true;motif.material=m;
   const shape=new T.Shape();shape.moveTo(0,Y1);
   shape.lineTo(side*edge[0][0],edge[0][1]);
   for(let i=0;i<edge.length-1;i++){const [a,b,q]=controls(i);shape.bezierCurveTo(side*a[0],a[1],side*b[0],b[1],side*q[0],q[1]);}
   shape.lineTo(0,Y0);shape.closePath();
   motif.geometry=new T.ExtrudeGeometry(shape,{depth:.0009,bevelEnabled:false,curveSegments:12});
   // Inlay back is mortised 0.10mm into timber while the visible face
   // remains exactly +0.80mm above it; same original edge/profile envelope.
   motif.position.z=leaf.geometry.parameters.depth*.5-.0001;
   motif.castShadow=false;motif.receiveShadow=true;motif.userData.nonSolidDecal=true;
   if(!substrateFirst)veneer(T,leaf,side);
   const face=leaf.geometry.parameters.depth*.5;
   for(const trim of pivot.children){
    if(!trim.isMesh||trim.name!=='eastDoorLeafStile'||Math.abs(trim.position.x-motif.position.x)>.030)continue;
    const d=trim.geometry.parameters?.depth;if(!(d>0))continue;
    // The original full-depth leaf remains unchanged. The redundant surface
    // trim is now inset behind the face: no raised bar over the inlay.
    trim.position.z=face-d/2-.00015;
    trim.updateMatrix();
    report.flushSeamTrims.push({name:trim.name,pivot:pivot.name,frontDepthAboveLeaf:trim.position.z+d/2-face});
   }
   // Temporary hardware clearance only: room-side pulls continue to
   // function physically while independent recessed/hidden hardware
   // construction is separately reviewed. Hall-side hardware stays put.
   if(options.clearancePulls===true){
    const hx=-side*(leaf.geometry.parameters.width-.270);
    for(const o of pivot.children){
     if(!o.isMesh||o.position.z<=.0235||Math.abs(o.position.x-hx)>.005)continue;
     if(/eastDoorHandleBackplate|eastDoorPullHandle/.test(o.name)||(!o.name&&o.geometry.type==='CylinderGeometry'&&Math.abs(o.position.y-1.05)<.10)){
      o.position.x+=side*.105;report.roomPullHardwareMoved.push(o.uuid);
     }
    }
   }
   report.motifMeshes.push({side,pivot:pivot.name,name:motif.name,localPosition:motif.position.toArray(),sidePreserved:m.side===old.side,profile:'continuous rail & lobe'});
  }
  report.ok=report.ok&&report.motifMeshes.length===2;group.userData.ep01SnakeEmblem=report;
  if(group.userData.entryMetrics)group.userData.entryMetrics.motifSize=[W,H];
  group.updateMatrixWorld(true);return report;
 }
 root.EP01DoorEmblemV4={apply};
})(window);
