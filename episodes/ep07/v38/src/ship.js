(function(){
"use strict";
// Local offline derived steel and wood PBR. Poly Haven CC0 1.0; Rob Tuytel Blue Metal Plate, Fine Grained Wood.
const EP07V5CabinAssets={"wallC": "src/coast48/wallC.webp", "wallN": "src/coast48/wallN.webp", "wallA": "src/coast48/wallA.webp", "woodC": "src/coast48/woodC.webp", "woodN": "src/coast48/woodN.webp", "woodA": "src/coast48/woodA.webp", "deckC": "src/coast48/deckC.webp", "deckN": "src/coast48/deckN.webp", "deckA": "src/coast48/deckA.webp"};
// During construction the nameplate and four fender pads have a fixed shell.
// Broad phase only. Keep the actual Three material groups, front/back tests,
// object space hit points and original triangle order. No live drawRange edits.
window.EP07HullProbe48=function(T,root,recursive){
 const entries=[],local=new T.Ray(),p=new T.Vector3(),inverse=new T.Matrix4();
 function add(o){
  if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||o.raycast!==T.Mesh.prototype.raycast){
   if(o.raycast!==T.Object3D.prototype.raycast)entries.push({o});
   return;
  }
  const g=o.geometry,a=g.attributes.position,ix=g.index,first=g.drawRange.start;
  const end=Math.min(ix?.count??a.count,first+g.drawRange.count);
  if(end-first<192||g.morphAttributes.position||first%3!==0){
   if(!g.boundingBox)g.computeBoundingBox();
   entries.push({o});return;
  }
  const spans=[],probe=Object.create(o),geo=Object.create(g);
  geo.drawRange={start:0,count:0};probe.geometry=geo;
  if(!g.boundingSphere)g.computeBoundingSphere();
  for(let start=first;start<end;start+=192){
   const limit=Math.min(start+192,end),box=new T.Box3();
   for(let i=start;i<limit;i++)box.expandByPoint(p.fromBufferAttribute(a,ix?ix.getX(i):i));
   spans.push({start,count:limit-start,box:box.expandByScalar(1e-6)});
  }
  entries.push({o,probe,spans});
 }
 if(recursive)root.traverse(add);else add(root);
 return ray=>{
  const hits=[];
  for(const {o,probe,spans} of entries){
   if(!ray.layers.test(o.layers))continue;
   if(!spans){o.raycast(ray,hits);continue}
   local.copy(ray.ray).applyMatrix4(inverse.copy(o.matrixWorld).invert());
   const offset=hits.length;
   for(const span of spans){
    if(!local.intersectsBox(span.box))continue;
    probe.geometry.drawRange.start=span.start;probe.geometry.drawRange.count=span.count;
    probe.raycast(ray,hits);
   }
   for(let j=offset;j<hits.length;j++)hits[j].object=o;
  }
  return hits.sort((a,b)=>a.distance-b.distance)[0];
 };
};
window.EP07HullPixels48=function(U=1.25,L=-2.45,XL=-18.75,XR=18.75){
  const w=2048,h=512,c=new Uint8Array(w*h*4),arm=new Uint8Array(c.length),seams=[-15.8,-12.9,-9.7,-6.5,-3.3,0,3.2,6.4,9.6,12.8,15.2],fittings=[-15.4,-10.4,5.7,12.4,16.5];
  const clamp=(a,l=0,b=1)=>Math.max(l,Math.min(b,a));
  const mix=(a,b,t)=>a+(b-a)*t;
  function hash(x,y,k){let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(k|0,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
  function n(x,y,k){let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v);}
  for(let py=0;py<h;py++){let side=py>=h/2?1:-1,yy=((py%(h/2)+.5)/(h/2))*(U-L)+L;for(let px=0;px<w;px++){
   let x=XL+(px+.5)/w*(XR-XL),k=side>0?13:71,macro=n(x*.37,yy*.62,k),micro=n(x*19,yy*19,k+1),plate=n(x*.8,yy*1.10,k+2),drip=n(x*7.5,yy*.91,k+3);
   let d=10,sj=0;for(let j=0;j<seams.length;j++){let v=Math.abs(x-seams[j]);if(v<d){d=v;sj=j;}}
   let seamArea=Math.exp(-d/(.045+.025*plate)),corrode=clamp((n(x*4.1,yy*2.6,k+4)-.52)*2.45)*(.18+.82*seamArea);
   let rust=clamp(seamArea*corrode*(.27+.73*hash(sj,3,k))*.55);
   for(let fx of fittings){let dx=x-fx,dy=.73-yy;if(dy>=-.05&&dy<.85){let f=Math.exp(-Math.pow(dx/.12,2))*Math.exp(-Math.max(0,dy)/.28)*(.47+.53*drip)*.38;rust=Math.max(rust,f);}}
   let water=Math.exp(-Math.abs(yy-(.14+.028*(macro-.5)))/.105),salt=water*(.14+.29*drip)*(.45+.55*plate),scum=Math.exp(-Math.abs(yy+.07)/.105)*(.35+.28*macro);
   let edge=Math.exp(-Math.abs(yy-(1.15+.05*(macro-.5)))/.035)*(.08+.25*micro);
   let base=yy>.26?[65,98,119]:yy<-.29?[40,57,69]:[33,46,49],mod=.92+.16*macro+.08*plate+.03*(micro-.5);
   let rgb=base.map(v=>v*mod);for(let j=0;j<3;j++){rgb[j]=mix(rgb[j],[106,112,105][j],salt*.75);rgb[j]=mix(rgb[j],[57,62,52][j],scum*.45);rgb[j]=mix(rgb[j],[121,77,52][j],rust);rgb[j]=mix(rgb[j],[123,134,132][j],edge*.45);}
   // Wetting is localized to the actual saline contact band, not the whole hull. Dry paint remains matte.
    let wetBand=Math.exp(-Math.pow((yy-.035)/.18,2));
    let rough=clamp(.64+.19*plate+.16*rust+.10*salt-.21*wetBand-.04*water,.42,.94),metal=clamp(.025+.11*edge-.02*rust,0,.30),i=(py*w+px)*4;for(let j=0;j<3;j++)c[i+j]=Math.round(clamp(rgb[j],0,255));c[i+3]=255;arm[i]=255;arm[i+1]=Math.round(255*rough);arm[i+2]=Math.round(255*metal);arm[i+3]=255;
  }}
  return {c,arm,w,h};
};
window.buildShip=function(ctx){
 const it=window.EP07ShipSteps48(ctx);let n;do{n=it.next()}while(!n.done);return n.value;
};
window.EP07ShipSteps48=function*(ctx){
 const T=ctx.THREE||window.THREE, root=new T.Group(); root.name="ship.one_hull";
 const mats=ctx.mats||{}, M={}; let seed=0x1616abcd;
 function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
 function mat(color,roughness=.64,metalness=.25,extra={}){return new T.MeshStandardMaterial({color,roughness,metalness,...extra});}
 function noiseTexture(kind){
  if(ctx.renderer?.isSoftware38)return null;
  if(typeof document==="undefined")return null;
  const c=document.createElement("canvas"); c.width=c.height=256;const q=c.getContext("2d");
  q.fillStyle=kind==="deck"?"#aab5b6":kind==="wood"?"#a19787":"#bec8c9";q.fillRect(0,0,256,256);
  for(let i=0;i<10000;i++){let v=Math.floor(95+rnd()*70),a=.006+rnd()*.035;q.fillStyle="rgba("+v+","+v+","+v+","+a+")";q.fillRect(rnd()*256,rnd()*256,.6+rnd()*2.5,.5+rnd()*2);}
  if(kind==="deck"){for(let x=0;x<256;x+=16)for(let y=0;y<256;y+=16){q.strokeStyle="rgba(30,40,43,.17)";q.lineWidth=1.1;q.beginPath();q.moveTo(x+3+(y%32?4:0),y+2);q.lineTo(x+9+(y%32?4:0),y+8);q.stroke();q.strokeStyle="rgba(180,185,182,.16)";q.beginPath();q.moveTo(x+3,y+3);q.lineTo(x+9,y+9);q.stroke();}}
  else{for(let i=0;i<180;i++){let x=rnd()*256,y=rnd()*256,hh=rnd()*1.3,w=.22+rnd()*.55;q.fillStyle="rgba(78,45,26,.035)";q.fillRect(x,y,w,hh);}}
  if(kind==="wood"){for(let i=0;i<180;i++){let x=rnd()*256;q.strokeStyle=i%5===0?"rgba(42,25,17,.072)":"rgba(55,41,27,.035)";q.lineWidth=.35+rnd()*1.8;q.beginPath();q.moveTo(x,0);q.bezierCurveTo(x+(rnd()-.5)*2,80,x+(rnd()-.5)*9,160,x+(rnd()-.5)*2,256);q.stroke();}}
  if(kind!=="deck"&&kind!=="wood"){for(let i=0;i<48;i++){let x=rnd()*256,y=rnd()*256,ww=1+rnd()*5,hh=5+rnd()*36;let gd=q.createLinearGradient(x,y,x,y+hh);gd.addColorStop(0,"rgba(64,55,44,.045)");gd.addColorStop(1,"rgba(55,59,54,0)");q.fillStyle=gd;q.fillRect(x,y,ww,hh);}q.strokeStyle="rgba(35,35,32,.035)";q.lineWidth=1.2;q.strokeRect(.6,.6,254.8,254.8);}
  let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;return tx;
 }
 const pNoise=noiseTexture("paint"),dNoise=noiseTexture("deck"),wNoise=noiseTexture("wood"); const bump=t=>{if(!t)return null;let b=t.clone();b.colorSpace=T.NoColorSpace;b.needsUpdate=true;return b};if(dNoise)dNoise.repeat.set(5,3);
 M.paint=mat(0x869397,.67,.065,pNoise?{map:pNoise,bumpMap:bump(pNoise),bumpScale:.0025}:{}); // weathered light-grey steel superstructure in reference
 M.blue=mat(0x344957,.68,.10);M.boot=mat(0x203240,.73,.07);M.deck=mat(0x596366,.57,.12,dNoise?{map:dNoise,bumpMap:bump(dNoise),bumpScale:.007}:{});M.under=mat(0x566c77,.81,.10);M.steel=mat(0x879393,.51,.60);M.dark=mat(0x38464a,.79,.15);M.frame=mat(0x5c4837,.84,.04,wNoise?{map:wNoise,bumpMap:bump(wNoise),bumpScale:.012}:{});M.rust=mat(0x704b35,.89,.15);M.wood=mat(0x3e352d,.87,.02);M.paper=mat(0xb7b6ad,.96,.0);M.binding=mat(0x61565a,.95,.0);M.rubber=mat(0x181e20,.96,.04);M.rope=mat(0x81796a,.95,.0);M.white=mat(0xc9cfc9,.7,.1);M.brass=mat(0x786b4b,.56,.72);M.bronze=mat(0x63583d,.54,.74);M.red=mat(0x763d31,.88,.0);M.black=mat(0x10191b,.82,.25);M.fabric=mat(0x252d30,.98,.0);M.glass=new T.MeshPhysicalMaterial({color:0xc5d2cc,metalness:0,roughness:.105,ior:1.46,clearcoat:.58,clearcoatRoughness:.14,transparent:true,opacity:.15,envMapIntensity:.88,side:T.DoubleSide,depthWrite:false});
 M.inner=mat(0x788789,.74,.035,pNoise?{map:pNoise,bumpMap:bump(pNoise),bumpScale:.0025}:{});M.lowerTrim=mat(0x637478,.77,.075,pNoise?{map:pNoise,bumpMap:bump(pNoise),bumpScale:.004}:{});M.innerDark=mat(0x83908e,.75,.03,pNoise?{map:pNoise,bumpMap:bump(pNoise),bumpScale:.0025}:{});M.hardwood=mat(0x6f5140,.62,.04,wNoise?{map:wNoise,bumpMap:bump(wNoise),bumpScale:.004}:{});M.seatVinyl=mat(0x354141,.76,.01);M.edgeRubber=mat(0x282b28,.86,.0);M.mattSteel=mat(0x727f7b,.57,.42);M.cream=mat(0xc0c1ac,.77,.07);M.signDark=mat(0x354441,.68,.15);
 M.safetyRed=M.red;M.safetyYellow=M.brass;M.label=M.paper;M.instrument=M.dark;
 const cabinFittings=window.EP07CabinFittings?.create?.(T,M)||null;
 // Semantic names connect production PBRs by physical material, not approximate color.
 Object.assign(M.paint,{name:'EP07 marine cabin paint'});Object.assign(M.under,{name:'EP07 exterior deck paint'});for(let k of ['blue','boot','dark','inner','lowerTrim','innerDark','cream'])M[k].name='EP07 interior or dark paint '+k;
 for(let k of ['wood','frame','hardwood'])M[k].name='EP07 solid wood '+k;for(let k of ['steel','mattSteel'])M[k].name='EP07 steel '+k;M.deck.name='EP07 deck';M.rust.name='EP07 rust';M.rubber.name='EP07 rubber';M.glass.name='EP07 glass';
 // Actual opaque lower privacy laminate on candidate glazing, identical on both
 // gravity faces. Frosting is a material finish, not a new collision wall.
 M.privacyLaminate=new T.MeshPhysicalMaterial({name:'candidate privacy laminate',color:0x788a89,roughness:.91,metalness:0,transmission:0,opacity:1,transparent:false,depthWrite:true,side:T.DoubleSide,clearcoat:.025,clearcoatRoughness:.92});
 M.privacyLaminate.userData.ep07Privacy=true;
 M.lamp=mat(0xcec9b8,.64,.01,{emissive:0xe8dcc5,emissiveIntensity:.42});
 M.indicator=mat(0x263b3d,.55,.2);M.flashRed=mat(0xa32d24,.45,.1,{emissive:0x5e130d,emissiveIntensity:.5});
 // The real source plate's blank centre is a seamless offset-blended 1.062 x 1.733 m crop. No copied reference imagery.
 // Distinct colour (sRGB) and normal/ARM (linear). Mesh UVs are in metres before batching.
 const cabinPending=[], cabinTexCache=new Map(),cabinMeta={source:'Poly Haven / Rob Tuytel / CC0 1.0',steel:'https://polyhaven.com/a/blue_metal_plate',wood:'https://polyhaven.com/a/fine_grained_wood',deck:'own physically dimensioned press relief'};
 let cabinAssetsFailed=0;
 function srcTex(key,ux,uy,color){
  if(cabinTexCache.has(key))return cabinTexCache.get(key);
  const tx=new T.Texture();tx.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(1/ux,1/uy);tx.anisotropy=4;
  let promise=new Promise(resolve=>{const im=new Image();im.onload=()=>{tx.image=im;tx.needsUpdate=true;resolve(tx);};im.onerror=()=>{cabinAssetsFailed++;resolve(null);};im.decoding='async';im.fetchPriority='low';im.src=EP07V5CabinAssets[key];});
  cabinTexCache.set(key,promise);return promise;
 }
 function photoMaterial(m,kind,hex,tint=[1,1,1],wear=false){
  let cfg=kind==='wall'?{u:1.062,v:1.733,n:.85,metal:1}:kind==='wood'?{u:.6,v:.6,n:.32,metal:0}:{u:.384,v:.384,n:.52,metal:1};
  m.color.setHex(hex);m.roughness=kind==='deck'?.55:kind==='wood'?.69:.63;m.metalness=kind==='deck'?.44:.03;
  m.map=null;m.bumpMap=null;m.bumpScale=0;m.normalMap=null;m.roughnessMap=null;m.metalnessMap=null;
  m.userData={...m.userData,ep07PBR:kind==='wall'?'paint':kind==='wood'?'wood':'deck',ep07Texture:kind==='wall'?'paint':kind,ep07Tile:cfg.u,ep07Photo:{name:kind==='wall'?'Derived Marine Plate':kind==='wood'?'Derived Fine Grained Wood':'Pressed Steel Relief',source:cabinMeta[kind==='wall'?'steel':kind],license:kind==='deck'?'original procedural relief':'CC0 1.0'},ep07CabinSurface:kind,ep07PreviewColor:hex};
  if(ctx.renderer?.isSoftware38||typeof document==='undefined'||typeof Image==='undefined')return m;
  const p=Promise.all([srcTex(kind+'C',cfg.u,cfg.v,true),srcTex(kind+'N',cfg.u,cfg.v,false),srcTex(kind+'A',cfg.u,cfg.v,false)]).then(([c,n,a])=>{
   if(!c||!n||!a)return false;
   m.map=c;m.normalMap=n;m.roughnessMap=a;m.metalnessMap=cfg.metal?a:null;m.normalScale.set(cfg.n,cfg.n);m.roughness=1;m.metalness=cfg.metal;m.color.setRGB(...tint);
   if(wear){
    // Real panel bottom is exposed to saline shoes/floor cleaning. Height uses only world Y:
    // ship moves/turns horizontally without the texture sliding in X/Z; lower gravity mirrors local Y.
    m.onBeforeCompile=shader=>{
     shader.vertexShader='varying float epV5H;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n epV5H=(modelMatrix*vec4(transformed,1.)).y;');
     shader.fragmentShader='varying float epV5H;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float epHt=epV5H>-.60?epV5H-1.25:-2.45-epV5H;
      float epFoot=exp(-max(0.,epHt)/.075);
      float epSalt=epFoot*clamp((diffuseColor.r-.025)*16.,.08,.58)*.45;
      diffuseColor.rgb*=1.-.16*epFoot;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.20,.205),epSalt);
     `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.51,epSalt);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=max(metalnessFactor,.22*epSalt);');
    };m.customProgramCacheKey=()=>'EP07V5-cabin-saline-foot-v1';
   }
   m.needsUpdate=true;return true;
  });cabinPending.push(p);return m;
 }
 // Ship-specific real coating palette: aged warm neutral upper bulkhead and tray,
// dark blue-green foot panels, painted doors, and dark pressed-steel tread.
// Keep the underlying CC0 plate/wood PBR and metric UVs unchanged; no exposure change.
 photoMaterial(M.inner,'wall',0x676d65,[3.0,1.9,1.45],true);
 photoMaterial(M.lowerTrim,'wall',0x3e4f4e,[1.18,1.02,.85],true);
 photoMaterial(M.innerDark,'wall',0x565f59,[2.15,1.5,1.18],true);
 M.cabinDoor=photoMaterial(mat(0x536360,.63,.03),'wall',0x536360,[1.9,1.55,1.29],true);M.cabinDoor.name='EP07 cabin weathered door paint';
 M.cabinCeiling=photoMaterial(mat(0x5c675f,.72,.035),'wall',0x5c675f,[2.28,1.62,1.20],false);M.cabinCeiling.name='EP07 cabin ceiling steel paint';
 M.cabinTable=photoMaterial(mat(0x777261,.66,.12),'wall',0x777261,[3.95,2.1,1.37],false);M.cabinTable.name='EP07 cabin worn tray paint';
 photoMaterial(M.deck,'deck',0x525651,[1.55,1.15,.91],false);M.deck.side=T.DoubleSide;
 photoMaterial(M.frame,'wall',0x424d4e,[.64,.69,.69],false);M.frame.name='EP07 marine bolted window and door frame paint';M.frame.metalness=.24;M.frame.roughness=.62;
 // Superstructure: actual CC0 steel normal/ARM/color on physical metre coordinates,
 // with exterior color not office ivory. The shared source is an authored seamless crop.
 photoMaterial(M.paint,'wall',0x829398,[2.60,1.72,1.49],false);
 M.paint.name='EP07 weathered light grey-blue exterior paint';M.paint.normalScale.set(.48,.48);
 M.doorGrip=mat(0x59676b,.43,.58);M.doorGrip.name='EP07 locally polished marine lever';M.doorGrip.userData={ep07PBR:'steel',ep07Texture:'steel',ep07Photo:{name:'Original local polished grip finish',license:'original'}};M.windowFrame=mat(0x53636a,.61,.24);M.windowFrame.name='EP07 weathered compression flange';
 M.windowFrame.userData={ep07PBR:'steel',ep07Texture:'steel',ep07Photo:{name:'Original worn steel flange finish',license:'original'}};
 photoMaterial(M.hardwood,'wood',0x604a37,[1.55,1.27,.99],false);
 photoMaterial(M.wood,'wood',0x3d342c,[.82,.80,.76],false);
 // Optical glazing: maintain original mesh volume/door/obstacle geometry, but each physical pane is one
 // front-face blend, not the old double-sided cuboids (up to four opacity passes). Normal incidence ~3%,
 // at grazing incidence a Schlick-like directional reflection. No full-screen fake white fog or opaque backplate.
 M.glass.color.setHex(0x263d45);M.glass.opacity=.035;M.glass.side=T.FrontSide;M.glass.roughness=.058;M.glass.clearcoat=0;M.glass.ior=1.48;M.glass.envMapIntensity=.78;M.glass.depthWrite=false;M.glass.userData={ep07Glass:true,optical:'clear visual glass, actual collision boxes retained'};
 M.glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`float epCos=clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);
    float epF=.035+.285*pow(1.-epCos,4.);
    diffuseColor.a=epF;
    #include <opaque_fragment>`);
 };M.glass.customProgramCacheKey=()=>'EP07V5-clear-glass-fresnel-v1';


 function mesh(geo,m,pos,par,name){const q=new T.Mesh(geo,m);q.castShadow=true;q.receiveShadow=true;if(pos)q.position.set(...pos);if(name)q.name=name;(par||root).add(q);return q;}
 function box(w,h,d,x,y,z,m,par,name){let g=new T.BoxGeometry(w,h,d);
  // Generate physical UVs before static batching. The dimensions belong to the actual geometry.
  let uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){let xx=Math.abs(n.getX(i)),yy=Math.abs(n.getY(i)),zz=Math.abs(n.getZ(i)),a=w,b=h;if(xx>yy&&xx>zz){a=d;b=h;}else if(yy>zz)b=d;let u=uv.getX(i)*a,v=uv.getY(i)*b;if(m.userData?.ep07CabinSurface==='wall'||m.userData?.ep07CabinSurface==='deck'){const p=g.attributes.position;if(xx>yy&&xx>zz){u=p.getZ(i)+z;v=p.getY(i)+y;}else if(yy>zz){u=p.getX(i)+x;v=p.getZ(i)+z;}else{u=p.getX(i)+x;v=p.getY(i)+y;}}else if(m===M.frame||m===M.wood||m===M.hardwood){if(a>b)[u,v]=[v,u];}uv.setXY(i,u,v);}g.type='EP07MetricBox';
  return mesh(g,m,[x,y,z],par,name);}
 // Within one hull the turned fittings have repeated metric profiles.
 // Reuse only the immutable source vertices. Every mesh, material binding,
 // anchor, UV-mapped plate and actuator retains its own transform.
 const roundProfiles=new Map();
 function turned(r2,r,h,s){
  const key=r2+'|'+r+'|'+h+'|'+s;
  let g=roundProfiles.get(key);
  if(!g){g=new T.CylinderGeometry(r2,r,h,s);roundProfiles.set(key,g);}
  return g;
 }
 function cyl(r,h,x,y,z,m,par,r2=r,s=12){return mesh(turned(r2,r,h,s),m,[x,y,z],par);}
 function namedCyl(r,h,x,y,z,m,par,name,r2=r,s=12){const q=cyl(r,h,x,y,z,m,par,r2,s);q.name=name;return q;}
 function sphere(r,x,y,z,m,par,scale=[1,1,1]){let q=mesh(new T.SphereGeometry(r,14,10),m,[x,y,z],par);q.scale.set(...scale);return q;}
 function rod(a,b,r,m,par,r2=r,s=9){let va=new T.Vector3(...a),vb=new T.Vector3(...b),q=mesh(turned(r2,r,va.distanceTo(vb),s),m,null,par);q.position.copy(va.clone().add(vb).multiplyScalar(.5));q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vb.clone().sub(va).normalize());return q;}
 function ring(rad,tub,x,y,z,m,par,axis="z"){let q=mesh(new T.TorusGeometry(rad,tub,8,24),m,[x,y,z],par);if(axis==="y")q.rotation.x=Math.PI/2;else if(axis==="x")q.rotation.y=Math.PI/2;return q;}
 function tube(pts,r,m,par,closed=false,segments=64){let c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed);return mesh(new T.TubeGeometry(c,segments,r,6,closed),m,null,par);}
 function named(s,par=root){const g=new T.Group();g.name=s;par.add(g);return g;}
 function roundRectPath(w,h,r,reverse=false){const q=reverse?new T.Path():new T.Shape(),a=w/2,b=h/2;
  q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b);q.closePath();return q;}
 function fittedSlab(w,h,d,x,y,z,m,par,r=.018){let b=Math.min(.007,h*.21,r*.40),shape=roundRectPath(w-2*b,d-2*b,Math.max(.002,r-b));let g=new T.ExtrudeGeometry(shape,{depth:Math.max(.001,h-2*b),bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,steps:1,curveSegments:5});g.rotateX(-Math.PI/2);g.translate(0,-(h-2*b)/2,0);let uv=g.attributes.uv,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<uv.count;i++){let xx=Math.abs(n.getX(i)),yy=Math.abs(n.getY(i)),zz=Math.abs(n.getZ(i));if(yy>xx&&yy>zz)uv.setXY(i,p.getX(i)+x,p.getZ(i)+z);else if(xx>zz)uv.setXY(i,p.getZ(i)+z,p.getY(i)+y);else uv.setXY(i,p.getX(i)+x,p.getY(i)+y);}return mesh(g,m,[x,y,z],par);}
 // Actual panel/weld or removable inspection plate seams on closed steel only.
 const seamMat=mat(0x364246,.89,.18),edgeBead=mat(0x607074,.73,.20);
 function plateJoint(x,y0,y1,z,depth,par){if(y1-y0<.28)return;for(let side of [-1,1]){box(.005,y1-y0-.022,.004,x,(y0+y1)/2,z+side*(depth/2+.003),seamMat,par);box(.009,y1-y0-.025,.002,x+.006,(y0+y1)/2,z+side*(depth/2+.002),edgeBead,par);}}
 function marineWindowFlange(w,h,x,y,z,d,par,side){
  const shape=roundRectPath(w+.11,h+.11,.13);shape.holes.push(roundRectPath(w-.066,h-.066,.086,true));
  const g=new T.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:true,bevelSegments:1,bevelSize:.008,bevelThickness:.006,steps:1,curveSegments:4});
  const f=mesh(g,M.windowFrame,[x,y,z+side*(d*.5+.014)],par);if(side<0)f.rotation.y=Math.PI;
  for(let [dx,dy] of [[-w*.28,h*.5+.022],[w*.28,h*.5+.022],[-w*.28,-h*.5-.022],[w*.28,-h*.5-.022],[-w*.5-.022,0],[w*.5+.022,0]]){let fastener=cyl(.010,.009,x+dx,y+dy,z+side*(d*.5+.040),M.mattSteel,par,.010,8);fastener.rotation.x=Math.PI/2;}
  // Thin black compression gasket along inner radiused reveal, behind the outer flange.
  const gs=roundRectPath(w-.058,h-.058,.088);gs.holes.push(roundRectPath(w-.095,h-.095,.078,true));
  const gg=new T.ExtrudeGeometry(gs,{depth:.009,bevelEnabled:false,curveSegments:4});const gsk=mesh(gg,M.edgeRubber,[x,y,z+side*(d*.5+.036)],par);if(side<0)gsk.rotation.y=Math.PI;
 }
 function candidatePrivacyPane(w,lo,hi,depth,x,z,par,isCandidate){
  const privacyTop=1.10;
  if(!isCandidate||lo>=privacyTop){let o=box(w,hi-lo,depth,x,(lo+hi)*.5,z,M.glass,par);o.castShadow=false;return;}
  const q=Math.min(hi,privacyTop);
  const pane=box(w,q-lo,depth,x,(lo+q)*.5,z,M.privacyLaminate,par,'candidate.opaque_lower_privacy_laminate');pane.castShadow=false;
  if(hi>q){const clear=box(w,hi-q,depth,x,(q+hi)*.5,z,M.glass,par,'candidate.clear_upper_glazing');clear.castShadow=false;}
 }
 function openWallX(x0,x1,y0,y1,z,d,windows,par,interior=false,liner=false){
  // Segment window/door openings along x, retain solid perimeters. 
  function wb(a,b,lo,hi){if(!interior){box(b-a,hi-lo,d,(a+b)/2,(lo+hi)/2,z,M.paint,par);return;}if(lo<.79){let top=Math.min(hi,.79);if(top>lo)box(b-a,top-lo,d,(a+b)/2,(top+lo)/2,z,M.lowerTrim,par);}if(hi>.79){let bot=Math.max(lo,.79);if(hi>bot)box(b-a,hi-bot,d,(a+b)/2,(hi+bot)/2,z,M.inner,par);}if(!liner&&b-a>1.04)for(let tx=a+.82;tx<b-.34;tx+=1.30)plateJoint(tx,lo,hi,z,d,par);}
  let cur=x0;
  for(const w of windows){let [a,b,lo,hi,open,frameMat]=w;
   if(a-cur>.001)wb(cur,a,y0,y1);
   if(lo-y0>.001)wb(a,b,y0,lo);
   if(y1-hi>.001)wb(a,b,hi,y1);
   if(liner){cur=b;continue;}
   const f=frameMat||M.frame, fw=.065;
   if(w[6]!=='optic')box(fw,hi-lo+.10,d+.025,a,(lo+hi)/2,z,f,par);
    if(w[6]==='rightOptic'){const bottom=lo-.05,top=hi+.05;for(let [yl,yh] of [[bottom,1.25],[1.76,top]])if(yh>yl)box(fw,yh-yl,d+.025,b,(yl+yh)/2,z,f,par);}else if(w[6]!=='optic')box(fw,hi-lo+.10,d+.025,b,(lo+hi)/2,z,f,par);
   box(b-a,fw,d+.025,(a+b)/2,hi,z,f,par); if(lo>y0+.05)box(b-a,fw,d+.025,(a+b)/2,lo,z,f,par);
   if(!open){if(!interior&&Math.abs(z)>2)marineWindowFlange(b-a,hi-lo,(a+b)/2,(lo+hi)/2,z,d,par,Math.sign(z));else if(interior){for(let side of [-1,1]){let sh=roundRectPath(b-a+.030,hi-lo+.030,.080);sh.holes.push(roundRectPath(b-a-.065,hi-lo-.065,.045,true));let gg=new T.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:false,curveSegments:4});let flange=mesh(gg,M.mattSteel,[(a+b)/2,(lo+hi)/2,z+side*(d/2+.016)],par);if(side<0)flange.rotation.y=Math.PI;}}for(let dz of [-.018,.018]){candidatePrivacyPane(Math.max(.01,b-a-fw),(lo+hi)/2-Math.max(.01,hi-lo-fw)/2,(lo+hi)/2+Math.max(.01,hi-lo-fw)/2,.009,(a+b)/2,z+dz,par,/candidate_\d+$/.test(par.name));}
     for(let side of [-1,1]){let zz=z+side*(d*.52+.015);for(let x of [a+.039,b-.039])box(.016,hi-lo-.075,.013,x,(lo+hi)/2,zz,M.edgeRubber,par);for(let y of [lo+.039,hi-.039])box(b-a-.085,.016,.013,(a+b)/2,y,zz,M.edgeRubber,par);}
   }
   cur=b;
  }
  if(x1-cur>.001)wb(cur,x1,y0,y1);
 }
 function windowX(x,y,z,w,h,par,frame=M.steel){let d=.065;
  box(w,h,.018,x,y,z,M.glass,par).castShadow=false;
  box(w+.075,d,.09,x,y+h*.5,z,frame,par);box(w+.075,d,.09,x,y-h*.5,z,frame,par);box(d,h,.09,x-w*.5,y,z,frame,par);box(d,h,.09,x+w*.5,y,z,frame,par);
 }
 function doorFrame(x0,side,w=0.9,h=1.98,base=0,par,label){let z=side,g=named(label||"door",par);g.position.set(x0-w/2,base,z);
  box(.075,h,.11,0,h/2,0,M.frame,g);box(.075,h,.11,w,h/2,0,M.frame,g);box(w+.08,.075,.11,w/2,h,0,M.frame,g);
  for(let dx of [.038,w-.038])box(.015,h-.08,.018,dx,h/2,0,M.edgeRubber,g);box(w-.09,.014,.018,w/2,h-.04,0,M.edgeRubber,g);
  for(let dx of [.020,w-.020]){for(let yy of [.22,1.02,h-.21]){box(.020,.043,.015,dx,yy,-.061,M.mattSteel,g);box(.020,.043,.015,dx,yy,.061,M.mattSteel,g);}}
  const d=named("open_leaf",g);d.rotation.y=side>0?-Math.PI*.43:Math.PI*.43;
  box(w-.08,.87,.052,w/2,.455,0,M.cabinDoor,d);box(w-.08,.07,.055,w/2,.91,0,M.frame,d);candidatePrivacyPane(w-.08,1.39-.92/2,1.39+.92/2,.016,w/2,0,d,/candidate_door_\d+$/.test(label||""));for(let side of [-1,1]){let sh=roundRectPath(w-.071,.956,.078);sh.holes.push(roundRectPath(w-.133,.894,.050,true));let gf=new T.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:true,bevelSegments:1,bevelThickness:.002,bevelSize:.002,curveSegments:6});let fl=mesh(gf,M.mattSteel,[w/2,1.39,side*.031],d);if(side<0)fl.rotation.y=Math.PI;}
  box(.06,h-.06,.055,.06,h/2,0,M.frame,d);box(.06,h-.06,.055,w-.06,h/2,0,M.frame,d);box(w-.08,.07,.055,w/2,h-.06,0,M.frame,d);
  for(let side of [-1,1]){box(.20,.075,.028,w-.19,1.04,side*.050,M.dark,d);for(let xx of [w-.27,w-.11]){let screw=cyl(.008,.006,xx,1.04,side*.067,M.mattSteel,d,.008,8);screw.rotation.x=Math.PI/2;}rod([w-.18,1.04,side*.075],[w-.06,1.04,side*.075],.020,M.doorGrip,d);sphere(.027,w-.18,1.04,side*.075,M.doorGrip,d);}
   for(let yy of [.28,h-.27]){cyl(.032,.18,.035,yy,0,M.mattSteel,d);box(.074,.198,.05,.07,yy,0,M.mattSteel,d);}box(.025,.18,.036,w-.044,1.04,0,M.brass,d);return d;
 }

 // EP07 V6 true compact ferry, metre-based. Root is the original fixed dock datum,
 // physical hull centre is +2.25m toward quay. A/B deck heights and bridge world contact remain exact.
 const U=1.25,L=-2.45,H=2.48,C=.965,Z=3.195,OFFSET=2.25,XL=-18.75,XR=18.75,BEAM=8.8;
 const x0=-12.05,roomX=[-10.75,-8.10,-5.45],rh=1.26,ex0=-4.03,ex1=2.82,pilot0=6.80,pilot1=11.48;
 const hull=named('ship.v6.physical_hull_center',root);hull.position.z=OFFSET;
 const shell=named('ship.continuous_shell',hull);
 const stations=[[-18.75,2.55],[-18.52,3.12],[-17.90,3.73],[-16.70,4.11],[-14.50,4.35],[-9.0,4.4],[0,4.4],[5,4.36],[9,4.12],[12.2,3.71],[14.8,2.96],[16.7,1.95],[18,.85],[18.75,.045]];
 const cv=new T.CatmullRomCurve3(stations.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal'),st=[];
 for(let i=0;i<=180;i++){let p=cv.getPoint(i/180);st.push([p.x,Math.min(BEAM/2,p.z)]);}
 function halfW(x){for(let i=1;i<st.length;i++)if(x<=st[i][0]){let a=st[i-1],b=st[i];return a[1]+(b[1]-a[1])*(x-a[0])/Math.max(1e-6,b[0]-a[0]);}return st.at(-1)[1]}
 function sheer(x){return x>11.8?.56*Math.pow((x-11.8)/(XR-11.8),1.8):x< -16.2?.16*Math.pow((-16.2-x)/(18.75-16.2),1.6):0}
 const originalSections=[[-2.45,1],[-2.22,1],[-1.75,.994],[-1.25,.987],[-.78,.982],[-.28,.978],[.02,.981],[.26,.987],[.69,.994],[1.25,1]];
 // Both exterior deck lips and actual upper/lower mooring zones stay in place.
 // Only the in-between plate field is eased inward, a rounded waist appropriate
 // for the mirrored two-deck hull. Retain the independent walk geometry.
 function easeHull(v){v=T.MathUtils.clamp(v,0,1);return v*v*(3-2*v);}
 function sectionBase(y){for(let i=1;i<originalSections.length;i++){let a=originalSections[i-1],b=originalSections[i];if(y<=b[0])return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);}return 1;}
 const sections=originalSections.concat([-1.50,-1.36,-1.12,-.95,-.60,-.45,-.12,.14].map(y=>[y,sectionBase(y)])).sort((a,b)=>a[0]-b[0]);
 function waistAt(y){return y<=-.60?easeHull((y+1.50)/.90):easeHull((.26-y)/.86);}
 function hullRecede(x,y){let e=0;for(let i=1;i<sections.length;i++)if(y<=sections[i][0]){let a=sections[i-1][0],b=sections[i][0];e=T.MathUtils.lerp(waistAt(a),waistAt(b),T.MathUtils.clamp((y-a)/(b-a),0,1));break;}
  return .18*e*easeHull((x+17)/3)*easeHull((15.5-x)/4.5);}
 
 function hp(x,y,f=1,side=1){let t=T.MathUtils.clamp((y-L)/(U-L),0,1),fore=Math.pow(Math.max(0,(x-11)/(XR-11)),1.5),aft=Math.pow(Math.max(0,(-x-16)/(18.75-16)),1.5),taper=Math.pow(Math.max(0,(x-12.6)/(XR-12.6)),1.3);return new T.Vector3(x-fore*.94*(1-t)+aft*.35*(1-t),y+(2*t-1)*sheer(x),side*(halfW(x)*f*(1-fore*.07*Math.sin(Math.PI*t)-taper*.48*Math.pow(1-t,1.6))-hullRecede(x,y)));}
 function factorAt(y){for(let i=1;i<sections.length;i++){let a=sections[i-1],b=sections[i];if(y<=b[0])return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0])}return 1}
 // Full hull material atlas: one non-repeating metric paint/waterline field per side.
 // Color = original authored marine wear; actual steel scan supplies independent micro-normal.
 // Red rust is deliberately local to welds and real mooring fittings, never uniform orange noise.
 function hullWeatherAtlas(){
  const {c,arm,w,h}=ctx.hullPixels48||window.EP07HullPixels48(U,L,XL,XR);ctx.hullPixels48=null;
  function tx(bytes,color){let t=new T.DataTexture(bytes,w,h,T.RGBAFormat,T.UnsignedByteType);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
  return {color:tx(c,true),arm:tx(arm,false),w,h};
 }
 const atlas=hullWeatherAtlas(),blue=mat(0xffffff,1,1),boot=mat(0xffffff,1,1),topPaint=mat(0xffffff,1,1);
 for(let [m,name] of [[blue,'deep blue-gray hull plates'],[boot,'dark saline waterline'],[topPaint,'weathered blue-gray upper sheer']]){m.name='EP07 '+name;m.side=T.DoubleSide;m.map=atlas.color;m.roughnessMap=atlas.arm;m.metalnessMap=atlas.arm;m.normalScale.set(.42,.42);m.userData={ep07PBR:'paint',ep07Texture:'paint',ep07Photo:{name:'Original metric hull weathering atlas + Poly Haven marine steel micro-normal',source:cabinMeta.steel,license:'CC0 source, original authored weather atlas'}};
 }
 if(!ctx.renderer?.isSoftware38&&typeof document!=='undefined'&&typeof Image!=='undefined'){cabinPending.push(srcTex('wallN',1.062,1.733,false).then(n=>{if(!n)return false;let micro=n.clone();micro.repeat.set((XR-XL)/1.062,2*(U-L)/1.733);micro.needsUpdate=true;for(let m of [blue,boot,topPaint]){m.normalMap=micro;m.needsUpdate=true;}return true;}));}
 function hullUv(x,y,side){return [(x-XL)/(XR-XL),((y-L)/(U-L))*.484+.008+(side>0?.5:0)];}
 const hm=[blue,boot,topPaint],kmat=y=>y<-.29?0:y<.26?1:2;
 function geo(v,uv,idx){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
 for(let side of [-1,1]){let v=[],uv=[],by=[[],[],[]],idx=[],n=sections.length;for(let [x] of st)for(let [y,f] of sections){let p=hp(x,y,f,side);v.push(...p.toArray());uv.push(...hullUv(x,y,side));}
  for(let i=0;i<st.length-1;i++)for(let j=0;j<n-1;j++){let a=i*n+j,b=a+n;by[kmat((sections[j][0]+sections[j+1][0])/2)].push(...(side>0?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b]));}
  let g=geo(v,uv,by.flat());for(let k=0;k<3;k++){g.addGroup(idx.length,by[k].length,k);idx.push(...by[k]);}mesh(g,hm,null,shell,'hull.curved_plates_'+side);
 }
 for(let x of [XL,XR]){let v=[],uv=[],idx=[],by=[[],[],[]];for(let [y,f] of sections)for(let side of [-1,1]){v.push(...hp(x,y,f,side).toArray());let capUV=hullUv(x,y,1);capUV[0]=x===XL?(side+1)*.012:(1-(side+1)*.012);uv.push(...capUV);}
  for(let j=0;j<sections.length-1;j++){let a=j*2;by[kmat((sections[j][0]+sections[j+1][0])/2)].push(...(x>0?[a,a+2,a+1,a+1,a+2,a+3]:[a,a+1,a+2,a+1,a+3,a+2]));}
  let g=geo(v,uv,by.flat());for(let k=0;k<3;k++){g.addGroup(idx.length,by[k].length,k);idx.push(...by[k]);}mesh(g,hm,null,shell,x>0?'hull.closed_stem':'hull.closed_transom');
 }
 function deckPoints(face){let base=face==='B'?L:U;return st.map(([x])=>[hp(x,base,1,-1),hp(x,base,1,1)]);}
 const decks={A:deckPoints('A'),B:deckPoints('B')};
 function deckHeightAt(x,face='A'){let arr=decks[face==='B'||face==='lower'?'B':'A'];if(x<=arr[0][0].x)return arr[0][0].y;for(let i=1;i<arr.length;i++){let a=arr[i-1][0],b=arr[i][0];if(x<=b.x){let t=(x-a.x)/Math.max(1e-6,b.x-a.x);return T.MathUtils.lerp(a.y,b.y,t);}}return arr.at(-1)[0].y}
 function deckWidthAt(x,face='A'){let arr=decks[face];if(x<=arr[0][0].x)return Math.abs(arr[0][0].z);for(let i=1;i<arr.length;i++){let a=arr[i-1][0],b=arr[i][0];if(x<=b.x){let t=(x-a.x)/Math.max(1e-6,b.x-a.x);return Math.abs(T.MathUtils.lerp(a.z,b.z,t));}}return Math.abs(arr.at(-1)[0].z)}
 // True slot through the upper deck for the shared aft divider, wholly beneath the split bench.
 const splitX=-15.55,splitZ0=-3.18,splitZ1=-2.02,splitHalf=.035;
 for(let face of ['A','B']){let v=[],uv=[],idx=[];
  if(face==='A'){let xs=decks.A.map(row=>row[0].x).concat(splitX-splitHalf,splitX+splitHalf).sort((a,b)=>a-b);
   for(let i=0;i<xs.length-1;i++){let x=xs[i],x1=xs[i+1];if(x1-x<1e-7)continue;let w=deckWidthAt(x,'A'),w1=deckWidthAt(x1,'A'),y=deckHeightAt(x,'A'),y1=deckHeightAt(x1,'A'),cut=x>=splitX-splitHalf-1e-7&&x1<=splitX+splitHalf+1e-7;
    let spans=cut?[[-w,splitZ0,-w1,splitZ0],[splitZ1,w,splitZ1,w1]]:[[-w,w,-w1,w1]];for(let [z0,z1,z2,z3] of spans){let a=v.length/3;v.push(x,y,z0,x,y,z1,x1,y1,z2,x1,y1,z3);uv.push(x-XL,z0,x-XL,z1,x1-XL,z2,x1-XL,z3);idx.push(a,a+1,a+2,a+1,a+3,a+2);}
   }
  }else{for(let a of decks[face])for(let p of a){v.push(...p.toArray());uv.push(p.x-XL,p.z);}for(let i=0;i<st.length-1;i++){let a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}}
  mesh(geo(v,uv,idx),M.deck,null,hull,'deck.'+(face==='A'?'upper':'lower')+'.walk');
 }
 // Structural strakes and real ∞ painted hull marking; no luminous decorative geometry.
 function skin(x,y,side,out=0){let p=hp(x,y,factorAt(y),side);p.z+=side*out;return p;}
 function stripe(y,w,side,m){let v=[],uv=[],idx=[];for(let [x] of st)for(let e of [-1,1]){let p=skin(x,y+e*w/2,side,.012);v.push(...p.toArray());uv.push((x-XL)/2,(e+1)/2)}for(let i=0;i<st.length-1;i++){let a=i*2;idx.push(...(side>0?[a,a+2,a+1,a+1,a+2,a+3]:[a,a+1,a+2,a+1,a+3,a+2]));}m.side=T.DoubleSide;mesh(geo(v,uv,idx),m,null,shell);}
 const rub=M.rubber.clone(),mark=mat(0xbfc8c3,.80,.018);mark.side=T.DoubleSide;
 let fenderMat=null,fenderBead=null;
 function cacheTyre(){if(!fenderMat){fenderMat=mat(0x444a47,.89,.0);fenderMat.vertexColors=true;fenderMat.name='EP07 naturally worn black marine tyre rubber';fenderMat.userData={ep07PBR:'marineTyreV16',ep07Texture:'marineTyreV16'};}return fenderMat;}
 function tyreBeadMat(){if(!fenderBead){fenderBead=mat(0x303532,.84,.0);fenderBead.name='EP07 worn tyre sidewall compression bead';fenderBead.userData={ep07PBR:'marineTyreV16',ep07Texture:'marineTyreV16'};}return fenderBead;}
 // Query the ACTUAL loft triangles near a fender; bounded local X index,
 // no full scene ray loop during startup. Returns lateral surface at x/y.
 function fenderPlateZ(x,y,side){
  const p=shell.getObjectByName('hull.curved_plates_'+side).geometry.attributes.position,n=sections.length;
  let k=0,h=st.length-1;while(h-k>1){let m=(h+k)>>1;if(st[m][0]<x)k=m;else h=m;}
  function tri(a,b,c){let ax=p.getX(a),ay=p.getY(a),bx=p.getX(b),by=p.getY(b),cx=p.getX(c),cy=p.getY(c),d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(d)<1e-10)return null;let u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/d,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/d,w=1-u-v;return Math.min(u,v,w)<-1e-6?null:u*p.getZ(a)+v*p.getZ(b)+w*p.getZ(c);}
  for(let i=Math.max(0,k-7);i<=Math.min(st.length-2,k+9);i++)for(let j=0;j<n-1;j++){let a=i*n+j,b=a+n,q=tri(a,b,a+1);if(q!==null)return q;q=tri(a+1,b,b+1);if(q!==null)return q;}return null;
 }


 yield;
 for(let side of [-1,1]){stripe(.96,.105,side,rub);stripe(-2.30,.07,side,rub);stripe(.22,.09,side,M.under);
  let v=[],uv=[],idx=[];for(let j=0;j<=120;j++){let t=j/120*2*Math.PI,x=3.22*Math.sin(t)-.8,y=.38+.48*Math.sin(2*t),dx=3.22*Math.cos(t),dy=.96*Math.cos(2*t),l=Math.hypot(dx,dy);for(let e of [-1,1]){let d=.073*e,p=skin(x-dy/l*d,y+dx/l*d,side,.016);v.push(...p.toArray());uv.push(j/120,(e+1)/2)}}for(let j=0;j<120;j++){let i=j*2;idx.push(i,i+2,i+1,i+1,i+2,i+3)}mesh(geo(v,uv,idx),mark,null,shell);
  for(let x of [-15.4,-10.4,5.7,12.4,16.5]){yield;let p=skin(x,.70,side,.095),sl=(halfW(x+.04)-halfW(x-.04))/.08,f=named('hull.actual_tire_fender',shell);f.position.copy(p);f.rotation.y=-side*Math.atan(sl);
   // V16 worn real used tyre, not a black uniform donut. The existing
   // 0.88m physical envelope and suspension centre are unchanged.
   const pp=[[.240,-.065],[.259,-.086],[.283,-.093],[.323,-.089],[.361,-.082],[.401,-.067],[.424,-.045],[.438,-.026],[.438,0],[.438,.026],[.424,.045],[.401,.067],[.361,.082],[.323,.089],[.283,.093],[.259,.086],[.240,.065],[.240,0],[.240,-.065]].map(v=>new T.Vector2(...v));
   const tyreMat=cacheTyre(),tg=new T.LatheGeometry(pp,84),tp=tg.attributes.position,tc=[];
   // A shallow alternating tread groove is cut into the tread surface, not
   // little oversized bricks pasted on it. The worn raised shoulders remain.
   for(let i=0;i<tp.count;i++){let a=Math.atan2(tp.getZ(i),tp.getX(i)),rr=Math.hypot(tp.getX(i),tp.getZ(i)),ay=tp.getY(i);
    let groove=(.5+.5*Math.cos(a*28+(ay<0?.55:-.55)))>.68?1:0;
    let cut=rr>.409?.0045*groove*(1-Math.min(1,Math.abs(ay)/.069)) : 0;
    if(cut)tp.setXYZ(i,tp.getX(i)*(rr-cut)/rr,ay,tp.getZ(i)*(rr-cut)/rr);
    // Compress only the aft-facing rubber sidewall wherever the original
    // freely hung tyre would otherwise pass through the steel plate. This
    // recess stays inside the tyre's prior outer axial envelope; outer
    // rolling surface/width and the mooring zone never expand.
    if(ay*side<=.038){let A=tp.getX(i),B0=tp.getZ(i),z0=ay,cos=Math.cos(f.rotation.y);
     for(let k=0;k<3;k++){let p0=new T.Vector3(A,-B0,z0).applyQuaternion(f.quaternion).add(p),Z=fenderPlateZ(p0.x,p0.y,side);if(Z===null)break;let delta=.0015-side*(p0.z-Z);if(delta<=0)break;z0+=side*Math.min(delta/Math.max(.55,cos),.078);}
     tp.setY(i,z0);
    }
    let worn=.74+.11*Math.sin(a*3+.8)+.10*Math.sin(a*7+rr*53),tread=rr>.405?1:0;
    let col=(tread?.74:.95)*worn+(groove&&tread?-.09:0);
    tc.push(col,col*.985,col*.96);
   }
   tg.setAttribute('color',new T.Float32BufferAttribute(tc,3));tg.computeVertexNormals();
   let tyre=mesh(tg,tyreMat,[0,0,0],f,'fender.true_recessed_tread');tyre.rotation.x=Math.PI/2;
   // Compression sidewall witness rings and inner bead have different
   // reflectance, both lie inside the original physical tyre envelope.
   for(let z of [-.082,.082]){ring(.306,.005,0,0,z,tyreBeadMat(),f,'z');ring(.268,.004,0,0,z,tyreBeadMat(),f,'z');}
   // Existing hanging points gain real welded backing plates and padeyes,
   // with a doubled line through the upper inner bead. Actual steel hull
   // contact remains at the same fender location; no width growth.
   let ends=[];
   for(let a of [-1,1]){let xx=x+a*.112,h=skin(xx,1.085,side,.006),plate=box(.112,.138,.019,h.x,h.y,h.z,M.steel,shell,'fender.welded_eye_backing');
    plate.rotation.y=f.rotation.y;const eyeP=skin(xx,1.085,side,.020);let eye=ring(.038,.010,eyeP.x,eyeP.y,eyeP.z,M.steel,shell,'z');eye.rotation.y=f.rotation.y;ends.push([eyeP.x,eyeP.y,eyeP.z]);}
   const Q=(a,b,c)=>new T.Vector3(a,b,c).applyQuaternion(f.quaternion).add(p).toArray();
   tube([ends[0],Q(-.10,.421,side*.059),Q(-.09,.326,side*.102),Q(-.075,.215,side*.064),Q(.075,.215,side*.064),Q(.09,.326,side*.102),Q(.10,.421,side*.059),ends[1]],.014,M.rope,shell,false,32);

  }
 }
 yield;
 // Welded steel plate butt lines, subtle discoloration only where plates meet; not decorative ribs.
 const weldYs=Array.from({length:13},(_,j)=>L+(U-L)*j/12).concat(sections.map(s=>s[0]).filter(y=>y>-1.50&&y<.26)).sort((a,b)=>a-b);const weldMat=mat(0x516166,.86,.12);weldMat.side=T.DoubleSide;for(let side of [-1,1])for(let x of [-15.8,-12.9,-9.7,-6.5,-3.3,0,3.2,6.4,9.6,12.8,15.2]){let v=[],uv=[],ii=[];for(let j=0;j<weldYs.length;j++){let yy=weldYs[j];for(let k of [-1,1]){let p=skin(x+k*.006,yy,side,.004);v.push(...p.toArray());uv.push((k+1)/2,(yy-L)/(U-L));}}for(let j=0;j<weldYs.length-1;j++){let i=j*2;ii.push(i,i+1,i+2,i+1,i+3,i+2);}mesh(geo(v,uv,ii),weldMat,null,shell);}
 yield;
 // Physical fore and stern hardware used for mooring and crew. No fictitious display items.
 const sternGear=named('ship.stern_gear',shell);rod([-17.7,-1.30,0],[-18.98,-1.30,0],.11,M.steel,sternGear);let prop=cyl(.16,.35,-19.02,-1.30,0,M.brass,sternGear);prop.rotation.z=Math.PI/2;for(let i=0;i<3;i++){let b=named('propeller.blade',sternGear);b.position.set(-19.12,-1.30,0);b.rotation.x=i*2*Math.PI/3;let q=box(.095,.64,.18,0,.34,0,M.brass,b);q.rotation.y=.37;}
 const gateCabin=[],gateRail=[],passengerGates=[],passengerPlates=[],layers=[],lightDoors=[],candidatePhones={A:[],B:[]};
 function wallX(a,b,z,par,w=[],interior=true){openWallX(a,b,0,H,z,.13,w,par,interior);}
 function transverse(x,z0,z1,par,door=null,m=M.innerDark){
  if(!door){box(.13,H,z1-z0,x,H/2,(z0+z1)/2,m,par);return;}
  let [a,b,h]=door;if(a>z0)box(.13,H,a-z0,x,H/2,(z0+a)/2,m,par);if(b<z1)box(.13,H,z1-b,x,H/2,(b+z1)/2,m,par);box(.13,H-h,b-a,x,(H+h)/2,(a+b)/2,m,par);for(let z of [a,b])box(.15,h,.056,x,h/2,z,M.steel,par);box(.15,.056,b-a,x,h,(a+b)/2,M.steel,par);
 }
 function lamp(x,z,par,corridor=false){const y=H-.18;cyl(.072,.047,x,y+.091,z,M.dark,par);let ge=new T.LatheGeometry([[.131,-.038],[.165,-.036],[.167,-.012],[.152,.016],[.105,.046],[.070,.063]].map(p=>new T.Vector2(...p)),28);let h=mesh(ge,M.mattSteel,[x,y,z],par),lens=cyl(.131,.017,x,y-.040,z,M.lamp,par,.131,32);if(corridor){h.scale.set(1.45,1,.82);lens.scale.set(1.45,1,.82);}for(let k of [-1,1]){let q=cyl(.009,.022,x+k*(corridor?.21:.141),y-.021,z,M.dark,par,.009,8);q.rotation.z=.15*k;}}
 function trimBox(w,h,d,x,y,z,m,par,r=.016){return box(w,h,d,x,y,z,m,par);}
 function desk(x,z,par){let w=1.12,d=.50;fittedSlab(w,.055,d,x,.785,z,M.hardwood,par,.035);fittedSlab(w-.035,.014,d-.03,x,.819,z,M.cabinTable,par,.028);for(let i of [-1,1])for(let j of [-1,1]){let xx=x+i*.46,zz=z+j*.185;rod([xx,.02,zz],[xx,.755,zz],.027,M.mattSteel,par);box(.09,.025,.085,xx,.013,zz,M.dark,par);}for(let j of [-1,1])rod([x-.46,.23,z+j*.185],[x+.46,.23,z+j*.185],.02,M.dark,par);box(.27,.012,.20,x-.14,.835,z-.035,M.paper,par);}
 function bench(x,z,side,par){for(let xx of [x-.39,x+.39]){for(let zz of [z-.16,z+.16]){rod([xx,.025,zz],[xx,.42,zz],.025,M.mattSteel,par);box(.08,.022,.08,xx,.012,zz,M.dark,par);}rod([xx,.38,z+side*.16],[xx,.72,z+side*.20],.024,M.mattSteel,par);}fittedSlab(.90,.065,.43,x,.43,z,M.hardwood,par,.036);fittedSlab(.85,.05,.39,x,.484,z,M.seatVinyl,par,.052);let sh=roundRectPath(.868,.228,.024),gg=new T.ExtrudeGeometry(sh,{depth:.038,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:2,curveSegments:5});gg.translate(0,0,-.019);mesh(gg,M.seatVinyl,[x,.65,z+side*.20],par);for(let xx of [x-.32,x+.32])box(.022,.11,.022,xx,.56,z+side*.185,M.mattSteel,par);}
 const storageDoors=[];
 function storage(x,z,side,par,face,index){let g=named('candidate.storage.real',par);g.position.set(x,0,z);g.rotation.y=-side*Math.PI/2;
   // Welded marine cabinet, physically openable. Back is fastened to aft wall;
   // outer shell is five separate 12mm plates, not a solid decorative cube.
   const W=.41,D=.36,t=.012,low=.02,high=.80;
   for(let xx of [-W/2+t/2,W/2-t/2])box(t,high-low,D,xx,(low+high)/2,0,M.lowerTrim,g,'candidate.storage.side');
   box(W-2*t,high-low,t,0,(low+high)/2,side*(D/2-t/2),M.lowerTrim,g,'candidate.storage.back');
   for(let yy of [low+t/2,high-t/2])box(W-2*t,t,D-t,0,yy,-side*t/2,M.lowerTrim,g,'candidate.storage.top_bottom');
   box(W-2*t,.016,D-.035,0,.425,side*.003,M.mattSteel,g,'candidate.storage.shelf');
   for(let xx of [-W/2+t+.012,W/2-t-.012])box(.018,.018,D-.052,xx,.410,side*.003,M.dark,g);
   for(let xx of [-.16,.16])for(let yy of [.075,.735]){let screw=cyl(.005,.005,xx,yy,side*.164,M.mattSteel,g,.005,8);screw.rotation.x=Math.PI/2;}
   // Closed and open positions share the same true hinge axis and attached hand grip.
   const leaf=named('candidate.storage.hinged_leaf',g);leaf.position.set(-.18,0,-side*.192);
   box(.36,.71,.028,.18,.414,0,M.innerDark,leaf,'candidate.storage.leaf_panel');
   rod([.28,.40,-side*.034],[.28,.51,-side*.034],.010,M.steel,leaf);
   for(let yy of [.405,.505])rod([.28,yy,0],[.28,yy,-side*.034],.007,M.steel,leaf);
   for(let y of [.18,.65]){
    box(.026,.060,.024,-.177,y,-side*.211,M.steel,g);cyl(.012,.047,-.18,y,-side*.192,M.mattSteel,g,.012,12);
    box(.038,.040,.012,.029,y,-side*.020,M.steel,leaf);
    for(let yy of [-.012,.012]){let q=cyl(.005,.005,.039,y+yy,-side*.029,M.dark,leaf,.005,8);q.rotation.x=Math.PI/2;}
   }
   fittedSlab(.43,.035,.38,0,.815,0,M.hardwood,g,.018);
   let grip=new T.Object3D();grip.name='candidate.storage.grip';grip.position.set(.28,.455,-side*.048);leaf.add(grip);
   storageDoors.push({face,index,leaf,side,progress:0});return g;}
 // Original, unbranded marine bulkhead voice phone. Typical real installation scale:
 // Zenitel VSP-211M-L 238×205×137 mm; Jotron marine wall panel 240×144×70 mm.
 // The story's public phone carries voice only. Dial is a physical control, not a new puzzle/identity test.
 const PM={
  case:mat(0x36464a,.64,.15),edge:mat(0x697578,.48,.68),panel:mat(0x222e32,.66,.08),
  bakelite:mat(0x252a28,.39,0),bakeliteWorn:mat(0x343a37,.47,0),
  cord:mat(0x202725,.85,0),metal:mat(0x929a96,.35,.85),dark:mat(0x141919,.77,.04),
  number:mat(0xb8b9ad,.67,.01),gasket:mat(0x23282a,.89,0)
 };
 PM.case.name='EP07 public telephone cast painted housing';PM.edge.name='EP07 telephone mounting flange steel';PM.metal.name='EP07 telephone worn fastener steel';PM.panel.name='EP07 public telephone recessed panel paint';PM.bakelite.name='EP07 telephone molded bakelite';PM.bakeliteWorn.name='EP07 telephone polished handling edges';PM.cord.name='EP07 telephone vulcanized cord';PM.dark.name='EP07 telephone recess';PM.number.name='EP07 telephone number paper enamel';
 let dialNumbers=null,phonePrototype=null;
 function phoneNumberMaterial(){
  if(dialNumbers)return dialNumbers;
  if(typeof document==='undefined')return PM.number;
  const c=document.createElement('canvas');c.width=c.height=256;let x=c.getContext('2d');x.fillStyle='#b5b9ac';x.fillRect(0,0,256,256);x.fillStyle='#d0cec2';x.beginPath();x.arc(128,128,119,0,Math.PI*2);x.fill();
  x.fillStyle='#2d3736';x.font='bold 22px sans-serif';x.textAlign='center';x.textBaseline='middle';
  for(let i=0;i<10;i++){let a=(65+i*28.5)*Math.PI/180;x.fillText(String((i+1)%10),128+79*Math.cos(a),128-79*Math.sin(a));}
  x.font='bold 11px sans-serif';x.fillText('VOICE',128,120);x.font='10px sans-serif';x.fillText('SELECT',128,139);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;dialNumbers=new T.MeshStandardMaterial({name:'EP07 analogue station dial numbering',map:t,roughness:.62,metalness:0});return dialNumbers;
 }
 // The same public telephone belongs to every compartment. Build geometry only once,
 // keep real part geometry, merge static siblings by material in actual local space.
 function compactPhone(scope,meshes){
  scope.updateWorldMatrix(true,true);let inv=scope.matrixWorld.clone().invert(),buckets=new Map();
  for(let o of meshes){if(!o.isMesh||Array.isArray(o.material)||!o.geometry?.attributes?.normal)continue;let k=o.material.uuid;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);}
  for(let a of buckets.values()){
   if(a.length<2){if(!a[0].name)a[0].name='phone.single_mesh';continue;}
   let v=[],n=[],uv=[],ix=[],offset=0,names=[];
   for(let o of a){let g=o.geometry,at=g.attributes,mat=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),nm=new T.Matrix3().getNormalMatrix(mat);names.push(o.name||'seated detail');
    for(let j=0;j<at.position.count;j++){v.push(...new T.Vector3().fromBufferAttribute(at.position,j).applyMatrix4(mat).toArray());n.push(...new T.Vector3().fromBufferAttribute(at.normal,j).applyMatrix3(nm).normalize().toArray());uv.push(at.uv?at.uv.getX(j):0,at.uv?at.uv.getY(j):0);}
    if(g.index)for(let j=0;j<g.index.count;j++)ix.push(offset+g.index.getX(j));else for(let j=0;j<at.position.count;j++)ix.push(offset+j);offset+=at.position.count;
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeBoundingSphere();let q=new T.Mesh(g,a[0].material);q.name='phone.compact_material_batch';q.castShadow=true;q.receiveShadow=true;q.userData.actualPartNames=names;
   for(let o of a){o.parent.remove(o);o.geometry.dispose();}scope.add(q);
  }
 }
 function phone(x,z,side,par){
   if(phonePrototype){const q=phonePrototype.clone(true);q.position.set(x,1.27,z);q.rotation.y=side*Math.PI/2;par.add(q);return q;}
   const p=named('candidate.public_voice_terminal',par);p.position.set(x,1.27,z);p.rotation.y=side*Math.PI/2;
   // Rear mounting flange bears against the actual transverse wall. No unsupported housing.
   let sh=roundRectPath(.258,.288,.013),rear=new T.ExtrudeGeometry(sh,{depth:.011,bevelEnabled:true,bevelSize:.003,bevelThickness:.002,bevelSegments:1,steps:1,curveSegments:5});
   mesh(rear,PM.edge,[0,0,-.014],p,'phone.wall_mount_flange');
   let caseShape=roundRectPath(.246,.274,.017),caseGeo=new T.ExtrudeGeometry(caseShape,{depth:.051,bevelEnabled:true,bevelSize:.007,bevelThickness:.005,bevelSegments:2,steps:1,curveSegments:6});
   mesh(caseGeo,PM.case,[0,0,-.005],p,'phone.cast_housing');
   let panelShape=roundRectPath(.233,.259,.011);mesh(new T.ExtrudeGeometry(panelShape,{depth:.007,bevelEnabled:true,bevelSize:.002,bevelThickness:.0015,bevelSegments:1,curveSegments:4}),PM.panel,[0,0,.048],p,'phone.removable_faceplate');
   for(let xx of [-.103,.103])for(let yy of [-.116,.116]){let q=cyl(.009,.004,xx,yy,.057,PM.metal,p,.009,12);q.rotation.x=Math.PI/2;box(.011,.0017,.001,xx,yy,.060,PM.dark,p);}
   // Cradle physical hooks, retention switch and molded curved handset. Approx 218mm end-to-end.
   const hx=-.074,hz=.115,hand=named('phone.handset',p);
   for(let yy of [-.084,.084]){
    let hook=named('phone.cradle_hook',p);for(let xx of [hx-.041,hx+.041]){tube([[xx,yy,.057],[xx,yy,.081],[xx,yy+.012,.107],[xx,yy+.023,.112]],.0055,PM.edge,hook,false,12);}
    box(.056,.012,.027,hx,yy,.075,PM.gasket,hook);
   }
   let hookSwitch=box(.022,.016,.014,hx,.105,.065,PM.dark,p,'phone.hook_switch');hookSwitch.rotation.x=.20;
   // Swept elliptical grip, tapered at the heads, no cylindrical stick pretending to be a receiver.
   const v=[],uv=[],ix=[],N=28,R=16;for(let i=0;i<=N;i++){let t=i/N,y=-.090+.180*t,zz=hz+.029*Math.sin(Math.PI*t),dz=.029*Math.PI/.180*Math.cos(Math.PI*t),dy=1,nn=Math.hypot(dz,dy),ry=-dz/nn,rz=dy/nn,rr=.015+.004*Math.sin(Math.PI*t);for(let j=0;j<=R;j++){let a=j/R*2*Math.PI;v.push(hx+Math.cos(a)*rr*1.04,y+Math.sin(a)*rr*.86*ry,zz+Math.sin(a)*rr*.86*rz);uv.push(t,j/R);}}
   for(let i=0;i<N;i++)for(let j=0;j<R;j++){let a=i*(R+1)+j,b=a+R+1;ix.push(a,b,a+1,a+1,b,b+1);}let hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(v,3));hg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));hg.setIndex(ix);hg.computeVertexNormals();mesh(hg,PM.bakelite,null,hand,'phone.curved_elliptical_grip');
   for(let sg of [-1,1]){let yy=sg*.093,rr=sg<0?.036:.032;
    const profile=[[0,.017],[rr*.66,.020],[rr*.92,.013],[rr,.002],[rr*.96,-.009],[rr*.82,-.017],[rr*.57,-.019],[0,-.019]].map(a=>new T.Vector2(...a));
    let cap=mesh(new T.LatheGeometry(profile,16),PM.bakelite,[hx,yy,hz],hand,sg<0?'phone.microphone_capsule':'phone.earpiece_capsule');cap.rotation.x=Math.PI/2;
    // Recessed circular perforated sound plate on inner/contact face (holes are real geometry).
    let ss=new T.Shape();ss.absarc(0,0,rr*.61,0,Math.PI*2,false);for(let k=0;k<7;k++){let aa=k*Math.PI*2/7,hh=new T.Path();hh.absarc(Math.cos(aa)*rr*.32,Math.sin(aa)*rr*.32,.0025,0,2*Math.PI,true);ss.holes.push(hh);}let hh=new T.Path();hh.absarc(0,0,.003,0,2*Math.PI,true);ss.holes.push(hh);
    let disk=mesh(new T.ExtrudeGeometry(ss,{depth:.0015,bevelEnabled:false,curveSegments:4}),PM.bakeliteWorn,[hx,yy,hz-.019],hand,'phone.perforated_sound_plate');disk.rotation.y=Math.PI;
    mesh(new T.TorusGeometry(rr*.86,.0023,5,16),PM.bakeliteWorn,[hx,yy,hz-.009],hand);
   }
   // True analogue dial: printed backing, finger holes, raised outer collar and the fixed finger stop.
   let dx=.055,dy=-.015;let back=mesh(new T.CircleGeometry(.062,36),phoneNumberMaterial(),[dx,dy,.063],p,'phone.dial_number_disc');
   mesh(new T.TorusGeometry(.065,.005,6,24),PM.edge,[dx,dy,.064],p);let wheel=new T.Shape();wheel.absarc(0,0,.061,0,2*Math.PI,false);
   for(let i=0;i<10;i++){let a=(65+i*28.5)*Math.PI/180,ho=new T.Path();ho.absarc(.039*Math.cos(a),.039*Math.sin(a),.009,0,2*Math.PI,true);wheel.holes.push(ho);}
   mesh(new T.ExtrudeGeometry(wheel,{depth:.0055,bevelEnabled:false,curveSegments:5,steps:1}),PM.bakeliteWorn,[dx,dy,.071],p,'phone.rotary_finger_wheel');
   let centerDisk=cyl(.023,.004,dx,dy,.077,PM.dark,p,.023,20);centerDisk.rotation.x=Math.PI/2;
   let stopper=box(.009,.036,.011,dx+.043,dy-.039,.079,PM.metal,p,'phone.finger_stop');stopper.rotation.z=.62;
   // Recessed ringer grille and physical selector stop, no fake active status light.
   box(.071,.033,.006,dx,.088,.058,PM.dark,p);for(let j=0;j<4;j++)box(.060,.0035,.004,dx,.078+j*.0065,.063,PM.edge,p);
   // Hanging coil is generated around a curved, sagging centreline with short straight strain-relief tails.
   const from=new T.Vector3(hx,-.145,hz+.007),to=new T.Vector3(.087,-.147,.042),start=new T.Vector3(hx,-.159,hz+.010),end=new T.Vector3(.082,-.191,.075),curve=new T.CatmullRomCurve3([start,new T.Vector3(-.090,-.224,.123),new T.Vector3(-.041,-.266,.129),new T.Vector3(.054,-.236,.096),end]),coil=[from.toArray(),start.toArray()];
   for(let i=0;i<=110;i++){let t=i/110,q=curve.getPoint(t),tan=curve.getTangent(t).normalize(),u=new T.Vector3(0,0,1).cross(tan).normalize(),b=tan.clone().cross(u).normalize(),a=t*2*Math.PI*10,rr=.0092*Math.min(1,t*12,(1-t)*12);coil.push(q.addScaledVector(u,rr*Math.cos(a)).addScaledVector(b,rr*Math.sin(a)).toArray());}
   coil.push(end.toArray(),to.toArray());mesh(new T.TubeGeometry(new T.CatmullRomCurve3(coil.map(q=>new T.Vector3(...q))),100,.0038,5,false),PM.cord,null,p,'phone.hanging_coiled_cable');
   let gland=cyl(.010,.021,.087,-.139,.045,PM.dark,p,.011,12);gland.name='phone.strain_relief';
   rod([hx,-.125,hz],[hx,-.145,hz+.007],.009,PM.bakeliteWorn,hand);
   // Fixed rear top conduit physically enters housing and climbs the same real wall; clamps attach to steel plate.
   let top=H-.24-1.27;rod([.075,.138,.011],[.075,top,.011],.009,PM.edge,p);
   for(let yy of [.21,.45,.69])if(yy<top-.03){box(.028,.026,.017,.075,yy,.003,PM.edge,p);for(let xx of [.058,.092]){let a=cyl(.004,.003,xx,yy,.013,PM.metal,p,.004,8);a.rotation.x=Math.PI/2;}}
   // Physical anchor positions are relative to actual surfaces, available for measurement and later real interaction only.
   for(let [nm,xyz] of [['phone.operator_stand',[0,-1.27,.49]],['phone.handset_grip',[hx,0,hz+.029+.017]],['phone.dial_touch',[dx,dy,.086]],['phone.wall_back',[0,0,-.016]]]){let o=new T.Object3D();o.name=nm;o.position.set(...xyz);p.add(o);}
   p.userData={functional:'public voice only',modelSizeM:[.258,.288,.175],handsetHeightM:.218,handsetGripHeightM:1.27};
   // Keep the pre-batch real component bounds for collision and hand-to-control rays.
   // One visual material batch may contain separated cradle+conduit and must not become a fake solid box.
   p.updateWorldMatrix(true,true);let pinv=p.matrixWorld.clone().invert(),collision=[];
   p.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();let b=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(pinv,o.matrixWorld));collision.push({min:b.min.toArray(),max:b.max.toArray(),name:o.name||'actual_part'});});p.userData.telephoneCollision=collision;
   const hm=[];hand.traverse(o=>{if(o.isMesh)hm.push(o)});compactPhone(hand,hm);
   const visual=[];p.traverse(o=>{if(!o.isMesh)return;for(let q=o.parent;q;q=q.parent)if(q===hand)return;
    if(['phone.cast_housing','phone.wall_mount_flange','phone.rotary_finger_wheel','phone.hanging_coiled_cable','phone.dial_number_disc'].includes(o.name))return;visual.push(o);
   });compactPhone(p,visual);
   phonePrototype=p.clone(true);return p;
 }
 function rail(par,face){function foot(x,side){return [x,Math.abs(deckHeightAt(x,face)-(face==='A'?U:L)),side*(deckWidthAt(x,face)-.095)];}
  for(let side of [-1,1])for(let i=0;i<st.length-1;i+=5){let a=st[i][0],b=st[Math.min(i+5,st.length-1)][0];if(b-a<.06)continue;let segments=side>0?[[a,Math.min(ex0,b)],[Math.max(ex1,a),Math.min(2.95,b)],[Math.max(4.75,a),b]]:face==='A'?[[a,Math.min(-1.47,b)],[Math.max(1.47,a),b]]:[[a,b]];
   for(let [u,v0] of segments){let v=face==='A'?Math.min(v0,13.10):v0;if(v-u<.08)continue;let p=foot(u,side),q=foot(v,side);for(let y of [.50,.98])rod([p[0],p[1]+y,p[2]],[q[0],q[1]+y,q[2]],.027,M.steel,par);rod(p,[p[0],p[1]+1.02,p[2]],.033,M.dark,par);box(.11,.028,.11,p[0],p[1]+.014,p[2],M.dark,par);}
  }
 }
 function roofCamber(par){let v=[],uv=[],ix0=[],ix1=[],nx=40,nz=12,hw=Z+.15;for(let k=0;k<2;k++)for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){let x=x0-.12+(pilot0-x0+.24)*i/nx,z=(j/nz*2-1)*hw,y=H+.02+(k?.12+.13*(1-(z/hw)**2):0);v.push(x,y,z);uv.push(x,z);}let N=(nx+1)*(nz+1),t=(i,j)=>i*(nz+1)+j;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let a=t(i,j),b=t(i+1,j),c=t(i+1,j+1),d=t(i,j+1);ix0.push(a,b,d,b,c,d);ix1.push(a+N,d+N,b+N,b+N,d+N,c+N);}function rim(a,b){ix1.push(a,a+N,b,b,a+N,b+N)}for(let i=0;i<nx;i++){rim(t(i,0),t(i+1,0));rim(t(i+1,nz),t(i,nz));}for(let j=0;j<nz;j++){rim(t(0,j+1),t(0,j));rim(t(nx,j),t(nx,j+1));}let g=geo(v,uv,ix0.concat(ix1));g.addGroup(0,ix0.length,0);g.addGroup(ix0.length,ix1.length,1);mesh(g,[M.cabinCeiling,M.paint],null,par,'passenger.roof');}
 function* layer(id,face,base,sign){const l=named('ship.'+id,hull);l.position.y=base;l.scale.y=sign;const walls=named(id+'.walls',l),rooms=named(id+'.rooms',l),roof=named(id+'.roof',l),details=named(id+'.fittings',l),visualFittings=named(id+'.quality_fittings',l),candidate=[],roomDoors=[],path=[],walkGroups=[];
  for(let side of [-1,1])for(let i=0;i<3;i++){const x=roomX[i],a=x-rh,b=x+rh,z=side*C,oz=side*Z,g=named(id+'_candidate_'+(candidate.length+1),rooms),dc=x+.74,dw=.96,da=dc-dw/2,db=dc+dw/2,spawn=[x+.50,base,side*1.40+OFFSET];
   candidate.push(spawn);roomDoors.push([dc,base,z+OFFSET]);path.push([spawn,[dc,base,side*1.36+OFFSET],[dc,base,z+OFFSET],[dc,base,OFFSET],[0,base,OFFSET]]);
   for(let xx of [a,b])transverse(xx,Math.min(z,oz),Math.max(z,oz),g);
   wallX(a,b,z,g,[[a+.13,x+.12,.93,2.06,false,M.frame],[da,db,.02,2.00,true,M.steel]],true);
   let leaf=doorFrame(dc,z,.91,1.98,0,g,id+'.candidate_door_'+candidate.length),hinge=leaf.parent;hinge.position.x=dc+.455;hinge.scale.x=-1;leaf.rotation.y=(side>0?-1:1)*Math.PI*.49;
   const ow=[[a+.19,x-.08,1.01,1.95,false,M.steel],[x+.08,b-.13,1.01,1.95,false,M.steel]];wallX(a,b,oz,g,ow,false);openWallX(a,b,0,H,oz-side*.072,.018,ow,g,true,true);
   desk(x-.33,side*2.825,g);bench(x-.33,side*2.075,-side,g);storage(a+.24,side*1.43,side,g,face,candidate.length-1);candidatePhones[face].push(phone(b-.074,side*2.42,-1,g));lamp(x,side*2.06,g);
   yield;
   // No public candidate door labels: room indices remain internal only.
  }
  for(let side of [-1,1]){wallX(x0,roomX[0]-rh,side*Z,walls,[],false);for(let j=0;j<2;j++)wallX(roomX[j]+rh,roomX[j+1]-rh,side*Z,walls,[],false);wallX(roomX[2]+rh,ex0,side*Z,walls,[],false);}
  // Actual handoff room stays on existing script X coordinates. Its external z=4.50 + datum offset=6.75.
 yield;
  const exchange=named(id+'.handoff_room',l),HZ=4.50;transverse(ex0,C,HZ,exchange);transverse(ex1,C,HZ,exchange);
  wallX(ex0,ex1,C,exchange,[[-3.79,-2.39,.02,2.21,true,M.steel]],true);
  // Two physical opaque blackout sliding leaves in a short staggered entry vestibule.
  // They are independent director/inspection controls; ordinary gameplay keeps leaves open.
  const locker=named(id+'.handoff_lightlock',exchange);box(1.40,.14,.095,-3.09,2.14,C+.070,M.innerDark,locker);
  // Side baffle and second offset steel wall complete the physical vestibule; no route behind a closed leaf.
  box(.09,H,.54,-1.95,H*.5,1.25,M.innerDark,locker);box(.47,H,.095,-3.795,H*.5,1.52,M.innerDark,locker);box(.21,H,.095,-2.055,H*.5,1.52,M.innerDark,locker);
  box(1.40,H-2.12,.095,-2.86,(H+2.12)*.5,1.52,M.innerDark,locker);
  for(let [index,cx,zz] of [[0,-3.09,C+.070],[1,-2.86,1.52]]){
   let w=1.46,hh=2.12,side=1,travel=1.53,hinge=named('lightlock.leaf_'+index,locker);hinge.position.set(cx+side*travel,0,zz);
   box(w,hh,.075,0,hh/2,0,M.innerDark,hinge,'lightlock.opaque_steel_leaf');for(let dx of [-w/2+.028,w/2-.028])box(.032,hh-.035,.086,dx,hh/2,0,M.edgeRubber,hinge);
   for(let sg of [-1,1]){rod([-.20,1.01,sg*.055],[.20,1.01,sg*.055],.022,M.mattSteel,hinge);for(let dx of [-.20,.20])box(.08,.055,.032,dx,1.01,sg*.045,M.dark,hinge);}
   // Actual overhead rail, receiving side guide and floor flush guide.
   box(2.98,.075,.112,cx+side*.765,2.19,zz,M.dark,locker);box(.035,2.10,.10,cx-side*.72,1.05,zz,M.edgeRubber,locker);
   lightDoors.push({face,index,cx,side,travel,leaf:hinge,progress:0});
  }
  const ew=[[-3.87,-1.10,.76,1.18,false,M.steel],[-.73,.73,.95,2.05,true,M.steel,'rightOptic'],[.73,1.07,1.25,1.76,true,M.steel,'optic'],[1.07,2.42,1.12,2.17,false,M.steel]];wallX(ex0,ex1,HZ,exchange,ew,false);openWallX(ex0,ex1,0,H,HZ-.074,.018,ew,exchange,true,true);
  // Directional physical side port: two offset apertures connected by a thick steel tunnel.
  // Measured short shoulder / long waist optical ray, not an invisible/cut collision wall.
  const optics=named(id+'.directional_side_optic',exchange),outer=[[.70,1.30,4.60],[1.01,1.30,4.60],[1.01,1.70,4.60],[.70,1.70,4.60]],inner=[[.34,1.28,4.39],[.66,1.28,4.39],[.66,1.67,4.39],[.34,1.67,4.39]];
  function opticPlate(points){let a=points.map(v=>new T.Vector3(...v)),n=a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0])).normalize().multiplyScalar(.006);let v=a.flatMap(p=>p.clone().add(n).toArray()).concat(a.flatMap(p=>p.clone().sub(n).toArray())),idx=[0,1,2,0,2,3,4,6,5,4,7,6];for(let i=0;i<4;i++){let j=(i+1)%4;idx.push(i,j,j+4,i,j+4,i+4);}mesh(geo(v,[0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],idx),M.dark,null,optics,'directional.real_steel_baffle');}
  for(let i=0;i<4;i++){let j=(i+1)%4;opticPlate([outer[i],outer[j],inner[j],inner[i]]);}
  // Actual optical glazing inside the recessed aperture, not a transparent structural wall.
  const sightPane=box(.294,.382,.012,.855,1.500,4.596,M.glass,optics,'directional.actual_optical_pane');sightPane.castShadow=false;
  // The remainder of the cut post is steel at the port-mouth plane.
  for(let [x0,x1,y0,y1] of [[.73,1.07,1.25,1.30],[.73,1.07,1.70,1.76],[1.01,1.07,1.30,1.70]])box(x1-x0,y1-y0,.033,(x0+x1)/2,(y0+y1)/2,4.586,M.steel,optics);

  box(ex1-ex0+.10,.16,.38,(ex0+ex1)/2,-.08,4.40,M.deck,exchange);box(ex1-ex0+.10,.16,HZ-Z+.08,(ex0+ex1)/2,H+.08,(HZ+Z)/2,M.paint,roof);
  for(let x of [-3.85,-2.2,-.5,1.3,2.64])rod([x,-.20,3.86],[x,-.08,4.57],.055,M.dark,exchange);
  box(1.46,.09,.36,0,.955,HZ-.18,M.steel,exchange);for(let x of [-.91,.91])box(.12,1.15,.13,x,1.49,HZ-.10,M.dark,exchange);
  phone(ex1-.12,1.55,-1,exchange);lamp(-1.35,2.35,exchange);lamp(1.50,2.35,exchange);
  // Port-side return room. Direct corridor→side door→exterior gate, never via handoff bay.
  wallX(ex0,ex1,-Z,walls,[[-3.85,-2.0,1.0,2.05,false,M.steel],[-1.35,1.35,.02,2.23,true,M.steel]],false);
  for(let x of [ex0,ex1])transverse(x,-Z,-C,walls);wallX(ex0,ex1,-C,walls,[[-1.40,1.40,.02,2.20,true,M.steel]],true);
  if(face==='A'){for(let side of [-1,1]){let d=named('return.cabin_gate.leaf_'+side,l);d.position.set(side*.66,0,-Z);box(1.34,1.10,.085,0,.58,0,M.inner,d);box(1.34,.21,.085,0,2.12,0,M.inner,d);for(let x of [-.61,.61])box(.12,.90,.085,x,1.59,0,M.inner,d);windowX(0,1.59,.012,1.08,.83,d,M.steel);gateCabin.push({s:side,g:d});}box(5.38,.07,.12,0,2.26,-Z,M.dark,l);}
  for(let side of [-1,1])wallX(ex1,pilot0,side*Z,walls,[[3.20,4.35,.02,2.10,true,M.steel],[4.65,6.48,1.02,2.08,false,M.steel]],false);
  transverse(ex1,-C,C,walls,[-.79,.79,2.14]);transverse(pilot0,-Z,Z,walls,[-.74,.74,2.14]);
 yield;
  const pil=named(id+'.wheelhouse',l),PZ=2.62,PH=H+.56;for(let side of [-1,1])openWallX(pilot0,10.62,0,PH,side*PZ,.12,[[7.03,8.15,1.03,2.47,false,M.steel],[8.32,9.36,1.03,2.47,false,M.steel],[9.51,10.43,1.03,2.47,false,M.steel]],pil);
  if(cabinFittings){cabinFittings.instrumentCluster(pil,9.92,1.18,0,'wheelhouse.actual_instrument_cluster');}
  const contour=[[-PZ,10.62],[-2.10,10.95],[-1.38,11.32],[0,pilot1],[1.38,11.32],[2.10,10.95],[PZ,10.62]];
  for(let j=0;j<contour.length-1;j++){let [z0,x0]=contour[j],[z1,x1]=contour[j+1],dx=x1-x0,dz=z1-z0,w=Math.hypot(dx,dz),p=named('pilot.curved.front_pane',pil);p.position.set((x0+x1)/2,0,(z0+z1)/2);p.rotation.y=Math.atan2(dx,dz);box(.13,1.03,w+.02,0,.515,0,M.paint,p);box(.13,PH-2.53,w+.02,0,(PH+2.53)/2,0,M.paint,p);box(.018,1.50,w-.065,0,1.78,0,M.glass,p).castShadow=false;for(let zz of [-w/2,w/2])box(.14,1.53,.06,0,1.78,zz,M.steel,p);}
  let sh=new T.Shape();sh.moveTo(pilot0-.12,-PZ-.13);for(let [z,x] of contour)sh.lineTo(x+.10,z*1.045);sh.lineTo(pilot0-.12,PZ+.13);sh.closePath();let cap=mesh(new T.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:true,bevelSize:.06,bevelThickness:.045,bevelSegments:2,steps:1,curveSegments:5}),M.paint,[0,PH+.055,0],roof,'wheelhouse.cap');cap.rotation.x=-Math.PI/2;
  // The wheelhouse is a real forward operating room.  The previous upper
  // face pass compressed this entire room to 50% on X, leaving a toy-like
  // black wedge with no usable driver position.  Both gravity faces keep the
  // same 4.68 m operating length and the same access bulkhead.
  box(.72,.72,3.35,10.30,.37,0,M.inner,pil,'wheelhouse.forward_console_body');
  box(.80,.08,3.40,10.20,.76,0,M.dark,pil,'wheelhouse.console_worktop');
  const helmFloor=box(3.72,.045,4.82,8.72,.048,0,M.deck,pil,'wheelhouse.non_skid_driver_floor');
  helmFloor.userData.navExclude=true;
  // Captain and relief seats sit behind the forward console.  Pedestals,
  // seat backs, arm rests and foot rails make the room legible at human scale.
  for(const z of [-1.02,1.02]){
   namedCyl(.16,.46,8.88,.30,z,M.steel,pil,'wheelhouse.seat_pedestal');
   box(.72,.14,.70,8.88,.62,z,M.seatVinyl,pil,'wheelhouse.driver_seat_cushion');
   box(.16,.68,.70,8.55,.92,z,M.seatVinyl,pil,'wheelhouse.driver_seat_back');
   const backBar=rod([8.52,.91,z-.30],[8.52,.91,z+.30],.018,M.steel,pil);backBar.name='wheelhouse.seat_back_crossbar';
   const footRail=rod([8.32,.15,z-.31],[8.32,.15,z+.31],.022,M.dark,pil);footRail.name='wheelhouse.foot_rail';
  }
  // The helm is forward-facing.  The wheel plane is vertical in Y/Z and the
  // shaft points into the console along +X, matching a real coxswain stance.
  const wh=ring(.29,.032,9.82,1.12,-.96,M.black,pil,'x');wh.name='wheelhouse.steering_wheel';
  for(let k=0;k<6;k++){let a=k*Math.PI/3;const spoke=rod([9.82,1.12,-.96],[9.82,1.12+.27*Math.cos(a),-.96+.27*Math.sin(a)],.013,M.steel,pil);spoke.name='wheelhouse.steering_spoke';}
  const shaft=rod([9.82,1.12,-.96],[10.08,1.12,-.96],.029,M.dark,pil);shaft.name='wheelhouse.steering_shaft';
  // Port and starboard throttle / clutch pedestals leave a 1.35 m clear aisle.
  for(const z of [-1.78,1.78]){
   box(.34,.12,.72,9.46,.86,z,M.dark,pil,'wheelhouse.throttle_console');
   for(const zz of [z-.18,z+.18]){const lever=rod([9.43,.94,zz],[9.43,1.19,zz],.018,M.brass,pil);lever.name='wheelhouse.throttle_lever';}
  }
  // Front-window wipers are mounted to the actual forward glazing frame.
  for(const z of [-1.02,1.02]){
   const arm=rod([10.66,1.12,z],[10.66,1.72,z],.014,M.dark,pil);arm.name='wheelhouse.windshield_wiper_arm';
   const blade=rod([10.66,1.72,z],[10.66,1.72,z+(z<0?.38:-.38)],.011,M.rubber,pil);blade.name='wheelhouse.windshield_wiper_blade';
  }
  // Keep the same room scale on both faces.  Y sign is the only mirror
  // operation required by the two-gravity construction.
  transverse(x0,-Z,Z,walls,[-.82,.82,2.12]);roofCamber(roof);
  // Thin welded eave gutters collect actual cambered roof runoff; drainage
  // pipe follows aft bulkhead outside, entirely clear of the central door.
  // Mirrored underside uses the existing gravity-relative roof transform.
  const drainage=named(id+'.roof_real_drainage',roof);
  for(let side of [-1,1]){
   let z=side*(Z+.112);
   rod([x0-.085,H+.124,z],[pilot0+.06,H+.124,z],.026,M.frame,drainage);
   rod([x0-.085,H+.098,z],[pilot0+.06,H+.098,z],.016,M.paint,drainage);
   // pipe discharge above weather deck, not a blind hose disappearing into
   // room. Actual tuck around aft outer corner; no doorway overlap.
   tube([[x0-.095,H+.126,z],[x0-.13,H+.09,z],[x0-.148,H-.01,side*(Z-.04)],[x0-.148,.25,side*(Z-.04)],[x0-.19,.18,side*(Z-.04)],[x0-.23,.18,side*(Z-.04)]],.022,M.frame,drainage,false,30);
   for(let y of [.55,1.5,2.20])rod([x0-.08,y,side*(Z-.04)],[x0-.14,y,side*(Z-.04)],.012,M.steel,drainage);
  }

  if(cabinFittings){
   cabinFittings.safetyStation(visualFittings,-11.72,.16,sign*1.03,'cabin.safety_station.forward');
   cabinFittings.safetyStation(visualFittings,-8.35,.16,sign*1.03,'cabin.safety_station.midship');
   cabinFittings.servicePanel(visualFittings,-10.48,H-.08,sign*.18,'cabin.ceiling_service_panel.forward');
   cabinFittings.servicePanel(visualFittings,-7.36,H-.08,sign*.18,'cabin.ceiling_service_panel.aft');
   cabinFittings.corridorHandrail(visualFittings,-11.86,-4.30,1.36,sign*.82,'cabin.continuous_corridor_handrail');
  }
  // Structural transverse beams and lamps aligned with these actual coordinates, compact humane headroom.
  for(let x=x0+.30;x<pilot0;x+=1.15)box(.09,.105,2*Z-.06,x,H-.0525,0,M.dark,roof);
  for(let z of [-.74,.74])rod([x0,H-.10,z],[pilot0,H-.10,z],.024,M.dark,roof);
  for(let [x,z] of [[-10.95,-.28],[-7.85,.28],[-4.75,-.28],[-1.65,.28],[1.05,-.28],[4.55,.28]])lamp(x,z,roof,true);
  const rails=named(id+'.outer_rail',l);rail(rails,face);
  // Independent passenger access: existing cabin side doorway x3.20..4.35,
  // real exterior promenade, then two physical hinged safety leaves. Not the x0 key window.
  const access=named(id+'.passenger_landing',l);passengerPlates.push(access);box(1.80,.105,.73,3.85,-.0525,4.295,M.deck,access,'passenger.actual_landing_plate');
  for(let xx of [3.02,4.68]){rod([xx,-.105,4.23],[xx,-.32,3.95],.055,M.dark,access);box(.15,.038,.16,xx,-.12,4.21,M.steel,access);}
  for(let side of [-1,1]){let x=3.85+side*.90,z=4.31;rod([x,0,z],[x,1.08,z],.055,M.dark,access);box(.14,.03,.15,x,.016,z,M.dark,access);const g=named(id+'.passenger_gate_leaf_'+side,l);g.position.set(x,0,z);const dx=-side;box(.88,.10,.075,dx*.44,.08,0,M.dark,g);for(let h of [.48,.96])rod([dx*.02,h,0],[dx*.88,h,0],.032,M.steel,g);for(let xx of [dx*.065,dx*.87])rod([xx,.10,0],[xx,.96,0],.028,M.dark,g);for(let hh of [.19,.78])cyl(.045,.12,0,hh,0,M.mattSteel,g,.045,12);passengerGates.push({g,face,side});}
  // Small real bearing plates reach the unchanged bridge world coordinate: local +4.75, root +7.00.
  box(2.88,.16,.47,0,-.08,4.53,M.deck,l);for(let x of [-1.42,1.42])rod([x,0,4.62],[x,.99,4.71],.031,M.dark,l);
  if(face==='A'){box(2.85,.16,.38,0,-.08,-4.45,M.deck,l);for(let side of [-1,1]){let g=named('return.rail_gate.leaf_'+side,l);g.position.set(side*.70,0,-4.46);box(1.43,.61,.08,0,.335,0,M.paint,g);for(let x of [-.64,.64])rod([x,.65,0],[x,1.0,0],.031,M.dark,g);rod([-.70,1.0,0],[.70,1.0,0],.031,M.steel,g);gateRail.push({s:side,g});}}
  walkGroups.push(walls,rooms,exchange,pil,rails,details,access);let o={layer:l,walls,roof,rooms,detail:details,walkY:base,candidate,roomDoors,path,exchange,walkGroups};layers.push(o);return o;
 }
 yield '制作上层甲板';
 const upper=yield* layer('upper','A',U,1);
 yield '制作下层甲板';
 const lower=yield* layer('lower','B',L,-1);
 // Compact upper aft open working space and foredeck. Only operational fixtures, structural supports.
 function bollard(x,z,par){let y=deckHeightAt(x,'A')-U;cyl(.16,.07,x,y+.035,z,M.dark,par);cyl(.105,.30,x,y+.185,z,M.steel,par);cyl(.17,.055,x,y+.35,z,M.dark,par);}
 yield;
 const aft=named('ship.upper.aft',upper.layer),canopy=named('ship.upper.aft_canopy',upper.roof);
 // Reference aft working canopy: thin welded steel framework with a small sheet
 // weather shelter, not a full dark rectangular roof. All uprights retain former feet.
 const roofY=H-.22;
 for(let x of [-17.8,-15.4,-13.05])for(let z of [.35,3.47]){let y=deckHeightAt(x,'A')-U;rod([x,y+.025,z],[x,roofY,z],.04,M.dark,canopy);rod([x,H-.62,z],[x+(x===-13.05?-.24:.24),roofY,z],.025,M.steel,canopy);}
 for(let z of [.35,1.91,3.47])rod([-17.8,roofY,z],[-13.05,roofY,z],.028,M.dark,canopy);
 for(let x of [-17.8,-16.65,-15.4,-14.225,-13.05])rod([x,roofY,.35],[x,roofY,3.47],.020,M.steel,canopy);
 box(1.65,.038,3.10,-13.88,roofY+.019,1.91,M.under,canopy);
 for(let z of [.35,3.47])rod([-17.8,roofY-.13,z],[-16.65,roofY,z],.018,M.steel,canopy);
 // Common stern split bench with a real machined floor slot. No extra repeated props in 12 individual cabins.
 const splitBench=named('stern.shared_split_bench',aft),splitSlides=[],splitZ=(splitZ0+splitZ1)*.5,splitPanel=named('stern.glass_divider_lift',aft);
 for(let sg of [-1,1]){
   const cx=splitX+sg*.57;
   for(let xx of [cx-.40,cx+.40])for(let zz of [splitZ-.18,splitZ+.18]){rod([xx,.025,zz],[xx,.405,zz],.036,M.dark,splitBench);box(.115,.025,.105,xx,.013,zz,M.mattSteel,splitBench);}
   // Fixed twin guideways with captive slider cars, bearings remain seated beneath both slabs.
   for(let zz of [splitZ-.16,splitZ+.16])box(1.45,.055,.083,splitX+sg*.73,.405,zz,M.dark,splitBench);
   let slide=named('stern.split_seat_'+sg,aft);slide.position.set(cx,0,splitZ);for(let zz of [-.16,.16])for(let xx of [-.31,.31])box(.11,.050,.072,xx,.437,zz,M.mattSteel,slide);
   fittedSlab(1.10,.063,.46,0,.486,0,M.hardwood,slide,.038);fittedSlab(1.04,.052,.40,0,.545,0,M.seatVinyl,slide,.045);
   splitSlides.push({sg,cx,slide});
 }
 // Mechanical metal channel reaches below the deck. Separate steel slot lips bear on the original deck.
 for(let s of [-1,1]){box(.035,.055,splitZ1-splitZ0+.05,splitX+s*.052,.0275,splitZ,M.steel,splitBench);box(.026,1.60,splitZ1-splitZ0,splitX+s*.052,-.80,splitZ,M.dark,splitBench);}
 for(let zz of [splitZ0-.02,splitZ1+.02])box(.104,1.60,.038,splitX,-.80,zz,M.steel,splitBench);
 // Actual pane and rail shoes stay inside channel when stowed, rise only after seats separate.
 let divGlass=box(.019,1.53,1.09,splitX,-.79,splitZ,M.glass,splitPanel,'stern.actual_raised_glass');divGlass.castShadow=false;
 for(let zz of [splitZ0+.032,splitZ1-.032])box(.050,1.53,.039,splitX,-.79,zz,M.steel,splitPanel);
 for(let yy of [-1.555,-.025])box(.050,.050,1.10,splitX,yy,splitZ,M.steel,splitPanel);
 let separationProgress=0;
 function setAftSeparation(p){p=T.MathUtils.clamp(+p||0,0,1);const seat=T.MathUtils.clamp(p/.42,0,1),glass=T.MathUtils.clamp((p-.42)/.58,0,1);for(let {sg,cx,slide} of splitSlides)slide.position.x=cx+sg*.235*seat;splitPanel.position.y=1.56*glass;if(separationProgress!==p)anchor.geometryRevision++;separationProgress=p;anchor.aftSeparationProgress=p;return p;}
 for(let x of [-17.7,-13.2])for(let side of [-1,1]){let zz=side*(deckWidthAt(x,'A')-.47);bollard(x,zz,aft);}
 for(let side of [-1,1]){let bx=-17.0,bz=side*2.88,y=deckHeightAt(bx,'A')-U,pts=[];for(let i=0;i<=145;i++){let t=i/145,r=.12+.245*t,a=t*8*Math.PI,x=bx+r*Math.cos(a),z=bz+r*.8*Math.sin(a);pts.push([x,deckHeightAt(x,'A')-U+.021,z]);}tube(pts,.021,M.rope,aft,false,145);}
 const keyHost=named('ship.upper.aft_key_station',root);keyHost.position.set(-7.35,U,3.13);
 let sternOpen=false;const apron=named('stern.actual_apron',aft);apron.position.set(-18.31,deckHeightAt(-18.31,'A')-U,0);box(.12,.66,2.36,0,.33,0,M.paint,apron);apron.rotation.z=0;
 const sternLeaves=[];for(let side of [-1,1]){let p=named('stern.access_leaf_'+side,aft);p.position.set(-18.15,deckHeightAt(-18.15,'A')-U,side*1.26);box(.075,1.10,1.18,0,.56,-side*.59,M.paint,p);p.rotation.y=0;sternLeaves.push({s:side,g:p});}
 for(let side of [-1,1]){let x=-18.16,y=deckHeightAt(x,'A')-U,z=side*(deckWidthAt(x,'A')-.12);for(let yy of [.50,.99])rod([x,y+yy,side*1.26],[x,y+yy,z],.029,M.steel,aft);rod([x,y,z],[x,y+1.03,z],.035,M.dark,aft);rod([x,y,side*1.26],[x,y+1.035,side*1.26],.047,M.dark,aft);box(.24,.035,.24,x,y+1.047,side*1.26,M.steel,aft);let b=named('ship.gate_bird_'+side,aft);b.position.set(x,y+1.065,side*1.26);}
 yield;
 const fore=named('ship.upper.foredeck',upper.layer);
 // Winch remains operational but is moved forward of the complete 6-lane platform.
 for(let side of [-1,1])bollard(16.3,side*(deckWidthAt(16.3,'A')-.55),fore);
 const wx=16.05,wy=deckHeightAt(wx,'A')-U;box(1.20,.12,.95,wx,wy+.08,0,M.dark,fore);let winch=cyl(.26,.94,wx,wy+.34,0,M.steel,fore);winch.rotation.x=Math.PI/2;for(let z of [-.51,.51]){let q=cyl(.34,.055,wx,wy+.34,z,M.dark,fore);q.rotation.x=Math.PI/2;}for(let i=0;i<9;i++)ring(.273,.022,wx,wy+.34,-.39+i*.097,M.rope,fore,'z');
 // A22.09 public six-slot bank and actual longitudinal fore gate. No private answer displayed.
 yield;
 const gateX=11.42,lineX=gateX+3,gateY=deckHeightAt(gateX,'A')-U,terminal=named('terminal.actual_assembly',upper.layer),gateFixed=named('terminal.fixed_structure',terminal),gateLeaves=[];
 for(let side of [-1,1]){
   const hingeZ=side*2.775;
   box(.16,1.24,.15,gateX,gateY+.62,hingeZ,M.steel,gateFixed);
   let edge=deckWidthAt(gateX,'A')-.045,inner=2.85,wide=edge-inner;
   if(wide<=0)throw Error('terminal gate beyond physical beam');
   box(.14,1.14,wide,gateX,gateY+.57,side*(inner+wide*.5),M.innerDark,gateFixed);
   rod([gateX,gateY+1.15,side*inner],[gateX,gateY+1.15,side*edge],.036,M.steel,gateFixed);
   const leaf=named('terminal.swing_leaf_'+side,terminal);leaf.position.set(gateX,gateY,hingeZ);
   // Actual hinged rail curtain. Closed spans both sides; open folds forward along deck edge.
   box(.085,.68,2.72,0,.38,-side*1.40,M.inner,leaf);
   for(let zz of [-side*.075,-side*2.745])rod([0,.07,zz],[0,1.16,zz],.045,M.steel,leaf);
   for(let h of [.73,1.12])rod([0,h,-side*.07],[0,h,-side*2.755],.04,M.steel,leaf);
   gateLeaves.push({leaf,side});for(let h of [.21,.88])cyl(.065,.16,gateX,gateY+h,hingeZ,M.dark,gateFixed,.065,12);
 }
 // Independent actual departure gate: six accepted keys release the inner gate,
 // but no body can reach the boundary before the later authoritative departure.
 const departX=12.85,departY=deckHeightAt(departX,'A')-U,departFixed=named('terminal.departure.fixed',terminal),departLeaves=[];
 for(let side of [-1,1]){
   const z=side*2.575;box(.15,1.24,.15,departX,departY+.62,z,M.steel,departFixed);
   const edge=deckWidthAt(departX,'A')-.045,inner=2.65,wide=edge-inner;if(wide<=0)throw Error('departure gate too broad');
   box(.14,1.14,wide,departX,departY+.57,side*(inner+wide*.5),M.innerDark,departFixed);
   rod([departX,departY+1.15,side*inner],[departX,departY+1.15,side*edge],.036,M.steel,departFixed);
   const leaf=named('terminal.departure_leaf_'+side,terminal);leaf.position.set(departX,departY,z);
   box(.085,.68,2.515,0,.38,-side*1.2925,M.inner,leaf);
   for(let zz of [-side*.075,-side*2.545])rod([0,.07,zz],[0,1.16,zz],.045,M.steel,leaf);
   for(let h of [.73,1.12])rod([0,h,-side*.07],[0,h,-side*2.542],.04,M.steel,leaf);
   departLeaves.push({leaf,side});for(let h of [.21,.88])cyl(.065,.16,departX,departY+h,z,M.dark,departFixed,.065,12);
 }
 const bank=named('terminal.public_six_slots',terminal),bankCenterX=9.30,bankCenterZ=-3.644,bankX=0,bankZ=0,bankY=0;
 // Turn the public bank along the port-side deck, clear of both real gate leaf sweeps.
 // Its open pockets face the working aisle; no moving gate or boundary is displaced.
 bank.position.set(bankCenterX,deckHeightAt(bankCenterX,'A')-U,bankCenterZ);bank.rotation.y=Math.PI/2;
 box(.36,.76,1.40,bankX,bankY+.38,bankZ,M.innerDark,bank);box(.36,.09,1.40,bankX,bankY+.975,bankZ,M.steel,bank);
 // Two structural front lips instead of a solid plate that obscured every real indicator.
 box(.035,.030,1.40,bankX-.162,bankY+.768,bankZ,M.dark,bank);
 box(.035,.030,1.40,bankX-.162,bankY+.942,bankZ,M.dark,bank);
 // Six actual open-ended receiving pockets separated by steel web plates; deep lights never identify players/windows.
 for(let i=0;i<=6;i++){let zz=bankZ-.66+i*.22;box(.33,.17,.050,bankX+.013,bankY+.845,zz,M.steel,bank);}
 const slots=[];for(let i=0;i<6;i++){let zz=bankZ-.55+i*.22;box(.28,.025,.165,bankX+.025,bankY+.773,zz,M.mattSteel,bank);let m=mat(0x4b5252,.57,.04);let lens=box(.025,.06,.115,bankX-.178,bankY+.88,zz,m,bank);lens.name='terminal.public_lens_'+i;slots.push(m);}
 // Six inlaid white lines fitted to actual cambered hull deck, not floating platform.
 const stripeMat=mat(0xe6e9e2,.68,.01),stripeGroup=named('terminal.six_white_lines',terminal),laneAnchors=[];for(let i=0;i<6;i++){let z=(i-2.5)*.85,y=deckHeightAt(lineX,'A')-U;let verts=[];for(let x of [lineX-.035,lineX+.035])for(let zz of [z-.30,z+.30])verts.push(x,deckHeightAt(x,'A')-U+.003,zz);mesh(geo(verts,[0,0,0,1,1,0,1,1],[0,1,2,1,3,2]),stripeMat,null,stripeGroup,'terminal.white_line_'+i);laneAnchors.push([lineX,y+U,z+OFFSET]);}
 let terminalOpen=false,departureOpen=false,terminalIsText=true;function setTerminalState(s){const text=s?.variant==='text',sol=s?.solved||[],complete=text&&s?.complete===true&&s?.crossed?.length===6,open=!text||sol.length===6&&sol.every(Boolean);for(let {leaf,side} of gateLeaves)leaf.rotation.y=open?-side*Math.PI/2:0;const departure=!text||open&&s?.gateOpen===true;for(let {leaf,side} of departLeaves)leaf.rotation.y=departure?side*Math.PI/2:0;stripeGroup.visible=text;bank.visible=text;for(let i=0;i<6;i++){let on=text&&i<sol.filter(Boolean).length;slots[i].color.setHex(on?0x4fb97f:0x4b5252);slots[i].emissive.setHex(on?0x1b6e42:0x000000);slots[i].emissiveIntensity=on?.5:0;}stripeMat.color.setHex(complete?0x24c876:0xe6e9e2);stripeMat.emissive.setHex(complete?0x1b8c42:0x000000);stripeMat.emissiveIntensity=complete?.65:0;if(terminalOpen!==open||terminalIsText!==text||departureOpen!==departure)anchor.geometryRevision++;terminalOpen=open;departureOpen=departure;terminalIsText=text;anchor.terminalGateOpen=open;anchor.terminalDepartureOpen=departure;return open;}
 // Actual seam-plated, tapered bulwarks rise out of the existing upper deck.
 // Their skin follows hull loft and remains entirely within old beam, fore / aft anchor untouched.
 function bulwark(start,end,profile,parent,name){const xs=[start,...st.filter((_,i)=>i%5===0).map(x=>x[0]).filter(x=>x>start&&x<end),end];
  for(let side of [-1,1])for(let i=0;i<xs.length-1;i++){let x=xs[i],x1=xs[i+1];if(x1-x<.015)continue;
   function section(xx){const d=deckWidthAt(xx,'A'),outer=Math.max(.026,d-.042),inner=Math.max(.010,outer-.015),y=deckHeightAt(xx,'A')-U,h=profile(xx);return [[xx,y,side*outer],[xx,y+h,side*outer],[xx,y,side*inner],[xx,y+h,side*inner]];}
   let q=section(x),r=section(x1);
   // Actual openings cut through the steel bulwark, never dark rectangles
   // pasted onto a solid wall. Fore/aft outer geometry and collision AABB
   // stay the same; 0.1m drainage slots cannot admit a person.
   const drainTargets=name==='stern'?[-17.10,-15.85,-14.35]:[13.55,16.80],leadTargets=name==='stern'?[-17.70,-13.42]:[15.95];
   const hit=a=>a.find(t=>t>=x&&t<x1),lead=hit(leadTargets),drain=hit(drainTargets),target=lead??drain;
   if(target!==undefined&&x1-x>.22){
    const wide=Math.min(lead!==undefined?.26:.30,(x1-x)*.52),f0=T.MathUtils.clamp((target-wide*.5-x)/(x1-x),.13,.64),f1=T.MathUtils.clamp(f0+wide/(x1-x),f0+.16,.87);
    const H=Math.min(profile(x),profile(x1)),low=lead!==undefined?Math.min(.20,H*.39):.025,high=lead!==undefined?Math.min(.365,H*.77):.125;
    const h0=low/H,h1=Math.max(h0+.12,high/H),X=[0,f0,f1,1],Y=[0,h0,h1,1],v=[],uv=[],ix=[];
    const P=(t,h,inset)=>{const k=inset?2:0;let a=q[k].map((z,i)=>T.MathUtils.lerp(z,r[k][i],t)),b=q[k+1].map((z,i)=>T.MathUtils.lerp(z,r[k+1][i],t));return a.map((z,i)=>T.MathUtils.lerp(z,b[i],h));};
    const quad=(a,b,c,d,reverse=false)=>{let k=v.length/3;for(let p of [a,b,c,d]){v.push(...p);uv.push(p[0]-XL,p[1]);}ix.push(...(reverse?[k,k+2,k+1,k+2,k+3,k+1]:[k,k+1,k+2,k+2,k+1,k+3]));};
    for(let k=0;k<2;k++)for(let u=0;u<3;u++)for(let h=0;h<3;h++)if(!(u===1&&h===1)){
     quad(P(X[u],Y[h],k),P(X[u+1],Y[h],k),P(X[u],Y[h+1],k),P(X[u+1],Y[h+1],k),!!(k^(side<0)));
    }
    // Complete top/bottom/end caps and all four true through-thickness reveals.
    for(let h of [0,1])quad(P(0,h,0),P(1,h,0),P(0,h,1),P(1,h,1),!!(h^(side<0)));
    for(let u of [0,1])quad(P(u,0,0),P(u,1,0),P(u,0,1),P(u,1,1),!!(u^(side<0)));
    for(let h of [h0,h1])quad(P(f0,h,0),P(f1,h,0),P(f0,h,1),P(f1,h,1),!!((h===h1)^(side<0)));
    for(let u of [f0,f1])quad(P(u,h0,0),P(u,h1,0),P(u,h0,1),P(u,h1,1),!!((u===f1)^(side<0)));
    // Exact historic segment vertices retained in bounds; still real mesh,
    // no independent enlarged nav obstacle or fake closed interior plate.
    for(let p of q.concat(r)){v.push(...p);uv.push(p[0]-XL,p[1]);}
    const m=mesh(geo(v,uv,ix),M.paint,null,parent,name+(lead!==undefined?'.through_fairlead.':'.through_scupper.')+side+'.'+i);
    m.userData.aperture={kind:lead!==undefined?'fairlead':'scupper',outer:P((f0+f1)/2,(h0+h1)/2,0),inner:P((f0+f1)/2,(h0+h1)/2,1),edge:P(f0,h0,0),end:P(f1,h1,0)};
   }else{
    let pts=q.concat(r),v=pts.flat(),uv=pts.flatMap(p=>[p[0]-XL,p[1]]),ix=[0,4,1,1,4,5,2,3,6,3,7,6,1,5,3,3,5,7,0,2,4,2,6,4,0,1,2,1,3,2,4,6,5,5,6,7];if(side<0)for(let k=0;k<ix.length;k+=3)[ix[k+1],ix[k+2]]=[ix[k+2],ix[k+1]];mesh(geo(v,uv,ix),M.paint,null,parent);
   }
   const top=[q[1][0],q[1][1],(q[1][2]+q[3][2])*.5],top1=[r[1][0],r[1][1],(r[1][2]+r[3][2])*.5];rod(top,top1,.032,M.dark,parent);
  }
 }
 yield;
 bulwark(10.52,18.71,x=>.37+.74*Math.pow(T.MathUtils.clamp((x-10.52)/(18.71-10.52),0,1),.72),fore,'bow');
 const aftBulwark=named('ship.upper.stern_steel_bulwark',aft);bulwark(-18.30,-13.03,x=>.56-.14*((x+18.30)/5.27),aftBulwark,'stern');
 const mast=named('ship.upper.roofgear',upper.roof);rod([8.3,H+.75,0],[7.8,H+2.05,0],.04,M.steel,mast);rod([8.0,H+1.55,-.65],[8.0,H+1.55,.65],.026,M.steel,mast);sphere(.073,7.8,H+2.11,0,M.lamp,mast);
 for(let x of [-10.8,-5.3,3.7]){cyl(.14,.28,x,H+.27,-.8,M.dark,mast);cyl(.20,.07,x,H+.42,-.8,M.steel,mast);}
 upper.walkGroups.push(aft,fore,canopy,gateFixed,departFixed);
 // Director-only physical phone preview. Does not change rule, route, player identity or score.
 const phonePoses=new WeakMap();
 function phonePose(face,index,progress=0,dial=0){
   const o=candidatePhones[face]?.[index];if(!o)return false;let hand=o.getObjectByName('phone.handset'),grip=o.getObjectByName('phone.handset_grip'),cord=o.getObjectByName('phone.hanging_coiled_cable'),wheel=o.getObjectByName('phone.rotary_finger_wheel');if(!hand||!grip||!cord||!wheel)return false;
   let base=phonePoses.get(o);if(!base){base={cord:cord.geometry,grip:grip.position.clone(),owned:null};phonePoses.set(o,base);}
   let t=T.MathUtils.clamp(progress,0,1);hand.position.set(0,.04*t,.25*t);hand.rotation.z=-.16*t;grip.position.copy(base.grip).applyEuler(hand.rotation).add(hand.position);wheel.rotation.z=T.MathUtils.clamp(dial,-1,0)*Math.PI*1.45;
   if(base.owned){base.owned.dispose();base.owned=null;}
   if(t===0)cord.geometry=base.cord;else{let from=new T.Vector3(.087,-.139,.045),to=new T.Vector3(-.074,-.145,.122).applyEuler(hand.rotation).add(hand.position),pts=[];for(let i=0;i<=64;i++){let u=i/64,a=u*Math.PI*14,b=from.clone().lerp(to,u),r=.013*Math.sin(Math.PI*u);b.x+=Math.cos(a)*r;b.y-=.13*Math.sin(Math.PI*u);b.z+=Math.sin(a)*r;pts.push(b);}cord.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts),68,.0038,5,false);base.owned=cord.geometry;}
   o.updateWorldMatrix(true,true);return {ok:true,grip:grip.getWorldPosition(new T.Vector3()).toArray(),dial:wheel.rotation.z,progress:t};
 }
 function setLightlock(face,index,p){let d=lightDoors.find(q=>q.face===face&&q.index===index);if(!d)return false;p=T.MathUtils.clamp(+p||0,0,1);d.leaf.position.x=d.cx+d.side*d.travel*(1-p);if(d.progress!==p)anchor.geometryRevision++;d.progress=p;return p;}
 const RZ=z=>z+OFFSET;
 const anchor={aftSeparationProgress:0,aftSplitBench:[splitX,U,splitZ+OFFSET],origin:[0,0,OFFSET],waterline:[0,0,OFFSET],bow:[XR,U,RZ(0)],stern:[XL,U,RZ(0)],upperDeck:[0,U,RZ(0)],lowerDeck:[0,L,RZ(0)],upperWalk:[0,U,RZ(0)],lowerWalk:[0,L,RZ(0)],
 upperHandoff:[0,U+1.35,RZ(4.50)],lowerHandoff:[0,L-1.35,RZ(4.50)],upperWindow:[0,U+1.35,RZ(4.50)],lowerWindow:[0,L-1.35,RZ(4.50)],handoffUpper:[0,U+1.35,RZ(4.50)],handoffLower:[0,L-1.35,RZ(4.50)],
 upperObserveWindow:[-2.61,U+1.60,RZ(4.50)],lowerObserveWindow:[-2.61,L-1.60,RZ(4.50)],upperSender:[0,U,RZ(3.65)],lowerSender:[0,L,RZ(3.65)],upperHandoffEntry:[-3.09,U,RZ(C)],lowerHandoffEntry:[-3.09,L,RZ(C)],
 upperBridge:[0,U,RZ(4.75)],lowerBridge:[0,L,RZ(4.75)],bridgeUpper:[0,U,RZ(4.75)],bridgeLower:[0,L,RZ(4.75)],shoreUpper:[0,U,RZ(4.75)],shoreLower:[0,L,RZ(4.75)],
 upperCorridor:[-11.92,U,RZ(0)],lowerCorridor:[-11.92,L,RZ(0)],candidateUpper:upper.candidate,candidateLower:lower.candidate,candidateDoorsUpper:upper.roomDoors,candidateDoorsLower:lower.roomDoors,candidatePathUpper:upper.path,candidatePathLower:lower.path,
 keyStation:[-17.25,U+.865,RZ(2.15)],keyStationFeet:[[-17.96,deckHeightAt(-17.96),RZ(1.81)],[-17.96,deckHeightAt(-17.96),RZ(2.49)],[-16.54,deckHeightAt(-16.54),RZ(1.81)],[-16.54,deckHeightAt(-16.54),RZ(2.49)]],
 sternEntrance:[-18.31,deckHeightAt(-18.31),RZ(0)],pilotUpper:[7.75,U,RZ(0)],pilotLower:[9,L,RZ(0)],returnGate:[0,U,RZ(-4.5)],returnGateDeck:[0,U,RZ(-4.46)],returnGateCabin:[0,U,RZ(-Z)],returnMerge:[0,U,RZ(0)],
 terminalGate:[gateX,gateY+U,RZ(0)],terminalLine:[lineX,deckHeightAt(lineX,'A'),RZ(0)],terminalLaneAnchors:laneAnchors,terminalClearWidth:5.4,terminalGateOpen:false,terminalDepartureGate:[departX,departY+U,RZ(0)],terminalDepartureOpen:false,terminalDepartureClearWidth:5.0,returnPath:[[0,U,RZ(0)],[0,U,RZ(-C)],[0,U,RZ(-Z)],[0,U,RZ(-4.5)]],returnGateOpen:false,sternGateOpen:false,passengerGateOpen:false,passengerUpper:[3.85,U,6.70],passengerLower:[3.85,L,6.70],passengerAccessPathUpper:[[3.75,U,2.25],[3.75,U,5.40],[3.85,U,6.15],[3.85,U,6.70]],passengerAccessPathLower:[[3.75,L,2.25],[3.75,L,5.40],[3.85,L,6.15],[3.85,L,6.70]],geometryRevision:0,
 roomCount:12,shipLength:37.5,shipBeam:8.8,corridorClearWidth:2*C-.13,roomClearSize:[2*rh-.13,Z-C-.13,H-.13],physicalCenterLocal:[0,0,OFFSET],referenceOpenSternLength:6.70,
 previewCameras:{corridor:{eye:[-12.45,U+1.59,RZ(0)],target:[0,U+1.59,RZ(0)],horizontalFov:98},cabin:{eye:[-11.78,2.76,4.69],target:[-10.08,2.17,3.68]},keys:{eye:[-17.05,2.92,2.20],target:[-16.80,1.94,4.50]}}};
 function setCabinetDoor(face,index,p){let d=storageDoors.find(q=>q.face===face&&q.index===index);if(!d)return false;p=T.MathUtils.clamp(+p||0,0,1);d.leaf.rotation.y=d.side*p*1.43;if(d.progress!==p)anchor.geometryRevision++;d.progress=p;return p;}
 const animation={setCabinetDoor,storageDoors,setAftSeparation,setLightlock,phonePose,candidatePhones,lightDoors,splitSlides,splitPanel,setTerminalState,setPassengerGateProgress(value){const p=Math.max(0,Math.min(1,Number(value)||0));for(let {g,side} of passengerGates)g.rotation.y=side*Math.PI/2*p;if(anchor.passengerGateProgress!==p)anchor.geometryRevision++;anchor.passengerGateProgress=p;anchor.passengerGateOpen=p>=.99999;return anchor.passengerGateOpen;},setPassengerGate(open){return this.setPassengerGateProgress(open?1:0);},setReturnGate(open){for(let {s,g} of gateCabin)g.position.x=s*(open?2.1:.66);for(let {s,g} of gateRail)g.position.x=s*(open?2.15:.7);if(anchor.returnGateOpen!==!!open)anchor.geometryRevision++;anchor.returnGateOpen=!!open;return !!open;},setSternGate(open){if(sternOpen!==!!open)anchor.geometryRevision++;sternOpen=!!open;anchor.sternGateOpen=sternOpen;apron.rotation.z=sternOpen?Math.PI/2:0;for(let {s,g} of sternLeaves)g.rotation.y=sternOpen?s*Math.PI*.44:0;return sternOpen;},setCutaway(mode){upper.roof.visible=mode!=='upper'&&mode!=='both';lower.roof.visible=mode!=='lower'&&mode!=='both';},upper,lower};
 // Collision bounds derived from real meshes in the original fixed docking datum (not the physical hull centre).
 function boundsFor(o,face,out,dynamic=false,force=false){const bb=new T.Box3(),inv=root.matrixWorld.clone().invert(),sign=face==='A'?1:-1,base=face==='A'?U:L;
  o.traverse(q=>{if(!q.isMesh||!q.geometry?.attributes?.position)return;if(!q.geometry.boundingBox)q.geometry.computeBoundingBox();let m=new T.Matrix4().multiplyMatrices(inv,q.matrixWorld);bb.union(q.geometry.boundingBox.clone().applyMatrix4(m));});if(bb.isEmpty())return;let low=Math.min(sign*(bb.min.y-base),sign*(bb.max.y-base)),high=Math.max(sign*(bb.min.y-base),sign*(bb.max.y-base));if(!force&&(high<.11||low>2.35||bb.max.x-bb.min.x<.018||bb.max.z-bb.min.z<.018))return;out.push({face,dynamic,id:(o.parent?.name||'ship')+'::'+o.id,xMin:bb.min.x,xMax:bb.max.x,zMin:bb.min.z,zMax:bb.max.z,yMin:bb.min.y,yMax:bb.max.y,active:high>=.11&&low<=2.35});}
 function phoneBounds(o,face,out){let m=new T.Matrix4().multiplyMatrices(root.matrixWorld.clone().invert(),o.matrixWorld),base=face==='A'?U:L,sign=face==='A'?1:-1;
 for(let i=0;i<o.userData.telephoneCollision.length;i++){let p=o.userData.telephoneCollision[i],b=new T.Box3(new T.Vector3(...p.min),new T.Vector3(...p.max)).applyMatrix4(m),lo=Math.min(sign*(b.min.y-base),sign*(b.max.y-base)),hi=Math.max(sign*(b.min.y-base),sign*(b.max.y-base));if(hi<.11||lo>2.35||b.max.x-b.min.x<.018||b.max.z-b.min.z<.018)continue;out.push({face,id:'phone:'+o.id+':'+i,dynamic:false,active:true,xMin:b.min.x,xMax:b.max.x,yMin:b.min.y,yMax:b.max.y,zMin:b.min.z,zMax:b.max.z});}
 }
 yield;
 root.updateMatrixWorld(true);const stat=[];
 // Preserve obstacle order. Moving leaves are measured separately at
 // their live pose; pre-index the exact same exclusions for static bounds.
 const movingParts=new Set([apron,splitPanel,...sternLeaves.map(q=>q.g),
  ...storageDoors.map(q=>q.leaf),...lightDoors.map(q=>q.leaf),...splitSlides.map(q=>q.slide)]);
 for(const lay of layers){
  const face=lay===upper?'A':'B';
  for(const g of lay.walkGroups){
   yield;
   g.traverse(o=>{
    if(o.userData.telephoneCollision){phoneBounds(o,face,stat);return;}
    if(!o.isMesh||o.userData?.navExclude||o.material===M.lamp||o.material===M.paper||o.material===M.brass)return;
    for(let p=o.parent;p;p=p.parent)if(movingParts.has(p)||p.userData.telephoneCollision)return;
    boundsFor(o,face,stat);
   });
  }
 }
 movingParts.clear();
 function getWalkObstacles(){root.updateMatrixWorld(true);const a=stat.slice();for(let {g} of gateCabin.concat(gateRail).concat(sternLeaves))boundsFor(g,'A',a,true,true);boundsFor(apron,'A',a,true,true);a[a.length-1].active=!sternOpen;for(let {g,face} of passengerGates)boundsFor(g,face,a,true,true);for(let {leaf} of gateLeaves.concat(departLeaves))boundsFor(leaf,'A',a,true,true);if(terminalIsText)boundsFor(bank,'A',a,true,true);for(let d of lightDoors)boundsFor(d.leaf,d.face,a,true,true);for(let d of storageDoors)boundsFor(d.leaf,d.face,a,true,true);for(let d of splitSlides)boundsFor(d.slide,'A',a,true,true);if(separationProgress>.42)boundsFor(splitPanel,'A',a,true,true);return a;}
 function getWalkSurfaces(){let out=[];for(let face of ['A','B']){const b=face==='A'?U:L;
  function strip(a,c){let mid=(a+c)*.5,ww=Math.min(deckWidthAt(a,face),deckWidthAt(c,face),deckWidthAt(mid,face))-.09,yy=deckHeightAt(mid,face),y0=deckHeightAt(a,face),y1=deckHeightAt(c,face);if(ww<.16)return;out.push({face,id:'deck_strip',xMin:a,xMax:c,zMin:RZ(-ww),zMax:RZ(ww),y:yy,yMin:Math.min(y0,y1)-.01,yMax:Math.max(y0,y1)+.01});}
  for(let a=-18.45;a< -14.0-1e-5;a+=.16)strip(a,Math.min(-14,a+.16));strip(-14,-4.15);strip(-4.15,3.05);strip(3.05,9.8);for(let a=9.8;a<18.3-1e-5;a+=.16)strip(a,Math.min(18.3,a+.16));
  for(let [xMin,xMax,zMin,zMax] of [[ex0,ex1,4.20,4.60],[-1.43,1.43,4.28,4.76]])out.push({face,id:'quay_platform',xMin,xMax,zMin:RZ(zMin),zMax:RZ(zMax),y:b,yMin:b-.03,yMax:b+.03});out.push({face,id:'actual_passenger_inboard_deck',active:true,xMin:2.95,xMax:4.75,zMin:5.80,zMax:6.53,y:b,yMin:b-.015,yMax:b+.015});out.push({face,id:'actual_passenger_landing',active:anchor.passengerGateOpen,xMin:2.95,xMax:4.75,zMin:6.18,zMax:6.91,y:b,yMin:b-.015,yMax:b+.015});if(face==='A')out.push({face,id:'return_extension',xMin:-1.39,xMax:1.39,zMin:RZ(-4.64),zMax:RZ(-4.28),y:b,yMin:b-.03,yMax:b+.03});
 }{const y=deckHeightAt(-18.31,'A')+.06;out.push({face:'A',id:'actual_stern_boarding_apron',active:sternOpen,xMin:-18.97,xMax:-18.29,zMin:RZ(-1.17),zMax:RZ(1.17),y,yMin:y-.015,yMax:y+.015});}return out;}
 // Static batching is local to actual functional groups; doors/gate/interaction identities remain independent.
 // Keep static merges interruptible even when the material spans many
 // cabins. Synchronous loaders simply drain this same iterator.
 let pendingVertices=0;
 function* batch(g){for(let ch of g.children.slice())if(ch.isGroup)yield* batch(ch);let groups=new Map();for(let ch of g.children.slice()){if(!ch.isMesh||ch.name||ch.isInstancedMesh||Array.isArray(ch.material)||!ch.geometry?.attributes?.normal)continue;let k=ch.material.uuid+'|'+ch.castShadow+'|'+ch.receiveShadow;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(ch);}
  for(let a of groups.values()){if(a.length<3)continue;const count=a.reduce((sum,o)=>sum+o.geometry.attributes.position.count,0);
   const v=new Float32Array(count*3),n=new Float32Array(count*3),uv=new Float32Array(count*2),idx=[],vec=new T.Vector3();
   let off=0;
   for(const o of a){
    o.updateMatrix();const at=o.geometry.attributes,nm=new T.Matrix3().getNormalMatrix(o.matrix);
    for(let i=0;i<at.position.count;i++){
     vec.fromBufferAttribute(at.position,i).applyMatrix4(o.matrix).toArray(v,3*(off+i));
     vec.fromBufferAttribute(at.normal,i).applyMatrix3(nm).normalize().toArray(n,3*(off+i));
     if(at.uv){uv[2*(off+i)]=at.uv.getX(i);uv[2*(off+i)+1]=at.uv.getY(i)}
    }
    const I=o.geometry.index;
    for(let j=0;j<(I?I.count:at.position.count);j++)idx.push(off+(I?I.getX(j):j));
    off+=at.position.count;
    pendingVertices+=at.position.count;
    if(pendingVertices>=8192){pendingVertices=0;yield;}
   }
   const ge=new T.BufferGeometry();
   ge.setAttribute('position',new T.BufferAttribute(v,3));ge.setAttribute('normal',new T.BufferAttribute(n,3));
   ge.setAttribute('uv',new T.BufferAttribute(uv,2));ge.setIndex(idx);ge.computeBoundingSphere();let q=new T.Mesh(ge,a[0].material);q.castShadow=a[0].castShadow;q.receiveShadow=a[0].receiveShadow;q.name='static_batch';for(let o of a){g.remove(o);o.geometry.dispose();}g.add(q);
  }
 }yield '整理船体构件';yield* batch(root);roundProfiles.clear();const cabinReady=Promise.all(cabinPending).then(a=>({ok:cabinAssetsFailed===0,materials:a.filter(Boolean).length,textures:cabinTexCache.size,failed:cabinAssetsFailed,source:cabinMeta}));return {group:root,anchors:anchor,animation,upper,lower,getWalkSurfaces,getWalkObstacles,deckHeightAt,cabinReady,cabinMeta,passengerPlates,passengerGates};
};})();
