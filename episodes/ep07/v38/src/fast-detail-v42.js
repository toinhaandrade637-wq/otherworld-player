/* EP07 V42: local captured-metre materials in low-power view. Native
 * MeshStandard PBR is unchanged. Only explicitly registered source
 * surfaces get this Lambert/Phong approximation; no per-frame CPU work. */
(function(){'use strict';
// Some existing island mesh builders clone a material while retaining
// semantic userData. A tiny registered identity carries the original
// face-specific port mask to those clones; no texture gets cloned.
const records=new WeakMap(),byId=new Map();let serial=0;
function register(mat,kind,options={}){const id=++serial,r={kind,...options};records.set(mat,r);byId.set(id,r);mat.userData.ep07FastDetailV42=kind;mat.userData.ep07FastDetailV42Id=id;return mat;}
const preservedV45=new Set(['s2SurveyedCottageWeather','v17SettPaving','v17SettShoulder','chalkFinish','coastalFinish']);
function configure(v,src,T){
 if(window.EP07CharacterSurfaceV45?.configureFast(v,src,T))return true;
 // Preserve measured island-local material projections in the actual fast
 // page. Lambert has the same map_fragment and begin_vertex hooks; these
 // explicitly audited shaders' PBR-only roughness/normal hooks are absent,
 // so only albedo runs. Preserve the per-house inverse update for both faces.
 if(preservedV45.has(src.userData.ep07PBR)&&src.onBeforeCompile!==T.Material.prototype.onBeforeCompile){
  v.onBeforeCompile=src.onBeforeCompile;v.onBeforeRender=src.onBeforeRender;
  v.defines={...v.defines,EP45_FAST_ALBEDO:1};
  v.customProgramCacheKey=()=> 'v45-coast-albedo:'+src.customProgramCacheKey();
  return true;
 }

 const r=records.get(src)||byId.get(src.userData.ep07FastDetailV42Id),source=window.EP07V41CoastalMaterial;
 if(!r||r.kind!==src.userData.ep07FastDetailV42||!source)return false;
 const kind=r.kind,paint=kind==='receiverPaint',slab=kind==='s4Slab';
 if(kind==='s1Cliff')return configureCliff(v,src,T,source);
 const photo=paint?source.metalMap?.(T):source.map?.(T);
 if(!photo||(!paint&&!slab))return false;
 if(paint&&v.isMeshPhongMaterial){v.specular.setHex(0x586459);v.shininess=20;}
 v.onBeforeCompile=shader=>{
  shader.uniforms.ep42FastSurface={value:photo};
  if(slab)shader.uniforms.ep42FastPortMask=r.mask;
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
    varying vec3 e42P,e42N;varying float e42Inst;`).replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 e42Q=vec4(position,1.);vec3 e42Dir=normal;e42Inst=0.;
    #ifdef USE_INSTANCING
      e42Q=instanceMatrix*e42Q;e42Dir=mat3(instanceMatrix)*e42Dir;e42Inst=1.;
    #endif
    e42P=e42Q.xyz;e42N=normalize(e42Dir);`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
    varying vec3 e42P,e42N;varying float e42Inst;uniform sampler2D ep42FastSurface;
    ${slab?'uniform sampler2D ep42FastPortMask;':''}
    float e42Hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float e42Noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(e42Hash(i),e42Hash(i+vec2(1.,0.)),f.x),mix(e42Hash(i+vec2(0.,1.)),e42Hash(i+vec2(1.,1.)),f.x),f.y);}
    `).replace('#include <map_fragment>',slab?`
    vec3 e42A=abs(normalize(e42N));vec2 e42UV=e42A.y>max(e42A.x,e42A.z)?e42P.xz:e42A.z>e42A.x?e42P.xy:e42P.zy;
    vec2 e42MaskUV=clamp(vec2((e42P.x+72.)/144.,(e42P.z+2.)/94.),vec2(0.),vec2(1.));vec3 e42Mask=texture2D(ep42FastPortMask,e42MaskUV).rgb*e42Inst;
    vec4 e42Photo=texture2D(ep42FastSurface,e42UV*2.3+vec2(.23,.63));
    float e42L=dot(e42Photo.rgb,vec3(.2126,.7152,.0722));float e42Broad=e42Noise(e42UV*.10+vec2(14.,7.));
    float e42Wet=clamp(.16+.71*e42Mask.r+.15*e42Broad,0.,.90),e42Ox=e42Mask.g*(.37+.63*e42Broad)*(1.-smoothstep(.1,.75,abs(e42P.y)));
    float e42Salt=e42Mask.b*(1.-e42Wet*.66)*(.37+.63*e42Broad);
    float e42Grain=clamp(.63+.53*pow(max(.015,e42L)/.085,.70),.55,1.55);
    diffuseColor.rgb*=e42Grain*(.95-.34*e42Wet)*(.96+.08*e42Broad);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.285,.25),e42Salt*.35);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.069,.046),e42Ox*.51);
    `:`
    // One captured RGB+roughness sample with physical tile metres.
    float e42Y=e42P.y;float e42U=(atan(e42P.z,e42P.x)/6.2831853+.5)*6.;
    vec4 e42Paint=texture2D(ep42FastSurface,vec2(e42U,e42Y/2.5));
    float e42L=dot(e42Paint.rgb,vec3(.2126,.7152,.0722));
    float e42Streak=e42Noise(vec2(e42U*5.,e42Y*.38)+vec2(7.,13.)),e42Patch=e42Noise(vec2(e42U*2.8,e42Y*2.1)+14.);
    float e42Base=(1.-smoothstep(.35,1.05,e42Y))*(.30+.70*e42Streak);
    float e42Run=max(max(step(e42Y,1.4)*exp(-max(0.,1.4-e42Y)*2.3),step(e42Y,2.63)*exp(-max(0.,2.63-e42Y)*2.3)),step(e42Y,3.87)*exp(-max(0.,3.87-e42Y)*2.3));
    float e42Rust=e42Run*smoothstep(.47,.84,e42Streak);
    float e42Sheet=e42Y<1.4?.94:e42Y<2.63?1.07:e42Y<3.87?.98:1.10;
    float e42Grain=clamp(pow(max(.008,e42L)/.072,.68),.40,1.66);
    diffuseColor.rgb*=e42Sheet*(.94+.34*(e42Patch-.5)+.28*(e42Streak-.5)-.39*e42Base)*mix(1.,e42Grain,.79);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.095,.059),min(.39,e42Rust*.73));
    `);
  if(paint&&v.isMeshPhongMaterial)shader.fragmentShader=shader.fragmentShader.replace('#include <specularmap_fragment>',`#include <specularmap_fragment>
    // Captured roughness only modulates the low-power dielectric specular
    // response. Full physical roughness stays in the native PBR path.
    specularStrength*=clamp(1.22-.88*e42Paint.a-.34*e42Base+.08*e42Rust,.30,1.10);`);
 };
 v.customProgramCacheKey=()=> 'EP07-fast-detail-v42r2:'+kind+(paint?(v.isMeshPhongMaterial?':phong':':lambert'):'');
 return true;
}
// S1: preserve its native geometry and local projection in the lightweight
// Lambert view. Use the old captured triplanar source only while the two
// V46 local CC0 diffuse maps are not ready. No duplicate cliff sampling
// after loading; the native high-quality view adds real relief/roughness.
function configureCliff(v,src,T,source){
 if(!src.userData.ep07NaturalCoast)return false;
 const captured=source.map?.(T);if(!captured)return false;
 const old=v.onBeforeCompile,oldKey=v.customProgramCacheKey.bind(v);
 v.onBeforeCompile=function(sh,r){old.call(this,sh,r);
  const token='vec3 grain=texture2D(map,fcP.zy*ft).rgb*fw.x+texture2D(map,fcP.xz*ft).rgb*fw.y+texture2D(map,fcP.xy*ft).rgb*fw.z;';
  const photo46=window.EP07S1SurfaceV46;
  const mineral='float mineral=clamp(.69+grain.r*.63,.67,1.21);';
  if(!sh.fragmentShader.includes(token)||!sh.fragmentShader.includes(mineral))return;
  sh.uniforms.ep43S1CliffPhoto={value:captured};
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
  uniform sampler2D ep43S1CliffPhoto;`).replace(token,`
  float e43Domain=smoothstep(81.,89.,fcP.z)*smoothstep(3.5,9.,fcP.y);
  vec3 grain=vec3(.5);
  if(e43Domain<.999){
    vec3 originalGrain=texture2D(map,fcP.zy*ft).rgb*fw.x+texture2D(map,fcP.xz*ft).rgb*fw.y+texture2D(map,fcP.xy*ft).rgb*fw.z;
    grain=originalGrain;
  }
  float e43Mineral=1.;
  if(e43Domain>.001${photo46?' && s1Ready46<.5':''}){
    vec3 cap=texture2D(ep43S1CliffPhoto,fcP.zy*.5+vec2(.12,.27)).rgb*fw.x+texture2D(ep43S1CliffPhoto,fcP.xz*.5+vec2(.12,.19)).rgb*fw.y+texture2D(ep43S1CliffPhoto,fcP.xy*.5-vec2(.10,.23)).rgb*fw.z;
    float L=dot(cap,vec3(.2126,.7152,.0722));
    float exposure=1.-smoothstep(.42,.89,abs(normalize(fcN).y));
    e43Mineral=clamp(.40+.60*pow(max(.012,L)/.085,.74),.56,1.48);
    e43Mineral=mix(1.,e43Mineral,.44+.56*exposure);
  }
  `).replace(mineral,'float mineral=mix(clamp(.69+grain.r*.63,.67,1.21),e43Mineral,e43Domain);');
  photo46?.apply(sh,'fcP','fcN',false);
 };
 v.customProgramCacheKey=()=>oldKey()+'.s1-real-capture-v46';
 return true;
}
window.EP07FastDetailV42={register,configure};
})();
