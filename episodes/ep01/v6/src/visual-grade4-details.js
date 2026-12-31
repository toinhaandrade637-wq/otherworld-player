/* EP01 residential finish refinement, additive candidate.
   Replaces a painted plaster ellipse pattern, over-tinted ball chair
   upholstery, flat fiberglass finish, blown ivory door motif, and the
   courtyard's colour-crop-as-bump proxy. All procedurally generated
   independent albedo, physical-height-derived tangent normals and
   roughness data. No geometry, UI, state, collider, light source or
   gameplay changes. Run after Grade2 + optional Grade3.
*/
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
 const hash=(x,y,seed)=>{let h=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x27d4eb2d)^Math.imul(seed|0,0x165667b1);h=Math.imul(h^(h>>>15),0x21f0aaad);h=Math.imul(h^(h>>>15),0x735a2d97);return((h^(h>>>15))>>>0)/4294967295;};
 function noise(u,v,nx,ny,seed){
  let x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
  const at=(x,y)=>hash((x%nx+nx)%nx,(y%ny+ny)%ny,seed);
  return mix(mix(at(i,j),at(i+1,j),a),mix(at(i,j+1),at(i+1,j+1),a),b);
 }
 const rgba=(a,i,r,g,b)=>{const j=i*4;a[j]=clamp(Math.round(r),0,255);a[j+1]=clamp(Math.round(g),0,255);a[j+2]=clamp(Math.round(b),0,255);a[j+3]=255;};
 function make(kind){
  // Dimensions below are physical metres per seamless texture tile, not
  // UV-estimated arbitrary repeat. Heights are metres, never cropped RGB.
  const cfg={
   plaster:[1024,1024,.96,.96], upholstery:[512,512,.12,.12], gelcoat:[512,512,.24,.24],
   ivory:[256,256,.10,.10], slats:[512,1024,.48,1.05]
  }[kind];if(!cfg)throw Error('unknown finish '+kind);
  const [W,H,width,height]=cfg,C=new Uint8Array(W*H*4),N=new Uint8Array(W*H*4),R=new Uint8Array(W*H*4),hf=new Float32Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const u=(x+.5)/W,v=(y+.5)/H,i=y*W+x;let r,g,b,rough,h;
   if(kind==='plaster'){
    // Mineral-lime plaster: subtle trowel-finish direction and independent
    // small aggregate/pores, no painted broad ellipse/stain pattern.
    const trowel=noise(u,v,11,7,113),grain=noise(u,v,58,71,31),fine=noise(u,v,160,187,42),pore=clamp((noise(u,v,273,261,73)-.79)*3.8);
    // Pale mineral finish has a higher physical diffuse reflectance.
    // Fine aggregate/trowel variation stays at real millimetre/centimetre
    // scales, never the previous broad painted oval spots.
    const color=(trowel-.5)*6.0+(grain-.5)*7.0+(fine-.5)*6.0-6.5*pore;
    r=220+color;g=213+color*.98;b=201+color*.90;
    h=(noise(u,v,13,23,19)-.5)*.00015+(grain-.5)*.00016+(fine-.5)*.00011-.00023*pore;
    rough=236+(grain-.5)*13+(fine-.5)*8+6*pore;
   }else if(kind==='upholstery'){
    // Genuine 2.22mm plain woven wool/cotton in a cognac/tobacco melange.
    // Interchanging warp and weft relief, paired fibres, rough yarn.
    const cycles=54,xx=u*cycles,yy=v*cycles,ix=Math.floor(xx),iy=Math.floor(yy),fx=xx-ix,fy=yy-iy;
    const wx=Math.pow(Math.max(0,Math.cos((fx-.5)*Math.PI)),1.2),wy=Math.pow(Math.max(0,Math.cos((fy-.5)*Math.PI)),1.2);
    const warpTop=((ix+iy)&1)===0,warp=warpTop?wx:wx*.48,weft=warpTop?wy*.48:wy;
    const yarn=Math.max(warp,weft),fibre=noise(u,v,196,171,77),melange=noise(u,v,22,28,10);
    const strand=warpTop?hash(ix%cycles,0,89):hash(iy%cycles,1,67);
    const tone=(melange-.5)*8+(strand-.5)*11+(fibre-.5)*7+(yarn-.65)*12;
    // Material albedo itself is moderate saddle-orange; cavity lighting
    // stays naturally lower. No emissive or arbitrary fill in the chair.
    r=175+tone;g=126+tone*.84;b=91+tone*.66;
    h=.00029*yarn+.000065*(fibre-.5)+.000024*(strand-.5);
    rough=233+10*(1-yarn)+(fibre-.5)*10;
   }else if(kind==='gelcoat'){
    // Pigmented glass-fibre/polyester gelcoat, not coloured rubber/plastic.
    // Roughness and orange-peel relief arise from tiny coating topography
    // at 0.6–2.8mm scale, not exaggerated scratches or texture-painted shine.
    const cloud=noise(u,v,4,5,11),pigment=noise(u,v,39,41,31),peel=noise(u,v,96,92,27),tiny=noise(u,v,173,171,49);
    const t=(cloud-.5)*3.9+(pigment-.5)*2.6;
    r=184+t;g=80+t*.80;b=44+t*.65;
    h=(peel-.5)*.000037+(tiny-.5)*.000012;
    rough=204+(peel-.5)*18+(tiny-.5)*10;
   }else if(kind==='ivory'){
    // Warm satin resin/mineral inlay, not white emissive paint. Micro
    // polishing has very small relief and separately controlled roughness.
    const cloud=noise(u,v,8,9,92),fine=noise(u,v,111,124,17),brush=noise(u,v,44,97,51);
    const t=(cloud-.5)*4+(fine-.5)*2.2;
    r=199+t;g=185+t*.95;b=157+t*.85;
    h=(brush-.5)*.000011+(fine-.5)*.000006;
    rough=219+(brush-.5)*15+(fine-.5)*5;
   }else{
    // 40mm pitch privacy-screen slats in the existing courtyard plane;
    // 35mm wood face + 5mm recessed channel. The existing photo-colour
    // crop is NOT interpreted as height, and no original pixels are used.
    const cycles=12,xx=u*cycles,ix=Math.floor(xx),fx=xx-ix,face=smooth(.03,.086,fx)*(1-smooth(.914,.970,fx));
    const grain=noise(u,v,150,16,23),long=noise(u,v,62,5,74),fine=noise(u,v,233,39,17),wood=hash(ix%cycles,42,63);
    const tone=(wood-.5)*17+(long-.5)*11+(grain-.5)*8+(fine-.5)*5;
    r=mix(67,139+tone,face);g=mix(44,86+tone*.73,face);b=mix(31,54+tone*.53,face);
    h=-.0021*(1-face)+(grain-.5)*.000075+(fine-.5)*.000029;
    rough=mix(244,219+(grain-.5)*14+(fine-.5)*5,face);
   }
   hf[i]=h;rgba(C,i,r,g,b);rgba(R,i,rough,rough,rough);
  }
  const dx=width/W,dy=height/H;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=y*W+x,p=hf[y*W+(x+W-1)%W],q=hf[y*W+(x+1)%W],a=hf[((y+H-1)%H)*W+x],b=hf[((y+1)%H)*W+x];
   let nx=-(q-p)/(2*dx),ny=-(b-a)/(2*dy),nz=1,l=Math.hypot(nx,ny,nz);
   rgba(N,i,128+127*nx/l,128+127*ny/l,128+127*nz/l);
  }
  return{kind,W,H,width,height,C,N,R,heightField:hf};
 }
 function palette(T,renderer,kind){
  const a=make(kind),tex=(d,color)=>{const t=new T.DataTexture(d,a.W,a.H,T.RGBAFormat,T.UnsignedByteType);t.name='EP01_'+kind+(color?'_albedo':'_materialdata');t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=Math.min(12,renderer?.capabilities?.getMaxAnisotropy?.()||8);t.needsUpdate=true;return t;};
  return{kind,width:a.width,height:a.height,map:tex(a.C,true),normal:tex(a.N,false),rough:tex(a.R,false),pixels:[a.W,a.H]};
 }
 function cloneTexture(t,repeat,offset){const q=t.clone();q.repeat.set(...repeat);q.offset.set(...offset);q.needsUpdate=true;return q;}
 function src(t){return(t?.image?.currentSrc||t?.image?.src||'').split('/').pop().split('?')[0];}
 function cloneMat(mat,physical=false,T){
  // Preserve Grade3 geometric mask and other verified custom shading. The
  // shader cache keys/hooks must not silently vanish in a material clone.
  let m=mat.clone();
  if(physical&&!m.isMeshPhysicalMaterial){
   m=new T.MeshPhysicalMaterial({name:mat.name,side:mat.side,shadowSide:mat.shadowSide,transparent:mat.transparent,opacity:mat.opacity,alphaTest:mat.alphaTest,depthWrite:mat.depthWrite,depthTest:mat.depthTest,vertexColors:mat.vertexColors});
   m.userData={...mat.userData};
  }
  if(mat.onBeforeCompile)m.onBeforeCompile=mat.onBeforeCompile;
  if(mat.customProgramCacheKey)m.customProgramCacheKey=mat.customProgramCacheKey;
  return m;
 }
 function bbox(T,o){o.geometry.computeBoundingBox();return o.geometry.boundingBox.getSize(new T.Vector3()).multiply(o.getWorldScale(new T.Vector3()));}
 function uvSpan(o){
  const uv=o.geometry.attributes.uv;if(!uv)return[1,1];let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
  for(let i=0;i<uv.count;i++){let u=uv.getX(i),v=uv.getY(i);a=Math.min(a,u);b=Math.max(b,u);c=Math.min(c,v);d=Math.max(d,v);}
  return[Math.max(.01,b-a),Math.max(.01,d-c)];
 }
 function physicalSpan(T,o,kind){
  const d=bbox(T,o),p=o.geometry.parameters||{},q=o.getWorldScale(new T.Vector3()),typ=o.geometry.type||'';
  // paddedCushion starts from a unit SphereGeometry then deforms the
  // actual position/UV arrays into a rounded rectangular seat. Its
  // original parameters.radius=1 is no longer the physical surface.
  if(kind==='upholstery'&&o.name==='eggChairSeatCushion')return[1.90*(d.x+d.z),d.y+Math.max(d.x,d.z)*.79];
  if(typ==='SphereGeometry'){const r=(p.radius||Math.max(d.x,d.y,d.z)*.5)*q.x;return[2*Math.PI*r,(p.thetaLength||Math.PI)*r];}
  if(typ==='TorusGeometry'){return[2*Math.PI*(p.radius||d.x/2)*q.x,2*Math.PI*(p.tube||.013)*q.x];}
  if(typ==='LatheGeometry'||typ==='CylinderGeometry'){return[Math.PI*Math.max(d.x,d.z),Math.max(.04,d.y)];}
  if(kind==='slats')return[p.width*q.x||Math.max(d.x,d.z),p.height*q.y||d.y];
  if(kind==='ivory')return[Math.max(.02,d.x,d.z),Math.max(.02,d.y)];
  if(kind==='upholstery'){
   if(/BackCushion/.test(o.name))return[d.x,d.y];
   return[Math.max(d.x,d.z),Math.max(.045,d.z,d.y)];
  }
  if(kind==='plaster'){if(d.y<Math.min(d.x,d.z))return[d.x,d.z];return[Math.max(d.x,d.z),d.y];}
  return[Math.max(d.x,d.z),Math.max(.025,d.y)];
 }
 const names={plaster:/^(entryPlasterWall|eastEntryHall(?:SouthWall|NorthReturn|EndWall|TurnWall|FarWall|Roof|TurnRoof))$/,upholstery:/^eggChair(?:SeatCushion|BackCushion|InnerShell|LoadBearingSeatPan)$/,gelcoat:/^(eggChairOuterShell|eggChairSwivelPedestal|eggCutEdgeRim)$/,ivory:/^eastDoorSplitMotif$/};
 function identify(o,m){
  if(names.plaster.test(o.name||''))return'plaster';
  if(names.upholstery.test(o.name||'')||/^eggChair(?:Upholstery|TailoredInnerLining)/.test(m.name||''))return'upholstery';
  if(names.gelcoat.test(o.name||'')||m.name==='eggChairFibreglassLacquer')return'gelcoat';
  if(names.ivory.test(o.name||''))return'ivory';
  if(src(m.map)==='slats.jpg'&&src(m.bumpMap)==='slats.jpg')return'slats';
  return null;
 }
 function apply(T,world,scene,renderer,opt={}){
  if(!world?.root)return{ok:false,reason:'world root missing'};
  if(world.root.userData.ep01ResidentialDetailGrade)return world.root.userData.ep01ResidentialDetailGrade;
  world.root.updateMatrixWorld(true);
  const pal={},report={ok:true,version:'residential-finish-detail-v1',geometryChanged:false,lightSourcesChanged:false,shaderHooksPreserved:true,surfaces:[],families:{},removedColorHeightProxies:0};
  world.root.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.geometry?.attributes?.uv)return;
   const old=Array.isArray(o.material)?o.material:[o.material],next=[];
   for(const material of old){
    if(!material?.isMeshStandardMaterial){next.push(material);continue;}
    const kind=identify(o,material);if(!kind){next.push(material);continue;}
    const p=pal[kind]||(pal[kind]=palette(T,renderer,kind)),span=physicalSpan(T,o,kind),uv=uvSpan(o);
    // Three ExtrudeGeometry's face UVs are actual shape-coordinate
    // units. Its side UVs can have unrelated extrema; don't use global
    // UV-span to infer front motif/seat pan grain size.
    const metricExtrude=o.geometry.type==='ExtrudeGeometry'&&(kind==='ivory'||kind==='upholstery');
    const metricEggSeat=kind==='upholstery'&&o.name==='eggChairSeatCushion'&&o.geometry.userData.ep01EggSeatClothMetric?.tileMetres===p.width;
    const repeat=metricEggSeat?[1,1]:metricExtrude?[1/p.width,1/p.height]:[Math.max(.08,span[0]/(p.width*uv[0])),Math.max(.08,span[1]/(p.height*uv[1]))];
    // Stable offset per material object, independent of camera.
    const pos=o.getWorldPosition(new T.Vector3()),seed=Math.round(pos.x*1201+pos.z*1709+pos.y*333);
    const offset=[hash(seed,17,9),hash(seed,41,3)];if(kind==='ivory')offset[0]=offset[1]=0;
    const m=cloneMat(material,kind==='gelcoat'||kind==='ivory',T);
    m.name='EP01_finish_'+kind+'_'+(o.name||'courtyardScreen');
    m.map=cloneTexture(p.map,repeat,offset);m.normalMap=cloneTexture(p.normal,repeat,offset);m.roughnessMap=cloneTexture(p.rough,repeat,offset);
    m.bumpMap=null;m.bumpScale=0;m.color.setHex(0xffffff);m.metalness=0;
    if(kind==='plaster'){
     // Mineral plaster reflects diffuse room light, not glossy paint.
     m.roughness=1;
     // This long interior plaster wall previously used .45 environment
     // intensity. Replacing it with .23 accidentally cut its real room
     // indirect illumination nearly in half. Retain its original indirect
     // response; don't add a new fill or remove Grade3 visibility masks.
     m.envMapIntensity=o.name==='entryPlasterWall'?(material.envMapIntensity??.45):.23;
     m.normalScale.set(.95,.95);
    }else if(kind==='upholstery'){
     // Do not add a lamp to the chair: genuine brighter fabric pigment,
     // visible yarn relief and modest wool surface sheen in the real light.
     m.roughness=1;m.envMapIntensity=.29;m.normalScale.set(.76,.76);
     if(m.isMeshPhysicalMaterial){m.specularIntensity=.22;m.ior=1.46;m.sheen=.32;m.sheenColor.setHex(0xbc8e63);m.sheenRoughness=.96;}
    }else if(kind==='gelcoat'){
     // Opaque pigment in glass-fibre gelcoat: dielectric IOR & energy-
     // conserving broad highlight from the existing real window/ceiling.
     m.roughness=.47;m.envMapIntensity=.67;m.normalScale.set(.95,.95);
     m.ior=1.50;m.specularIntensity=.83;m.clearcoat=.38;m.clearcoatRoughness=.29;
     // Default vintage satin finish; exact prior gloss via legacy. Preserve the existing real pigment,
     // orange-peel slopes, roughness microfield, dielectric Fresnel and
     // environment gain. A less polished pigmented polyester gelcoat
     // has a broad lobe and only a small residual second clearcoat lobe.
     const eggFinishValues=new URLSearchParams(root.location?.search||'').getAll('eggFinish');
     if(!(eggFinishValues.length===1&&eggFinishValues[0]==='legacy')){
      m.roughness=.76;m.clearcoat=.09;m.clearcoatRoughness=.58;
     }
    }else if(kind==='ivory'){
     // Set a physically diffuse bone-toned inlay with fine satin finish.
     // Original split motif shape is exactly unchanged.
     m.roughness=.70;m.envMapIntensity=.33;m.normalScale.set(.72,.72);
     m.ior=1.49;m.specularIntensity=.58;m.clearcoat=.11;m.clearcoatRoughness=.43;
    }else if(kind==='slats'){
     m.roughness=1;m.envMapIntensity=.22;m.normalScale.set(.76,.76);report.removedColorHeightProxies++;
    }
    m.needsUpdate=true;next.push(m);
    report.surfaces.push({name:o.name||'(unnamed courtyard screen)',type:kind,originalName:material.name||'',originalMap:src(material.map)||'procedural',originalBump:src(material.bumpMap)||null,geometry:o.geometry.type,physicalSpan:span,uvSpan:uv,repeat,sidePreserved:m.side===material.side,shadowSidePreserved:m.shadowSide===material.shadowSide,shaderHookPreserved:m.onBeforeCompile===material.onBeforeCompile});
    report.families[kind]=(report.families[kind]||0)+1;
   }
   o.material=Array.isArray(o.material)?next:next[0];
  });
  report.textures=Object.fromEntries(Object.entries(pal).map(([k,v])=>[k,{pixels:v.pixels,tileMetres:[v.width,v.height],separateColorNormalRoughness:true}]));
  world.root.userData.ep01ResidentialDetailGrade=report;
  return report;
 }
 root.EP01ResidentialDetailGrade={apply};
})(window);
