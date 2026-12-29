/* Optional burgundy upholstery only. Current scene uses an original yarn
 * texture, but green channel blacks out in shadow and specular response
 * is nearly zero. Keep exact real geometry, .18m nap UV, old normal/rough
 * fields and all existing shadow hooks. Use calibrated original dye, soft
 * energy-compensated Charlie sheen and true local secondary-light probe.
 * The probe never changes scene.environment or existing lights; direct
 * luminous rectangles are blacked only during capture to avoid double
 * counting visible emitters already modeled as real RectAreaLights.
 * Entire module must be explicitly enabled. Probe optional and fail closed.
 */
(function(root){
'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const Y=v=>.2126*v[0]+.7152*v[1]+.0722*v[2];
const texCopy=(T,src,im,name,color)=>{
 const t=new T.CanvasTexture(im);t.name=name;t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
 t.wrapS=src.wrapS;t.wrapT=src.wrapT;t.repeat.copy(src.repeat);t.offset.copy(src.offset);t.center.copy(src.center);t.rotation=src.rotation;t.flipY=src.flipY;t.channel=src.channel;t.generateMipmaps=src.generateMipmaps;t.minFilter=src.minFilter;t.magFilter=src.magFilter;t.anisotropy=src.anisotropy;t.needsUpdate=true;return t;
};
function read(t){
 const i=t?.image;if(!i?.width||!i?.height)return null;const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,c.width,c.height);return{c,g,img:g.getImageData(0,0,c.width,c.height)};
}
function remap(T,m,cache){
 const color=m.map,rough=m.roughnessMap,key=color?.image;if(!key||!rough?.image)return null;
 if(cache.has(key))return cache.get(key);
 const C=read(color),R=read(rough);if(!C||!R||C.img.width!==R.img.width||C.img.height!==R.img.height)return null;
 const w=C.img.width,h=C.img.height,source=C.img.data,rv=R.img.data;
 const S=document.createElement('canvas'),Q=document.createElement('canvas');S.width=Q.width=w;S.height=Q.height=h;
 const sg=S.getContext('2d'),qg=Q.getContext('2d'),si=sg.createImageData(w,h),qi=qg.createImageData(w,h);
 const mean=[0,0,0],meanNew=[0,0,0],n=w*h;
 for(let i=0;i<source.length;i+=4){
  for(let k=0;k<3;k++)mean[k]+=source[i+k];
  // Existing original dye pattern, not a new photograph. Avoid synthetic
  // purple/black clipping: red unchanged nearly, modest green restitution.
  source[i]=Math.round(clamp(source[i]*1.025,0,255));
  source[i+1]=Math.round(clamp(source[i+1]*1.10+5,0,255));
  source[i+2]=Math.round(clamp(source[i+2]*.965+1,0,255));
  for(let k=0;k<3;k++)meanNew[k]+=source[i+k];
  // Original physical yarn field was used to generate independent roughness
  // 236..254. Correlate Charlie lobe amplitude with this true fiber field,
  // not diffuse-color-as-height. Data textures are linear normalized.
  const yarn=clamp((rv[i]-236)/18),amplitude=.68+.28*yarn,alpha=.78+.19*(1-yarn);
  si.data[i]=si.data[i+1]=si.data[i+2]=Math.round(255*amplitude);si.data[i+3]=255;
  qi.data[i]=qi.data[i+1]=qi.data[i+2]=255;qi.data[i+3]=Math.round(255*alpha);
 }
 C.g.putImageData(C.img,0,0);sg.putImageData(si,0,0);qg.putImageData(qi,0,0);
 const res={map:texCopy(T,color,C.c,'EP01 original burgundy yarn dye calibration',true),
   sheen:texCopy(T,rough,S,'EP01 yarn physical sheen strength',false),sheenRough:texCopy(T,rough,Q,'EP01 yarn Charlie roughness data',false),sourceMeanRGB:mean.map(x=>x/n),candidateMeanRGB:meanNew.map(x=>x/n)};
 cache.set(key,res);return res;
}
function materials(world){
 const sofa=world.root.getObjectByName('referencePart_sofa'),rows=[];
 sofa?.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&/^sofaFabricRound2(?:_base|_back)?$/.test(o.material?.name||''))rows.push(o);});
 return rows;
}
const normals=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
function irradiance(T,renderer,target,cube,res){
 const buf=new Float32Array(res*res*4),out=normals.map(()=>[0,0,0]),total=[0,0,0],p=new T.Vector3(),dir=new T.Vector3(),origin=new T.Vector3();
 let omega=0,finitePixels=0,peak=0;
 for(let f=0;f<6;f++){
  buf.fill(NaN);renderer.readRenderTargetPixels(target,0,0,res,res,buf,f);
  const camera=cube.children[f];camera.getWorldPosition(origin);
  for(let y=0;y<res;y++)for(let x=0;x<res;x++){
   let k=(y*res+x)*4,u=(x+.5)/res*2-1,v=(y+.5)/res*2-1;
   const rgb=[buf[k],buf[k+1],buf[k+2]];if(!rgb.every(Number.isFinite))continue;
   finitePixels++;for(let j=0;j<3;j++)rgb[j]=Math.max(0,rgb[j]);
   const dOmega=4/(res*res*Math.pow(1+u*u+v*v,1.5));omega+=dOmega;
   p.set(u,v,0).unproject(camera);dir.copy(p).sub(origin).normalize();peak=Math.max(peak,Y(rgb));
   for(let j=0;j<3;j++)total[j]+=rgb[j]*dOmega;
   for(let i=0;i<normals.length;i++){const n=normals[i],c=clamp(dir.x*n[0]+dir.y*n[1]+dir.z*n[2]);for(let j=0;j<3;j++)out[i][j]+=rgb[j]*dOmega*c;}
  }
 }
 if(finitePixels!==6*res*res||omega<12.0||omega>13||!(peak>0))return{ok:false,reason:'actual HDR probe readback nonfinite or black',finitePixels,omega,peak};
 const scale=4*Math.PI/omega;
 return{ok:true,solidAngle:omega,peakRadianceY:peak,meanRadiance:total.map(x=>x/omega),hemisphereIrradiance:out.map((rgb,i)=>({normal:normals[i],rgb:rgb.map(x=>x*scale),Y:Y(rgb)*scale}))};
}
function capture(T,world,scene,renderer,opt){
 if(!renderer?.isWebGLRenderer||!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float')||!T.CubeCamera||!T.PMREMGenerator)return{ok:false,reason:'actual HDR WebGL2 color buffer/readback required'};
 if(opt.localSun?.visible)return{ok:false,reason:'micro inspection light is active; no probe capture in skill mode'};
 const point=opt.probePoint||[-3.15,.48,.35],res=Math.max(32,Math.min(64,opt.probeResolution||64)),oldEnv=scene.environment;
 if(!oldEnv)return{ok:false,reason:'current physical reference environment required'};
 const oldTarget=renderer.getRenderTarget(),oldFace=renderer.getActiveCubeFace(),oldMip=renderer.getActiveMipmapLevel(),oldShadow=renderer.shadowMap.autoUpdate,started=performance.now(),hidden=[],blackMasks=[];let rt,cube,originalCube,originalRT,pmrem,target;
 try{
  // Actual existing source location, no relocation. Temporary black
  // radiance masks are render-only, no castShadow, not attached to world.
  // Physical RectAreaLights remain on; surfaces still receive their actual
  // direct illumination and the captured result is the secondary bounce.
  for(const name of ['EP01Grade3_westSkyAperture','EP01Grade3_ceilingArea']){
   const light=scene.getObjectByName(name);if(!light?.isRectAreaLight)return{ok:false,reason:'actual named rect emitters required for bounce-only capture'};
   light.updateWorldMatrix(true,false);
   const mask=new T.Mesh(new T.PlaneGeometry(light.width,light.height),new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide,toneMapped:false}));
   light.getWorldPosition(mask.position);light.getWorldQuaternion(mask.quaternion);mask.castShadow=false;mask.receiveShadow=false;mask.name='temporary_probe_direct_emitter_radiance_exclusion';
   scene.add(mask);blackMasks.push(mask);
  }
  const hide=[world.hooks?.cat,world.hooks?.people,opt.stage,world.root.getObjectByName('robotVacuum')];
  for(const o of new Set(hide.filter(Boolean))){hidden.push([o,o.visible]);o.visible=false;}
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  rt=new T.WebGLCubeRenderTarget(res,{type:T.FloatType,colorSpace:T.LinearSRGBColorSpace,generateMipmaps:false});
  cube=new T.CubeCamera(.035,300,rt);cube.position.set(...point);scene.add(cube);
  cube.update(renderer,scene);const bounce=irradiance(T,renderer,rt,cube,res);if(!bounce.ok)return bounce;
  // Measure the actual prior PMREM environment radiance on the same HDR
  // renderer (empty scene, real current environment as background).
  const envScene=new T.Scene();envScene.background=oldEnv;
  const r0=32;originalRT=new T.WebGLCubeRenderTarget(r0,{type:T.FloatType,colorSpace:T.LinearSRGBColorSpace,generateMipmaps:false});
  originalCube=new T.CubeCamera(.035,80,originalRT);envScene.add(originalCube);originalCube.update(renderer,envScene);
  const baseline=irradiance(T,renderer,originalRT,originalCube,r0);if(!baseline.ok)return{ok:false,reason:'prior PMREM HDR comparison failed',baseline};
  // Do not amplify beyond the measured secondary radiance. Compare the
  // original .10 material environment weighting. A conservative cap
  // keeps the local probe from multiplying the darkest/reference regions.
  const ratios=bounce.hemisphereIrradiance.map((x,i)=>x.Y/Math.max(.0001,baseline.hemisphereIrradiance[i].Y*.10));
  const sorted=[...ratios].sort((a,b)=>a-b),median=(sorted[2]+sorted[3])*.5;
  const gain=Math.min(1,2.0/Math.max(.001,median),2.5/Math.max(.001,...ratios));
  if(gain<.10||median*gain<.70)return{ok:false,reason:'local measured indirect field would substantially under/over-light compared with existing dark fabric',bounce,baseline,ratios,gain};
  pmrem=new T.PMREMGenerator(renderer);target=pmrem.fromCubemap(rt.texture);
  return{ok:true,target,point,resolution:res,ms:performance.now()-started,bounce,baseline,ratios,newEnvIntensity:gain,postGainMedianRatio:median*gain,postGainMaxRatio:Math.max(...ratios)*gain,directEmittersExcluded:blackMasks.length,sceneEnvironmentUnchanged:scene.environment===oldEnv};
 }catch(e){target?.dispose();return{ok:false,reason:String(e?.message||e)};}
 finally{
  for(const [o,v] of hidden)o.visible=v;
  for(const m of blackMasks){scene.remove(m);m.geometry.dispose();m.material.dispose();}
  if(cube)scene.remove(cube);renderer.shadowMap.autoUpdate=oldShadow;renderer.shadowMap.needsUpdate=true;
  renderer.setRenderTarget(oldTarget,oldFace,oldMip);scene.environment=oldEnv;
  originalRT?.dispose();rt?.dispose();pmrem?.dispose();
 }
}
function apply(T,world,scene,renderer,options={}){
 const cfg={probe:false,probeResolution:64,probePoint:[-3.15,.48,.35],...options},rows=materials(world);
 if(!rows.length)return{ok:false,reason:'actual sofaFabricRound2 meshes required'};
 if(world.root.userData.ep01SofaCloth10)return world.root.userData.ep01SofaCloth10;
 // Probe is sampled before recoloring the target to avoid recursive
 // reflection feedback. No scene environment replacement.
 const p=cfg.probe?capture(T,world,scene,renderer,cfg):null;
 const report={ok:true,version:'burgundy-cloth-brdf-local-bounce-10-candidate',materials:[],geometryChanged:false,lightsChanged:false,probeEnabled:cfg.probe,rectAreaSheen:'r159 area LTC does not include Charlie; no unshadowed custom area sheen added'};
 const cache=new WeakMap(),cloneCache=new Map();
 for(const o of rows){
  const old=o.material;let m=cloneCache.get(old);
  if(!m){
   const fields=remap(T,old,cache);if(!fields)continue;
   m=old.clone();m.onBeforeCompile=old.onBeforeCompile;m.customProgramCacheKey=old.customProgramCacheKey;
   m.map=fields.map;m.sheenColorMap=fields.sheen;m.sheenRoughnessMap=fields.sheenRough;
   m.name=old.name+'_physicalNap10';m.ior=1.48;m.specularIntensity=.22;m.sheen=.46;m.sheenColor.setHex(0xb0787b);m.sheenRoughness=.86;
   // The underside is different cloth orientation, not black paint.
   if(old.name==='sofaFabricRound2_base')m.color.setHex(0xe1d2d2);
   m.clearcoat=0;m.metalness=0;
   if(p?.ok){m.envMap=p.target.texture;m.envMapIntensity=p.newEnvIntensity;}
   // With probe disabled or failed, original environment intensity remains;
   // never silently replace real illumination with a fake boost.
   m.needsUpdate=true;cloneCache.set(old,m);
   report.materials.push({name:old.name,sourceMeanRGB:fields.sourceMeanRGB,candidateMeanRGB:fields.candidateMeanRGB,specularIntensity:[old.specularIntensity,m.specularIntensity],sheen:[old.sheen,m.sheen],sheenRoughness:m.sheenRoughness,ior:m.ior,localEnvIntensity:[old.envMapIntensity,m.envMapIntensity],normalUnchanged:m.normalMap===old.normalMap,roughUnchanged:m.roughnessMap===old.roughnessMap,aoUnchanged:m.aoMap===old.aoMap,shaderPreserved:m.onBeforeCompile===old.onBeforeCompile&&m.customProgramCacheKey===old.customProgramCacheKey});
  }
  if(m)o.material=m;
 }
 report.ok=report.materials.length>=3;
 if(p){if(p.ok){const {target,...row}=p;report.probe=row;world.root.userData.ep01SofaProbeTarget=target;}else report.probe=p;}
 world.root.userData.ep01SofaCloth10=report;return report;
}
root.EP01SofaCloth10={apply};
})(window);
