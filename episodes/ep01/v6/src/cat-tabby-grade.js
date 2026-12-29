/* EP01 native cat: original spatial short-hair mackerel tabby material, refined natural stripe edges v2.
   Uses existing CC0 native skin, bind-pose coordinates, skin bone weights,
   and the existing eye UV positions as anatomical landmarks only. No
   downloaded photograph or source coat pixels. No vertex displacement,
   skeletal/animation/collider/raycast or contact-state modification.
   The existing long-hair native sculpt is intentionally not replaced. */
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const segment=(p,a,b)=>{let vx=b[0]-a[0],vy=b[1]-a[1],vz=b[2]-a[2],n=vx*vx+vy*vy+vz*vz,t=clamp(((p[0]-a[0])*vx+(p[1]-a[1])*vy+(p[2]-a[2])*vz)/n),x=a[0]+t*vx,y=a[1]+t*vy,z=a[2]+t*vz;return{d:(p[0]-x)**2+(p[1]-y)**2+(p[2]-z)**2,t,length:Math.sqrt(n)};};
 // Native bind-pose tail centers observed in the existing CC0 skin
 // (model coordinates, before the original holder's .50 scale).
 const tailLine=[[.0,.355,-.145],[-.003,.395,-.244],[.004,.483,-.326],[.014,.616,-.354],[.036,.565,-.462]];
 function tailS(x,y,z){let best=Infinity,s=0,offset=0;for(let i=1;i<tailLine.length;i++){const hit=segment([x,y,z],tailLine[i-1],tailLine[i]);if(hit.d<best){best=hit.d;s=offset+hit.t*hit.length;}offset+=hit.length;}return [s,offset];}
 function masks(T,mesh){
  const p=mesh.geometry.attributes.position,si=mesh.geometry.attributes.skinIndex,sw=mesh.geometry.attributes.skinWeight;
  if(!p||!si||!sw||!mesh.skeleton)return null;
  const bones=mesh.skeleton.bones.map(b=>b.name.toLowerCase()),out=new Float32Array(p.count*4),arc=new Float32Array(p.count);
  const kinds=bones.map(n=>/^tail/.test(n)?1:/^(rear|front)/.test(n)?2:/^ear/.test(n)?4:/^(head|jaw|neck)/.test(n)?3:0);
  let tailN=0,legN=0,faceN=0,earN=0;
  for(let i=0;i<p.count;i++){
   let a=[si.getX(i),si.getY(i),si.getZ(i),si.getW(i)],w=[sw.getX(i),sw.getY(i),sw.getZ(i),sw.getW(i)],v=[0,0,0,0];for(let k=0;k<4;k++){const kind=kinds[a[k]];if(kind)v[kind-1]+=w[k];}
   out.set(v,i*4);if(v[0]>.01){const q=tailS(p.getX(i),p.getY(i),p.getZ(i));arc[i]=q[0];}
   if(v[0]>.5)tailN++;if(v[1]>.5)legN++;if(v[2]>.5)faceN++;if(v[3]>.5)earN++;
  }
  mesh.geometry.setAttribute('ep01CatRegions',new T.BufferAttribute(out,4));
  mesh.geometry.setAttribute('ep01CatTailArc',new T.BufferAttribute(arc,1));
  return {vertices:p.count,tailVertices:tailN,legVertices:legN,faceVertices:faceN,earVertices:earN,bones:bones.length,uv:!!mesh.geometry.attributes.uv};
 }
 const VERT=`
attribute vec4 ep01CatRegions;
attribute float ep01CatTailArc;
varying vec3 vCatRest;
varying vec3 vCatRestN;
varying vec4 vCatRegions;
varying float vCatTailArc;
varying vec2 vCatLandmarkUV;
`;
 const FRAG=`
varying vec3 vCatRest;
varying vec3 vCatRestN;
varying vec4 vCatRegions;
varying float vCatTailArc;
varying vec2 vCatLandmarkUV;
float tabbyHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float tabbyNoise(vec3 p){vec3 i=floor(p), f=fract(p);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(tabbyHash(i),tabbyHash(i+vec3(1,0,0)),f.x),mix(tabbyHash(i+vec3(0,1,0)),tabbyHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(tabbyHash(i+vec3(0,0,1)),tabbyHash(i+vec3(1,0,1)),f.x),mix(tabbyHash(i+vec3(0,1,1)),tabbyHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// Narrow eumelanin core with a diffuse agouti transition. No binary
// ring mask: individual pigmented guard hairs cross the pigment boundary.
float tabbyStripe(float phase,float rag){return smoothstep(.47,.90,cos(phase)+rag);}
float tabbyEdgeFiber(vec3 p){
 vec3 f=p*vec3(245.,171.,91.);float d=max(length(dFdx(f)),length(dFdy(f)));
 return (tabbyNoise(f)-.5)*(1.-smoothstep(.82,2.4,d));
}
// Coat fibres run along different anatomical directions. Two coherent
// scales: ~0.35–0.8mm guard-hair spacing and ~1.2–2.5mm small bundles.
// The longitudinal correlation is longer than the transverse pitch.
// Derivative filtering removes subpixel glints/aliasing at room distance.
float tabbyFilteredNoise(vec3 f){
 float d=max(length(dFdx(f)),length(dFdy(f)));
 return (tabbyNoise(f)-.5)*(1.-smoothstep(.70,2.45,d));
}
float tabbyHair(vec3 p,vec4 reg,float arc){
 float isTail=smoothstep(.20,.70,reg.x);
 float isLeg=smoothstep(.20,.69,reg.y)*(1.-smoothstep(.22,.34,p.y));
 float isFace=max(smoothstep(.32,.62,reg.z),smoothstep(.49,.56,p.y)*smoothstep(.34,.41,p.z))*(1.-isTail);
 vec3 body=p*vec3(1250.,1110.,194.);
 vec3 leg=vec3(p.x*1340.,p.y*200.,p.z*1270.);
 // On forehead and cheeks the strands flow back from the muzzle,
 // rather than the same world axis as the body and limbs.
 vec3 face=vec3((p.x+.16*(p.z-.45))*1460.,(p.y+.32*(p.z-.45))*235.,p.z*1210.);
 vec3 tail=vec3(p.x*1160.,p.y*1090.,arc*198.);
 vec3 f=mix(body,leg,isLeg);f=mix(f,face,isFace);f=mix(f,tail,isTail);
 float lanes=tabbyFilteredNoise(f*.34);
 float individual=tabbyFilteredNoise(f);
 return lanes*.83+individual*.43;
}
float tabbyEllipse(vec2 p,vec2 c,vec2 rr,float rot){vec2 q=p-c;float s=sin(rot),co=cos(rot);q=mat2(co,-s,s,co)*q;return length(q/rr);}
float tabbyEye(vec2 uv){vec2 p=uv*1024.;
 float l=tabbyEllipse(p,vec2(138.0,862.0),vec2(5.7,4.7),-.20);
 float r=tabbyEllipse(p,vec2(409.7,681.8),vec2(5.2,4.9),.22);
 return 1.-smoothstep(.84,1.10,min(l,r));
}
vec3 tabbyEyeColor(vec2 uv){vec2 p=uv*1024.;
 vec2 ql=(p-vec2(138.,862.))/vec2(5.7,4.7),qr=(p-vec2(409.7,681.8))/vec2(5.2,4.9);vec2 q=dot(ql,ql)<dot(qr,qr)?ql:qr;
 float radius=length(q),theta=atan(q.y,q.x);float radial=.5+.5*sin(theta*37.+radius*11.+1.3*sin(theta*9.));
 vec3 iris=mix(vec3(.073,.091,.027),vec3(.171,.158,.065),radial*.38+.12);
 iris=mix(iris,vec3(.018,.020,.011),smoothstep(.65,.95,radius));
 float pupil=1.-smoothstep(.73,1.03,length(q/vec2(.37,.77)));
 return mix(iris,vec3(.006,.007,.004),pupil);
}
float tabbyNose(vec3 p){
 vec3 q=(p-vec3(.018,.505,.492))/vec3(.017,.011,.011);
 return (1.-smoothstep(.75,1.10,length(q)))*smoothstep(.475,.487,p.z);
}
vec3 tabbyCoat(vec3 p,vec3 n,vec4 reg,float arc,float hair,vec2 uv){
 // An agouti coat is an intermixture of differently pigmented hairs, not
 // a painted opaque pattern. Use warm charcoal-brown roots and taupe tips.
 float macro=tabbyNoise(p*vec3(22.,19.,17.)),mottle=tabbyNoise(p*vec3(92.,76.,41.));
 float edgeHair=tabbyEdgeFiber(p),guard=mottle*.53+macro*.27+.20*(edgeHair+.5);
 vec3 base=mix(vec3(.101,.072,.048),vec3(.218,.164,.112),guard*.82+.07);
 vec3 paleTip=vec3(.285,.231,.162);
 base=mix(base,paleTip,max(0.,hair+.11)*.23);
 base*=.95+.15*mottle+hair*.30;
 // Slowly varying stripe wavelength and fibre-frayed transition. The
 // actual bind coordinates ensure patterns do not slide under animation.
 float rag=(tabbyNoise(p*vec3(58.,44.,43.))-.5)*.23+edgeHair*.39+hair*.12;
 float wave=.018*sin(p.y*23.+p.z*17.)+.012*sin(abs(p.x)*32.+p.z*29.)+.016*(.39-p.y)
   +.009*(tabbyNoise(p*vec3(27.,38.,18.))-.5);
 float phase=(p.z+wave)*87.;
 float body=tabbyStripe(phase,rag);
 float breakFlank=smoothstep(.20,.55,tabbyNoise(p*vec3(32.,47.,19.)));
 body*=mix(.65,1.,breakFlank)*mix(.31,1.,smoothstep(.16,.29,p.y));
 // Narrow, slightly wandering dorsal dark line, in continuity with flank
 // marks; naturally darker than the agouti field without a black slab.
 float dorsal=(1.-smoothstep(.007,.022,abs(p.x+.007*sin(p.z*19.+.3))))*smoothstep(.395,.449,p.y)
  *smoothstep(-.205,-.105,p.z)*(1.-smoothstep(.28,.39,p.z));
 body=max(body,dorsal*.89);
 // Legs exhibit interrupted oblique bands: each side of the leg has its
 // own staggered phase. No thick perfectly horizontal zebra/stocking.
 float legOffset=.015*sin(p.z*38.+p.x*23.)+.007*sin(p.x*57.+p.y*13.)
  +.007*(tabbyNoise(p*vec3(27.,43.,34.))-.5);
 float leg=smoothstep(.55,.95,cos((p.y+legOffset)*114.)+rag*1.2);
 float legBreak=.64+.36*tabbyNoise(p*vec3(37.,22.,48.));
 leg=leg*legBreak*.88;
 leg=max(leg,.14*(1.-smoothstep(.014,.067,p.y)));
 float legMask=smoothstep(.22,.70,reg.y)*(1.-smoothstep(.22,.34,p.y));
 body=mix(body,leg,legMask);
 // Tail's curved existing rest arc keeps markings circumferential, with
 // occasional split rings and a naturally melanised dark terminal end.
 float tailPhase=arc*86.+.58*sin(p.x*40.+p.z*17.)+.22*sin(p.y*43.);
 float tail=tabbyStripe(tailPhase,rag)*(.73+.25*tabbyNoise(p*vec3(33.,26.,42.)));
 tail=max(tail,smoothstep(.417,.468,arc)*.93);float tailMask=smoothstep(.18,.74,reg.x);
 body=mix(body,tail,tailMask);
 // Chest/ruff: finer fur lanes and subdued broken necklace marks rather
 // than the earlier concentrated broad dark front patch.
 float chest=smoothstep(.26,.36,p.z)*smoothstep(.245,.35,p.y)*(1.-smoothstep(.47,.53,p.y))*(1.-legMask)*(1.-tailMask);
 float necklace=tabbyStripe((p.y+.10*abs(p.x-.01)+.010*sin(p.z*32.))*132.+.3*sin(p.x*31.),rag);
 body=mix(body,necklace*(.30+.23*breakFlank),chest*.92);
 // Fine forehead M follows the existing face in its mildly asymmetric
 // bind pose. Slim branches and irregular guard-hair edges replace the
 // earlier heavy symmetric face paint. Keep muzzle/eye surrounds agouti.
 float face=max(smoothstep(.40,.72,reg.z),smoothstep(.49,.56,p.y)*smoothstep(.34,.41,p.z))*(1.-tailMask);
 float a=abs(p.x-.012+.003*sin(p.y*37.)),mLine=.548+.043*max(0.,1.-abs(a-.028)/.028)+.0035*sin(p.x*92.+p.z*28.);
 float fray=.0022*edgeHair+.0013*hair;
 float forehead=(1.-smoothstep(.0017,.0055,abs(p.y-mLine+fray)))*smoothstep(.407,.441,p.z)*(1.-smoothstep(.050,.066,a));
 float crown=(1.-smoothstep(.0024,.0083,a+.002*sin(p.z*53.)))*smoothstep(.595,.630,p.y);
 float cheekMask=smoothstep(.038,.061,a)*smoothstep(.472,.494,p.y)*(1.-smoothstep(.526,.550,p.y))*(1.-smoothstep(.451,.482,p.z));
 float cheek=tabbyStripe((p.y+.18*a+.11*(p.z-.42))*164.,rag*1.13)*cheekMask;
 float faceLines=max(max(forehead*.73,crown*.71),cheek*.66);
 float fineNeck=tabbyStripe((p.y+.022*sin(p.z*23.))*134.,rag)*.23;
 faceLines=max(faceLines,fineNeck*(1.-smoothstep(.46,.51,p.y)));
 body=mix(body,faceLines,face);
 float ear=smoothstep(.22,.70,reg.w);
 body=mix(body,.26+.36*tabbyStripe(p.y*112.+p.z*39.,rag),ear);
 // Dark stripe pigment is interleaved with mid-brown and agouti hairs.
 // Keep black-brown cores legible but avoid uniform flat black bands.
 float pigment=clamp(body*(.90+.12*mottle)+hair*.07,.0,1.);
 vec3 stripe=mix(vec3(.027,.017,.010),vec3(.080,.053,.030),macro*.48+mottle*.34+max(0.,edgeHair)*.25);
 stripe=mix(stripe,base,max(0.,edgeHair+.05)*.24+max(0.,hair+.08)*.14);
 vec3 c=mix(base,stripe,pigment);
 // Naturally lighter under-jaw, small whisker pads and fine agouti chin;
 // no white mask, broad chest bib, socks or theatrical facial bands.
 float muzzle=face*(1.-smoothstep(.020,.047,abs(p.x-.012)))*smoothstep(.462,.484,p.z)*(1.-smoothstep(.489,.527,p.y));
 c=mix(c,vec3(.232,.187,.124)*(1.+hair*.12),muzzle*.44);
 float belly=(1.-smoothstep(.17,.26,p.y))*(1.-legMask)*(1.-tailMask);
 c=mix(c,vec3(.17,.125,.082),belly*.20);
 float innerEar=ear*smoothstep(.55,.80,n.z)*smoothstep(.59,.63,p.y)*(1.-smoothstep(.66,.684,p.y));
 c=mix(c,vec3(.17,.111,.091),innerEar*.40);
 float pad=(1.-smoothstep(.007,.018,p.y))*smoothstep(.30,.75,-n.y)*legMask;
 c=mix(c,vec3(.052,.032,.024),pad*.8);
 c=mix(c,vec3(.064,.034,.023),tabbyNose(p));
 c=mix(c,tabbyEyeColor(uv),tabbyEye(uv));
 return c;
}
`;
 function install(T,mat){
  mat.onBeforeCompile=(shader)=>{
   shader.vertexShader=VERT+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCatRest=position;vCatRestN=normal;vCatRegions=ep01CatRegions;vCatTailArc=ep01CatTailArc;vCatLandmarkUV=uv;');
   shader.fragmentShader=FRAG+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat ep01Hair=tabbyHair(vCatRest,vCatRegions,vCatTailArc);float ep01Eye=tabbyEye(vCatLandmarkUV);float ep01Nose=tabbyNose(vCatRest);\ndiffuseColor.rgb*=tabbyCoat(vCatRest,normalize(vCatRestN),vCatRegions,vCatTailArc,ep01Hair,vCatLandmarkUV);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+ep01Hair*.045,.82,.98);roughnessFactor=mix(roughnessFactor,.20,ep01Eye);roughnessFactor=mix(roughnessFactor,.50,ep01Nose);');
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   // Fine fibre relief is shading-only. It never displaces the true sole
   // or whisker/chip intersection triangles. Fade to zero in distant mip.
   float ep01HairHeight=ep01Hair*.00017*(1.-max(ep01Eye,ep01Nose));
   vec3 ep01SX=dFdx(-vViewPosition),ep01SY=dFdy(-vViewPosition);
   vec3 ep01R1=cross(ep01SY,normal),ep01R2=cross(normal,ep01SX);
   float ep01Det=dot(ep01SX,ep01R1)*faceDirection;
   vec3 ep01Grad=sign(ep01Det)*(dFdx(ep01HairHeight)*ep01R1+dFdy(ep01HairHeight)*ep01R2);
   if(abs(ep01Det)>1e-12)normal=normalize(abs(ep01Det)*normal-ep01Grad);
   `);
   // Real fur sheen is melanin/pigment dependent; do not paint a broad
   // grey wax highlight over the dark markings. Corneal highlights are
   // generated by the existing lights, never a bright fixed iris dot.
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
   #ifdef USE_SHEEN
    float ep01CoatLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
    material.sheenColor *= mix(.45,1.07,smoothstep(.030,.18,ep01CoatLuma))*(.93+ep01Hair*.24)*(1.-max(ep01Eye,ep01Nose));
   #endif
   #ifdef IOR
    material.specularColor=mix(material.specularColor,vec3(.032),ep01Eye*.92);
    material.specularF90=mix(material.specularF90,.82,ep01Eye);
    material.specularColor=mix(material.specularColor,vec3(.021),ep01Nose*.60);
   #endif
   `);
  };
  mat.customProgramCacheKey=()=>'EP01-native-rest-space-mackerel-tabby-v3-directional-fibre-iris';mat.needsUpdate=true;
 }
 function apply(T,world){
  const group=world?.hooks?.catRig?.group||world?.hooks?.cat;
  if(!group)return{ok:false,reason:'native cat group missing'};
  if(group.userData.ep01TabbyGrade)return group.userData.ep01TabbyGrade;
  const result={ok:false,mode:'refined anatomically directed fine agouti bundles, interrupted leg stripes, melanin-aware fur sheen and muted iris; original native articulated mesh',materials:0,skins:[],geometryPositionsChanged:false,boneStateChanged:false,raySidednessChanged:false,sourceCoatPixelsUsed:false,limitations:'existing native CC0 Maine Coon silhouette retains its sculpted long coat/tail; no gameplay contact mesh reshaping'};
  group.traverse(mesh=>{
   if(!mesh.isSkinnedMesh||!mesh.geometry?.attributes?.uv)return;
   const r=masks(T,mesh);if(!r)return;
   const old=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   const materials=old.map(original=>{
    const m=new T.MeshPhysicalMaterial({name:'EP01_dark_LiHua_mackerel_tabby',color:0xffffff,metalness:0,roughness:.89,specularIntensity:.23,ior:1.44,sheen:.25,sheenColor:0x6f5d47,sheenRoughness:.93,envMapIntensity:.26,vertexColors:false,side:original.side,shadowSide:original.shadowSide,transparent:original.transparent,opacity:original.opacity,alphaTest:original.alphaTest,depthWrite:original.depthWrite,depthTest:original.depthTest});
    install(T,m);result.materials++;return m;
   });
   mesh.material=Array.isArray(mesh.material)?materials:materials[0];
   result.skins.push({name:mesh.name,...r});
  });
  result.ok=result.skins.length>0;
  if(!result.ok)result.reason='No original native skinned mesh loaded; refuse false procedural fallback contact proof.';
  group.userData.ep01TabbyGrade=result;return result;
 }
 root.EP01CatTabbyGrade={apply};
})(window);
