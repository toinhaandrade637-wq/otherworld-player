/* Architecture-only optional physical look candidate. Addresses visible
 * white-flat luminous ceiling and dead-window/water reflection. Never
 * samples/recolors gameplay props, cat, actors or the micro optics light.
 * Geometry, UV attributes, game coordinates and direct light power stay.
 * Optional local real-scene HDR cube capture is not default; GPU timing
 * must be measured before it is considered for production.
 */
(function(root){
'use strict';
const c=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const t=c((x-a)/(b-a));return t*t*(3-2*t);};
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const srgb=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
const lum=x=>.2126*x.r+.7152*x.g+.0722*x.b;
function owned(m){const q=m.clone();q.onBeforeCompile=m.onBeforeCompile;q.customProgramCacheKey=m.customProgramCacheKey;return q;}
function chain(m,tag,fn){
 const old=m.onBeforeCompile,oldKey=m.customProgramCacheKey();
 m.onBeforeCompile=function(s,r){old?.call(this,s,r);fn(s);};
 m.customProgramCacheKey=()=>oldKey+'|'+tag;m.needsUpdate=true;
}
function warmNeutralPower(T,color){
 const base=color.clone(),q=base.clone();q.r*=1.08;q.g*=1.00;q.b*=.88;
 q.multiplyScalar(lum(base)/Math.max(.00001,lum(q)));return q;
}
function paneEdge(T,t,w,h){
 // Preserve the already measured real 38mm Grade5 rib field. Additional
 // transmission loss of the actual perimeter recess, ~0.18m decay; exact
 // integrated linear luminance corrected by one uniform material gain.
 const src=t?.image;if(!src?.data||!src.width||!src.height)return null;
 const W=src.width,H=src.height,old=src.data,data=new Uint8Array(old.length);let base=0,out=0;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4,u=(x+.5)/W,v=(y+.5)/H,edge=Math.min(u*w,(1-u)*w,v*h,(1-v)*h),f=.79+.21*smooth(.012,.185,edge);
  for(let k=0;k<3;k++){const l=lin(old[i+k]/255);data[i+k]=Math.round(255*c(srgb(l*f)));}
  data[i+3]=old[i+3];
  base+=.2126*lin(old[i]/255)+.7152*lin(old[i+1]/255)+.0722*lin(old[i+2]/255);
  out+=.2126*lin(data[i]/255)+.7152*lin(data[i+1]/255)+.0722*lin(data[i+2]/255);
 }
 const q=new T.DataTexture(data,W,H,T.RGBAFormat,T.UnsignedByteType);q.colorSpace=T.SRGBColorSpace;q.name='EP01 true ribbed diffuser with finite perimeter transmission';q.wrapS=t.wrapS;q.wrapT=t.wrapT;q.repeat.copy(t.repeat);q.offset.copy(t.offset);q.rotation=t.rotation;q.center.copy(t.center);q.flipY=t.flipY;q.magFilter=t.magFilter;q.minFilter=t.minFilter;q.generateMipmaps=t.generateMipmaps;q.anisotropy=t.anisotropy;q.needsUpdate=true;
 return{tex:q,gain:base/out,originalIntegratedLuminance:base,newIntegratedLuminance:out};
}
function diffuserAngular(m){
 // Slab transmission falls at grazing view due real surface reflection.
 // Preserve hemispheric emitted power: integral 2*cos(theta)*T over
 // hemisphere = 1 - .07/6 - .20/21 = .9788095. This is a normalized
 // angular diffuser BRDF, not a camera-space glow/painted shadow.
 chain(m,'EP01-finite-diffuser-angular-v1',s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 ep01PaneView;\nvarying vec3 ep01PaneNormal;');
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nep01PaneView=-mvPosition.xyz;ep01PaneNormal=normalMatrix*normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 ep01PaneView;\nvarying vec3 ep01PaneNormal;');
  s.fragmentShader=s.fragmentShader.replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;','vec3 outgoingLight = reflectedLight.indirectDiffuse;\nfloat ep01CosPane=abs(dot(normalize(ep01PaneView),normalize(ep01PaneNormal)));\nfloat ep01Grazing=1.0-clamp(ep01CosPane,0.0,1.0);\noutgoingLight *= (1.0-0.07*pow(ep01Grazing,2.0)-0.20*pow(ep01Grazing,5.0))/0.9788095238;');
 });
}
function glazingFresnel(m){
 // Two real glass interfaces: 4.26% normal incidence per dielectric
 // interface. Keep existing actual geometry/doubleSide/depthWrite and
 // render through alpha as approximation; no new expensive transmission
 // pass and no effect on native physical optics/rules.
 chain(m,'EP01-architectural-glazing-fresnel-v1',s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',
   'float ep01GlassCos=abs(dot(normalize(normal),normalize(vViewPosition)));\nfloat ep01GlassF=0.0426+0.9574*pow(1.0-clamp(ep01GlassCos,0.0,1.0),5.0);\ndiffuseColor.a=clamp(0.006+0.83*ep01GlassF,0.02,0.40);\n#include <opaque_fragment>');
 });
}
function waterNormal(T){
 const N=256,tile=.48,a=new Uint8Array(N*N*4);
 // Integral tile waves: crossed sub-mm capillary ripples; true gradient
 // in metres rather than using color as a fake height map.
 const waves=[[5,3,.00022,.7],[9,-4,.00014,2.1],[3,7,.00027,1.3],[12,5,.000105,2.6],[7,-8,.00008,4.2]];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=(x+.5)/N,v=(y+.5)/N;let dx=0,dy=0;
  for(const [kx,ky,h,p] of waves){const w=h*Math.PI*2*Math.cos(Math.PI*2*(kx*u+ky*v)+p)/tile;dx+=w*kx;dy+=w*ky;}
  const d=Math.hypot(dx,dy,1),k=(y*N+x)*4;a[k]=Math.round(127.5*(1-dx/d));a[k+1]=Math.round(127.5*(1+dy/d));a[k+2]=Math.round(127.5*(1+1/d));a[k+3]=255;
 }
 const t=new T.DataTexture(a,N,N,T.RGBAFormat,T.UnsignedByteType);t.name='EP01 courtyard capillary ripple normal';t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return{tex:t,tile};
}
function captureLocal(T,world,scene,renderer,point,hide,res){
 if(!renderer?.isWebGLRenderer||!T.CubeCamera||!T.PMREMGenerator)return{ok:false,reason:'actual WebGL renderer unavailable'};
 const oldTarget=renderer.getRenderTarget(),oldShadow=renderer.shadowMap.autoUpdate,oldBackground=scene.background,oldEnv=scene.environment,started=performance.now(),changes=[...new Set(hide.filter(Boolean))].map(o=>[o,o.visible]);
 let target,probe,pmrem,output;
 try{
  target=new T.WebGLCubeRenderTarget(res,{type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace,generateMipmaps:false});
  probe=new T.CubeCamera(.03,40,target);probe.position.set(...point);scene.add(probe);
  for(const [o] of changes)o.visible=false;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  probe.update(renderer,scene);
  pmrem=new T.PMREMGenerator(renderer);output=pmrem.fromCubemap(target.texture);
  return{ok:true,resolution:res,capturePoint:point,ms:performance.now()-started,output};
 }catch(e){output?.dispose();return{ok:false,reason:String(e?.message||e)};}
 finally{
  for(const [o,v] of changes)o.visible=v;
  renderer.setRenderTarget(oldTarget);renderer.shadowMap.autoUpdate=oldShadow;renderer.shadowMap.needsUpdate=true;
  scene.background=oldBackground;scene.environment=oldEnv;
  if(probe)scene.remove(probe);target?.dispose();pmrem?.dispose();
 }
}
function apply(T,world,scene,renderer,opt={}){
 if(!world?.root||!world.ceiling)return{ok:false,reason:'actual residential shell required'};
 const cfg={ceiling:true,glazing:true,water:true,sky:false,coupledCeilingTint:false,windowProbe:false,waterProbe:false,probeResolution:64,...opt};
 if(world.root.userData.ep01ArchLight8)return world.root.userData.ep01ArchLight8;
 const report={ok:true,version:'architecture-light-and-interface-8-candidate',ceiling:{panels:0,beams:0},glazing:[],water:null,sky:null,probes:[],geometryChanged:false,gameLightsChanged:false,ceilingPowerChanged:false};
 let pane=null;
 if(cfg.ceiling)world.ceiling.traverse(o=>{
  if(!o.isMesh||Array.isArray(o.material))return;const m=o.material,p=o.geometry.parameters;
  if(o.name==='glazedCeilingPanel'&&m?.isMeshBasicMaterial){
   // Requires measured Grade5 DataTexture, fails closed otherwise.
   pane=pane||paneEdge(T,m.map,p.width,p.height);if(!pane)return;
   const q=owned(m);q.map=pane.tex;q.color.multiplyScalar(pane.gain);if(cfg.coupledCeilingTint)q.color.copy(warmNeutralPower(T,q.color));
   diffuserAngular(q);q.name='EP01_normalized_finite_ribbed_diffuser';o.material=q;report.ceiling.panels++;
  }else if(o.geometry.type==='BoxGeometry'&&p&&Math.abs(p.height-.052)<.0001&&((Math.abs(p.width-.046)<.0001&&p.depth>8)||(Math.abs(p.depth-.046)<.0001&&p.width>12))&&Math.abs(o.position.y-2.72)<.001){
   // Actual 46mm residential frame beam, not all dark props. Warm dark
   // anodized bronze avoids dead black strips while preserving shade.
   const q=owned(m);q.color.setHex(0x44382a);q.roughness=.69;q.metalness=.30;q.envMapIntensity=.35;q.name='EP01_dark_warm_anodized_ceiling_frame';q.needsUpdate=true;o.material=q;report.ceiling.beams++;
  }
 });
 if(pane){report.ceiling.edgeIntegratedGain=pane.gain;report.ceiling.hemisphereNormalization=.9788095238;report.ceiling.previousRibPitchPreserved=true;report.ceiling.ribsMetres=.038;}
 if(cfg.coupledCeilingTint){const light=scene.getObjectByName('EP01Grade3_ceilingArea');if(light?.isRectAreaLight){
  const old=light.color.clone(),before=lum(old)*light.intensity;light.color.copy(warmNeutralPower(T,old));
  report.ceiling.sourceTint={before:old.toArray(),after:light.color.toArray(),luminanceTimesIntensityBefore:before,luminanceTimesIntensityAfter:lum(light.color)*light.intensity,unchangedIntensity:light.intensity};
 }}
 const glass=[];world.root.traverse(o=>{if(o.isMesh&&o.name==='residentialWindowGlass')glass.push(o);});
 if(cfg.glazing)for(const o of glass){
  const m=owned(o.material);m.metalness=0;m.roughness=.055;m.ior=1.52;m.opacity=.042;m.envMapIntensity=1.05;m.name='EP01_clear_architectural_dielectric_glass';glazingFresnel(m);o.material=m;
  report.glazing.push({name:o.name,ior:m.ior,normalInterfaceReflectance:.0426,sidePreserved:true,depthWrite:m.depthWrite,transmissionApprox:'two physically modeled transparent faces with Fresnel alpha; not ray-traced glass'});
 }
 const garden=world.root.getObjectByName('courtyardRebuilt');let water=null;
 garden?.traverse(o=>{if(o.isMesh&&o.geometry.type==='PlaneGeometry'&&Math.abs(o.geometry.parameters.width-2.13)<.001&&Math.abs(o.geometry.parameters.height-5.65)<.001&&Math.abs(o.position.y+.012)<.002)water=o;});
 if(cfg.water&&water){
  const m=owned(water.material),r=waterNormal(T);r.tex.repeat.set(2.13/r.tile,5.65/r.tile);
  m.normalMap=r.tex;m.normalScale.set(.72,.72);m.metalness=0;m.ior=1.333;m.roughness=.13;m.envMapIntensity=1.10;m.name='EP01_courtyard_dielectric_pond';m.needsUpdate=true;water.material=m;
  report.water={ior:m.ior,dielectricF0:((1.333-1)/(1.333+1))**2,tile:r.tile,repeat:r.tex.repeat.toArray(),realRipplesMaxMetres:.000815,metalness:m.metalness};
 }
 if(cfg.sky){const old=scene.background;scene.background=new T.Color(0xdce6ea);report.sky={original:old?.getHexString?.(),after:scene.background.getHexString(),illuminationEnvironmentUnchanged:true,source:'existing modeled exterior daylight hue, background only'};}
 if(cfg.windowProbe||cfg.waterProbe){
  const hide=[world.hooks?.cat,world.hooks?.people,cfg.stage,...glass,water];const outputs=[];
  const doProbe=(which,point,meshes)=>{
   const r=captureLocal(T,world,scene,renderer,point,hide,Math.max(32,Math.min(128,cfg.probeResolution)));
   if(r.ok){for(const o of meshes){o.material.envMap=r.output.texture;o.material.needsUpdate=true;}outputs.push(r.output);const {output,...row}=r;report.probes.push({which,...row,sceneEnvironmentUnchanged:true});}
   else report.probes.push({which,...r});
  };
  if(cfg.windowProbe&&glass.length)doProbe('actual_window_interior',[-7.91,1.32,-.82],glass);
  if(cfg.waterProbe&&water)doProbe('actual_courtyard_surface',[-9.19,.11,-.8],[water]);
  world.root.userData.ep01ArchLight8ProbeRTs=outputs;
 }
 report.ok=!cfg.ceiling||report.ceiling.panels>0;
 world.root.userData.ep01ArchLight8=report;return report;
}
root.EP01ArchitectureLight8={apply};
})(window);
