/* EP01 native underside receiver visibility. Optional, no extra light/decal.
 * One real depth pass on original displayed skin/sole geometry and current
 * bone matrices. Receiver-only projected form-factor approximation of
 * indirect hemispheric visibility; never a collision or scoring authority. */
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const RINGS=[[0,.0025,4],[.0025,.008,6],[.008,.026,8],[.026,.080,8],[.080,.240,8]];
 // Integral for a horizontal annular sector seen from a diffuse receiver.
 function sector(h,a,b,n){h=Math.max(.00022,h);let q=h*h;return (b*b/(b*b+q)-a*a/(a*a+q))/n;}
 function estimate(sample,x,y,z){let oc=0;for(let j=0;j<RINGS.length;j++){let [a,b,n]=RINGS[j],r=Math.sqrt((a*a+b*b)*.5);for(let k=0;k<n;k++){let t=(k/n+j*.173)*2*Math.PI,h=sample(x+r*Math.cos(t),z+r*Math.sin(t));if(Number.isFinite(h)&&h>=y-.001)oc+=sector(h-y,a,b,n);}}
  return clamp(oc,0,.88);
 }
 function create(T,scene,world,view,D,options={}){
  const opt={size:512,maxCameraY:.78,maxDistance:2.9,...options},state={enabled:true,active:false,casts:0,meshes:0,skinMeshes:0,passes:0,lastMs:0,receiverMaterials:0,reason:'not rendered'};
  if(options.renderer&&(!options.renderer.capabilities.isWebGL2||!options.renderer.extensions.has('EXT_color_buffer_float')))return{update:()=>({enabled:false,reason:'native coverage needs WebGL2 half-float target'}),stats:()=>({enabled:false,reason:'native coverage needs WebGL2 half-float target'}),setEnabled(){},detach(){}};
  const depthScene=new T.Scene();depthScene.name='EP01_native_occluder_depth_only';
  const depthCamera=new T.OrthographicCamera(-.5,.5,.5,-.5,.001,.53);depthCamera.up.set(0,0,1);
  const rt=new T.WebGLRenderTarget(opt.size,opt.size,{type:T.HalfFloatType,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false,generateMipmaps:true});rt.texture.generateMipmaps=true;rt.texture.colorSpace=T.NoColorSpace;
  rt.depthTexture=new T.DepthTexture(opt.size,opt.size,T.UnsignedIntType);rt.depthTexture.format=T.DepthFormat;rt.depthTexture.minFilter=rt.depthTexture.magFilter=T.NearestFilter;rt.depthTexture.name='EP01 native visible underside depth';
  const depthMat=new T.MeshDepthMaterial({depthPacking:T.BasicDepthPacking,side:T.DoubleSide});depthMat.depthTest=depthMat.depthWrite=true;depthMat.toneMapped=false;
  // Linear occupied depth in R and actual projected coverage in A. Mip
  // averaging preserves area coverage rather than smearing packed depth.
  depthMat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );','gl_FragColor = vec4( fragCoordZ,0.0,0.0,1.0 );');};
  const U={ep01NativeContactDepth:{value:rt.depthTexture},ep01NativeContactCoverage:{value:rt.texture},ep01NativeContactPixel:{value:.002},ep01NativeContactMatrix:{value:new T.Matrix4()},ep01NativeContactDepthRange:{value:new T.Vector3(-.025,.001,.53)},ep01NativeContactEnabled:{value:0}};
  const proxies=new Map(),patched=[],v=new T.Vector3(),center=new T.Vector3(),camXZ=new T.Vector2();
  const actualMaterials=o=>(Array.isArray(o.material)?o.material:[o.material]).filter(Boolean);
  const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
  const opaque=o=>actualMaterials(o).every(m=>m.visible!==false&&(!m.transparent||m.opacity>=.98)&&!m.alphaMap&&!m.alphaTest);
  function caster(o){return o?.isMesh&&!o.isInstancedMesh&&o.geometry?.attributes?.position&&o.castShadow&&!o.userData.nonSolidDecal&&opaque(o);}
  function register(group){if(!group)return;group.traverse(o=>{if(!caster(o)||proxies.has(o))return;let p;
   if(o.isSkinnedMesh){p=new T.SkinnedMesh(o.geometry,depthMat);p.bindMode=o.bindMode;p.bindMatrix.copy(o.bindMatrix);p.bindMatrixInverse.copy(o.bindMatrixInverse);p.skeleton=o.skeleton;state.skinMeshes++;}
   else p=new T.Mesh(o.geometry,depthMat);
   p.name='native_depth_of_'+o.name;p.matrixAutoUpdate=false;p.frustumCulled=false;p.visible=false;depthScene.add(p);proxies.set(o,p);
  });state.meshes=proxies.size;}
  function sync(group){if(!group)return;group.updateWorldMatrix(true,true);register(group);group.traverse(o=>{const p=proxies.get(o);if(!p)return;p.visible=visible(o)&&caster(o);if(!p.visible)return;p.matrix.copy(o.matrixWorld);p.matrixWorldNeedsUpdate=true;
    if(o.isSkinnedMesh){p.bindMode=o.bindMode;p.bindMatrix.copy(o.bindMatrix);p.bindMatrixInverse.copy(o.bindMatrixInverse);}
    if(o.morphTargetInfluences)p.morphTargetInfluences=o.morphTargetInfluences.slice();state.casts++;
  });}
  const glsl=`
varying vec3 vEp01NativeContactWorld;
uniform sampler2D ep01NativeContactDepth;
uniform sampler2D ep01NativeContactCoverage;
uniform float ep01NativeContactPixel;
uniform mat4 ep01NativeContactMatrix;
uniform vec3 ep01NativeContactDepthRange;
uniform float ep01NativeContactEnabled;
float ep01NativeSector(vec3 receiver, vec2 delta, float a, float b, float count){
 vec4 clip=ep01NativeContactMatrix*vec4(receiver.x+delta.x,receiver.y,receiver.z+delta.y,1.);
 vec2 uv=clip.xy/clip.w*.5+.5;
 if(any(lessThan(uv,vec2(.001)))||any(greaterThan(uv,vec2(.999))))return 0.;
 // Physical annular sector footprint: area-weighted occupied depth
 // from the actual native triangles, not a sparse point-sample silhouette.
 float footprint=max(ep01NativeContactPixel,sqrt(3.14159265*(b*b-a*a)/count)*.82);
 float lod=clamp(log2(footprint/ep01NativeContactPixel),0.,7.);
 vec4 occupied=texture2DLodEXT(ep01NativeContactCoverage,uv,lod);
 float coverage=occupied.a;
 if(coverage<.002)return 0.;
 float depth=occupied.r/max(.002,coverage);
 if(b<.003){float exact=texture2D(ep01NativeContactDepth,uv).x;if(exact>.99998)return 0.;depth=exact;coverage=1.;}
 if(depth>.99998)return 0.;
 float height=ep01NativeContactDepthRange.x+mix(ep01NativeContactDepthRange.y,ep01NativeContactDepthRange.z,depth)-receiver.y;
 if(height<-.001)return 0.;
 float h=max(.00022,height),q=h*h;
 return coverage*(b*b/(b*b+q)-a*a/(a*a+q))/count;
}
float ep01NativeRing(vec3 p,float a,float b,int count,float phase){
 float sum=0.,radius=sqrt((a*a+b*b)*.5);
 for(int i=0;i<8;i++){if(i>=count)break;float theta=(float(i)/float(count)+phase)*6.28318530718;
 sum+=ep01NativeSector(p,radius*vec2(cos(theta),sin(theta)),a,b,float(count));}
 return sum;
}
float ep01NativeAmbient(vec3 p){
 if(ep01NativeContactEnabled<.5)return 0.;
 vec4 clip=ep01NativeContactMatrix*vec4(p,1.);vec2 uv=clip.xy/clip.w*.5+.5;
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return 0.;
 float ao=ep01NativeRing(p,0.,.0025,4,0.)+ep01NativeRing(p,.0025,.008,6,.173)+ep01NativeRing(p,.008,.026,8,.346)+ep01NativeRing(p,.026,.080,8,.519)+ep01NativeRing(p,.080,.240,8,.692);
 // Fade only at depth-map perimeter, to avoid a visible moving crop.
 float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
 return clamp(ao,0.,.88)*smoothstep(0.,.075,edge);
}
`;
  // Add after all grade5/6 material cloning. Do not replace prior light
  // visibility or camera shadow code; multiply only indirect diffuse.
  const receiverNames=/^(rug|floor12cmBoards|greenMat|pressure_moulded_pad_base|rubber_pad_with_recesses|worn_2mm_tapered_rubber_lip|DeskSeamCarpetTaper)$/;
  const receipts=new Set();
  for(const parent of [world.root,view.stage])parent?.traverse(o=>{if(!o.isMesh||!receiverNames.test(o.name||''))return;const src=Array.isArray(o.material)?o.material:[o.material],dst=src.map(old=>{
    if(!old?.isMeshStandardMaterial||old.transparent)return old;const m=old.clone(),previous=old.onBeforeCompile,key=old.customProgramCacheKey;
    m.onBeforeCompile=function(shader,renderer){previous?.call(this,shader,renderer);
     Object.assign(shader.uniforms,U);
     shader.vertexShader='varying vec3 vEp01NativeContactWorld;\n'+shader.vertexShader;
     shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvEp01NativeContactWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
     shader.fragmentShader=glsl+'\n'+shader.fragmentShader;
     shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\nfloat ep01NativeOcc=ep01NativeAmbient(vEp01NativeContactWorld);\nreflectedLight.indirectDiffuse *= (1.-.88*ep01NativeOcc);');
    };
    m.customProgramCacheKey=()=>((typeof key==='function'?key.call(old):'')+'|ep01-native-underside-v2');m.needsUpdate=true;receipts.add(m);return m;
   });o.material=Array.isArray(o.material)?dst:dst[0];patched.push({o,old:src,wasArray:Array.isArray(o.material)});});
  state.receiverMaterials=receipts.size;
  const cat=world.hooks?.cat,actors=view.actors||{};
  function inRange(group,x,z,r){group?.getWorldPosition(v);return !!group&&Math.hypot(v.x-x,v.z-z)<r;}
  function select(camera,q){
   if(!camera||camera.position.y>opt.maxCameraY)return null;
   const x=camera.position.x,z=camera.position.z;
   const nearest=Object.values(actors).map(o=>{o.getWorldPosition(v);return{o,d:Math.hypot(v.x-x,v.z-z)}}).sort((a,b)=>a.d-b.d)[0];
   const actorRegion=()=>{nearest.o.getWorldPosition(center);const span=.34;return{center:center.clone(),span,selected:Object.values(actors).filter(o=>inRange(o,center.x,center.z,.18)),kind:'actors'};};
   // At tiny eye height use submillimetre coverage for the actual
   // actors; the cat pass is reserved for a wider visible cat view.
   if(nearest&&camera.position.y<.095&&nearest.d<.12)return actorRegion();
   cat?.getWorldPosition(v);const catDistance=cat?Math.hypot(v.x-x,v.z-z):Infinity;
   if(cat&&catDistance<opt.maxDistance){
    // Bounds from actual posed bone world positions; no static model proxy.
    const B=new T.Box3();for(const bone of Object.values(world.hooks?.catRig?.bones||{}))if(bone?.isBone)B.expandByPoint(bone.getWorldPosition(v));
    if(B.isEmpty()){cat.getWorldPosition(v);B.expandByPoint(v);}
    B.getCenter(center);const sz=B.getSize(new T.Vector3()),span=Math.max(.94,Math.max(sz.x,sz.z)+.57);
    const selected=[cat];
    const screen=center.clone().project(camera);if(screen.z>=-1&&screen.z<=1&&Math.abs(screen.x)<1.7&&Math.abs(screen.y)<1.7)return{center:center.clone(),span,selected,kind:'cat'};
   }
   if(nearest&&nearest.d<.85)return actorRegion();
   return null;
  }
  function update(renderer,camera,q=view.last?.()){
   const start=globalThis.performance?.now?.()||Date.now();U.ep01NativeContactEnabled.value=0;state.active=false;state.casts=0;state.actorIds=[];
   if(!state.enabled||!q)return state;
   if(!renderer.capabilities.isWebGL2||!renderer.extensions.has('EXT_color_buffer_float')){state.reason='half-float native coverage target unsupported';return state;}
   const f=select(camera,q);if(!f){state.reason='outside low-camera native region';return state;}
   for(const p of proxies.values())p.visible=false;for(const g of f.selected)sync(g);
   if(!state.casts){state.reason='no visible native casters';return state;}
   const span=f.span,y=-.025;depthCamera.left=-span*.5;depthCamera.right=span*.5;depthCamera.top=span*.5;depthCamera.bottom=-span*.5;
   depthCamera.position.set(f.center.x,y,f.center.z);depthCamera.lookAt(f.center.x,y+1,f.center.z);depthCamera.updateProjectionMatrix();depthCamera.updateMatrixWorld(true);
   U.ep01NativeContactMatrix.value.multiplyMatrices(depthCamera.projectionMatrix,depthCamera.matrixWorldInverse);
   U.ep01NativeContactDepthRange.value.set(y,depthCamera.near,depthCamera.far);U.ep01NativeContactPixel.value=span/opt.size;
   const prior=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()||0,mip=renderer.getActiveMipmapLevel?.()||0,viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),scissorTest=renderer.getScissorTest(),auto=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate,xr=renderer.xr?.enabled,clearColor=renderer.getClearColor(new T.Color()),clearAlpha=renderer.getClearAlpha();
   try{renderer.shadowMap.autoUpdate=false;if(renderer.xr)renderer.xr.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(rt);renderer.setScissorTest(false);renderer.setClearColor(0x000000,0);renderer.clear(true,true,false);renderer.render(depthScene,depthCamera);U.ep01NativeContactEnabled.value=1;state.active=true;state.reason=f.kind;state.passes++;state.span=span;state.actorIds=Object.keys(actors).filter(id=>f.selected.includes(actors[id]));}
   catch(e){state.enabled=false;state.reason='native depth pass failed: '+String(e?.message||e);U.ep01NativeContactEnabled.value=0;console.warn(state.reason);}
   finally{renderer.setRenderTarget(prior,face,mip);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.setClearColor(clearColor,clearAlpha);renderer.autoClear=auto;renderer.shadowMap.autoUpdate=shadow;if(renderer.xr)renderer.xr.enabled=xr;}
   state.lastMs=(globalThis.performance?.now?.()||Date.now())-start;return {...state};
  }
  return{update,stats:()=>({...state}),setEnabled(v){state.enabled=!!v;if(!v)U.ep01NativeContactEnabled.value=0;},depthTexture:rt.depthTexture,detach(){for(const x of patched)x.o.material=x.wasArray?x.old:x.old[0];rt.dispose();depthMat.dispose();for(const m of receipts)m.dispose();proxies.clear();}};
 }
 root.EP01NativeContactLight={create,sector,estimate,RINGS};
})(globalThis);
