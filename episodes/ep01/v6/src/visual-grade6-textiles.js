/* EP01 reference finish continuation (standalone material-only candidate).
 * Original woven two-tone sofa throw based on the mother's dark navy/ivory
 * cloth; physical .18m tile (84 yarns) matches the existing actual drape UV.
 * Existing licensed linen maps on the curtain are retained and cloned with
 * repeats derived from actual curved textile arc lengths. Optional slate
 * painted cabinet finish affects only exact known cabinet boards. No
 * position/index/UV, geometry, collisions, lights, props or logic changes.
 */
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const hash=(x,y,s)=>{let h=Math.imul(x|0,0x45d9f3b)^Math.imul(y|0,0x27d4eb2d)^Math.imul(s|0,0x165667b1);h=Math.imul(h^(h>>>15),0x21f0aaad);h=Math.imul(h^(h>>>15),0x735a2d97);return((h^(h>>>15))>>>0)/4294967295;};
 function noise(u,v,nx,ny,seed){
  let x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
  const at=(i,j)=>hash((i%nx+nx)%nx,(j%ny+ny)%ny,seed);
  return mix(mix(at(i,j),at(i+1,j),a),mix(at(i,j+1),at(i+1,j+1),a),b);
 }
 function drain(work){let next;do{next=work.next();}while(!next.done);return next.value;}
 async function drainAsync(work,yieldTask){let next;do{next=work.next();if(!next.done)await yieldTask(next.value);}while(!next.done);return next.value;}
 const rgba=(a,i,r,g,b)=>{const q=i*4;a[q]=clamp(Math.round(r),0,255);a[q+1]=clamp(Math.round(g),0,255);a[q+2]=clamp(Math.round(b),0,255);a[q+3]=255;};
 function dataTex(T,renderer,W,H,d,col,n){
  const t=new T.DataTexture(d,W,H,T.RGBAFormat,T.UnsignedByteType);t.name=n;t.colorSpace=col?T.SRGBColorSpace:T.NoColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(12,renderer?.capabilities?.getMaxAnisotropy?.()||8);t.needsUpdate=true;return t;
 }
 function* fromHeight(T,renderer,name,W,H,tile,C,R,field){
  const N=new Uint8Array(W*H*4),dx=tile[0]/W,dy=tile[1]/H;
  for(let y=0;y<H;y++){if(y>0&&y%8===0)yield "texture rows";for(let x=0;x<W;x++){
   const k=y*W+x,a=field[y*W+(x+W-1)%W],b=field[y*W+(x+1)%W],c=field[((y+H-1)%H)*W+x],d=field[((y+1)%H)*W+x],nx=-(b-a)/(2*dx),ny=-(d-c)/(2*dy),l=Math.hypot(nx,ny,1);
   rgba(N,k,128+127*nx/l,128+127*ny/l,128+127/l);
  }}
  return{tile,pixels:[W,H],map:dataTex(T,renderer,W,H,C,true,name+' albedo'),normal:dataTex(T,renderer,W,H,N,false,name+' physical height normal'),rough:dataTex(T,renderer,W,H,R,false,name+' roughness')};
 }
 function* throwMaps(T,renderer){
  const W=1024,H=1024,tile=[.18,.18],C=new Uint8Array(W*H*4),R=new Uint8Array(W*H*4),field=new Float32Array(W*H);
  const threads=84,cellThreads=14; // 2.143mm yarn, 30mm small check interval.
  // Independently dyed warp and weft yarns form the dark navy/cream check,
  // NOT an image printed over a solid blue sheet or reference crop.
  function yarn(i,axis){
   const n=(i%threads+threads)%threads,j=(n+(axis?3:0))%threads,band=Math.floor(j/cellThreads)%2,k=j%cellThreads;
   // A cream group alternates with navy groups; tiny pale spun yarns
   // interrupt the dark bands. Real twill crossings break the grid edges.
   const pale=band===0?(k>=2&&k<=8):(k===1||k===10),middle=!pale&&(k===0||k===12);
   const base=pale?[189,185,171]:middle?[102,114,123]:[47,60,72];
   const z=(hash(n,axis,57)-.5)*12;
   return [base[0]+z,base[1]+z*.84,base[2]+z*.72,pale?1:0];
  }
  const warp=Array.from({length:threads},(_,i)=>yarn(i,0)),weft=Array.from({length:threads},(_,i)=>yarn(i,1));
  for(let y=0;y<H;y++){if(y>0&&y%8===0)yield "texture rows";for(let x=0;x<W;x++){
   const u=(x+.5)/W,v=(y+.5)/H,xx=u*threads,yy=v*threads,i=Math.floor(xx),j=Math.floor(yy),fx=xx-i,fy=yy-j;
   const k=y*W+x,wx=Math.pow(Math.max(0,Math.cos((fx-.5)*Math.PI)),.66),wy=Math.pow(Math.max(0,Math.cos((fy-.5)*Math.PI)),.66);
   // Two-over/two-under actual twill. Each dyed thread rises over alternate
   // crossings, the lower yarn is still physically present in the gaps.
   const top=((i+j)%4+4)%4<2,wh=wx*(top?1:.62),vh=wy*(top?.62:1);
   const a=warp[i%threads],b=weft[j%threads],weight=wh/(wh+vh+1e-5),crest=Math.max(wh,vh);
   const fibre=noise(u,v,264,233,11),nap=noise(u,v,93,72,19),bundle=noise(u,v,31,37,29);
   const twist=.5+.5*Math.sin((top?yy:xx)*Math.PI*3.4+(top?fx:fy)*Math.PI*3.2);
   const mixTone=mix(.90,1.045,crest),fleck=(fibre-.5)*9+(nap-.5)*7+(bundle-.5)*5+(twist-.5)*3.4;
   let r=mix(b[0],a[0],weight)*mixTone+fleck,g=mix(b[1],a[1],weight)*mixTone+fleck*.91,bl=mix(b[2],a[2],weight)*mixTone+fleck*.80;
   // Warm cream and navy fibres intermingle at the edge of the checks.
   // Real yarn relief: 0.65–0.9mm crest and small fuzzy spun fibres.
   let h=.00078*crest+.00009*(fibre-.5)+.000075*(twist-.5);
   let rough=236+(1-crest)*12+(nap-.5)*10;
   field[k]=h;rgba(C,k,r,g,bl);rgba(R,k,rough,rough,rough);
  }}
  return yield* fromHeight(T,renderer,'EP01 navy ivory twill throw',W,H,tile,C,R,field);
 }
 function* knitMaps(T,renderer){
  // Original chunky looped navy/ivory yarn field. Metric .18m tile with
  // 28 wales and 24 courses (6.43 x 7.50mm), ~2.1mm yarn diameter.
  // Height-field approximation only: actual draped cloth mesh unchanged.
  const W=1024,H=1024,tile=[.18,.18],C=new Uint8Array(W*H*4),R=new Uint8Array(W*H*4),field=new Float32Array(W*H),dye=new Float32Array(W*H),wales=28,courses=24;
  function strand(x0,y0,x1,y1,r,d){
   const dx=x1-x0,dy=y1-y0,q=dx*dx+dy*dy;
   for(let y=Math.floor(Math.min(y0,y1)-r);y<=Math.ceil(Math.max(y0,y1)+r);y++)for(let x=Math.floor(Math.min(x0,x1)-r);x<=Math.ceil(Math.max(x0,x1)+r);x++){
    const t=clamp(((x-x0)*dx+(y-y0)*dy)/q),u=(x-x0-t*dx)/r,v=(y-y0-t*dy)/r,a=u*u+v*v;if(a>=1)continue;
    const k=((y%H+H)%H)*W+(x%W+W)%W,z=.0019*Math.sqrt(1-a)*(.93+.07*Math.sin(t*18+(x+y)*.4));
    if(z>field[k]){field[k]=z;dye[k]=d;}
   }
  }
  for(let j=0;j<courses;j++){if(j>0&&j%2===0)yield "knit courses";for(let i=0;i<wales;i++){
   const w=W/wales,h=H/courses,x=(i+.5)*w,y=(j+.5)*h,r=(.00105+.00016*(hash(i,j,73)-.5))*W/.18,d=hash(i,j,79);
   const p=[[x-w*.42,y+h*.48],[x-w*.24,y+h*.22],[x-w*.12,y-h*.12],[x-w*.24,y-h*.39],[x,y-h*.53],[x+w*.24,y-h*.39],[x+w*.12,y-h*.12],[x+w*.24,y+h*.22],[x+w*.42,y+h*.48]];
   for(let k=0;k<p.length-1;k++)strand(...p[k],...p[k+1],r,d);
  }}
  for(let y=0;y<H;y++){if(y>0&&y%8===0)yield "texture rows";for(let x=0;x<W;x++){
   const k=y*W+x,p=field[k],d=dye[k],f=p>0?1:0,t=f*(d>.65?1:.35+.42*d),base=[31,45,62],light=[158,171,185],twist=(hash(x,y,83)-.5)*5*f;
   rgba(C,k,mix(base[0],light[0],t)+twist,mix(base[1],light[1],t)+twist,mix(base[2],light[2],t)+twist);
   const rough=255*(.96-.055*f+.03*d);rgba(R,k,rough,rough,rough);
  }}
  return yield* fromHeight(T,renderer,'EP01 original navy ivory chunky loop knit',W,H,tile,C,R,field);
 }
 function* paintedWood(T,renderer,grainAxis){
  const W=512,H=512,tile=grainAxis==='u'?[.58,.21]:[.21,.58],C=new Uint8Array(W*H*4),R=new Uint8Array(W*H*4),field=new Float32Array(W*H);
  for(let y=0;y<H;y++){if(y>0&&y%8===0)yield "texture rows";for(let x=0;x<W;x++){
   let u=(x+.5)/W,v=(y+.5)/H;if(grainAxis==='u'){const q=u;u=v;v=q;}
   const k=y*W+x,grain=noise(u,v,77,9,33),long=noise(u,v,31,5,44),fine=noise(u,v,192,111,59),pores=clamp((noise(u,v,168,26,91)-.84)*5);
   // Grain under a thin satin pigmented/sealed wood finish. Very low
   // relief, fine roughness modulation, no fake worn edge or decal dirt.
   const grey=239+(grain-.5)*9+(long-.5)*7+(fine-.5)*3-3*pores;
   const rgb=grey;rgba(C,k,rgb,rgb,rgb);let rough=221+(grain-.5)*17+(fine-.5)*7+6*pores;rgba(R,k,rough,rough,rough);
   field[k]=(grain-.5)*.000034+(fine-.5)*.000012-.000020*pores;
  }}
  return yield* fromHeight(T,renderer,'EP01 painted slate timber '+grainAxis,W,H,tile,C,R,field);
 }
 function clone(old){const m=old.clone();m.onBeforeCompile=old.onBeforeCompile;m.customProgramCacheKey=old.customProgramCacheKey;return m;}
 function cloneTexture(t,repeat,offset){
  if(!t)return null;const q=t.clone();q.wrapS=q.wrapT=t.wrapS;q.repeat.set(...repeat);if(offset)q.offset.set(...offset);q.needsUpdate=true;return q;
 }
 function textureSource(t){return t?.image?.currentSrc?.split('/').pop()||t?.image?.src?.split('/').pop()||t?.name||'procedural';}
 function sourceMaps(m){return {color:textureSource(m.map),normal:textureSource(m.normalMap),roughness:textureSource(m.roughnessMap)};}
 function arcLengths(T,o){
  // Real curved curtain surface, not its narrow projected bbox. A
  // PlaneGeometry is stored row-major. Sum actual 3D mesh edges across
  // each pleat and vertically, then take the mean surface arc length.
  // Original UV array and all world positions remain untouched.
  const g=o.geometry,p=g.attributes.position,ws=g.parameters?.widthSegments,hs=g.parameters?.heightSegments;
  if(!Number.isInteger(ws)||!Number.isInteger(hs)||(ws+1)*(hs+1)!==p.count){g.computeBoundingBox();let d=g.boundingBox.getSize(new T.Vector3()).multiply(o.getWorldScale(new T.Vector3()));return[Math.max(d.x,d.z),d.y];}
  const v=new T.Vector3(),w=new T.Vector3(),at=(i,j,a)=>a.fromBufferAttribute(p,j*(ws+1)+i).applyMatrix4(o.matrixWorld);
  let across=0,tall=0;
  for(let j=0;j<=hs;j++){let l=0;for(let i=1;i<=ws;i++)l+=at(i,j,v).distanceTo(at(i-1,j,w));across+=l;}
  for(let i=0;i<=ws;i++){let l=0;for(let j=1;j<=hs;j++)l+=at(i,j,v).distanceTo(at(i,j-1,w));tall+=l;}
  return[across/(hs+1),tall/(ws+1)];
 }
 function uvSpan(o){let uv=o.geometry.attributes.uv,lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];for(let i=0;i<uv.count;i++){let u=uv.getX(i),v=uv.getY(i);lo[0]=Math.min(lo[0],u);lo[1]=Math.min(lo[1],v);hi[0]=Math.max(hi[0],u);hi[1]=Math.max(hi[1],v);}return[Math.max(.01,hi[0]-lo[0]),Math.max(.01,hi[1]-lo[1])];}
 function cabinetSpan(T,o){
  const d=o.geometry.boundingBox?o.geometry.boundingBox.getSize(new T.Vector3()):(o.geometry.computeBoundingBox(),o.geometry.boundingBox.getSize(new T.Vector3()));d.multiply(o.getWorldScale(new T.Vector3()));
  if(d.x<d.y&&d.x<d.z) return{axis:'v',span:[d.z,d.y]}; // side board: vertical wood grain
  if(d.y<d.x&&d.y<d.z) return{axis:'u',span:[d.x,d.z]}; // horizontal shelf
  return {axis:'u',span:[d.x,d.y]}; // wide back board
 }
 function* applySteps(T,world,scene,renderer,opt={}){
  if(!world?.root)return{ok:false};if(world.root.userData.ep01ReferenceTextiles6)return world.root.userData.ep01ReferenceTextiles6;
  world.root.updateMatrixWorld(true);const report={ok:true,version:'reference-textiles-v1',geometryChanged:false,lightSourcesChanged:false,throwSurfaces:[],curtains:[],cabinet:[],sourceTexturesRetained:true,physical:{throwTileMetres:[.18,.18],throwYarnPitchMm:.18/84*1000,throwCheckPitchMm:.18/6*1000,curtainLinenTileMetres:[.18,.18]}};
  const knitted=new URLSearchParams(root.location?.search||'').get('throwKnit')==='1';
  if(knitted)report.physical={...report.physical,throwYarnPitchMm:.18/28*1000,throwCoursePitchMm:.18/24*1000,throwYarnDiameterMm:2.1,throwLoopHeightMm:1.9,throwCheckPitchMm:null,throwWeave:'original looped knit height field'};
  let throwP=null;const paint={},nodes=[];world.root.traverse(o=>nodes.push(o));for(const o of nodes){
   if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||!o.geometry?.attributes?.uv)continue;
   const originals=Array.isArray(o.material)?o.material:[o.material],next=[];
   for(const old of originals){
    if(!old?.isMeshStandardMaterial){next.push(old);continue;}
    let m=null;
    if(o.name==='sofaBlueGrayDrapedWovenThrow'&&old.name==='blueGrayWovenThrowCloth'){
     const p=throwP||(throwP=knitted?(yield* knitMaps(T,renderer)):(yield* throwMaps(T,renderer)));m=clone(old);
     // UV already measured on the original 0.5x1.45m drape in .18m tiles.
     // Preserve all geometry, UV, material side and native collision rays.
     m.map=p.map;m.normalMap=p.normal;m.roughnessMap=p.rough;m.bumpMap=null;m.bumpScale=0;
     m.color.setHex(0xffffff);m.metalness=0;m.roughness=1;m.normalScale.set(.70,.70);m.envMapIntensity=.16;
     if(m.isMeshPhysicalMaterial){m.specularIntensity=.14;m.sheen=.37;m.sheenColor.setHex(0xa6a9a2);m.sheenRoughness=.98;}
     m.name=knitted?'EP01 original navy-ivory chunky loop knit':'EP01 original navy-ivory woven throw';report.throwSurfaces.push({name:o.name,kind:'woven cloth',oldMaps:sourceMaps(old),newTile:p.tile,uvRange:uvSpan(o),sidePreserved:m.side===old.side,shaderPreserved:m.onBeforeCompile===old.onBeforeCompile,physicalDrape:o.userData.physicalDrape||null});
    }else if(o.name==='sofaWovenThrowBoundHem'){
     m=clone(old);m.color.setHex(0x45525d);m.roughness=1;m.metalness=0;m.envMapIntensity=.12;m.name='EP01 navy woven throw bound hem';
     report.throwSurfaces.push({name:o.name,kind:'original bound hem',sidePreserved:m.side===old.side,shaderPreserved:m.onBeforeCompile===old.onBeforeCompile});
    }else if(o.name==='linenCurtainVolume'&&old.map&&old.normalMap&&old.roughnessMap){
     const arc=arcLengths(T,o),uv=uvSpan(o),repeat=[arc[0]/(.18*uv[0]),arc[1]/(.18*uv[1])];m=clone(old);
     m.map=cloneTexture(old.map,repeat);m.normalMap=cloneTexture(old.normalMap,repeat);m.roughnessMap=cloneTexture(old.roughnessMap,repeat);
     for(const t of [m.map,m.normalMap,m.roughnessMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(12,renderer?.capabilities?.getMaxAnisotropy?.()||8);t.needsUpdate=true;}
     m.map.colorSpace=T.SRGBColorSpace;m.normalMap.colorSpace=m.roughnessMap.colorSpace=T.NoColorSpace;
     m.normalScale.set(.36,.36);m.name='EP01 metric linen curtain';
     report.curtains.push({name:o.name,actualSurfaceArcMetres:arc,uvRange:uv,repeat,oldMaps:sourceMaps(old),newMaps:sourceMaps(m),sidePreserved:m.side===old.side,shaderPreserved:m.onBeforeCompile===old.onBeforeCompile,sourceImageUnchanged:old.map.image===m.map.image&&old.normalMap.image===m.normalMap.image&&old.roughnessMap.image===m.roughnessMap.image});
    }else if(opt.cabinet===true){
     const pos=o.getWorldPosition(new T.Vector3()),hex=old.color?.getHexString();
     // Only the actual known cabinet board colours within original
     // footprint; books, model car, plants, and other décor excluded.
     if(pos.x>=1.69&&pos.x<=3.11&&pos.z>=4.09&&pos.z<=4.51&&pos.y>=-.01&&pos.y<=.70&&['6589a1','44647a'].includes(hex)){
      const s=cabinetSpan(T,o),p=paint[s.axis]||(paint[s.axis]=(yield* paintedWood(T,renderer,s.axis))),uv=uvSpan(o),repeat=[s.span[0]/(p.tile[0]*uv[0]),s.span[1]/(p.tile[1]*uv[1])];
      const seed=Math.round(pos.x*1731+pos.y*1139+pos.z*641),offset=[hash(seed,15,37),hash(seed,22,41)];
      m=clone(old);m.map=cloneTexture(p.map,repeat,offset);m.normalMap=cloneTexture(p.normal,repeat,offset);m.roughnessMap=cloneTexture(p.rough,repeat,offset);
      m.color.setHex(hex==='44647a'?0x46525a:0x748a96);m.metalness=0;m.roughness=.80;m.envMapIntensity=hex==='44647a'?.20:.30;m.normalScale.set(.68,.68);
      m.name='EP01 slate blue-gray sealed timber';
      report.cabinet.push({name:o.name||'(source cabinet board)',originalHex:hex,newHex:m.color.getHexString(),grainAxis:s.axis,physicalSpan:s.span,uvRange:uv,repeat,sidePreserved:m.side===old.side,shaderPreserved:m.onBeforeCompile===old.onBeforeCompile});
     }
    }
    if(m){m.needsUpdate=true;next.push(m);}else next.push(old);
   }
   o.material=Array.isArray(o.material)?next:next[0];
  }
  world.root.userData.ep01ReferenceTextiles6=report;return report;
 }
 function apply(T,world,scene,renderer,opt={}){return drain(applySteps(T,world,scene,renderer,opt));}
 async function applyAsync(T,world,scene,renderer,opt={},yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0))){return await drainAsync(applySteps(T,world,scene,renderer,opt),yieldTask);}
 root.EP01ReferenceTextiles6={apply,applyAsync};
})(window);
