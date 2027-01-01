(async function(){'use strict';
const appStart=performance.now(),T=THREE,$=id=>document.getElementById(id),V=(x,y,z)=>new T.Vector3(x,y,z), names=['高脚木屋渔村','五栋白屋','晒网场长栈桥','巨轮齿轮机械港','背梯石壁港','吊斗轨道高架港'],roles=[['陈默','阿野'],['周之之','程希'],['阿野','周之之'],['林序','陈默'],['程希','纪衡'],['纪衡','林序']],hints=['首班留录音，回泊对照干木脆响、船腹回震和支架。','缺角相同，画纸用来挡反光。追踪浪水打湿的上桥扶手。','看运冰车轮迹，沿窄沟找到下桥接缝。','首班下接，回泊上接。调度牌先翻，再看断齿咬合。','挡片落下后，沿背梯和下栏的新漆确认掌心。','四角压图，湿旗掀起后查看下穿的轨道和最后一梁。'];
const view=$('view'),scene=new T.Scene();
const bootStatus=window.EP07BootStatus={phase:'renderer',started:appStart,marks:{},error:null,device:'unknown',firstPresented:false,viewportRevision:0,resizePending:false};
// Low-power view draws the same model with a reduced material set. Object
// identities and original materials are restored before the next simulation.
const fastMats38=new WeakMap();
// Maintain spatially correct rock shading in the interactive low-power path.
// Lambert's default map samples top-down UVs, stretching a single texel over
// steep coastal faces; use local metre coordinates on all three projections.
// The actual terrain vertices/normals and palette remain the shared geometry.
function configureFastCoast38(v,src){
 // Scanned outcrops have intrinsic relief and a graded alpha edge sewn
 // to the actual bedrock. Dropping this map+fade shader makes a dark,
 // rectangular rock patch in the low-power view. Keep its shared attributes.
 if(src.userData.ep07ScanBlend){v.onBeforeCompile=src.onBeforeCompile;v.customProgramCacheKey=()=> 'ep07-fast-scan-bedrock-blend-v39';return;}
 const natural=!!src.userData.ep07NaturalCoast;
 if(!natural&&!src.userData.ep07V16Facies)return;
 v.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 fcP,fcN;').replace('#include <begin_vertex>','#include <begin_vertex>\nfcP=position;fcN=normal;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 fcP,fcN;
float fcHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float fcNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fcHash(i),fcHash(i+vec2(1.,0.)),f.x),mix(fcHash(i+vec2(0.,1.)),fcHash(i+vec2(1.,1.)),f.x),f.y);}
`).replace('#include <map_fragment>',`#ifdef USE_MAP
vec3 fw=pow(abs(normalize(fcN)),vec3(5.));fw/=max(dot(fw,vec3(1.)),.001);
float ft=${natural?'.58':'.32'};
vec3 grain=texture2D(map,fcP.zy*ft).rgb*fw.x+texture2D(map,fcP.xz*ft).rgb*fw.y+texture2D(map,fcP.xy*ft).rgb*fw.z;
float broad=fcNoise(fcP.xz*.077+vec2(21.1,42.9));
float medium=fcNoise(vec2(fcP.x*.19+fcP.z*.125,fcP.y*.21)+vec2(6.7,3.1));
float slope=1.-smoothstep(.35,.88,abs(normalize(fcN).y));
float variation=clamp(.98+(broad-.5)*.42+(medium-.5)*.25, .73,1.22);
float mineral=${natural?'clamp(.69+grain.r*.63,.67,1.21)':'clamp(.69+dot(grain,vec3(.2126,.7152,.0722))*.63,.67,1.21)'};
diffuseColor.rgb*=variation*mix(1.,mineral,.62+.24*slope);
float exposed=slope*smoothstep(4.,15.,fcP.y);
float lum=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,1.,1.045)*lum,exposed*.32);
#endif`);
 };
 v.customProgramCacheKey=()=>natural?'ep07-fast-natural-coast-v41':'ep07-fast-geologic-coast-v41';
}
// Exact fast-preview occlusion culling: no change to physical scene, shadows,
 // camera, rules or source materials. A segment between opposite half-spaces
 // must hit opaque Y0 before reaching its entirely occluded mesh. This is
 // deliberately disabled at the translucent/vanishing membrane on a crossing,
 // or if the camera's full far-frustum cannot fit inside the finite sea.
const waterOcclusion38={enabled:true,skipped:0,triangles:0,active:false};
function opaqueSeaSide38(camera){
 const sea=window.ep07?.water?.sea,mat=sea?.material,extent=sea?.geometry?.parameters;
 if(!waterOcclusion38.enabled||renderer.shadowMap.enabled||!sea?.visible||sea.parent?.visible===false||(sea.layers?.test&&camera.layers&&!sea.layers.test(camera.layers))||sea.userData?.ep07OpticalDryOpening===true||!mat?.visible||mat.transparent||!mat.depthWrite||!mat.depthTest||!camera.isPerspectiveCamera||!extent)return 0;
 const tan=Math.tan(camera.fov*Math.PI/360)/camera.zoom,far=camera.far*Math.sqrt(1+tan*tan*(1+camera.aspect*camera.aspect));
 if(Math.abs(camera.position.x)+far>=extent.width*.5||Math.abs(camera.position.z)+far>=extent.height*.5||Math.abs(camera.position.y)<camera.near*Math.sqrt(1+tan*tan*(1+camera.aspect*camera.aspect))+.04)return 0;
 return Math.sign(camera.position.y);
}
// Conservative transformed local AABB supports thin/long terrain, where a
// sphere straddles Y0 even though every vertex is on the far side.
function entirelyBehindSea38(o,side){
 const g=o.geometry;
 const version=g.attributes.position.version;
 if(o.isInstancedMesh){
  if(!o.boundingBox||o.userData.ep07PerfBoxVersion!==o.instanceMatrix.version||o.userData.ep07PerfBoxCount!==o.count||o.userData.ep07PerfGeomVersion!==version){if(g.userData.ep07PerfBoxVersion!==version){g.computeBoundingBox();g.userData.ep07PerfBoxVersion=version;}o.computeBoundingBox();o.userData.ep07PerfBoxVersion=o.instanceMatrix.version;o.userData.ep07PerfBoxCount=o.count;o.userData.ep07PerfGeomVersion=version;}
 }else if(!g.boundingBox||g.userData.ep07PerfBoxVersion!==version){g.computeBoundingBox();g.userData.ep07PerfBoxVersion=version;}
 const b=o.isInstancedMesh?o.boundingBox:g.boundingBox;if(!b||b.isEmpty())return false;
 const e=o.matrixWorld.elements,a=e[1]*side,c=e[5]*side,d=e[9]*side;
 const high=e[13]*side+a*(a>=0?b.max.x:b.min.x)+c*(c>=0?b.max.y:b.min.y)+d*(d>=0?b.max.z:b.min.z);
 return high<-.10;
}
let skipRedundantMatrixUpdate38=true,inOpticDraw41=false,inS6BeamDraw47=false;
function draw38(camera,reflectedSide=0){
 const wet=camera===cam?(openingGatePose?.submersion||0):0;
 camera.userData.entryDepth51=wet;
 if(!wet||renderer.isSoftware38)return withCast49(()=>drawCore49(camera,reflectedSide));
 const fog=scene.fog;
 try{scene.fog=new T.FogExp2(0x407888,.21*wet);return withCast49(()=>drawCore49(camera,reflectedSide));}
 finally{scene.fog=fog;}
}
function drawCore49(camera,reflectedSide=0){
 if(!inS6BeamDraw47&&camera===cam&&camKey==='beam-eye47'&&sessionKind==='director'){const q=s6BeamEye47();if(q&&q.eye.distanceTo(camera.position)<.025){inS6BeamDraw47=true;try{window.ep07.beamObservation47=q.bank.renderViews(renderer,q.eye,scene,q.actor,c=>draw38(c,-1),state.elapsed);}finally{inS6BeamDraw47=false;}}}
 if(!inOpticDraw41){if(lensAction41&&lensPose41)applyLensPose41();if(lensPreview41&&!lensPreview41.lastRender&&(!lensPose41||lensPose41.shot==='eye')){inOpticDraw41=true;try{lensPreview41.renderOptical(renderer,camera.position,sky,c=>draw38(c));}finally{inOpticDraw41=false;}}}
 if(renderer.isSoftware38){
  const sea=window.ep07?.water?.sea;
  const opaque=mode!=='section'&&sea?.visible&&sea.parent?.visible!==false&&sea.material?.visible&&
   !sea.material.transparent&&sea.material.depthWrite&&!sea.userData.ep07OpticalDryOpening;
  const motion=!!(drag||pinchPrev||playing||run38?.playing||run38?.transition||window.ep07?.walk?.active||window.ep07?.islandWalk?.active);
  if(!camera.userData.roomEye51)camera.userData.roomEye51=V(0,0,0);
  const hull=shipObj.group.getObjectByName('ship.v6.physical_hull_center')||ship;
  camera.userData.room51=EP07Cabin49.roomAt(hull.worldToLocal(camera.userData.roomEye51.copy(camera.position)));
  return renderer.render(scene,camera,opaque,motion&&!captureBufferTemporary38);
 }
 if(quality!=='fast'){
  if(camera===cam&&!renderer.getRenderTarget()&&mode!=='section'&&!technicalTrackActive&&!stage5MemoryRun&&!(selected===5&&state.elapsed>=720&&state.elapsed<735)&&
     !openingGatePose?.cameraTransit&&!dive&&!run38?.transition&&cinema49?.draw({quality,people:showCast49,actors:ppl,cast:castFactory,target,mode,camKey,focus:focusOn49,air:airOn49}))return;
  return renderer.render(scene,camera);
 }
 const changed=[],skipped=[],W=renderer.getRenderTarget()?.width||renderer.domElement.width||800;
 camera.updateMatrixWorld(true);
 const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const center=new T.Vector3(),seaSide=reflectedSide||opaqueSeaSide38(camera),fact=(W*.5)/Math.tan(camera.fov*Math.PI/360)/Math.max(.5,camera.aspect);
 waterOcclusion38.skipped=waterOcclusion38.triangles=0;waterOcclusion38.active=!!seaSide;
 try{
  scene.updateMatrixWorld();
  scene.traverseVisible(o=>{
   if(!o.isMesh||!o.layers.test(camera.layers))return;
   let mat=o.material;
   if(Array.isArray(mat)&&o.name==='Key.unique_cut_alloy'){
    // The simplified pass lacks image-based lighting. Preserve the six
    // individual cut profiles and their metal highlights under the sky.
    if(!fastMats38.has(mat))fastMats38.set(mat,mat.map((m,i)=>new T.MeshPhongMaterial({
     name:'silver key / fast',map:m.map||null,color:i?0xb4babe:0xf9f9f5,specular:0xb1c3cc,
     shininess:i?55:27,emissive:0x293031,normalMap:m.normalMap||null
    })));
    changed.push([o,mat]);o.material=fastMats38.get(mat);return;
   }
   if(!mat||Array.isArray(mat)||!mat.isMeshStandardMaterial||mat.isShaderMaterial)return;
   if(!o.isSkinnedMesh&&o.geometry.attributes.position){
    if(seaSide&&mat.depthTest&&mat.depthFunc===T.LessEqualDepth&&!mat.displacementMap&&!o.geometry.morphAttributes?.position?.length&&o.onBeforeRender===T.Object3D.prototype.onBeforeRender&&entirelyBehindSea38(o,seaSide)){waterOcclusion38.skipped++;waterOcclusion38.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);skipped.push(o);o.visible=false;return;}
    if(!o.isInstancedMesh){
     if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
     const b=o.geometry.boundingSphere;
     if(b){center.copy(b.center).applyMatrix4(o.matrixWorld);let radius=b.radius*o.matrixWorld.getMaxScaleOnAxis(),distance=center.distanceTo(camera.position);
      if((distance>8&&radius*fact<distance*.72)||distance-radius>480||!f.intersectsObject(o)){skipped.push(o);o.visible=false;return}}
    }
   }
   const marine=mat.userData.marineFinish||'';let v=fastMats38.get(mat);
   if(!v){const common={vertexColors:mat.vertexColors,side:mat.side,transparent:mat.transparent,depthWrite:mat.depthWrite,alphaTest:mat.alphaTest,map:mat.map||null,fog:mat.fog};const type=mat.userData.ep07FastMarineMetal;
    if(marine&&mat.normalMap){const metallic=/stainless|aluminium/.test(marine);v=new T.MeshPhongMaterial({...common,specular:metallic?0x596363:0x242828,shininess:metallic?27:12,normalMap:mat.normalMap});if(mat.normalScale)v.normalScale.copy(mat.normalScale).multiplyScalar(.65);}
    else if(type){v=new T.MeshPhongMaterial({...common,specular:type==='bronze'?0x8f7b51:type==='dark'?0x263235:type==='slot'?0x3f4944:0x5a6661,shininess:type==='dark'?13:type==='counter'?15:type==='slot'?16:24,normalMap:mat.normalMap||null});if(mat.normalScale)v.normalScale.copy(mat.normalScale).multiplyScalar(.65);}
    else v=new T.MeshLambertMaterial(common);
    configureFastCoast38(v,mat);if(!window.EP07FastDetailV42?.configure(v,mat,T))window.EP07PBR?.configureFast?.(v,mat);fastMats38.set(mat,v)}
   if(v.map!==mat.map){v.map=mat.map;v.needsUpdate=true}
   v.color.copy(mat.color);if(marine)v.color.multiplyScalar(/stainless|aluminium/.test(marine)?.65:/gelcoat|crown|liner/.test(marine)?.70:.83);v.emissive.copy(mat.emissive);v.emissiveIntensity=mat.emissiveIntensity;v.opacity=mat.opacity;v.visible=mat.visible;
   changed.push([o,mat]);o.material=v;
  });
  // Reuse the explicit matrix update; restore renderer defaults on exceptions.
  const oldAuto=scene.matrixWorldAutoUpdate;
  try{if(skipRedundantMatrixUpdate38)scene.matrixWorldAutoUpdate=false;renderer.render(scene,camera);}
  finally{scene.matrixWorldAutoUpdate=oldAuto;}
 }finally{for(let [o,m] of changed)o.material=m;for(let o of skipped)o.visible=true;}
}
function markBoot(name){bootStatus.marks[name]=performance.now()-appStart;}
const stream48=window.EP07Stream48;
const query48=new URLSearchParams(location.search),liteMode=query48.get('lite')==='1';
let parked48=false,building48=0;
const yield48=()=>globalThis.scheduler?.yield?globalThis.scheduler.yield():new Promise(done=>setTimeout(done,0));
function progress48(text){
 bootStatus.stage=text;
 if(!bootStatus.firstPresented)$('loading').textContent='镜像群岛　／　'+text;
 if(parent!==window&&location.origin&&location.origin!=='null')parent.postMessage({type:'ep07:load',text},location.origin);
}
async function stage48(text){progress48(text);await yield48()}
async function ship48(ctx){
 const it=window.EP07ShipSteps48(ctx);
 let begin=performance.now();
 for(;;){
  const step=it.next();if(step.done)return step.value;
  if(step.value)progress48(step.value);
  if(step.value||performance.now()-begin>=12){await yield48();begin=performance.now();}
 }
}

let renderer;
if(stream48?.graphicsReady){
 progress48('检查图形设备，准备首岛');
 await stream48.graphicsReady;
}
const requestedQuality48=stream48?.option||new URLSearchParams(location.search).get('quality');
const explicitGL48=['fast','high','auto'].includes(requestedQuality48);
try{
 if(requestedQuality48==='cpu')throw Error('canvas');
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!explicitGL48});
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||''):'';
 bootStatus.device=/SwiftShader|llvmpipe|softpipe|software rasterizer|Microsoft Basic Render/i.test(name)?'software-confirmed':ext?'nonsoftware-reported':'unreported';
 if(!explicitGL48&&(bootStatus.device==='software-confirmed'||(!name&&navigator.hardwareConcurrency<=4))){
  renderer.dispose();renderer.forceContextLoss?.();throw Error('software rendering');
 }
}catch(e){
 renderer=window.EP07CanvasView(T);bootStatus.device='canvas-cpu';stream48?.discardTextures();
}
markBoot('rendererCreated');
const light38=renderer.isSoftware38||bootStatus.device==='software-confirmed'||!requestedQuality48||requestedQuality48==='fast'||liteMode;
if(light38)$('quality').value='fast';
else if(requestedQuality48==='high')$('quality').value='high';
let viewportRevision=0,resizeRedrawPending=false,initialFrameWaiting=false,captureBufferTemporary38=false;
function bootFrameWait(gl,initial=true){if(renderer.isSoftware38)return Promise.resolve();
 if(!gl.fenceSync||!gl.clientWaitSync){gl.finish();return Promise.resolve();}
 const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!f)return Promise.reject(Error('无法建立实际首帧 GPU 完成标记'));gl.flush();
 return new Promise((resolve,reject)=>{const started=performance.now();function poll(){if(gl.isContextLost?.()){gl.deleteSync(f);reject(Error('WebGL 上下文已丢失'));return;}let st=gl.clientWaitSync(f,0,0);if(st===gl.WAIT_FAILED){gl.deleteSync(f);reject(Error('GPU 首帧执行失败'));return;}if(st===gl.ALREADY_SIGNALED||st===gl.CONDITION_SATISFIED){gl.deleteSync(f);resolve();return;}if(performance.now()-started>120000){gl.deleteSync(f);reject(Error('GPU 首帧执行超过120秒，未报告已就绪'));return;}if(initial&&performance.now()-started>20000)bootStatus.phase='gpu-wait';setTimeout(poll,16);}poll()});
}
async function presentInitialFrame(){
 initialFrameWaiting=true;
 try{for(;;){let revision=viewportRevision;bootStatus.phase='rendering';const gl=renderer.getContext();if(gl.isContextLost?.())throw Error('WebGL 上下文已丢失');
 const t=performance.now();draw38(cam);bootStatus.marks.firstRenderCPU=performance.now()-t;
 const stats={draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,width:(gl.drawingBufferWidth??gl.canvas.width),height:(gl.drawingBufferHeight??gl.canvas.height)};if(!stats.draws||!stats.triangles||stats.width<2||stats.height<2)throw Error('当前视口尚无有效三维首帧');bootStatus.frame=stats;await bootFrameWait(gl);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(revision!==viewportRevision)continue;
 bootStatus.firstPresented=true;bootStatus.phase='interactive';bootStatus.viewportRevision=revision;bootStatus.presentedViewportRevision=revision;bootStatus.resizeFrame={revision,width:stats.width,height:stats.height};markBoot('firstPresented');break;}}
 catch(e){bootStatus.phase='error';bootStatus.error=e.message;$('loading').textContent='三维首帧未能显示：'+e.message;throw e;}
 finally{initialFrameWaiting=false;}
}
let photoFrameWaiting=false;
function markPhotoFrame(){const e=window.ep07;if(!e||e.photoState!=='prepared'||photoFrameWaiting)return;photoFrameWaiting=true;const revision=viewportRevision;bootFrameWait(renderer.getContext(),false).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))).then(()=>{if(e.photoState==='prepared'&&revision===viewportRevision){e.photoState='complete';markBoot('photoPresented');}else lastInput=performance.now()}).catch(err=>{e.photoState='fallback';e.photoResult={...e.photoResult,frameError:err.message};markBoot('photoFallback')}).finally(()=>{photoFrameWaiting=false});}
// A resized drawing buffer is not a presented frame until its actual GPU
// work completes and the browser has had two rendering opportunities.
// One in-flight fence owns its revision; newer sizes coalesce and retry.
let resizePresentFlight=null,resizeFailedRevision=-1;
function resizeGLCheck(gl){if(renderer.isSoftware38)return;if(gl.isContextLost?.())throw Error('WebGL 上下文已丢失');const err=gl.getError();if(err!==gl.NO_ERROR)throw Error('WebGL resize render error: 0x'+err.toString(16));}
function resizePresentationFrames(){return new Promise((resolve,reject)=>{let a=0,b=0;const timeout=setTimeout(()=>{cancelAnimationFrame(a);cancelAnimationFrame(b);reject(Error('Resize compositor 未在120秒内完成呈现机会'));},120000);a=requestAnimationFrame(()=>{b=requestAnimationFrame(()=>{clearTimeout(timeout);resolve();});});});}
function resizeFailure(revision,err){if(revision!==viewportRevision)return;resizeFailedRevision=revision;bootStatus.resizeError=err.message;bootStatus.resizePending=true;}
function markResizeFrame(){
 if(!bootStatus.resizePending||resizePresentFlight||resizeFailedRevision===viewportRevision||initialFrameWaiting)return;
 const gl=renderer.getContext(),revision=viewportRevision,width=(gl.drawingBufferWidth??gl.canvas.width),height=(gl.drawingBufferHeight??gl.canvas.height);
 const flight={revision,width,height};resizePresentFlight=flight;
 (async()=>{try{
  resizeGLCheck(gl);if(width<2||height<2||!renderer.info.render.calls||!renderer.info.render.triangles)throw Error('Resize 缓冲区无有效三维帧');
  await bootFrameWait(gl,false);if(revision!==viewportRevision)return;resizeGLCheck(gl);
  await resizePresentationFrames();if(revision!==viewportRevision||width!==(gl.drawingBufferWidth??gl.canvas.width)||height!==(gl.drawingBufferHeight??gl.canvas.height))return;resizeGLCheck(gl);
  bootStatus.resizePending=false;bootStatus.presentedViewportRevision=revision;bootStatus.resizeFrame={revision,width,height};delete bootStatus.resizeError;markBoot('lastResizeRendered');markBoot('lastResizePresented');
 }catch(e){resizeFailure(revision,e);}finally{
  if(resizePresentFlight===flight)resizePresentFlight=null;
  if(bootStatus.resizePending&&revision!==viewportRevision&&window.ep07?.pauseRender)redrawAfterResize();
 }})();
}
function redrawAfterResize(){
 if(resizeRedrawPending||resizePresentFlight||resizeFailedRevision===viewportRevision||!bootStatus.resizePending)return;
 resizeRedrawPending=true;requestAnimationFrame(()=>{resizeRedrawPending=false;if(!window.ep07?.ready||initialFrameWaiting||!bootStatus.resizePending||resizePresentFlight||resizeFailedRevision===viewportRevision)return;
  const gl=renderer.getContext();try{resizeGLCheck(gl);draw38(cam);markResizeFrame();markPhotoFrame();}catch(e){resizeFailure(viewportRevision,e);}
 });
}
renderer.setClearColor(0x78919b);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.00;renderer.shadowMap.enabled=!light38;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;view.prepend(renderer.domElement);scene.fog=new T.FogExp2(0xa8b8c1,.00130);const cam=new T.PerspectiveCamera(52,1,.08,2600);let adaptiveScale=1,mode='upper', camKey='dock',selected=1,target=V(0,0,0),quality=light38?'fast':requestedQuality48==='high'?'high':'auto',lastInput=performance.now(),drag=null,playing=false,automatic=true,routeOn=false,peopleOn=!liteMode,dive=null,viewFree=false;await stage48('准备船体与海面材质');
if(!liteMode&&!renderer.isSoftware38&&stream48){
 await stream48.prepare('pbr');window.EP07Prefill48=stream48.take('pbr')?.maps;
 stream48.prepare('coast');
}
let mats=createMats(),helpers=sceneHelpers,ctx={THREE:T,renderer,scene,mats,helpers};
delete window.EP07Prefill48;
const hemi=new T.HemisphereLight(0xdce9f6,0x8d918a,light38?.70:.50);scene.add(hemi);const hemiB=new T.HemisphereLight(0xdce9f6,0x8d918a,light38?.70:.50);hemiB.position.set(0,-1,0);scene.add(hemiB);const sun=new T.DirectionalLight(0xfff1dc,2.72);sun.position.set(90,170,-50);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:2,far:350});sun.shadow.normalBias=.035;scene.add(sun,sun.target);const underside=new T.DirectionalLight(0xfff1dc,2.72);underside.position.set(-65,-125,-55);scene.add(underside);
const cloudMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,t=0.;for(int i=0;i<5;i++){t+=a*n(p);p=p*2.08+3.17;a*=.52;}return t;}void main(){vec3 d=normalize(v);float yy=abs(d.y);vec2 p=d.xz/(.2+yy)*3.;float c=fb(p);vec3 hi=mix(vec3(.115,.225,.335),vec3(.62,.69,.72),smoothstep(.28,.72,c));vec3 lo=vec3(.39,.48,.54);vec3 rgb=mix(lo,hi,pow(yy,.48));gl_FragColor=vec4(rgb,1.); #include <tonemapping_fragment> #include <colorspace_fragment>}`.replaceAll(' #include','\n#include')});const sky=new T.Mesh(new T.SphereGeometry(1800,48,24),cloudMat);scene.add(sky);ctx.sky=sky;
// Procedural overcast lighting probe for painted steel, glass and worn metal.
const envCanvas=document.createElement('canvas');envCanvas.width=256;envCanvas.height=128;let ex=envCanvas.getContext('2d'),grad=ex.createLinearGradient(0,0,0,128);grad.addColorStop(0,'#a3b6c2');grad.addColorStop(.42,'#c9d2d3');grad.addColorStop(.50,'#9caeb0');grad.addColorStop(.58,'#5a7579');grad.addColorStop(1,'#8ea9b3');ex.fillStyle=grad;ex.fillRect(0,0,256,128);for(let i=0;i<40;i++){ex.fillStyle='rgba(235,240,238,.09)';ex.beginPath();ex.ellipse((i*73)%256,(i*29)%60,15+(i%6)*3,4+(i%5),0,0,Math.PI*2);ex.fill()}let envTex=new T.CanvasTexture(envCanvas);envTex.colorSpace=T.SRGBColorSpace;envTex.mapping=T.EquirectangularReflectionMapping;function setHarborProbe49(){
 if(renderer.isSoftware38||scene.environment)return;
 try{let pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(envTex).texture;pm.dispose()}catch(e){console.warn('IBL fallback',e.message)}
}
if(!light38&&!liteMode)setHarborProbe49();
// Distant three-part coast; separate positive/negative gravity geometry.
await stage48('铺设海岸');
const backdrop=window.buildEP07OuterCoast(T);scene.add(backdrop);
const upperGroup=new T.Group(),lowerGroup=new T.Group(),worksGroup=new T.Group();scene.add(upperGroup,lowerGroup,worksGroup);Object.assign(ctx,{upperGroup,lowerGroup,worksGroup});
const R=410,st=[];for(let i=0;i<6;i++){let a=Math.PI/2-i*Math.PI/3,px=Math.cos(a)*R,pz=Math.sin(a)*R,yaw=Math.atan2(Math.cos(a),Math.sin(a)),up=new T.Group(),dn=new T.Group(),mg=new T.Group();for(let g of [up,dn,mg]){g.position.set(px,0,pz);g.rotation.y=yaw}upperGroup.add(up);lowerGroup.add(dn);worksGroup.add(mg);st.push({id:i+1,a,yaw,up,dn,mg,loaded:false})}
// Keep geometry and physical nav identity resident. Serialize photograph
// application and catch faces created while the asynchronous boot pass awaits
// decoded textures; never dispose shared island cache or active anchors.
const photoFaceQueue=new Set(),photoFaceReports=new Map();let photoDrainBusy=false,photoDrainPromise=null,photoModulesReady=false,photoInitialComplete=false,photoHadFailure=false;
function enqueuePhotoFace(g){if(renderer.isSoftware38)return;photoFaceQueue.add(g);if(photoModulesReady){if(window.ep07?.photoState!=='fallback')window.ep07.photoState='loading';void drainPhotoFaces();}}
function finishPhotoFaces(){
 if(renderer.isSoftware38||!photoInitialComplete||photoFaceQueue.size)return;
 window.ep07.photoState=photoHadFailure?'fallback':'prepared';
 if(photoHadFailure)$('materialStatus').textContent='部分摄影材质未能加载，保留原程序材质';
 lastInput=performance.now();
}
function drainPhotoFaces(){
 if(photoDrainPromise)return photoDrainPromise;
 if(!photoModulesReady)return Promise.resolve();
 photoDrainBusy=true;
 photoDrainPromise=(async()=>{
  while(photoFaceQueue.size){
   const g=photoFaceQueue.values().next().value;
   await waitForPhotoIdle();
   if(!g.parent){photoFaceQueue.delete(g);continue;}
   let rock=null,planks=null,error=null;
   try{
    rock=await window.EP07PhotoRock?.apply(g,{beforeApply:waitForPhotoIdle});
    await waitForPhotoIdle();
    planks=await window.EP07PhotoPlanks?.apply(g,{THREE:T,beforeApply:waitForPhotoIdle});
   }catch(e){error=e.message;photoHadFailure=true;console.warn('EP07 per-face photograph fallback',e.message);}
   photoFaceReports.set(g.uuid,{face:g.name,rock,planks,error});
   window.ep07.rockResult=[...photoFaceReports.values()].map(q=>q.rock);
   window.ep07.plankResult=[...photoFaceReports.values()].map(q=>q.planks);
   window.ep07.photoFaceResults=[...photoFaceReports.values()];
   photoFaceQueue.delete(g);
  }
 })().finally(()=>{photoDrainBusy=false;photoDrainPromise=null;finishPhotoFaces();if(photoFaceQueue.size)void drainPhotoFaces();});
 return photoDrainPromise;
}
let overviewToken=0;
function invalidateOverview(){overviewToken++;}
async function gradualOverview(){if(sessionKind==='formal'){toast('正式试炼不开放全环勘景。');return false;}playing=false;if(mode!=='upper')changeMode('upper');const token=++overviewToken;try{for(let i=1;i<=6;i++){if(token!==overviewToken)return false;if(st[i-1].loaded)continue;toast('正在准备总览实体场景 '+i+'/6');await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));if(token!==overviewToken)return false;await prepare48(i,()=>token===overviewToken);}if(token!==overviewToken)return false;setCamera('overview',true);refresh();return true;}catch(e){toast('总览加载未完成：'+e.message);return false;}}
function freezeShadows(g){g.traverse(o=>{if(o.isMesh&&!o.material?.transparent){o.castShadow=true;o.receiveShadow=true}})}
function makeFace(parent,id,face,obj){let g=obj.group||obj; if(face==='A')g.position.y+=1.25;else{g.rotation.z+=Math.PI;g.position.y-=2.45}parent.add(g);window.applyMaterialPass?.(g);enqueuePhotoFace(g);freezeShadows(g);return obj}
function mergeStaticDirect(group){if(!group)return;let buckets=new Map();for(let o of group.children.slice()){if(!o.isMesh||o.isInstancedMesh||o.material?.transparent||o.name||!o.visible||Array.isArray(o.material)||!o.geometry.attributes.position||!o.geometry.attributes.normal)continue;let k=o.material.uuid,a=buckets.get(k)||[];a.push(o);buckets.set(k,a)}for(let bucket of buckets.values()){if(bucket.length<3)continue;let verts=[],norm=[],uv=[],inds=[],off=0;for(let o of bucket){o.updateMatrix();let g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,m=o.matrix,nm=new T.Matrix3().getNormalMatrix(m);for(let j=0;j<pa.count;j++){let v=V(pa.getX(j),pa.getY(j),pa.getZ(j)).applyMatrix4(m),n=V(na.getX(j),na.getY(j),na.getZ(j)).applyMatrix3(nm).normalize();verts.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z);uv.push(ua?ua.getX(j):0,ua?ua.getY(j):0)}if(g.index)for(let i=0;i<g.index.count;i++)inds.push(g.index.getX(i)+off);else for(let i=0;i<pa.count;i++)inds.push(i+off);off+=pa.count;group.remove(o)}let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(verts,3));ge.setAttribute('normal',new T.Float32BufferAttribute(norm,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(inds);ge.computeBoundingSphere();let mm=new T.Mesh(ge,bucket[0].material);mm.castShadow=mm.receiveShadow=true;group.add(mm)}}
function batchRecursive(g){g.children.slice().forEach(o=>{if(o.isGroup)batchRecursive(o)});mergeStaticDirect(g)}
const inspectionCarrier=window.EP07InspectionCarrier?.create(T);let inspectionPlayback=null,inspectionDirector=null,paperDirector=null,paperFollow=false,paperShot='',paperCameraInternal=false,stage2Preview=false,stage2Face='A',stage2Follow=false,stage2Shot='mirror',stage2CameraInternal=false;
function pierEyes38(T,st){
 const V=(...x)=>new T.Vector3(...x),m=st.m,root=m.group,heads=[];
 for(let k of [1,-1]){
  const y=k===1?1.25:-2.45;
  let [at,dir,base,angle]=[
   [[1.11,y-k*.94,9.65],[0,y-k*.415,8.93],[1.00,y-k*.13,9.65],45],
   [[-1.64,y+k*1.43,9.38],[-1.08,y+k*.96,8.27],[-1.085,y+k*.97,9.38],52],
   [[-1.283,y-k*.036,8.435],[-1.263,y-k*.26,8.235],[-1.085,y-k*.1,8.435],42],
   [[1.715,y-.39*k+.235,20.321],[1.71,y-.39*k+.034,20.36],[1.43,y-.39*k+.09,20.24],64],
   [[-1.87,y+k*1.23,9.14],[-.84,y+k*.98,8.32],[-1.085,y+k*.97,9.14],59],
   [[-2.02,y+k*.65,8.25],[-1.29,y+k*.39,7.48],[-1.085,y+k*.55,8.25],60]
  ][st.id-1];
  const parent=st.id===4?root:(k===1?m.upper:m.lower).pieces[2],toLens=p=>{let q=V(...p);if(st.id!==4){q.z-=7+13/6;q.y=(q.y-y)*k;q.x*=k;}return q};
  const pos=toLens(at),mount=toLens(base),look=toLens(dir);
  // Sightline anchors deliberately add no invented on-island hardware.
  let camera=new T.PerspectiveCamera(angle,2,.034,48);
  heads.push({camera,k,parent,pos,look,resolve(){camera.position.copy(parent.localToWorld(pos.clone()));camera.up.set(0,k,0);let t=parent.localToWorld(look.clone());camera.lookAt(t);camera.updateMatrixWorld(true);return t}});
 }
 return heads;
}
// Retired virtual observation feeds; sightline markers above are audit cameras only.

// In-progress objects stay detached. Sync callers may take over an iterator,
// for example when the physical voyage reaches a station before a preview.
const jobs48=new Map();
function* build48(s){
 const id=s.id;
 const a=yield* window.EP07IslandSteps48(ctx,id,'A');
 yield '下层岛岸';
 const b=yield* window.EP07IslandSteps48(ctx,id,'B');
 yield '桥梁与作业设备';
 return assemble48(s,a,b);
}
function job48(s){
 if(!jobs48.has(s.id))jobs48.set(s.id,{it:build48(s)});
 return jobs48.get(s.id);
}
function advance48(j,s){
 try{const result=j.it.next();if(result.done)jobs48.delete(s.id);return result}
 catch(e){jobs48.delete(s.id);throw e}
}
function loadStation(id){
 const s=st[id-1];if(!s||s.loaded)return s;
 const j=job48(s);while(!s.loaded)if(advance48(j,s).done)break;
 return s;
}
async function prepare48(id,keep=()=>true){
 const s=st[id-1];if(!s)return false;
 if(s.loaded)return true;
 const j=job48(s);building48++;
 try{
  await stage48('准备'+names[id-1]+' · 上层岛岸');
  if(!keep())return false;
  const upper=stream48?.prepare(id+'A'),lower=stream48?.prepare(id+'B');
  await upper;
  let then=performance.now();
  while(!s.loaded){
   if(!keep()||parked48)return false;
   const step=advance48(j,s);if(step.done)break;
   if(step.value){
    progress48('准备'+names[id-1]+' · '+step.value);
    if(step.value==='下层岛岸')await lower;
   }
   if(step.value||performance.now()-then>=12){await yield48();then=performance.now()}
  }
  return s.loaded;
 }finally{if(--building48===0&&window.ep07?.ready)progress48('')}
}

function assemble48(s,a,b){const id=s.id;s.A=makeFace(s.up,id,'A',a);s.B=makeFace(s.dn,id,'B',b);if(id===1&&window.EP07OpeningWaterGate){s.mg.updateWorldMatrix(true,false);const g=EP07OpeningWaterGate.build(T,s.mg,{wood:mats.wood,steel:mats.steel});s.A.group.attach(g.getObjectByName('upper real water-entry flight'));s.B.group.attach(g.getObjectByName('lower real water-entry flight'));g.removeFromParent();}s.m=buildMechanisms(ctx,id);s.eyes38=pierEyes38(T,s);if(id===5||id===6)inspectionCarrier?.register(id,s.m);if(id===6&&s.m.paperReturn){const c=s.m.paperReturn.mountControl(ship,[-.915,2.28,6.52],null,.147);if(c)c.root.visible=false;}let spine=new T.Group();spine.name='双重力共用岸台承重';for(let x of [-1.15,1.15])for(let z of [20.8,22.4])helpers.box(spine,.22,3.7,.24,x,-.60,z,mats.iron);for(let z of [20.8,22.4]){helpers.bar(spine,[-1.15,-2.20,z],[1.15,1.02,z],.065,mats.steel);helpers.bar(spine,[1.15,-2.20,z],[-1.15,1.02,z],.065,mats.steel)}s.mg.add(spine);for(let lane of [s.m.upper,s.m.lower]){mergeStaticDirect(lane?.bank);for(let p of lane?.pieces||[]){window.EP07PBR?.finishLeaf49?.(p);mergeStaticDirect(p)}}s.mg.add(s.m.group||s.m);window.applyMaterialPass?.(s.mg);s.passengerLocalBatch=window.EP07ExactLocalBatch?.passenger(T,s.m);let guides=new T.Group();guides.name='双方独立动线';for(let [y,sg] of [[1.25,1],[-2.45,-1]]){let pts=[[3.75,2.25],[3.75,5.48],[3.85,6.53],[3.85,8.05],[1.96,8.05],[0,8.05]].map(([x,z])=>V(x,y+sg*.09,z));guides.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xe0c78e})));let senderpts=[[-10,2.25],[-3.09,2.25],[-3.09,3.24],[-2.86,3.84],[-2.70,4.57],[-2.4,5.23]].map(([x,z])=>V(x,y+sg*.08,z));guides.add(new T.Line(new T.BufferGeometry().setFromPoints(senderpts),new T.LineBasicMaterial({color:0x91cfbe})));}guides.visible=false;s.mg.add(guides);s.guides=guides;freezeShadows(s.mg);if(id===4&&window.installEP07MechanismStatic)s.farMechanism=installEP07MechanismStatic(T,s.m);s.loaded=true;return s}
if(stream48){
 ctx.takeTerrain48=(id,face)=>stream48.take(id+face);
 if(renderer.isSoftware38){
  ctx.hullPixels48={w:1,h:1,c:new Uint8Array([50,87,109,255]),arm:new Uint8Array([255,150,0,255])};
  stream48.discardTextures();
 }else{await stream48.prepare('hull');ctx.hullPixels48=stream48.take('hull')}
}
await stage48('构建蓝船');
markBoot('shipBuildStart');const shipObj=await ship48(ctx);markBoot('shipBuildDone');window.EP07Stage2Inscription?.attachShip(T,shipObj.group||shipObj);const keyHost=shipObj.group||shipObj;if(!keyHost.getObjectByName('ship.upper.aft_key_station')){let k=new T.Group();k.name='ship.upper.aft_key_station';k.position.set(-11.05,1.25,2.23);keyHost.add(k)}await stage48("安装船舱道具");
const heroObj=upgradeShipProps(ctx,shipObj);
window.EP07Cabin49.install(T,shipObj,ctx);
for(let name of ['hero.storage_cabinet','ship.cabinet_bird']){let o=heroObj?.group?.getObjectByName(name);if(o)o.position.x-=.5}heroObj?.fitDeckSupports?.();const ship=shipObj.group||shipObj;scene.add(ship);window.applyMaterialPass?.(ship);freezeShadows(ship);const hullFrame=ship.getObjectByName("ship.v6.physical_hull_center")||ship,shipOffset=shipObj.anchors.physicalCenterLocal?.[2]||0,shipLength=shipObj.anchors.shipLength,shipBeam=shipObj.anchors.shipBeam;
const tableKeys=[];ship.traverse(o=>{if(/^ship\.key_[1-6]$/.test(o.name))tableKeys.push(o)});const keyHomes=new Map(tableKeys.map(k=>[k,{parent:k.parent,position:k.position.clone(),quaternion:k.quaternion.clone(),scale:k.scale.clone()}]));let directorHeldK4=null,directorK2=null;
function restoreDirectorK2(){if(!directorK2)return;const {key,children}=directorK2,h=keyHomes.get(key);for(const [o,v] of children)o.visible=v;h.parent.add(key);key.position.copy(h.position);key.quaternion.copy(h.quaternion);key.scale.copy(h.scale);key.visible=false;directorK2=null;}
function stage2K2AtActualSlot(s,actor,pose){
 // Never display a duplicate transit key; only pre-submit native K2, never
 // in formal mode, recipient side, or after the 194s capture event.
 const k=s.keys?.find(k=>k.id==='K2');if(!(stage2Allowed()&&stage2Preview&&actor.name==='orig:zhou'&&pose.phase==='hold-private-desk'&&s.elapsed<194&&k?.holder==='zhou'&&k.status==='held'))return false;
 const key=tableKeys.find(k=>k.userData.keyIndex===2),ring=key?.getObjectByName('key.grip'),p=pose.handTargets?.L;if(!key||!ring||!p)return false;
 const w=ship.localToWorld(V(...p)),err=castFactory.contactError(actor,w,'L');if(err>.035)return false;
 if(!directorK2){let children=new Map();key.traverse(o=>{if(o.isMesh&&!o.name.startsWith('Key.')){children.set(o,o.visible);o.visible=false;}});directorK2={key,children};ship.add(key);}
 key.quaternion.setFromAxisAngle(V(0,0,1),Math.PI);key.position.copy(V(...p)).sub(ring.position.clone().applyQuaternion(key.quaternion));key.visible=true;return true;
}
function restoreDirectorK4(){if(!directorHeldK4)return;const k=directorHeldK4,h=keyHomes.get(k);h.parent.add(k);k.position.copy(h.position);k.quaternion.copy(h.quaternion);k.scale.copy(h.scale);directorHeldK4=null;}
function directorHoldK4(k,rig){const grip=k.getObjectByName('key.grip');if(!grip)return false;const palm=rig.handR,palmGroup=palm.parent;if(k.parent!==palmGroup)palmGroup.attach(k);k.quaternion.identity();
 // Keep original physical key scale in the actor's uniformly scaled rig.
 const physicalScale=keyHomes.get(k).scale,palmWorld=palmGroup.getWorldScale(V(1,1,1));k.scale.copy(physicalScale).divide(palmWorld);
 k.position.copy(palm.position).sub(grip.position.clone().multiply(k.scale));k.visible=true;directorHeldK4=k;return true;
}
const cabinLights=[];for(let sign of [1,-1])for(let [x,z,power] of [[-10.95,-.28,7.6],[-7.85,.28,6.5],[-4.75,-.28,7.4],[-1.65,.28,6.7],[1.05,-.28,7.3],[4.55,.28,6.8]]){let l=new T.PointLight(0xeee7d8,power,4.0,2);l.position.set(x,(sign===1?1.25:-2.45)+sign*2.13,shipOffset+z);l.visible=false;ship.add(l);cabinLights.push({light:l,sign})}
for(let sign of [1,-1])for(let [x,z,power] of [[-10.75,1.85,8],[-8.10,1.85,8],[-5.45,1.85,8],[-10.75,-1.85,8],[-8.10,-1.85,8],[-5.45,-1.85,8],[-1.35,2.35,12],[1.50,2.35,12],[-2.4,3.55,12]]){let l=new T.PointLight(0xece9d9,power*.86,3.8,2);l.position.set(x,(sign===1?1.25:-2.45)+sign*2.15,z+shipOffset);l.visible=false;ship.add(l);cabinLights.push({light:l,sign})}
await stage48("安装暗箱与镜面机构");
const darkboxes=[];for(let sign of [1,-1]){let o=buildDarkBox({...ctx,darkboxBackWall:true});let g=o.group;g.position.set(-2.4,sign===1?1.25:-2.45,5.9);g.rotation.y=Math.PI;if(sign===-1)g.scale.y=-1;ship.add(g);window.applyMaterialPass?.(g);for(let child of g.children){if(child.isGroup&&child.name!=='continuous_steel_counter')batchRecursive(child)}freezeShadows(g);darkboxes.push(o)};const centralTransfer=window.EP07CentralTransfer?.build(ctx,shipObj,darkboxes);window.EP07PBR?.finishTransfer?.(centralTransfer?.group);const recipientGrips41=window.EP07RecipientGripsV41?.install(T,{ship:shipObj,transfer:centralTransfer});const opticPorts40=window.EP07OpticalPortsV40?.install(T,{ship:shipObj,rooms:darkboxes});
// Identical fixed task lights, screwed to the actual 2.06m receiving-room
// header on both gravity faces. They carry no game information and cannot
// reveal which physical output is active. Avoid computing offscreen lights.
const receiverTaskLights41=(()=>{
 const groups=[],mat=new T.MeshStandardMaterial({color:0x52636a,roughness:.62,metalness:.58}),lens=new T.MeshStandardMaterial({color:0xe9e1cf,roughness:.43,metalness:0,emissive:0xf8e9d2,emissiveIntensity:.75});
 const screwMat=new T.MeshStandardMaterial({color:0x8f9593,roughness:.48,metalness:.78});
 for(const sign of [1,-1])for(const x of [-.45,.45]){
  const deck=sign>0?1.25:-2.45,g=new T.Group();g.name='sealed receiver task light actual header mount';ship.add(g);g.position.set(x,deck+sign*2.06,6.8275);g.scale.y=sign;
  const box=(n,pos,size,m)=>{const q=new T.Mesh(new T.BoxGeometry(...size),m);q.name=n;q.position.set(...pos);q.castShadow=q.receiveShadow=true;g.add(q);return q;};
  box('bolted header backplate',[0,0,.012],[.28,.09,.024],mat);
  for(const sx of [-1,1]){const q=new T.Mesh(new T.CylinderGeometry(.009,.009,.014,10),screwMat);q.name='actual M6 fastening';q.position.set(sx*.116,0,.031);q.rotation.x=Math.PI/2;g.add(q);}
  box('sealed steel cantilever arm',[0,.005,.106],[.072,.045,.17],mat);
  box('weatherproof cast task light body',[0,-.008,.205],[.27,.071,.115],mat);
  box('recessed frosted lens',[0,-.045,.205],[.23,.012,.088],lens);
  const l=new T.PointLight(0xf6ebd7,22,2.7,2);l.position.set(0,-.075,.205);l.visible=false;g.add(l);groups.push({g,l,sign});
 }
 return groups;
})();
let opticPreview40=null,lensPreview41=null,lensAction41=null,lensPose41=null;let phoneBatches=null,farStatic=null,fixedLocalBatch=null,lastLocalBatchCheck=0;const grounding=window.applyContacts?.(shipObj,{extraGroups:[...darkboxes.map((d,i)=>({group:d.group,face:i===0?'A':'B'})),{group:heroObj.group,face:'A'}],strength:.95});const shipFrame=new T.Group();scene.add(shipFrame);
await stage48('准备海面与白船');
ctx.waterOptions={maxReflection:960,reflectionScale:.65};ctx.renderReflectionCamera=(vc,side)=>draw38(vc,side);const water=buildWater(ctx);water.sea?.material?.uniforms?.uHorizon?.value?.setRGB(.39,.48,.54);if(water.group)scene.add(water.group);
const whiteObj=EP07ReturnShipV61.build(T),whiteBoat=whiteObj.group;scene.add(whiteBoat);freezeShadows(whiteBoat);whiteBoat.visible=false;let whiteBoarding=null,whiteVisualEpoch=null,whiteVisualAt=0,navEpoch=0,whiteVisualMoving=false,whiteDirectorDeparture=false;
const routeLayer=new T.Group();scene.add(routeLayer);const whiteDockZ=shipObj.anchors.returnGate[2]-(whiteObj.anchors.gangwayBase[2]+2.10);const boardRoute=new T.Line(new T.BufferGeometry().setFromPoints([V(0,1.37,shipOffset),V(0,1.37,shipObj.anchors.returnGateCabin[2]),V(0,1.37,shipObj.anchors.returnGate[2]),V(0,1.37,whiteDockZ)]),new T.LineBasicMaterial({color:0xe8b66b}));boardRoute.visible=false;ship.add(boardRoute);for(let i=0;i<6;i++){let pts=[];for(let j=0;j<=30;j++){let a=st[i].a-j*Math.PI/90;pts.push(V(R*Math.cos(a),.35,R*Math.sin(a)))}let line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x9ed6cb}));routeLayer.add(line)}routeLayer.visible=false;
// Reuse the exact EP02 V18 character rig and costumes. One factory caches
// geometry; each original and mirror has independent physical transform/pose.
await stage48('装配人物动作');
const castFactory=window.EP07Characters?.create(T);ctx.castFactory=castFactory;
if(!castFactory)throw new Error('未加载EP02原人物资产 characters.js');
const figureGroup=new T.Group();scene.add(figureGroup);
function person(k=0,identity=null){const who=identity||EP07Game.PLAYERS[k]?.id;if(!who)throw Error('未知角色');return castFactory.make(who);}
let ppl=[];const actorCount=liteMode?6:12;for(let i=0;i<actorCount;i++){let id=EP07Game.PLAYERS[i%6].id,p=person(i%6,(liteMode?'orig:':i<6?'orig:':'mirror:')+id);figureGroup.add(p);ppl.push(p);
 if((i+1)%2===0&&i+1<actorCount)await yield48();
}figureGroup.visible=peopleOn;let inspectionLin=null;try{inspectionLin=window.EP07InspectionLin?.create({THREE:T,carrier:inspectionCarrier,cast:castFactory,actor:ppl.find(g=>g.name==='orig:lin')});}catch(e){if(!liteMode)throw e;console.warn('Lite inspection-lin skipped:',e.message)}let lastLinFrame=0,inspectionLinState=null;const waistClips=ppl.filter(p=>p.userData?.characterId==='zhou').map(p=>window.EP07Stage2WaistClip?.attach(T,p)).filter(q=>q?.ok);for(const q of waistClips)q.group.visible=false;
await stage48('核对舱位与登船路线');
const preflight=window.EP07PreflightStory?.install({THREE:T,shipObj,heroObj,castFactory,actors:ppl});let scanIndex=null,predictionPreview=false;
function castAtLaunch51(){
 if(query48.has('people'))return query48.get('people')!=='0';
 try{return new URLSearchParams(window.parent.location.search).get('people')!=='0'}catch{return true}
}
let showCast49=!liteMode&&castAtLaunch51(),maskBusy49=false;
let preferredCast49=showCast49,airOn49=true,focusOn49=false,castReport49={};
const cinema49=window.EP07Cinema49?.({T,scene,cam,renderer,sun,underside,hemi,hemiB,sky,water});
const sound49=window.EP07Harbor49?.({T,cam,ship});
function withCast49(draw){
 if(showCast49||maskBusy49)return draw();
 maskBusy49=true;
 const hidden=[];
 const hide=o=>{if(o?.visible){o.visible=false;hidden.push(o);}};
 let pane,glazing,receiver,receiverPose,lead,extendedLead;
 try{
  hide(figureGroup);hide(walkActors);hide(directorK2?.key);hide(directorHeldK4);hide(stage5MemoryRun?.key);
  // Markup and the freely posed key are independent of the rigs. A key
  // resting on the rack or clamped in the shuttle keeps its physical parent.
  hide(routeLayer);hide(boardRoute);hide(run38?.trail);
  for(const island of st)hide(island.guides);
  for(const key of tableKeys)if(key.parent===ship)hide(key);
  for(const side of ['A','B']){
   const cargo=st[5]?.[side]?.cargoDemo;
   if(cargo?.warehouseQA&&cargo.inspect().owner==='operator')hide(cargo.warehouseQA.crate);
  }
  // Keep the actual glass and its frame. The shader on face +Z requests
  // a separate scene containing people, outside the main scene traversal.
  pane=stage5MemoryRun?.fx?.pane;
  if(Array.isArray(pane?.material)&&pane.material[4]?.name==='same pane actual bounded memory optical imprint'){
   glazing=pane.material;pane.material=glazing[0];
  }
  // Seat the receiver and its original cord together for this draw only.
  // Keep the actor's grip target, elapsed time and active geometry intact.
  const call=cabinPhonePreview;
  if(call?.progress>0&&call.restCord){
   receiver=call.phone.getObjectByName('phone.handset');
   lead=call.phone.getObjectByName('phone.hanging_coiled_cable');
   if(receiver&&lead){
    receiverPose=[receiver.position.clone(),receiver.quaternion.clone()];extendedLead=lead.geometry;
    receiver.position.set(0,0,0);receiver.quaternion.identity();lead.geometry=call.restCord;
    receiver.updateWorldMatrix(true,true);
   }
  }
  // Workers are instantiated on demand outside the cast group. The optical
  // memory, the film silhouette and the drop on a sleeve have separate roots.
  scene.traverseVisible(o=>{
   const n=o.name||'';
   if(o.userData?.characterId||o.userData?.castSource||(n==='S2 actual sleeve wet contact and released water'&&window.ep07.wetRailV46?.status?.phase!=='rail_bead')||
     n==='finite transparent film-free memory on physical pane'||n==='film_actual_profile_projected_on_only_reverse'||
     /^(?:orig|mirror):/.test(n))hide(o);
  });
  castReport49={maskedRoots:hidden.length};
  return draw();
 }finally{
  for(const o of hidden)o.visible=true;
  if(glazing)pane.material=glazing;
  maskBusy49=false;
  if(receiverPose){
   receiver.position.copy(receiverPose[0]);receiver.quaternion.copy(receiverPose[1]);
   lead.geometry=extendedLead;receiver.updateWorldMatrix(true,true);
  }
 }
}
function displayCast49(){
 for(const id of ['figures','castQuick']){const b=$(id);if(!b)continue;
  b.textContent=showCast49?'隐藏人物':'显示人物';b.classList.toggle('active',showCast49);
  b.setAttribute('aria-pressed',String(showCast49));b.disabled=sessionKind==='formal';
 }
}
function chooseCast49(show){
 if(sessionKind==='formal')return false;
 preferredCast49=!!show;applyCastPreference49();return true;
}
function applyCastPreference49(){
 // Formal trials require actors, but must not overwrite the director's preference.
 showCast49=sessionKind==='formal'||preferredCast49;
 castReport49={};displayCast49();
 renderer.shadowMap.needsUpdate=true;water.setReflection?.(quality!=='fast');
 if(water.sea?.material?.uniforms?.uHasReflection)water.sea.material.uniforms.uHasReflection.value=0;
 lensPreview41?.invalidateDynamicFrame?.();
 st[5]?.m?.anchors?.s6BeamInspection47?.clearViews?.();
 lastInput=performance.now();return true;
}
let held=false,game=new EP07Game({auto:true,variant:'v3'});game.seek(8,{replay:true});let state=game.currentState(),lastTick=performance.now(),version='v3';window.ep07={scene,renderer,cam,st,...(new URLSearchParams(location.search).get("qa")==="1"?{game}:{}),water,ship,whiteBoat,getState:()=>sessionKind==="director"?game.directorState():game.publicState(),loadStation,setCamera,refresh,shipObj,whiteObj,grounding,tests:()=>typeof EP07Game.tests==='function'?EP07Game.tests():null};
window.ep07.getIslandWalkProvider=(station,face='A')=>{const q=st[Number(station)-1];return q?.[face==='B'?'B':'A']?.walkProvider||null;};
window.ep07.getIslandWalkManifest=(station,face='A')=>window.ep07.getIslandWalkProvider(station,face)?.manifest||null;
// Three independent local sessions; same engine instance preserves mounted nav
// references, but histories are deep-cloned and never merged across scopes.
let sessionKind='director';const sessionStore=new Map();
const sessionKey=(kind= sessionKind)=>'ep07-v61|'+version+'|'+kind;
let activePrivateReplay=null;function stopPrivateReplay(){const q=activePrivateReplay;activePrivateReplay=null;if(!q)return;try{q.src.onended=null;q.src.stop()}catch(_){}try{q.ac.close()}catch(_){}}
function formalSenderSeat(kind=sessionKind,walk=window.ep07?.walk){return kind!=='formal'||(walk?.active===true&&walk.playerSeat?.()==='sender');}
function enterScope(kind,opts={}){
 if(window.ep07?.islandWalk?.watergateActive){toast('先完成当前水幕换面并回到真实脚点。');return readState();}
 if(shuttlePreview){toast('请先完成实体暗箱校样并将真钥归位。');return readState();}
 if(sessionKind==='formal'&&kind!=='formal'&&walker?.formalRosterSnapshot?.()&&!readState().complete&&!readState().failed&&opts.abandonFormal!==true){toast('当前实体正式轮次不能仅保存规则后换场；请选择放弃后返回导演。');return readState();}
 stopPrivateReplay();window.ep07?.s1EvidenceReset?.();$('toast').classList.add('hide');
 if(kind!=='formal'){formalCustody?.disconnect?.();formalOpeningCertificate=null;formalOpeningActive=false;}
 if(walker?.active)walker.exit();if(window.ep07?.islandWalk?.active||window.ep07?.islandWalk?.pending)window.ep07.islandWalk.exit();
 stopEquipment(true);stopCabinPhonePreview();stopStage3Preview();stopStage5Preview();inspectionPlayback=null;inspectionDirector?.reset();inspectionCarrier?.reset();paperDirector?.stop();stopStage2Preview();cancelMirrorTour();playing=false;
 if(sessionKind==='formal'&&opts.abandonFormal===true)sessionStore.delete(sessionKey());else sessionStore.set(sessionKey(),game.checkpoint());sessionKind=kind;automatic=kind==='director';
 const saved=!opts.fresh&&sessionStore.get(sessionKey());
 if(saved)game.restoreCheckpoint(saved);else{game.reset({auto:automatic,variant:version});if(opts.at!=null&&kind!=='formal')game.seek(opts.at,{replay:opts.replay===true});}
 game.setAuto(automatic);navEpoch++;walker?.resetWorldScope?.();whiteVisualEpoch=null;whiteDirectorDeparture=false;state=readState();selected=getStation(state);
 if(kind==='formal'){walker?.resetSeatSide?.('original');$('actorSide').value='original';routeOn=false;routeLayer.visible=false;$('route').classList.remove('active');peopleOn=true;figureGroup.visible=true;drag=null;if(mode!=='upper')changeMode('upper',true);setCamera('dock',true);}
 applyCastPreference49();
 $('manual').textContent=kind==='director'?'进入正式试炼':'返回导演勘景';
 $('play').textContent=automatic?'▶ 剧情演示':'▶ 推进时间';
 return state;
}
window.ep07.sessionKind=()=>sessionKind;
window.ep07.inspectionLinState=()=>sessionKind==='director'?inspectionLinState:null;
window.ep07.getPublicState=()=>game.publicState();
window.ep07.getActorState=()=>formalSenderSeat()?game.actorState(sessionKind==='formal'?'original':$('actorSide').value):null;
window.ep07.getDirectorState=()=>sessionKind==='director'?game.directorState():null;
// Internal QA/debug only; never used by recipient-facing HUD.
window.ep07.getFormalQAState=()=>new URLSearchParams(window.location.search).get('qa')==='1'?(sessionKind==='formal'?game.checkpoint():sessionStore.get(sessionKey('formal'))??null):null;
const slots=$('slots');for(let i=0;i<6;i++){let el=document.createElement('span');el.textContent=String(i+1).padStart(2,'0');slots.append(el)}for(let i=0;i<6;i++){let b=document.createElement('button');b.className='station';b.dataset.station=i+1;b.innerHTML='<b>0'+(i+1)+'</b>'+names[i];b.onclick=()=>{if(window.ep07?.islandWalk?.active)window.ep07.walkToStation(i+1);else selectStation(i+1);};$('stations').append(b)}
// Independent, user-controlled demonstration of real environment machinery.
// It is never a third puzzle route; do not move cargo while a person is walking.
let equipmentRun=null;
function getEquipment(){const face=mode==='lower'?'B':'A',a=st[selected-1]?.[face];if(selected===3&&a?.netWashDemo)return{kind:3,item:a.netWashDemo};if(selected===4&&a?.factoryFlow)return{kind:4,item:a.factoryFlow};if(selected===6&&a?.cargoDemo)return{kind:6,item:a.cargoDemo};return null;}
function equipmentProgress(r,p){let result;if(r.kind===4)result=r.item.setProgress(p);else if(r.item.setProgress)result=r.item.setProgress(p);else result=r.item.seek?.(p*r.duration);if(result?.blocked){r.paused=true;toast(result.blocked);return false;}if(result?.phaseLabel&&r.phaseLabel!==result.phaseLabel){r.phaseLabel=result.phaseLabel;refresh();}return true;}
// Equipment framing is an interruptible director inspection, not a new rule/path.
function equipmentCamera(r){
 if(!r?.follow)return;const lower=mode==='lower',g=st[selected-1]?.[lower?'B':'A']?.group;if(!g)return;
 let p=r.kind===4&&r.item.inspectionQA?Math.min(1,r.elapsed/r.item.inspectionQA.oldTransport):r.elapsed/r.duration,v;
 if(r.kind===4&&!(v=r.item.cameraAt?.())){const x=lower?7:-3;
  // Physical lift, wheel, shaft and guarded rear chain occupy different rooms.
  // Deliberate director cuts disclose the real machinery rather than wall clipping.
  if(p<.68)v={eye:[80,16,70],target:[61,7.3,64.5],fov:52};
  else if(p<.78)v={eye:[x-14,8.5,27.5],target:[x+2,8.1,48.2],fov:52};
  else if(p<.86)v={eye:[x+5,13.5,51],target:[x,10.4,58],fov:54};
  else if(p<.96)v={eye:[x+6,16,67.8],target:[x,12.1,66.52],fov:52};
  else v={eye:[68,17,77],target:[52,13.5,64.5],fov:49};
 }else v=v||r.item.cameraAt?.();
 if(!v)return;g.updateWorldMatrix(true,false);cam.position.copy(g.localToWorld(V(...v.eye)));target.copy(g.localToWorld(V(...v.target)));cam.up.set(0,lower?-1:1,0);
 // Fit verified 1.6-aspect composition without squeezing on narrow mobile.
 cam.fov=Math.min(96,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(v.fov/2))*Math.max(1,1.6/Math.max(.30,cam.aspect)))));cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;
}
function releaseEquipmentCamera(){if(equipmentRun)equipmentRun.follow=false;}
function stopEquipment(reset=false){if(!equipmentRun)return;equipmentRun.item.pause?.();if(reset)equipmentProgress(equipmentRun,0);equipmentRun=null;}
function updateEquipment(dt){const r=equipmentRun;if(!r)return;const now=getEquipment();if(!automatic||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||now?.item!==r.item){stopEquipment(true);return;}if(r.paused)return;const nextElapsed=Math.min(r.duration,r.elapsed+Math.max(0,Math.min(.10,dt)));if(!equipmentProgress(r,nextElapsed/r.duration)){refresh();return;}r.elapsed=nextElapsed;equipmentCamera(r);lastInput=performance.now();if(r.elapsed>=r.duration){r.paused=true;r.ended=true;refresh();}}
function toggleEquipment(){const a=getEquipment();if(!a||!automatic||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||paperDirector?.active||inspectionDirector?.active)return false;playing=false;
 if(equipmentRun?.item===a.item&&!equipmentRun.ended){equipmentRun.paused=!equipmentRun.paused;refresh();return true;}
 stopEquipment(true);equipmentRun={...a,duration:Number(a.item.duration)||22,elapsed:0,paused:false,ended:false,follow:true};equipmentProgress(equipmentRun,0);
 const work=document.querySelector('[data-cam=work]');if(work)work.click();equipmentRun.follow=true;equipmentCamera(equipmentRun);renderer.shadowMap.needsUpdate=true;
 lastInput=performance.now();refresh();return true;}
window.ep07.equipmentDemo=toggleEquipment;
function selectStation(id,force=false){if(sessionKind==='formal'&&Number(id)!==getStation(readState())){toast('正式试炼只能观察当前实际船位；完整场景请返回导演。');return false;}invalidateOverview();if(!force&&(window.ep07?.walk?.active||window.ep07?.islandWalk?.active)){toast('实走中不能切站；退出实走后再勘景');return}if(id!==selected||automatic){stopEquipment(true);clearEvidencePlayback(permitExplicitCarrierCut(selected,id));}playing=false;selected=id;loadStation(id);if(automatic){let t=(id-1)*180+8;game.seek(t,{replay:true});state=game.currentState()}else toast('勘景切站不改变手动游戏时钟；当前真实船位仍由环线规则决定。');setCamera('dock',force);refresh()}
function local(s,v){return v.clone().applyAxisAngle(V(0,1,0),s.yaw).add(s.up.position)}
// One ship exterior entry: exact real geometry inspection poses, not image backplates.
const SHIP_EXTERIOR_VIEWS={side:{A:{eye:[0,2.60,-58],target:[0,2.15,2.25],fov:28,up:1},B:{eye:[0,-3.80,-58],target:[0,-2.65,2.25],fov:28,up:-1}},angle:{A:{eye:[33,6.50,-30],target:[0,2.10,2.25],fov:32,up:1},B:{eye:[33,-7.70,-30],target:[0,-2.65,2.25],fov:32,up:-1}},pad:{A:{eye:[-6.10,1.62,7.50],target:[-8.80,.79,6.691],fov:32,up:1},B:{eye:[-6.10,-2.73,7.50],target:[-8.80,-1.90,6.695],fov:32,up:-1}},passenger:{A:{eye:[7,3.28,10.8],target:[3.85,1.95,7.35],fov:51,up:1},B:{eye:[7,-4.48,10.8],target:[3.85,-3.15,7.35],fov:51,up:-1}}};
let shipExteriorKind='side',passengerView='towardShore';
function currentPassengerPose(){const s=readState();if(!automatic||!s.docked||getStation(s)!==selected||mode==='section')return null;const q=window.EP07PassengerCamera?.create(T,{shipObj,mechanism:st[selected-1]?.m,face:mode==='lower'?'B':'A',view:passengerView});return q?.ok?q:null;}
function fitShipFov(vfov,kind){const h=Math.tan(T.MathUtils.degToRad(vfov/2))*1.6,fit=T.MathUtils.radToDeg(2*Math.atan(h/Math.max(.30,cam.aspect)));cam.fov=(kind==='passenger'||kind==='pad')?Math.min(70,fit):fit;cam.updateProjectionMatrix();}
function dockPadReadable(){const x=readState(),t=(x.elapsed??0)%180;return x.docked&&getStation(x)===selected&&t>=.20&&t<=29.82;}
function shipInspectionPose(kind){let k=kind==='pad'&&!dockPadReadable()?'side':kind,face=mode==='lower'?'B':'A';return SHIP_EXTERIOR_VIEWS[k][face];}
function applyShipInspection(kind){const st0=readState(),pos=shipPos(st0);ship.position.set(pos.x,0,pos.z);ship.rotation.y=pos.yaw;ship.updateWorldMatrix(true,false);const p=kind==='passenger'?currentPassengerPose():null;if(p){cam.position.copy(V(...p.eye));target.copy(V(...p.target));cam.up.set(0,p.up,0);fitShipFov(p.fov,kind);viewFree=false;return;}let v=shipInspectionPose(kind);cam.position.copy(ship.localToWorld(V(...v.eye)));target.copy(ship.localToWorld(V(...v.target)));cam.up.set(0,v.up,0);fitShipFov(v.fov,kind);viewFree=false;}
window.ep07.setShipExteriorView=kind=>{if(!['side','angle','pad'].includes(kind)||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return false;if(kind==='pad'&&!dockPadReadable()){toast('尚未实际压舷靠泊；当前可查看船体外观。');return false;}shipExteriorKind=kind;if(automatic)playing=false;setCamera('vessel');refresh();return true;};
window.ep07.getShipExteriorView=()=>shipExteriorKind==='pad'&&!dockPadReadable()?'side':shipExteriorKind;
// Reuse the existing passenger shot. It is a director camera choice, not an extra walk mode.
window.ep07.getPassengerView=()=>currentPassengerPose()?.view||'external';
window.ep07.setPassengerView=(v)=>{if(!['towardShore','towardShip'].includes(v)||!automatic||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return false;const s=readState();if(!s.docked||getStation(s)!==selected||mode==='section')return false;syncWorld(s,performance.now()/1000);if(!currentPassengerPose())return false;passengerView=v;playing=false;setCamera('passenger');refresh();return true;};
// Actual hull-relative terminal cinematography, never a station-local fake view.
let terminalFraming='wide';
const TERMINAL_FRAMES={wide:{eye:[16,11,7],target:[12.8,1.9,2],fov:46},slots:{eye:[9.3,2.58,-.60],target:[9.3,2.08,-1.22],fov:73}};
const WHITE_TERMINAL_FRAMES={bridge61:{basis:'blue',eye:[4.75,4.85,-3.6],target:[0,1.80,-3.95],fov:58},group61:{basis:'white',eye:[-9,5,5.6],target:[-3.65,2,1.0],fov:54},wide:{basis:'white',eye:[-24,9,-18],target:[-1,1.3,0],fov:45},boarding:{basis:'blue',eye:[1.15,2.87,-1.85],target:[0,1.65,-4.35],fov:62},lounge:{basis:'white',eye:[-5.35,2.85,1.3],target:[-8.2,1.9,0],fov:62},stern:{basis:'white',eye:[-15,3.5,4.8],target:[-10.8,1.45,0],fov:50}};
function terminalFrames(){return version==='text'?TERMINAL_FRAMES:WHITE_TERMINAL_FRAMES;}
function fitTerminalFov(){const f=(terminalFrames()[terminalFraming]||terminalFrames().wide).fov;cam.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(f/2))*Math.max(1,1.6/Math.max(.3,cam.aspect))));cam.updateProjectionMatrix();}
function applyTerminalCamera(fit=false){const v=terminalFrames()[terminalFraming]||terminalFrames().wide,basis=v.basis==='white'?whiteBoat:ship;basis.updateWorldMatrix(true,false);cam.position.copy(basis.localToWorld(V(...v.eye)));target.copy(basis.localToWorld(V(...v.target)));cam.up.set(0,1,0);if(fit)fitTerminalFov();cam.lookAt(target);}
window.ep07.getTerminalFraming=()=>terminalFraming;
window.ep07.setTerminalFraming=(framing='wide')=>{if(camKey!=='terminal'||!terminalFrames()[framing]||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return false;terminalFraming=framing;viewFree=false;applyTerminalCamera(true);lastInput=performance.now();return true;};
let technicalTrackBackground=null,technicalTrackActive=false;
function setCamera(key,force=false){if(camKey==='beam-eye47'&&key!==camKey)st[5]?.m?.anchors?.s6BeamInspection47?.clearViews();opticPreview40=null;if(lensAction41){lensAction41.close();lensAction41=null;lensPose41=null;}if(lensPreview41){lensPreview41.dispose();lensPreview41=null;}if(technicalTrackActive){cam.layers.set(0);scene.background=technicalTrackBackground;technicalTrackBackground=null;technicalTrackActive=false;}stopStage5Memory();stopStage5RealPalm();releaseEquipmentCamera();if(key!=="cabin")stopCabinPhonePreview();if(sessionKind==='formal'){if(walker?.active)return false;if(!['dock','horizon','vessel'].includes(key)&&!(key==='terminal'&&readState().complete&&walker?.hasWhiteRoster?.())){key='dock';}selected=getStation(readState());}if(key==='terminal'&&camKey!=='terminal')terminalFraming='wide';if(paperDirector?.active&&!paperCameraInternal)paperFollow=false;if(stage2Preview&&!stage2CameraInternal)stage2Follow=false;if(key!=='overview')invalidateOverview();if(!force&&(window.ep07?.walk?.active||window.ep07?.islandWalk?.active))return;cancelMirrorTour();if(key!=='wristscan'&&scanIndex!==null){scanIndex=null;preflight?.clearScan();}cam.fov=52;cam.updateProjectionMatrix();camKey=key;viewFree=false;let s=st[selected-1];loadStation(selected);let lower=mode==='lower',sign=lower?-1:1,base=lower?-2.45:1.25, flip=v=>V(v.x,base+sign*v.y,v.z);
if(key==='beam-eye47'){poseS6BeamEye47();}else if(key==='relay38'){
  if(sessionKind==='director'&&selected===2&&readState().variant==='v3'&&readState().docked&&mode===game.senderWindowLayer('original',2,readState().visit))opticPreview40={station:2,side:'original',face:game.senderWindowLayer('original',2,readState().visit),followEye:true,normalDirector:true};
  // Legacy shot key retained for timeline compatibility; real booth only.
  const d=darkboxes[lower?1:0],q=darkboxPhysical38?.cameraPose(lower?'lower':'upper','slit');d.group.updateWorldMatrix(true,false);
  if(q){cam.position.copy(q.eye);target.copy(q.target);cam.up.copy(q.up);cam.fov=cam.aspect<1?63:q.fov;}else{cam.position.copy(d.group.localToWorld(V(.99,1.60,.98)));target.copy(d.group.localToWorld(V(.045,1.04,-.08)));cam.up.set(0,sign,0);cam.fov=65;}cam.updateProjectionMatrix();
 }else if(key==='cross38'){
  target.copy(local(s,V(.12,-.58,10.4)));cam.position.copy(local(s,V(-18,.05,14.6)));cam.up.set(0,1,0);cam.fov=38;cam.updateProjectionMatrix();
 }else if(key==='bay38'){
  target.copy(local(s,V(1.3,sign===1?1.66:-2.86,7.9)));cam.position.copy(local(s,V(5.27,sign===1?4.7:-5.9,12.4)));cam.up.set(0,sign,0);cam.fov=52;cam.updateProjectionMatrix();
 }else if(['wet','joint','ice','cart','map61','paint','brace','tooth','dispatch'].includes(key)&&evidenceCam61(key,s,sign)){}
else if(key==='fleet'){cam.position.copy(ship.localToWorld(V(-28,29,-44)));target.copy(ship.localToWorld(V(-10,0,-7)));cam.up.set(0,1,0);cam.fov=57;cam.updateProjectionMatrix()}
else if(key==='overview'){target.set(0,-35,0);cam.position.set(640,1100,760);cam.up.set(0,1,0);viewFree=true}
else if(key==='horizon'&&mode!=='section'&&window.EP07VoyageView){
 const h=EP07VoyageView.horizon(selected,mode,R);loadStation(h.next);
 cam.position.set(...h.eye);target.set(...h.target);cam.up.set(...h.up);cam.fov=h.fov;cam.updateProjectionMatrix();viewFree=true;
}
else if(key==='waterline'){
 // Real low sea-level lateral establishing shot: no source picture, no silhouette overlays.
 const d=[146,164,178,172,158,180][selected-1],z=[31,33,40,40,41,42][selected-1],e=mode==='section'?0:lower?-1.55:1.55,t=mode==='section'?-.60:lower?-6.0:5.0;
 cam.position.copy(local(s,V(d*.80,e,-d*.66)));target.copy(local(s,V(0,t,z)));cam.up.set(0,mode==='section'?1:sign,0);cam.fov=40;cam.updateProjectionMatrix();
 // Fit visible actual triangle envelopes, not hidden helper/cutaway
 // boxes or a world-axis AABB inflated by the station rotation.
 const sp=shipPos(readState());ship.position.set(sp.x,0,sp.z);ship.rotation.y=sp.yaw;ship.updateWorldMatrix(true,true);const pts=[];
 function worldCorners(root){root.updateWorldMatrix(true,true);root.traverseVisible(o=>{if(!o.isMesh||!o.geometry||o.userData?.visualOnly)return;let bx;if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();bx=o.boundingBox;}else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bx=o.geometry.boundingBox;}if(!bx)return;for(const x of [bx.min.x,bx.max.x])for(const y of [bx.min.y,bx.max.y])for(const z0 of [bx.min.z,bx.max.z]){const w=V(x,y,z0).applyMatrix4(o.matrixWorld);if(mode==='section'||w.y*sign>=-.30){pts.push(w);if(mode!=='section'&&w.y*sign>.03)pts.push(V(w.x,-w.y,w.z));}}});}
 worldCorners(lower?s.B.group:s.A.group);if(mode==='section')worldCorners(s.B.group);worldCorners(ship);
 function frameBounds(){cam.lookAt(target);cam.updateMatrixWorld(true);let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const v of pts){let q=v.clone().project(cam);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);}return{x0,x1,y0,y1};}
 let b=frameBounds(),mid=(b.x0+b.x1)/2,depth=cam.position.distanceTo(target),r=V(1,0,0).applyQuaternion(cam.quaternion);
 if(Number.isFinite(mid))target.addScaledVector(r,(mid+.08)*depth*Math.tan(cam.fov*Math.PI/360)*cam.aspect);
 b=frameBounds();const ratio=Math.max(Math.abs(b.x0),Math.abs(b.x1),Math.abs(b.y0),Math.abs(b.y1))/.89;
 if(Number.isFinite(ratio)&&ratio>0){cam.fov=Math.max(25,Math.min(55,2*Math.atan(Math.tan(cam.fov*Math.PI/360)*ratio)*180/Math.PI));cam.updateProjectionMatrix();}
 viewFree=true;
}
else if(key==='vessel'){applyShipInspection(shipExteriorKind);}
else if(key==='helm'){
 // Independent human-eye wheelhouse inspection. The camera sits behind the
 // forward-facing helm and aims through the real curved windshield, so this
 // shot can expose the steering wheel, twin throttles, seats and clear aisle
 // without relying on the distant dock composition.
 const sp=shipPos(readState());ship.position.set(sp.x,0,sp.z);ship.rotation.y=sp.yaw;ship.updateWorldMatrix(true,false);
 const helmBase=lower?-2.45:1.25,helmSign=lower?-1:1;
 // Keep the eye at a human helm height and far enough aft to frame the
 // wheel before the forward glazing. The previous 10.58 m aim put the
 // wheel below the crop and left only a windshield mullion in view.
 // Ship cabin coordinates are mounted on the hull child, whose measured
 // fore/aft datum is +2.25 m in Z. Add that offset when converting the
 // helm local station to the ship root, otherwise the eye lands outside the
 // cabin beside the guard rail.
 const hullOffset=ship.children.find(o=>o.name==='ship.v6.physical_hull_center')?.position.z??2.25;
 const helmZ=-.13+hullOffset;
 const eye=V(8.02,helmBase+helmSign*1.67,helmZ),aim=V(10.16,helmBase+helmSign*1.21,helmZ-.16);
 cam.position.copy(ship.localToWorld(eye));target.copy(ship.localToWorld(aim));cam.up.set(0,helmSign,0);cam.fov=65;cam.updateProjectionMatrix();
}
else if(key==='routechart'||key==='wristscan'){
 syncMirrorSide(key==='wristscan'&&scanIndex>=6?'lower':'upper');const pos=shipPos(readState());ship.position.set(pos.x,0,pos.z);ship.rotation.y=pos.yaw;ship.updateWorldMatrix(true,false);let v=key==='wristscan'&&scanIndex!==null?preflight?.scanTarget(scanIndex):{eye:[5.50,2.77,3.98],target:[6.69,2.75,4.12]};
 if(!v)v={eye:[5.50,2.77,3.98],target:[6.69,2.75,4.12]};
 cam.position.copy(ship.localToWorld(V(...v.eye)));target.copy(ship.localToWorld(V(...v.target)));cam.up.set(0,key==='wristscan'&&scanIndex>=6?-1:1,0);cam.fov=58;cam.updateProjectionMatrix();
}
else if(key==='passenger'){applyShipInspection('passenger');}
else if(['lock61','tape61'].includes(key)){
 const d=darkboxes[0];d.group.updateWorldMatrix(true,true);
 target.copy((key==='lock61'?d.anchors.keySlot:d.anchors.waveform).getWorldPosition(V()));
 cam.position.copy(target).add(V(.23,.30,.30).applyQuaternion(d.group.getWorldQuaternion(new T.Quaternion())));
 cam.up.set(0,1,0);cam.fov=key==='lock61'?37:52;cam.updateProjectionMatrix();
}
else if(key==='darkbox'&&sessionKind==='director'&&darkboxes[lower?1:0]?.parts?.cell){
 const d=darkboxes[lower?1:0],sp=shipPos(readState());ship.position.set(sp.x,0,sp.z);ship.rotation.y=sp.yaw;ship.updateWorldMatrix(true,true);d.group.updateWorldMatrix(true,false);
 // Real camera within the measured private room, not an outside solid wall
 // or a transparent-shell view. Separate cutaway is a director-only view.
 const q=darkboxPhysical38?.cameraPose(lower?'lower':'upper',boothDetail38);if(q){cam.position.copy(q.eye);target.copy(q.target);cam.up.copy(q.up);cam.fov=cam.aspect<1?q.fov*1.20:q.fov;}else{cam.position.copy(d.group.localToWorld(V(.99,1.60,.98)));target.copy(d.group.localToWorld(V(.045,1.04,-.08)));cam.up.set(0,sign,0);cam.fov=65;}cam.updateProjectionMatrix();
}
else if(key==='darkboxtrack'&&sessionKind==='director'&&centralTransfer?.anchors?.centre){
 // Explicit director section view of the existing physical key-transfer
 // housing. Does not change room truth/selector or reveal formal answer.
 if(mode!=='section'){mode='section';for(let b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);water.setMode?.(mode);shipObj.animation?.setCutaway?.('both');}const sp=shipPos(readState());ship.position.set(sp.x,0,sp.z);ship.rotation.y=sp.yaw;ship.updateWorldMatrix(true,true);
 // Explicit technical isolation of the actual already-existing mechanism;
 // only view mask changes, no collision, identity or physical transform.
 technicalTrackBackground=scene.background;technicalTrackActive=true;scene.background=new T.Color(0xc0cccb);cam.layers.set(17);
 centralTransfer.group.traverse(o=>o.layers.enable(17));scene.traverse(o=>{if(o.isLight)o.layers.enable(17);});
 const bb=new T.Box3().setFromObject(centralTransfer.group),centre=bb.getCenter(V(0,0,0));target.copy(centre);
 cam.position.copy(centre.clone().add(V(-6.8,1.8,6.2).transformDirection(ship.matrixWorld).multiplyScalar(8.6)));cam.up.set(0,1,0);cam.fov=43;cam.updateProjectionMatrix();
}
else if(key==='corridor'||key==='keys'||key==='darkbox'||key==='cabin'||key==='handoff'){
 const preset=shipObj.anchors.previewCameras?.[key];let q=preset?V(...preset.eye):key==='handoff'?V(1.6,2.84,3.58):V(-2.4,2.84,3.38),p=preset?V(...preset.target):key==='handoff'?V(0,2.45,6.78):V(-2.4,2.33,5.9);
 if(key==='cabin'){q=V(-9.10,2.79,-.69);p=V(-7.46,2.36,.19);cam.fov=65;cam.updateProjectionMatrix();}
 if(key==='corridor'){cam.fov=Math.min(68,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad((preset.horizontalFov||98)/2))/cam.aspect)));cam.updateProjectionMatrix();}
 if(lower){q.y=-2.45-(q.y-1.25);p.y=-2.45-(p.y-1.25);}cam.position.copy(local(s,q));target.copy(local(s,p));cam.up.set(0,sign,0);
}
// Station-space closeups are deliberately different on each gravity face.
// The landing camera remains on the chosen side of the sea. A view from the
// other face shows the real comparison rail or deck, never a relocated clue.
else if(key==='detail'&&s.m?.anchors&&version==='v3'&&mode!=='section'&&!stage5Preview){
 const shots={
  1:[[[-0.74,2.18,8.47],[0.51,1.257,9.74],45],[[1.83,-1.409,8.58],[0.08,-2.031,8.91],44]],
  2:[[[-1.98,2.85,10.73],[-1.085,2.262,9.45],42],[[0.28,-3.91,10.71],[1.085,-3.421,9.45],42]],
  3:[[[1.98,2.81,9.96],[0.245,1.26,10.34],46],[[-0.812,-2.18,8.56],[-0.94,-2.043,7.982],43]],
  4:[[[2.17,0.95,16.47],[2.56,0.332,19.4],38],[[2.14,-2.3,16.44],[2.713,-1.364,19.4],38]],
  5:[[[-1.78,2.91,9.41],[-1.086,2.262,8.672],43],[[-1.8,-4.07,9.41],[-1.086,-3.462,8.672],43]],
  6:[[[-1.63,3.04,9.66],[-1.105,2.321,9.197],45],[[-1.48763,-2.08422,10.42025],[-0.6851,-2.1042,7.155],29]]
 };
 const st0=readState(),u=st0.elapsed%180;
 const docked=getStation(st0)===selected&&st0.docked&&u>=3.8&&u<=26.5;
 // Bridge leaves fold away while sailing. The fixed gear stays in place.
 const [eye,aim,fov]=(docked||selected===4)?shots[selected][lower?1:0]:
  [[-6.3,base+sign*3.2,13.2],[0,base+sign*.91,20.55],43];
 cam.position.copy(local(s,V(...eye)));target.copy(local(s,V(...aim)));
 cam.up.set(0,sign,0);cam.fov=cam.aspect<1?Math.min(73,fov*1.37):fov;cam.updateProjectionMatrix();
}
// Station 4's common gear straddles the membrane at y=-.53. Keep each
// physical gravity inspection above its own walking deck and outside the
// bridge railing; only the explicit cutaway shows the complete coupled shaft.
else if(key==='detail'&&selected===4){let pose=mode==='section'?[V(5.4,.75,13.8),V(2.4,-.53,19.8)]:lower?[V(4.8,-4.03,15.1),V(2.65,-1.72,19.62)]:[V(4.8,2.83,15.1),V(2.65,.76,19.62)];cam.position.copy(local(s,pose[0]));target.copy(local(s,pose[1]));cam.up.set(0,sign,0)}
else if(key==='detail'&&selected===5&&lower&&sessionKind==='director'&&version==='text'&&s.m?.stationSign&&stage5Preview?.beat!=='film'){
 // A real human-eye inspection on the lower bank, not a floating
 // overhead sign shot. Same place for both sides of the turning board,
 // preserving physical red/grey orientation and the existing work view.
 const g=s.B.group;g.updateWorldMatrix(true,false);
 cam.position.copy(g.localToWorld(V(6.5,1.65,23.9)));target.copy(g.localToWorld(V(4.2,1.925,21.6)));
 cam.up.set(0,-1,0);cam.fov=51;cam.updateProjectionMatrix();
}
else if(key==='detail'&&selected===5&&lower&&sessionKind==='director'&&stage5Preview&&s.m?.stationSign){
 const panel=s.m.stationSign.panel,beat=stage5Preview.beat,p=beat==='red'?-1:1,eye=beat==='stamp'?V(-1.2,.75,3.2):V(-2.4,.75,p*2.6);panel.updateWorldMatrix(true,false);cam.position.copy(panel.localToWorld(eye));target.copy(panel.localToWorld(V(0,-.12,p*.051)));cam.up.set(0,-1,0);cam.fov=50;cam.updateProjectionMatrix();
}
else if(key==='detail'&&selected===6&&lower&&sessionKind==='director'&&s.m?.anchors?.v61FlagEvidence){
 // V6.1 director-only external inspection: show actual hanging/lifted wet
 // flag and its steel crossbeam from the same local view; not the private
 // narrow observation window. No clipping, scene hiding or answer overlay.
 const bit=s.m.anchors.v61FlagEvidence.railPieces[2],z=-13/6+.155;
 // Exterior underside view: the real folded wet cloth occludes the last
 // crossbeam and the same sightline clears as it lifts. No wall clipping.
 target.copy(bit.localToWorld(V(.93,-.10,z+.35)));
 cam.position.copy(bit.localToWorld(V(1.5,-.32,z+3.2)));
 cam.up.set(0,-1,0);cam.fov=47;cam.updateProjectionMatrix();
}
else if(key==='detail'&&s.m?.anchors){let names=['dryBoard','wetRail','iceTrail','gear','redPalm','lastBeam'],a=s.m.anchors[names[selected-1]];if(a){a.updateWorldMatrix(true,false);target.copy(a.getWorldPosition(V(0,0,0)));let off=V(-1.8,sign*.58,-1.35).applyAxisAngle(V(0,1,0),s.yaw);cam.position.copy(target).add(off);cam.up.set(0,sign,0)}else{cam.position.copy(local(s,V(-2,base+sign*.6,7.8)));target.copy(local(s,V(0,base+sign*.25,9.4)));cam.up.set(0,sign,0)}}
else if(key==='terminal'){const st0=readState();if(version==='text'){const sp=shipPos(st0);ship.position.set(sp.x,0,sp.z);ship.rotation.y=sp.yaw;applyTerminalCamera(true);}else{if(sessionKind==='director'&&st0.elapsed<1620){game.seek(1684,{replay:true});state=readState();selected=4;loadStation(4);syncWorld(state,performance.now()/1000);toast('独立导演白船勘景·前序六钥已知，不参与正式计分。');}applyTerminalCamera(true);}}
else if(key==='work'&&mode!=='section'){
  const views=[[[11,4.75,17],[0,3.45,40]],[[0,3.4,24],[0,2.8,43]],[[-23,8,-14],[-45,3.4,40]],[[-17,5,33],[-3,9,50]],[[-8,2.75,36],[-24,4.85,54]],[[68,9,20],[33,6.5,40]]];
  let v=views[selected-1].map(a=>a.slice());if(selected<=4)for(let a of v)a[1]-=1.25;if(lower&&[3,4,6].includes(selected))for(let a of v)a[0]*=-1;if(lower&&selected===5)v[1][0]=-21;
  if(selected===2)v=lower?[[38,4.6,23],[7,3.1,43]]:[[-38,4.6,23],[-7,3.1,43]];
  // 5A stairs and courts; 5B from a real rear/side angle, one original red sign in foreground and stairs behind.
  // Not derived from route, solved state, or clue color: the physical panel may turn away.
  if(selected===4)v=lower?[[-7,8.5,27.5],[9,8.1,48.2]]:[[-17,8.5,27.5],[-1,8.1,48.2]];
  if(selected===5)v=lower?[[16,6.5,25],[-3.189,1.387,27.379]]:[[-22,8,24.5],[-24,4,46]];
  // The original close source shot hid the actual connected loading
  // chain. A real oblique overview exposes source, high rail, transfer
  // yard and receiving door; equipment follow still provides close-ups.
  if(selected===6)v=lower?[[0,12,16],[-29,6.5,44]]:[[0,12,22],[25,6.8,43]];
  const g=(lower?s.B:s.A).group;g.updateWorldMatrix(true,false);cam.position.copy(g.localToWorld(V(...v[0])));target.copy(g.localToWorld(V(...v[1])));cam.up.set(0,sign,0);cam.fov=selected===6?58:selected===5&&lower?48:selected===2?54:52;cam.updateProjectionMatrix();
}
else {let shots=[[V(-32,5.5,-38),V(3,6.7,33)],[V(-34,7,-44),V(0,5,42)],[V(36,9,-41),V(-4,5,43)],[V(-45,12,-46),V(1,10,48)],[V(12,8,-44),V(0,9,43)],[V(43,10,-44),V(0,10,48)]];let heroPreset=window.EP07HeroCamera?.get(selected);let pose={hero:heroPreset?[V(...heroPreset.eye),V(...heroPreset.target)]:[V(-49,4.0,-92),V(0,9,47)],shore:[V(14,2.5,27.5),V(0,1.5,6.8)],aerial:[V(-52,48,-54),V(0,0,47)],dock:shots[selected-1],horizon:[V(-56,3.2,-120),V(0,.1,37)],human:[V(-3.5,1.65,8.8),V(0,1.07,19.8)],detail:[V(-2.0,.6,16),V(0,.25,18)]}[key]||[V(-26,7.7,-35),V(2,6,36)];if(mode==='section'){pose=[V(-52,.03,-85),V(1,0,43)];cam.up.set(0,1,0)}else{pose=pose.map(flip);cam.up.set(0,sign,0)}cam.position.copy(local(s,pose[0]));target.copy(local(s,pose[1]))}
if(key==='hero'){cam.fov=mode==='section'?48:(window.EP07HeroCamera?.get(selected)?.fov||48);cam.updateProjectionMatrix()}if(key==='dock'&&mode!=='section'){cam.fov=cam.aspect<1.2?57:(selected===1?42:46);cam.updateProjectionMatrix()}
if(key==='keys'&&mode==='upper'){
 // Frame the six real ferrules in the local deck basis, even in transit.
 const a=heroObj.group; a.updateWorldMatrix(true,false);
 cam.position.copy(a.localToWorld(V(-10.20,1.40,-.32)));target.copy(a.localToWorld(V(-9.89,1.01,.975)));
 cam.fov=Math.min(84,2*Math.atan(.93/Math.min(1.96,cam.aspect*1.30))*180/Math.PI);cam.updateProjectionMatrix();
}cam.lookAt(target);renderer.toneMappingExposure=quality==='fast'?1.13:.97;sun.target.position.copy(st[selected-1].up.position);sun.position.copy(sun.target.position).add(V(-65,125,-55));lastInput=performance.now();renderer.shadowMap.needsUpdate=true;sky.position.copy(cam.position)}
function changeMode(m,force=false){stopStage5Memory();if(sessionKind==='formal'&&(!force||m==='section')){toast('正式试炼由实际角色决定重力面；剖视和任意换层仅供导演勘景。');return false;}if(!force&&(window.ep07?.walk?.active||window.ep07?.islandWalk?.active)){toast('实走人物所属重力面不能由摄影机切换');return}cancelMirrorTour();mode=m;for(let b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===m);water.setMode?.(mode);shipObj.animation?.setCutaway?.(m==='section'?'both':'none');setCamera(camKey==='overview'?'dock':camKey,force);refresh()}
// Software-confirmed SwiftShader only: preserve the exact viewport aspect
// and real rasterized pixels, with a smaller live drawing-buffer work budget.
// Normal hardware fast/auto/high retain their previous caps and PBR path.
function fastPreviewDPR38(w,h,device,sharp=false){
 const small=device==='software-confirmed'&&!sharp;
 return Math.min(.65,(small?640:810)/Math.max(1,w),(small?416:560)/Math.max(1,h));
}
function resize(){if(parked48||captureBufferTemporary38)return;let w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);cam.aspect=w/h;if(camKey==='terminal'&&!viewFree&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active)fitTerminalFov();if(camKey==='corridor'&&!viewFree&&!window.ep07?.walk?.active){const hf=shipObj.anchors.previewCameras?.corridor?.horizontalFov||98;cam.fov=Math.min(68,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(hf/2))/cam.aspect)));}if((camKey==='vessel'||camKey==='passenger')&&!viewFree&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active)fitShipFov((camKey==='passenger'?currentPassengerPose()?.fov:null)??shipInspectionPose(camKey==='vessel'?shipExteriorKind:'passenger').fov,camKey==='passenger'?'passenger':shipExteriorKind);cam.updateProjectionMatrix();let dpr=quality==='high'?Math.min(devicePixelRatio,1.7):quality==='fast'?fastPreviewDPR38(w,h,bootStatus.device):Math.min(devicePixelRatio,1.05)*adaptiveScale;const size=renderer.getSize(new T.Vector2()),ratioChanged=Math.abs(renderer.getPixelRatio()-dpr)>1e-6;if(!ratioChanged&&size.x===w&&size.y===h)return;if(ratioChanged)renderer.setPixelRatio(dpr);if(size.x!==w||size.y!==h)renderer.setSize(w,h,false);viewportRevision++;bootStatus.viewportRevision=viewportRevision;bootStatus.resizePending=true;delete bootStatus.resizeError;lastInput=performance.now();if(window.ep07?.ready&&window.ep07.pauseRender)redrawAfterResize()}window.addEventListener('resize',resize);resize();
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());renderer.domElement.addEventListener('pointerdown',e=>{if(run38){if(run38.special||run38.transition||run38.cutPending)return;run38.playing=false;run38.orbit=true}stopStage5Memory();renderer.domElement.setPointerCapture(e.pointerId);if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||fingers?.size>=2)return;cancelMirrorTour();if(paperDirector?.active)paperFollow=false;if(stage2Preview)stage2Follow=false;drag={x:e.clientX,y:e.clientY,b:e.button};lastInput=performance.now()});renderer.domElement.addEventListener('pointerup',()=>{drag=null});renderer.domElement.addEventListener('pointercancel',()=>{drag=null});renderer.domElement.addEventListener('pointermove',e=>{if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||!drag)return;releaseEquipmentCamera();let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;let delta=cam.position.clone().sub(target),len=delta.length(),up=cam.up.clone().normalize(),right=new T.Vector3().crossVectors(delta,up).normalize();if(drag.b===0){delta.applyAxisAngle(up,-dx*.005);let d2=delta.clone().applyAxisAngle(right,dy*.005);if(Math.abs(d2.clone().normalize().dot(up))<.985)delta=d2;cam.position.copy(target).add(delta)}else{let d=right.multiplyScalar(dx*len*.0015).add(up.multiplyScalar(dy*len*.0015));cam.position.add(d);target.add(d)}cam.lookAt(target);viewFree=true;lastInput=performance.now()});
// Two-finger scale and pan without forcing a collision or changing game state.
const fingers=new Map();let pinchPrev=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(sessionKind==='formal'||e.pointerType!=='touch'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2){drag=null;let a=[...fingers.values()];pinchPrev={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}}},true);
renderer.domElement.addEventListener('pointermove',e=>{if(sessionKind==='formal'||e.pointerType!=='touch'||!fingers.has(e.pointerId)||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size!==2||!pinchPrev)return;cancelMirrorTour();e.preventDefault();e.stopImmediatePropagation();releaseEquipmentCamera();drag=null;let a=[...fingers.values()],prev=pinchPrev,d=Math.max(1,Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)),x=(a[0].x+a[1].x)/2,y=(a[0].y+a[1].y)/2,off=cam.position.clone().sub(target),len=off.length(),up=cam.up.clone().normalize(),right=off.clone().cross(up).normalize(),pan=right.multiplyScalar((x-prev.x)*len*.0015).add(up.multiplyScalar((y-prev.y)*len*.0015));target.add(pan);cam.position.copy(target).add(off.setLength(Math.max(.6,Math.min(1300,len*prev.d/d))));cam.lookAt(target);pinchPrev={d,x,y};viewFree=true;lastInput=performance.now()},true);
for(let ev of ['pointerup','pointercancel'])renderer.domElement.addEventListener(ev,e=>{fingers.delete(e.pointerId);if(fingers.size<2)pinchPrev=null;drag=null},true);
renderer.domElement.addEventListener('wheel',e=>{stopStage5Memory();if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;e.preventDefault();releaseEquipmentCamera();cancelMirrorTour();if(paperDirector?.active)paperFollow=false;if(stage2Preview)stage2Follow=false;let d=cam.position.clone().sub(target),f=Math.exp(e.deltaY*.001);d.multiplyScalar(f);let l=Math.max(.6,Math.min(1300,d.length()));cam.position.copy(target).add(d.setLength(l));cam.lookAt(target);viewFree=true;lastInput=performance.now()},{passive:false});renderer.domElement.addEventListener('dblclick',()=>setCamera(camKey));document.addEventListener('keydown',e=>{if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;let keys={w:[0,1],ArrowUp:[0,1],s:[0,-1],ArrowDown:[0,-1],a:[-1,0],ArrowLeft:[-1,0],d:[1,0],ArrowRight:[1,0]};let k=keys[e.key];if(k){e.preventDefault();releaseEquipmentCamera();cancelMirrorTour();if(stage2Preview)stage2Follow=false;let f=target.clone().sub(cam.position).normalize(),r=new T.Vector3().crossVectors(f,cam.up).normalize(),v=r.multiplyScalar(k[0]*1.25).add(f.multiplyScalar(k[1]*1.25));cam.position.add(v);target.add(v);viewFree=true;lastInput=performance.now()}if(e.key==='r')setCamera(camKey)});
function toast(m){$('toast').textContent=m;$('toast').classList.remove('hide');clearTimeout(window._toast);window._toast=setTimeout(()=>$('toast').classList.add('hide'),4200)}const fmt=t=>{t=Math.floor(t);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
function getStation(s){return Math.max(1,Math.min(6,Number(s.station?.id||s.station||s.stationId||1)))}
function readState(){state=game.currentState();return state}
function refresh(){if($('manual'))$('manual').hidden=sessionKind==='director';
if($('evidence')){$('evidence').textContent=selected===3&&version==='text'?(stage3Preview?.beat==='shoes'?'三岛·水滴撞袖':'三岛·双鞋湿台'):'物证勘验';$('evidence').hidden=sessionKind!=='director'||!automatic;$('evidence').disabled=!!(window.ep07?.walk?.active||window.ep07?.islandWalk?.active);}let s=readState(),c=getStation(s),t=s.elapsed??s.time??0,sol=s.solved||[],count=Array.isArray(sol)?sol.filter(Boolean).length:(s.solvedCount??0),boarded=s.variant==='text'?(s.crossedCount||0):(s.boardedCount||0); $('clock').textContent=fmt(t);$('timeline').value=t;$('timeinfo').textContent=fmt(t)+' / 30:00';let phases={complete:'挑战成功',failed:'挑战未完成',locked:'错交 · 锁止 '+fmt(s.lockRemaining||0),processing:'交接核验中',sealed:'本站已验 · 封窗',boarding:'白船登船',await_departure:'待白船离港',ready_departure:'六人已登船 · 待离港',await_gate:'待归途舷门',crossing:'原六人越界',docked:'靠泊 · '+names[c-1],sailing:'航行 · '+names[c-1]};$('phase').textContent=(window.ep07?.islandWalk?.active?(window.ep07.islandWalk.getState().kind==='ship'?'船内／甲板实走 · 规则暂停':'独立岛岸实走 · 规则暂停'):(window.ep07?.walk?.active?'实走核验 · ':'')+(sessionKind==='formal'?(phases[game.publicState().phase]||game.publicState().phase):(phases[s.phase]||s.phase)));[...slots.children].forEach((el,i)=>el.classList.toggle('ok',sessionKind==='formal'?i<count:(Array.isArray(sol)?!!sol[i]:i<count)));$('boarded').textContent='钥匙 '+count+'/6 · '+(s.variant==='text'?'越界 ':'登船 ')+boarded+'/6';if(s.variant==='v3'&&walker?.hasWhiteRoster?.())$('boarded').textContent='钥匙 '+count+'/6 · 登船验收 '+boarded+'/6 · 当前白船 '+walker.whiteAboardCount()+'/6';for(let b of $('stations').children){let id=Number(b.dataset.station);b.classList.toggle('current',id===selected);b.classList.toggle('done',sessionKind!=='formal'&&!!sol[id-1])}
$('caption').textContent=String(selected).padStart(2,'0')+' · '+names[selected-1];const walkKind=window.ep07?.islandWalkState?.()?.kind;$('capdesc').textContent=(mode==='section'?'双重力剖视 · ':mode==='lower'?'水下真实倒面 · ':'水上正立 · ')+(camKey==='islandwalk'?(walkKind==='ship'?'独立船内／甲板步行':'独立岛岸步行')+' · 不参与计分':camKey==='keys'?'开赛前船尾发放钥匙台（实际桌台与候验入口）':['darkbox','relay38'].includes(camKey)?'隔光舱实体操作 · 导演勘景（观察光路待验证，不计分）':(automatic?hints[selected-1]:"独立观察当前场景及证据"));$("stationNote").textContent='勘景：'+roles[selected-1].join(' → ')+'。'+(automatic?hints[selected-1]:'现场独立观察，不显示答案。')+(selected!==c?' ｜ 实际船位 '+c+'岛 '+roles[c-1].join(' → '):'');
if($('inspectCarrier'))$('inspectCarrier').hidden=!(automatic&&version==='text'&&[5,6].includes(selected));if($('predictionPreview'))$('predictionPreview').hidden=!(automatic&&s.variant==='text'&&s.complete);if($('scanWrist'))$('scanWrist').disabled=!automatic||!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active;const eq=$('equipmentDemo');if(eq){let e=getEquipment();eq.hidden=!e;eq.disabled=!automatic||!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active;eq.textContent=equipmentRun&&equipmentRun.item===e?.item&&!equipmentRun.ended?((equipmentRun.paused?'继续设备演示':'暂停设备演示')+(equipmentRun.phaseLabel?' · '+equipmentRun.phaseLabel:'')):(e?.kind===3?'湿网冲洗 · 集水回收':e?.kind===4?'厂轮 · 验货 · 侧卸':e?.item.warehouseQA?'装卸 · 验收 · 包装 · 入架':'演示装卸吊斗');}
 drawMap(c);if(sessionKind==='formal'&&walker?.preparationRemaining?.()>0)$('phase').textContent='准备观察 · '+Math.ceil(walker.preparationRemaining())+'秒 · 主钟未开始';const formal=sessionKind==='formal',privateSeat=formalSenderSeat(),actorSide=formal?'original':$('actorSide').value;
 // Shared native controls carry no sender-private text or audio on receiver seats.
 const own=privateSeat?game.actorState(actorSide):null,actorLocked=!!own&&game.windowLockRemaining(actorSide,c)>0,
 actorPending=!!own&&game.isPending(actorSide,c),actorAttempted=!!own&&game.windowAttemptUsed?.(actorSide,c,s.visit)===true;
 $('actorSide').hidden=formal;$('actorSide').disabled=formal;
 const pausedFormal=formal&&(!playing||walker?.preparationRemaining?.()>0);
 const cannotSend=pausedFormal||!privateSeat||selected!==c||!s.docked||automatic||actorLocked||(actorSide==='original'&&!!sol[c-1])||actorPending||actorAttempted;
 for(const id of ['submit','up','down','walkSubmit','walkUp','walkDown']){const q=$(id);if(q){q.hidden=formal&&!privateSeat;q.disabled=cannotSend;}}
 const cannotRecord=pausedFormal||!privateSeat||automatic||!s.docked||(actorSide==='original'&&!!sol[c-1])||actorLocked||actorAttempted;
 for(const id of ['record','walkRecord']){const q=$(id);if(q){q.hidden=formal&&!privateSeat;q.disabled=cannotRecord;}}
 $('listen').hidden=formal&&!privateSeat;$('listen').disabled=pausedFormal||!privateSeat;
 for(const id of ['islandWalk','overview','dive','openingWaterGate','route','walkStep']){const q=$(id);if(q){q.hidden=formal;q.disabled=formal;}}
 for(const q of document.querySelectorAll('[data-mode]')){q.disabled=formal;}
 for(const q of document.querySelectorAll('[data-cam]')){q.disabled=formal&&!['dock','horizon','vessel'].includes(q.dataset.cam);}
 for(const q of $('stations').children)q.disabled=formal&&Number(q.dataset.station)!==c;
 $('walkInteract').disabled=pausedFormal;
 for(const id of ['timeline','figures','revisit','hdr'])if($(id))$(id).disabled=formal;
 $('speed').disabled=formal;
 if(!privateSeat){stopPrivateReplay();$('eventLog').textContent='当前角色独立观察：仅公开班次及现场可见物，不能复听发件人录音或查看该窗状态。';}
 else{const rec=!!own.recordings?.[0]?.sample;let feedback=own.lockRemaining>0?' · 本窗锁定 '+fmt(own.lockRemaining)+'，错交退钥；本站本窗本班末段录音删除。':actorPending?' · 双端已受理，待核验。':'';$('eventLog').textContent='一岛录音 '+(rec?'已保留':'未保留')+feedback+(automatic&&s.events?.length?' · '+(s.events.at(-1)?.label||s.events.at(-1)?.type||''):'');}
 if(stage5MemoryRun)$('clock').textContent=fmt(720+stage5MemoryRun.time);
 if(stage5RealPalmRun){$('phase').textContent='翻掌 · 动作预演';$('clock').textContent=fmt(stage5RealPalmRun.director.snapshot().elapsed)}
 if(openingGatePose){$('phase').textContent=openingGatePose.first?'水门 · 首次复制':'水幕 · 换位';$('clock').textContent=openingGatePose.count+' 人';$('boarded').textContent='赛前 · 主钟未启动'}
 if(s.complete&&whiteDirectorDeparture)$('phase').textContent='挑战成功 · 离港演示';
 refreshRecordingStation();
 for(const id of ['shuttleSame','shuttleCross','shuttleWrong','shuttleRestore']){let b=$(id);if(b){b.hidden=formal;b.disabled=formal||(id==='shuttleRestore'?shuttlePreview?.mode!=='inspect':!!shuttlePreview||performance.now()/1000<(shuttleDirector?.lockedUntil??0));}}
 const ws=walker?.whiteStatus?.();$('board').textContent=s.variant==='text'?'正文归途实走':ws?.ready?'白船正式实走':count===6&&ws?.connected?'白船已接靠 · 原身动线未齐':'白船实走（六钥及实际接靠后）';
 $('board').disabled=automatic||s.complete||s.failed||count<6||boarded>=6||(s.variant==='v3'&&!ws?.ready);
 if(whiteBoarding?.inspect().blocked)$('board').textContent='离港受阻 · 跳板有人';
 $('board').title=s.variant==='v3'&&ws?.connected&&!ws?.ready?'当前六原身实际连续位置尚未齐，禁止传送、正式计分；可在导演勘景进入独立物理终局样板。':'沿实际跳板到白色承重甲板';
 if($('walkTerminal')){$('walkTerminal').disabled=formal&&s.variant==='v3'&&!ws?.ready;$('walkTerminal').textContent=formal?'终局实走':'终局独立实走';}

}
function drawMap(cur){let m=$('map'),x=m.getContext('2d');x.clearRect(0,0,m.width,m.height);x.fillStyle='#10252a';x.fillRect(0,0,m.width,m.height);let cx=m.width/2,cy=m.height/2,rx=83,ry=55;x.strokeStyle='#56787a';x.lineWidth=1.3;x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);x.stroke();for(let i=0;i<6;i++){let a=st[i].a,px=cx+Math.cos(a)*rx,py=cy-Math.sin(a)*ry;x.fillStyle=i+1===cur?'#d2ad72':'#5b9893';x.beginPath();x.arc(px,py,10,0,Math.PI*2);x.fill();x.fillStyle='#09191a';x.font='bold 11px monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(i+1,px,py)}x.fillStyle='#8faba9';x.font='11px sans-serif';x.fillText('18分钟环回',cx,cy)}
function shipPos(s){let t=s.elapsed??0,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180;let p=Math.max(0,Math.min(1,(frac-30)/150));let e=p*p*(3-2*p),a=st[i].a-e*Math.PI/3; if(t>=1650){a=s.variant==='v3'?st[3].a:st[3].a-(t-1650)/150*.28}return{a,x:R*Math.cos(a),z:R*Math.sin(a),yaw:Math.atan2(Math.cos(a),Math.sin(a))}}
// Independent director evidence inspection, never a continuous game playback.
let stage5Preview=null,stage5Film=null,stage5MemoryRun=null,stage5RealPalmRun=null;
let formalNativeShuttle=null,shuttleDirector=null,shuttlePreview=null,keyCustody38=null;
function startShuttleDirector(kind){
 if(sessionKind!=='director'||!automatic||walker?.active||window.ep07?.islandWalk?.active||shuttlePreview||keyCustody38?.status().active||!centralTransfer)return false;
 const now=performance.now()/1000;shuttleDirector??=window.EP07V61PhysicalShuttle?.create(T,{ship:shipObj,transfer:centralTransfer});if(!shuttleDirector||shuttleDirector.active||now<shuttleDirector.lockedUntil){toast('暗箱真实退钥锁止尚未结束；不能复位绕过。');return false;}
 clearEvidencePlayback();playing=false;setCamera('darkboxtrack');let route=kind==='same'?'up':'down',configuredRoute=kind==='wrong'?'up':route;
 const ok=shuttleDirector.start({face:'original',route,configuredRoute,keyId:1,now,director:true});if(!ok)return false;
 shuttlePreview={kind,age:0,last:now,mode:'push'};lastInput=performance.now();return true;
}
function tickShuttleDirector(now){
 const q=shuttlePreview;if(!q||!shuttleDirector)return;
 const dt=Math.max(0,Math.min(.075,now-q.last));q.last=now;q.age+=dt;
 if(q.mode==='push'){
  const p=Math.min(.92,q.age/3.6);
  shuttleDirector.sample(p);if(technicalTrackActive){shuttleDirector.group.traverse(o=>o.layers.enable(17));shuttleDirector.key?.traverse(o=>o.layers.enable(17));}
  if(q.kind==='wrong'&&shuttleDirector.active&&shuttleDirector.active.progress>=shuttleDirector.active.stopAt-.001){
   if(shuttleDirector.reject(now)){q.mode='return';q.age=0;}
  }else if(q.kind!=='wrong'&&p>=.92){q.mode='inspect';toast('真实内部路径校样完成；出口滑叶仍待验证，未执行正式交接。');}
 }else if(q.mode==='return'){
  const p=Math.min(1,q.age/2.2);shuttleDirector.sampleReturn(p,now);
  if(p>=1){shuttleDirector.restoreSource();shuttlePreview=null;toast('原钥实际退回，独立校样锁止90秒。');}
 }
 lastInput=performance.now();
}
function restoreShuttleDirector(){if(sessionKind!=='director'||!shuttlePreview||shuttlePreview.mode!=='inspect'||!shuttleDirector?.restoreSource())return false;shuttlePreview=null;return true;}
window.ep07.previewPhysicalShuttle=startShuttleDirector;window.ep07.restorePhysicalShuttleDirector=restoreShuttleDirector;
window.ep07.physicalShuttleDirectorState=()=>sessionKind==='director'?{phase:shuttlePreview?.mode??'idle',kind:shuttlePreview?.kind??null,lockedUntil:shuttleDirector?.lockedUntil??0,progress:shuttleDirector?.active?.progress??0}:null;
window.ep07.seekPhysicalShuttleDirectorQA=(p)=>{if(new URLSearchParams(location.search).get('qa')!=='1'||sessionKind!=='director'||!shuttlePreview||shuttlePreview.kind==='wrong'||!shuttleDirector?.active)return false;p=Math.max(0,Math.min(.92,Number(p)||0));shuttleDirector.sample(p);shuttleDirector.group.traverse(o=>o.layers.enable(17));shuttleDirector.key?.traverse(o=>o.layers.enable(17));shuttlePreview.mode='inspect';return window.ep07.physicalShuttleDirectorState();};
for(let [id,k] of [['shuttleSame','same'],['shuttleCross','cross'],['shuttleWrong','wrong']])if($(id))$(id).onclick=()=>startShuttleDirector(k);
if($('shuttleRestore'))$('shuttleRestore').onclick=restoreShuttleDirector;
function restoreStage5Key(run){let k=run?.key,h=run?.keyHome;if(!k||!h)return;h.parent.add(k);k.position.copy(h.position);k.quaternion.copy(h.quaternion);k.scale.copy(h.scale);k.visible=h.visible;k.updateWorldMatrix(true,true);}
function stopStage5Memory(){if(stage5MemoryRun){const run=stage5MemoryRun;run.fx.dispose();restoreStage5Key(run);run.d.parts.cell.setCellEntry(run.oldEntry);stage5MemoryRun=null;}}
function previewStage5Memory(){
 if(sessionKind!=='director'||!automatic||version!=='v3'||selected!==5||walker?.active||window.ep07?.islandWalk?.active)return false;
 if(stage5MemoryRun){stopStage5Memory();return false;}
 if(!window.EP07K5SenderWindow||!window.EP07K5MemorySource)return false;
 clearEvidencePlayback();playing=false;peopleOn=true;figureGroup.visible=true;displayCast49();
 // Isolated director memory beat only. Known story setup, never formal score.
 game.seek(720,{replay:true});state=readState();if(getStation(state)!==5||!state.docked)return false;
 const kstate=state.keys?.find(k=>k.id==='K5'),key=tableKeys.find(k=>k.userData.keyIndex===5);
 if(!key||kstate?.holder!=='cheng'||kstate.status!=='held')return false;
 const face=game.senderWindowLayer('original',5,state.visit),d=darkboxes[face==='lower'?1:0];
 if(!d?.parts?.cell)return false;
 const oldEntry=Math.max(0,Math.min(1,(.40-d.parts.cell.entryLeaf.position.x)/.99));
 const fx=EP07K5SenderWindow.create(T,d,EP07K5MemorySource),home=keyHomes.get(key);
 d.parts.cell.setCellEntry(0);d.parts.cell.setObservationSeal({observationOpen:true,communicationOpen:false});
 if(mode!==face)changeMode(face);setCamera('darkbox');viewFree=true;lastInput=performance.now();
 stage5MemoryRun={fx,d,face,key,keyHome:{...home,visible:key.visible},oldEntry,time:0,last:null,at:state.elapsed,framing:'auto'};
 toast('五岛 · 原程希真实独立送钥窗。室内和同一玻璃近插切换；导演不计分。');return true;
}
window.ep07.previewStage5Memory=previewStage5Memory;
window.ep07.stage5MemoryState=()=>stage5MemoryRun?{...stage5MemoryRun.fx.state(),time:stage5MemoryRun.time,framing:stage5MemoryRun.framing,face:stage5MemoryRun.face,keyUUID:stage5MemoryRun.key.uuid}:null;
window.ep07.setStage5MemoryFraming=(kind='auto')=>{if(sessionKind!=='director'||!stage5MemoryRun||!['auto','room','slit'].includes(kind))return false;stage5MemoryRun.framing=kind;return true;};
window.ep07.seekStage5MemoryDirector=(sec)=>{if(sessionKind!=='director'||!stage5MemoryRun||!Number.isFinite(sec))return false;stage5MemoryRun.time=Math.max(0,Math.min(14.99,sec));stage5MemoryRun.last=performance.now()/1000;drawStage5Memory(readState(),5,stage5MemoryRun.last);return window.ep07.stage5MemoryState();};
function drawStage5Memory(s,current,now){
 const run=stage5MemoryRun;if(!run)return;
 if(sessionKind!=='director'||!automatic||playing||selected!==5||current!==5||version!=='v3'||!s.docked||Math.abs(s.elapsed-run.at)>.001||walker?.active||window.ep07?.islandWalk?.active){stopStage5Memory();return;}
 const kstate=s.keys?.find(k=>k.id==='K5');if(kstate?.holder!=='cheng'||kstate.status!=='held'){stopStage5Memory();return;}
 const dt=run.last===null?0:Math.min(.08333,Math.max(0,now-run.last));run.last=now;run.time=run38?.shot==="memory"?run38.t:Math.min(15,run.time+dt);
 const q=run.time,fx=run.fx,d=run.d;d.parts.cell.setCellEntry(0);d.parts.cell.setObservationSeal({observationOpen:true,communicationOpen:false});fx.update({director:true,variant:'v3',station:5,docked:true,local:Math.min(14.999,q)});
 const rig=ppl.find(g=>g.name==='orig:cheng');if(rig){
  const p=Math.max(0,Math.min(1,(q-4.6)/4.4)),e=p*p*(3-2*p),foot=d.group.localToWorld(V(-.25,0,.80-.17*e)),L=fx.gripTarget.getWorldPosition(V(0,0,0)),R=d.group.localToWorld(V(.25,1.11,.41)),dir=V(0,0,-1).transformDirection(d.group.matrixWorld);
  castFactory.update(rig,{position:foot,layer:run.face,yaw:Math.atan2(dir.x,dir.z),handTargetsWorld:{L,R},kind:'hold',force:true,time:q,visible:true});
  const native=castFactory.native(rig),hand=native.handR,key=run.key,g=key.getObjectByName('key.grip');if(g&&hand&&castFactory.contactError(rig,R,'R')<.035){const hp=hand.parent;if(key.parent!==hp)hp.attach(key);key.quaternion.identity();key.scale.copy(run.keyHome.scale).divide(hp.getWorldScale(V(1,1,1)));key.position.copy(hand.position).sub(g.position.clone().multiply(key.scale));key.visible=true;key.updateWorldMatrix(true,true);}
 }
 const shot=run.framing==='auto'?(q>=3&&q<11?'slit':'room'):run.framing,p=fx.cameraPose(shot);
 cam.position.copy(p.eye);target.copy(p.aim);cam.up.copy(p.up);cam.fov=p.fov;cam.updateProjectionMatrix();cam.lookAt(target);lastInput=performance.now();
 if(q>=15){stopStage5Memory();game.seek(735,{replay:true});state=readState();setCamera('darkbox')}
}

function stopStage5RealPalm(){if(stage5RealPalmRun){stage5RealPalmRun.director.close();stage5RealPalmRun=null;}}
function stage5RealPalmAllowed(s=readState()){
 return sessionKind==='director'&&automatic&&!playing&&selected===5&&version==='v3'&&getStation(s)===5&&s.docked&&s.keys?.find(k=>k.id==='K5')?.holder==='cheng'&&!walker?.active&&!window.ep07?.islandWalk?.active;
}
window.ep07.previewStage5RealPalm=()=>{
 if(sessionKind!=='director'||!automatic||selected!==5||version!=='v3'||walker?.active||window.ep07?.islandWalk?.active)return false;
 if(stage5RealPalmRun){stopStage5RealPalm();return false;}
 if(!window.EP07K5RealPalmDirector||!window.EP07K5RealPalm)return false;
 clearEvidencePlayback();playing=false;peopleOn=true;figureGroup.visible=true;displayCast49();
 // Isolated director fixture, frozen real Game clock. The local proof clock
 // replays the lower bridge approach, never modifies score or original route.
 game.seek(735.2,{replay:true});state=readState();if(!stage5RealPalmAllowed(state))return false;
 if(mode!=='lower')changeMode('lower');setCamera('detail');viewFree=true;
 syncWorld(state,performance.now()/1000);
 const m=st[4]?.m,rig=ppl.find(x=>x.name==='orig:ji');if(!m||!rig)return false;
 const director=EP07K5RealPalmDirector.create(T,{m,cast:castFactory,actor:rig,Nav:EP07IslandNav,FX:EP07K5RealPalm,observeFrom:()=>lensPreview41?.objectiveCamera?.position?.clone()||ship.localToWorld(V(-4.31,-3.92,7.04)),extraGroups:shipReceiverTongue61?.group.visible?[shipReceiverTongue61.faces.find(f=>f.face==='B')?.deck].filter(Boolean):[],authorize:()=>stage5RealPalmAllowed()&&Math.abs(readState().elapsed-735.2)<.001});
 if(!director)return false;
 stage5RealPalmRun={director,m,rig,last:performance.now()/1000,at:735.2};
 toast('五岛 · 原纪衡真实下桥沾漆、翻腕近景。局部导演重演，不是发送者视线或计分');return true;
};
window.ep07.stage5RealPalmState=()=>sessionKind==='director'?stage5RealPalmRun?.director.snapshot()??null:null;
function drawStage5RealPalm(s,current,now){
 const r=stage5RealPalmRun;if(lensPreview41)return;if(!r)return;
 if(!stage5RealPalmAllowed(s)||Math.abs(s.elapsed-r.at)>.001){stopStage5RealPalm();return;}
 const dt=Math.max(0,Math.min(.10,now-r.last));r.last=now;
 const snap=r.director.sample(run38?.shot==="palm"?0:dt);if(!snap||snap.blocked){stopStage5RealPalm();setCamera("paint");return;}
 const f=r.director.fx.actualFoot(),hand=r.director.fx.hand.getWorldPosition(V(0,0,0)),show=snap.contact?.ok&&snap.elapsed>=740.8;
 const aim=show?r.director.fx.palm.getWorldPosition(V()):f.clone().add(V(0,-.92,0));const offset=show?V(-.26,-.09,-.96):V(-1.85,-.95,-2.15);
 offset.transformDirection(r.m.group.matrixWorld).multiplyScalar(show?1.42:3.05);
 cam.position.copy(aim.clone().add(offset));target.copy(aim);cam.up.set(0,-1,0);cam.fov=show?38:52;cam.updateProjectionMatrix();cam.lookAt(target);lastInput=performance.now();
}

function stopStage5Preview(){stopStage5RealPalm();stopStage5Memory();if(stage5Film)stage5Film.visible=false;if(stage5Preview){const ss=st[4]?.m?.stationSign;ss?.hideFilmProjection();ss?.reset();stage5Preview=null;}}
function drawStage5Preview(s,current,t){
 if(!stage5Preview)return;
 const b=stage5Preview,sign=st[4]?.m?.stationSign,cur=st[4],local=s.elapsed%180;
 if(!automatic||playing||selected!==5||current!==5||s.variant!=='text'||!s.docked||Math.abs(s.elapsed-b.at)>.001||window.ep07?.walk?.active||window.ep07?.islandWalk?.active){stopStage5Preview();return;}
 if(!sign)return;const cast=ppl[b.beat==='film'?2:3],native=castFactory.native(cast);if(!native)return;
 let foot,target,hand=native.handR,lower=b.beat!=='film';
 if(b.beat==='film'){
  sign.previewFlip(0);foot=ship.localToWorld(V(-.5,1.25,5.85));target=ship.localToWorld(V(-.5,2.72,6.31));
 }else{
  sign.previewFlip(b.beat==='red'?0:1);const contact=b.beat==='red'?sign.redGrip:sign.imprintPoint;
  target=contact.getWorldPosition(V(0,0,0));const loc=b.beat==='red'?V(-5.14,-2.45,22.202):V(-5.02,-2.45,22.208);foot=cur.m.group.localToWorld(loc);
 }
 castFactory.update(cast,{position:foot,layer:lower?'lower':'upper',yaw:0,hand:'R',handTargetWorld:target,faceTarget:true,kind:'hold',force:true,time:t,visible:true});
 const error=castFactory.contactError(cast,target,'R');b.result={ok:false,handError:error,beat:b.beat,isolated:true};
 if(error>.035)return;
 if(b.beat==='film'){
  stage5Film??=sign.createFilm(hand);if(!stage5Film)return;stage5Film.visible=true;
  b.result={...b.result,...sign.showFilmProjection(stage5Film,[ship,cur.m.group,cur.A?.group,cur.B?.group].filter(Boolean))};
 }else if(b.beat==='red'){b.result.ok=sign.touchPaintedPalm(hand);}
 else{b.result.ok=sign.stampPaintedPalm(hand);}
}
window.ep07.previewStage5Evidence=(beat='film')=>{
 if(!automatic||version!=='text'||selected!==5||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||inspectionDirector?.active||!['film','red','stamp'].includes(beat))return false;
 const sign=st[4]?.m?.stationSign;if(!sign)return false;
 if(beat==='stamp'&&!sign.state.realPigment){toast('先完成独立红漆实际接触，才能查看同手盖印。');return false;}
 if(stage5Film)stage5Film.visible=false;sign.hideFilmProjection();
 if(beat!=='stamp')sign.reset();playing=false;peopleOn=true;
 const at=beat==='film'?725:beat==='red'?726:748;stage5Preview={beat,at,result:null};game.seek(at,{replay:true});state=readState();syncWorld(state,performance.now()/1000);
 changeMode('lower');setCamera('detail');refresh();toast('独立导演触点检查 · 非连续剧情，不计分');return stage5Preview?.result??false;
};
function clearEvidencePlayback(keepInspection=false){
 stopCabinPhonePreview();stopStage3Preview();stopStage5Preview();paperDirector?.stop();paperFollow=false;paperShot='';if(!keepInspection){inspectionDirector?.reset();inspectionCarrier?.reset();}stopStage2Preview();
}
function permitExplicitCarrierCut(from,to){return from===5&&to===6&&inspectionDirector?.inspect().phase==='await_explicit_cut'&&inspectionCarrier?.inspect().pigment===true;}
window.ep07.stopStage5Evidence=stopStage5Preview;
window.ep07.stage5EvidenceState=()=>stage5Preview?{...stage5Preview}:null;
// Independent director cut to the true lower face. The original upper 9cm
// observation aperture cannot transmit these rays through opaque sea. Do not
// present this editorial view as the formal player's window/evidence.
let s6EvidenceFraming='wide';
function s6DirectorEvidenceView(kind='wide'){
 const q=inspectionDirector?.inspect(),st6=st[5];if(sessionKind!=='director'||!automatic||version!=='text'||selected!==6||getStation(readState())!==6||!readState().docked||q?.phase!=='finished'||q.carrier.owner!==6||!q.carrier.pigment||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return false;
 if(!['wide','red'].includes(kind)||!inspectionCarrier.red?.visible)return false;
 syncMirrorSide('lower');st6.mg.updateWorldMatrix(true,true);inspectionCarrier.red.updateWorldMatrix(true,false);
 const eye=kind==='wide'?[-3.2,-3.25,7.45]:[-2.5,-4.40,20.60];
 const aim=kind==='wide'?st6.mg.localToWorld(V(-3.005514110279483,-4.195187304669177,17.403330909690073)):inspectionCarrier.red.getWorldPosition(V(0,0,0));
 cam.position.copy(st6.mg.localToWorld(V(...eye)));target.copy(aim);cam.up.set(0,-1,0);cam.fov=kind==='wide'?46:40;camKey='detail';cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;s6EvidenceFraming=kind;lastInput=performance.now();renderer.shadowMap.needsUpdate=true;refresh();
 toast(kind==='wide'?'导演剪切到实际倒面：圆标、轨与同斗，非正式窗口直视。再次点检修斗观看同一实物近景。':'导演同一检修斗漆痕实物近景；未增加正式观察权限。');return true;
}
window.ep07.previewInspection=function(){
 if(!automatic||version!=='text'||playing||getStation(readState())!==selected||!readState().docked||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||inspectionDirector?.active||paperDirector?.active)return false;
 if(!inspectionDirector)inspectionDirector=EP07InspectionDirector.create({carrier:inspectionCarrier,allowed:()=>automatic&&version==='text'&&!playing&&getStation(readState())===selected&&readState().docked&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active,getStation:()=>selected,onAwaitCut:()=>toast('检修斗已真实回到源端。切至六岛并点检修斗证据，继续该实体的另一段轨迹。'),onFinish:()=>s6DirectorEvidenceView('wide')});
 if(selected===5&&st[4]?.m?.stationSign?.state?.stamped){loadStation(6);return inspectionDirector.startFive();}
 if(selected===6){if(inspectionDirector.inspect().phase==='finished')return s6DirectorEvidenceView(s6EvidenceFraming==='wide'?'red':'wide');return inspectionDirector.enterSix();}
 toast('请先在五岛完成同手盖印证据，再观察检修斗。');return false;
};
window.ep07.previewPaper=function(){
 if(!automatic||version!=='text'||selected!==6||getStation(readState())!==6||!readState().docked||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||inspectionDirector?.active)return false;
 if(paperDirector?.active){paperDirector.stop();return true;}playing=false;peopleOn=true;figureGroup.visible=true;loadStation(6);syncWorld(readState(),performance.now()/1000);
 const q=st[5],paper=q.m.paperReturn;
 paperDirector=EP07PaperDirector.create({THREE:T,shipObj,paper,castFactory,ji:ppl.find(g=>g.name==='orig:ji'),lin:ppl.find(g=>g.name==='mirror:lin'),islandGroup:q.A.group,
 allowed:()=>automatic&&version==='text'&&selected===6&&getStation(readState())===6&&readState().docked&&!playing&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active,
 makeShipNav:()=>EP07FreeShipNav.create(T,shipObj,'A',{darkboxes}),makeIslandNav:()=>EP07IslandNav.create(T,q.A.group,{extraGroups:[q.m.upper.bank,paper.group],bounds:[-6,2,19,25]}),onRestore:()=>{lastInput=performance.now();}});
 changeMode('upper');setCamera('handoff');const ok=paperDirector.start();if(ok){paperFollow=true;paperShot='';paperCamera('table');}lastInput=performance.now();return !!ok;
};
function paperCamera(shot){if(!paperDirector?.active||!paperFollow||paperShot===shot)return;paperShot=shot;paperCameraInternal=true;try{
 if(shot==='corridor'){setCamera('corridor',true);return;}
 const b=shot==='table'?st[5].mg:ship;b.updateWorldMatrix(true,false);
 const q=shot==='table'?{eye:[-1.248,3.47,23.327],target:[-3.6,2.27,22.85],fov:40}:{eye:[.85,2.85,5.65],target:[-.88,2.53,6.02],fov:52};
 cam.position.copy(b.localToWorld(V(...q.eye)));target.copy(b.localToWorld(V(...q.target)));cam.up.set(0,1,0);cam.fov=q.fov;camKey='detail';cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;lastInput=performance.now();
 }finally{paperCameraInternal=false;}}
function updatePaperDirector(dt){if(!paperDirector?.active)return;if(!automatic||playing||selected!==6||getStation(readState())!==6||!readState().docked||version!=='text'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active){paperDirector.stop();return;}paperDirector.update(dt);if(paperFollow){const t=paperDirector.inspect().elapsed;paperCamera(t<3.2||t>=12.13?'table':t<10.85?'corridor':'rod');}lastInput=performance.now();}
window.ep07.paperDirectorState=()=>sessionKind==='director'?paperDirector?.inspect()||null:null;window.ep07.inspectionDirectorState=()=>sessionKind==='director'?inspectionDirector?.inspect()||null:null;
// Local director sequence only. The exact physical evidence POV is retained
// unless the viewer explicitly moves the camera; playback cuts after the
// observation to the actual receiving chamber, then the original sender.
function stopStage2Preview(){restoreDirectorK2();stage2Preview=false;stage2Follow=false;stage2Shot='mirror';for(const q of waistClips){q.setLoose(false);q.group.visible=false;}}
const stage2Allowed=()=>sessionKind==='director'&&automatic&&version==='text'&&selected===2&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;
window.ep07.previewStage2=function(face='A',framing='clip'){
 if(!stage2Allowed()||!['A','B'].includes(face)||!window.EP07Stage2Blocking)return false;
 const q=EP07Stage2Blocking.camera(face,{director:true,variant:'text',station:2,visit:1,elapsed:190.5,framing});if(!q)return false;
 playing=false;stopEquipment(true);clearEvidencePlayback();peopleOn=true;figureGroup.visible=true;displayCast49();
 game.seek(190.5,{replay:true});state=readState();stage2Preview=true;stage2Face=face;stage2CameraInternal=true;
 try{changeMode(face==='B'?'lower':'upper');syncWorld(state,performance.now()/1000);const basis=st[1].mg;basis.updateWorldMatrix(true,false);cam.position.copy(basis.localToWorld(V(...q.eye)));target.copy(basis.localToWorld(V(...q.target)));cam.up.copy(V(...q.up));cam.fov=q.fov||35;camKey='detail';cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;renderer.shadowMap.needsUpdate=true;}
 finally{stage2CameraInternal=false;}
 stage2Follow=true;stage2Shot=face==='B'&&framing==='context'?'mirror-context':'mirror';lastInput=performance.now();$('play').textContent='▶ 剧情演示';refresh();return true;
};
function stage2CameraPose(face,shot){
 const q=EP07Stage2Blocking.handoffCamera(face,shot);if(!q)return false;
 stage2CameraInternal=true;try{const basis=st[1].mg;basis.updateWorldMatrix(true,false);if(mode!==(face==='B'?'lower':'upper'))changeMode(face==='B'?'lower':'upper',true);
 cam.position.copy(basis.localToWorld(V(...q.eye)));target.copy(basis.localToWorld(V(...q.target)));cam.up.copy(V(...q.up));camKey='handoff';cam.fov=q.fov;cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;lastInput=performance.now();renderer.shadowMap.needsUpdate=true;return true;}finally{stage2CameraInternal=false;}
}
window.ep07.previewStage2Contact=function(shot='receiver',face='B'){
 if(!stage2Allowed()||!['receiver','sender','sender-context','approach'].includes(shot)||!['A','B'].includes(face)||!EP07Stage2Blocking.handoffCamera(face,shot))return false;
 playing=false;stopEquipment(true);clearEvidencePlayback();peopleOn=true;figureGroup.visible=true;displayCast49();
 // Director stills only: the actual authored pre-capture key and both
 // actual grip poses happen before 194s. Recipient close can continue hold.
 game.seek(shot==='receiver'?196.5:shot==='approach'?192:193.4,{replay:true});state=readState();stage2Preview=true;stage2Face=face;stage2Follow=false;stage2Shot='contact-'+shot;syncWorld(state,performance.now()/1000);const ok=stage2CameraPose(face,shot);refresh();
 toast(shot==='approach'?'导演真实缓坡路线：程希下观察垫绕至实际接收握柄，不计分。':shot==='receiver'?'导演实际接收面握柄：钥匙在封闭传送装置，不伪造同窗共握。':shot==='sender-context'?'导演原周发送台脸部反应；同一实物随后插槽。':'导演发件台真实双手与插槽：原钥仅在受理前可见，不计分。');return ok;
};
function stage2DirectorBeat(s){if(!stage2Preview||!stage2Follow||!stage2Allowed())return;let t=s.elapsed??0;if(t<(stage2Face==='B'?190.65:192.35))return;
 const next=t>=200.2?'clip':t>=194?'receipt':t>=193.25?'sender':stage2Face==='B'?'approach':'receiver';if(next===stage2Shot)return;
 if(next!=='clip'){const face=next==='receiver'?stage2Face:'B';stage2CameraPose(face,next==='sender'?'sender':next==='approach'?'approach':'receiver');stage2Shot=next;return;}
 stage2CameraInternal=true;try{const basis=st[1].mg;basis.updateWorldMatrix(true,false);if(mode!=='lower')changeMode('lower',true);camKey='darkbox';const e=V(-1.70,-3.60,4.30),q=V(-2.511632,-3.276840,5.089742);
 cam.position.copy(basis.localToWorld(e));target.copy(basis.localToWorld(q));cam.up.set(0,-1,0);cam.fov=36;cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;stage2Shot='clip';lastInput=performance.now();renderer.shadowMap.needsUpdate=true;}finally{stage2CameraInternal=false;}
}
window.ep07.stage2DirectorState=()=>sessionKind==='director'?{active:stage2Preview,face:stage2Face,follow:stage2Follow,shot:stage2Shot}:null;

// Explicit independent evidence shots. No score, identity adjudication or
// fabricated removal/retrieval: the collection cut starts with the actual
// original Aye's two slippers already placed, then the lower native Zhou cuff.
let stage3Preview=null;
const stage3Allowed=()=>sessionKind==='director'&&automatic&&version==='text'&&selected===3&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;
function stopStage3Preview(){const q=st[2]?.m?.stage3Evidence;if(stage3Preview){q?.restorePair({resetShot:true});q?.clearCuff();}stage3Preview=null;}
function drawStage3Preview(s,current,t){
 const b=stage3Preview,q=st[2]?.m?.stage3Evidence;
 if(!b)return;if(!stage3Allowed()||playing||!s.docked||current!==3||s.visit!==1||Math.abs(s.elapsed-b.at)>.001){stopStage3Preview();return;}
 if(!q?.stage?.ready)return;
 const prev=b.clock;b.clock=Math.min(4,b.clock+Math.max(0,Math.min(.09,t-b.last)));b.last=t;
 if(b.beat==='shoes'){
   // Hinge fall obeys its actual local gravity duration after the release.
   const tau=b.clock,fall=Math.max(.1,q.collectionFallSeconds),end=1.35+fall,p=tau<.55?0:tau<1.35?.42*(tau-.55)/.80:tau<end?.42+.48*(tau-1.35)/fall:Math.min(1,.9+.1*(tau-end)/.22);
   b.result=q.setCollection(p);
 }else{
   // Receiving rule selects the real layer; no fixed truth==lower convention.
   const zhou=ppl.find(g=>g.name===b.zhou),basis=st[2].mg;
   if(!zhou)return;basis.updateWorldMatrix(true,false);
   const foot=basis.localToWorld(V(.70,-2.432,8.776666666666667)),grip=basis.localToWorld(V(1.35,-3.6,9.026666666666667));
   const qYaw=basis.getWorldQuaternion(new T.Quaternion()),dir=V(1,0,0).applyQuaternion(qYaw);
   castFactory.update(zhou,{position:foot,layer:'lower',yaw:Math.atan2(dir.x,dir.z),kind:'hold',hand:'L',handTargetWorld:grip,force:true,time:b.at+b.clock,visible:peopleOn});
   q.previewDrips({director:true,elapsed:b.at+b.clock});
   b.result=q.wetSleeve(zhou,{director:true,elapsed:b.at+b.clock,previousElapsed:b.at+prev,obstacles:[ship]});
 }
 if(b.clock<4){lastInput=performance.now();renderer.shadowMap.needsUpdate=true;}
}
window.ep07.previewStage3Evidence=function(beat='shoes'){
 if(!stage3Allowed()||!['shoes','sleeve'].includes(beat))return false;
 playing=false;stopEquipment(true);clearEvidencePlayback();loadStation(3);peopleOn=true;figureGroup.visible=true;displayCast49();
 game.seek(370,{replay:true});state=readState();changeMode('lower',true);syncWorld(state,performance.now()/1000);
 const q=st[2].m.stage3Evidence,aye=ppl.find(g=>g.name==='orig:aye');if(!q?.stage?.ready||!aye||state.recipient!=='zhou')return false;
 const zhou=(state.correctRoute==='down'?'orig:':'mirror:')+'zhou';
 if(beat==='shoes'){const bind=q.bindPair([{actor:aye,side:'L'},{actor:aye,side:'R'}]);if(!bind.ok)return false;const placed=q.setPlacedShot({director:true,initialShot:true});if(!placed.ok)return false;}
 stage3Preview={beat,at:state.elapsed,zhou,clock:0,last:performance.now()/1000,result:null};
 const basis=st[2].mg,e=beat==='shoes'?V(-3.6,-4.9,20):V(2.8,-4.2,8.8),aim=beat==='shoes'?V(-1.7,-2.94,21.5):V(1.0,-3.4,8.95);basis.updateWorldMatrix(true,false);
 cam.position.copy(basis.localToWorld(e));target.copy(basis.localToWorld(aim));cam.up.set(0,-1,0);cam.fov=beat==='shoes'?42:48;camKey='detail';cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;lastInput=performance.now();renderer.shadowMap.needsUpdate=true;
 $('play').textContent='▶ 剧情演示';refresh();toast(beat==='shoes'?'导演独立物证：同一原阿野双鞋已放湿台，翻落入两筐；不模拟脱鞋人或计分':'导演独立物证：依据本班接收层确定下层周，实际水滴撞袖；不计分');return true;
};
window.ep07.stage3EvidenceState=()=>sessionKind==='director'&&stage3Preview?{...stage3Preview}:null;
// Independent cabin contact check: original phone and actual resident Zhou
// only when she occupies this candidate cabin in the present berth. No
// conversation, clues, calls, score, identity inference, or invented ear shot.
let cabinPhonePreview=null;
function cabinPhoneAllowed(s=readState()){return sessionKind==='director'&&automatic&&!playing&&s?.docked&&selected===getStation(s)&&mode!=='section'&&s.sender!=='zhou'&&s.recipient!=='zhou'&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;}
function stopCabinPhonePreview(){const b=cabinPhonePreview;if(!b)return;shipObj.animation.phonePose(b.face,1,0,0);cabinPhonePreview=null;lastInput=performance.now();}
function drawCabinPhonePreview(s,current,t){
 const b=cabinPhonePreview;if(!b)return;
 if(!cabinPhoneAllowed(s)||camKey!=='cabin'||mode!==b.mode||current!==b.station||Math.abs(s.elapsed-b.at)>.001){stopCabinPhonePreview();return;}
 b.clock=Math.min(5.3,b.clock+Math.min(.085,Math.max(0,t-b.last)));b.last=t;const u=b.clock,ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);},yaw=ship.rotation.y+Math.PI*.5-.4;
 const foot=ship.localToWorld(b.spawn.clone().lerp(b.stance,u<1?ease(u):u>4.3?1-ease((u-4.3)/1):1)),lo=b.mode==='lower',actor=b.actor;
 if(u<1||u>4.3){
   const dir=b.stance.clone().sub(b.spawn);if(u>4.3)dir.negate();const walkingYaw=ship.rotation.y+Math.atan2(dir.x,dir.z),blend=u<1?ease((u-.65)/.35):1-ease((u-4.3)/.28),yy=walkingYaw+Math.atan2(Math.sin(yaw-walkingYaw),Math.cos(yaw-walkingYaw))*blend;
   castFactory.update(actor,{position:foot,layer:lo?'lower':'upper',yaw:yy,kind:'walk',time:u,moving:true,force:true,visible:peopleOn});
 }else{
   const p=u<1.5?0:u<2.35?ease((u-1.5)/.85):u<2.9?1:u<3.75?1-ease((u-2.9)/.85):0,amount=u<1.5?ease((u-1)/.5):u>3.75?1-ease((u-3.75)/.55):1;
   if(b.progress!==p){shipObj.animation.phonePose(b.face,1,p,0);b.progress=p;}
   b.phone.updateWorldMatrix(true,true);const grip=b.phone.getObjectByName('phone.handset_grip').getWorldPosition(V());
   castFactory.update(actor,{position:foot,layer:lo?'lower':'upper',yaw,kind:'hold',hand:b.hand,handTargetWorld:grip,amount,force:true,time:u,visible:peopleOn});
   b.handError=castFactory.contactError(actor,grip,b.hand);
 }
 b.phase=u<1?'approach':u<1.5?'reach':u<2.35?'pull':u<2.9?'held':u<3.75?'replace':u<4.3?'release':'walk-back';
 if(u>=5.3){stopCabinPhonePreview();return;}lastInput=performance.now();renderer.shadowMap.needsUpdate=true;
}
window.ep07.previewCabinPhone=()=>{
 if(!cabinPhoneAllowed()){toast('本班周之之正在交付/接收或当前非静止导演勘景，不能调离真实站位。');return false;}
 stopEquipment(true);clearEvidencePlayback();const s=readState(),lo=mode==='lower',face=lo?'B':'A',phone=shipObj.animation.candidatePhones[face]?.[1],actor=ppl.find(a=>a.name===(lo?'mirror:zhou':'orig:zhou'));if(!phone||!actor||!window.EP07FreeShipNav)return false;
 peopleOn=true;figureGroup.visible=true;displayCast49();ship.updateMatrixWorld(true);
 const spawn=V(...shipObj.anchors[lo?'candidateLower':'candidateUpper'][1]),stance=ship.worldToLocal(phone.getObjectByName('phone.operator_stand').getWorldPosition(V())).add(V(-.12,0,.16));
 const nav=EP07FreeShipNav.create(T,shipObj,face,{darkboxes});if(!nav.spawn(spawn.x,spawn.z).ok)return false;
 for(let k=1;k<=40;k++){const q=spawn.clone().lerp(stance,k/40),r=V(...nav.position);if(!nav.move(q.x-r.x,q.z-r.z).ok){toast('当前实际候验室有遮挡，停止导演接触检查。');return false;}}
 cabinPhonePreview={face,mode,station:selected,at:s.elapsed,actor,phone,spawn,stance,restCord:phone.getObjectByName('phone.hanging_coiled_cable')?.geometry,hand:lo?'R':'L',clock:0,last:performance.now()/1000,progress:-1,phase:'approach',handError:null};
 setCamera('cabin');lastInput=performance.now();refresh();toast('导演检查：周之之沿本候验室真实动线握取同一听筒、拉出并归位。不演未通过碰撞检查的贴耳动作，不计分。');return true;
};
window.ep07.cabinPhoneState=()=>sessionKind==='director'&&cabinPhonePreview?{phase:cabinPhonePreview.phase,clock:cabinPhonePreview.clock,face:cabinPhonePreview.face,identity:cabinPhonePreview.actor.name,handError:cabinPhonePreview.handError,progress:cabinPhonePreview.progress}:null;
function stepInspection(dt){if(inspectionDirector?.active){inspectionDirector.update(dt);lastInput=performance.now();}}

// V6.1 director only. A fixed ship balcony receives the crew before the
// approaching span has landed. Its hinged apron only opens during transit.
let receivingStage61,shipReceiverTongue61,receiverLiveNav61;
function installReceivingStage61(){
 const group=new T.Group(),leaves=[],bars=[],sideTongues=[],wingSeams=[];
 group.name='V61 paired receiving balconies';ship.add(group);
 const plate=new T.MeshStandardMaterial({color:0x718083,roughness:.79,metalness:.38}),
  metal=new T.MeshStandardMaterial({color:0x40575c,roughness:.62,metalness:.55}),
  trim=new T.MeshStandardMaterial({color:0xb8ae86,roughness:.54,metalness:.4});
 function part(parent,name,x,y,z,w,h,d,m){
  const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.name=name;q.position.set(x,y,z);
  q.castShadow=q.receiveShadow=true;parent.add(q);return q;
 }
 for(const sign of [1,-1]){
  const deck=new T.Group();group.add(deck);deck.scale.y=sign;deck.position.y=sign>0?1.25:-2.45;
  part(deck,'fixed receiver landing',1.94,-.057,7.73,1.56,.13,1.86,plate);
  for(const x of [1.54,2.61]){
   part(deck,'cantilever',x,-.163,7.46,.108,.093,2.22,metal);
   part(deck,'diagonal knee',x,-.404,7.18,.092,.08,1.47,metal).rotation.x=-.34;
  }
  for(const x of [1.22,2.67])part(deck,'stanchion',x,.53,8.61,.059,1.07,.059,metal);
  for(const h of [.51,1.02])part(deck,'outboard rail',1.94,h,8.61,1.47,.048,.05,trim);
  const leaf=new T.Group();deck.add(leaf);leaf.position.set(2.72,.008,0);leaves.push(leaf);
  part(leaf,'folding threshold',.977,-.046,7.8025,1.954,.092,1.695,plate);
  part(leaf,'anti-slip nose',1.92,.002,7.8025,.061,.007,1.675,trim);
  // Native hinged heel flap laps the 45 mm shared watergate bearing
  // clearance after the receiver wing seats. It stays above the shaft.
  const heel=new T.Group();heel.name='receiver actual inboard seam hinge';leaf.add(heel);heel.position.set(.977,-.003,6.955);wingSeams.push(heel);
  part(heel,'receiver actual inboard seam tread',0,0,-.030,1.91,.006,.060,plate);
  for(let x of [-.70,.70])part(leaf,'receiver actual inboard heel hinge',.977+x,.008,6.955,.095,.020,.040,metal);
  for(const z of [6.91,7.7,8.51])part(deck,'hinge',2.71,0,z,.041,.056,.19,metal);
  // The moving bridge and fixed balcony leave a real lateral seam. A
  // miniature anti-slip hinged tongue bears on both surfaces when the guard
  // opens; never a hidden navigation slab. Fold up on the fixed balcony to
  // clear the delivery bridge during stow.
  const tongue=new T.Group();tongue.name='receiver actual seam tongue hinge';deck.add(tongue);tongue.position.set(1.19,.014,7.80);sideTongues.push(tongue);
  part(tongue,'receiver hinged seam tread',-.12,-.016,0,.36,.032,1.13,plate);
  for(let z of [-.49,0,.49]){part(tongue,'receiver tongue anti-slip rib',-.12,.002,z,.29,.004,.026,trim);part(deck,'receiver fixed hinge bearing',1.19,.001,7.8+z,.055,.055,.075,metal);}
  const guard=new T.Group();deck.add(guard);bars.push(guard);
  for(const h of [.49,.99])part(guard,'sliding guard',1.19,h,7.81,.046,.045,1.53,metal);
  for(const z of [7.08,8.54])part(guard,'sliding post',1.19,.49,z,.046,.99,.05,metal);
 }
 return {group,leaves,bars,sideTongues,wingSeams};
}
// A paused inspection and the continuous rehearsal must put the same person
// in the same bunk. Keep PLAN as the sole source of voyage face changes.
// Replay only in the quiet interval between return and the next approach.
const deckFaces51=(()=>{
 const {PLAN,START}=EP07VoyageSeriesV42,faces={...START};
 const calls=PLAN.map(([station,visit,roles,swaps],i)=>{
  const before={...faces};for(const id of swaps)faces[id]=faces[id]==='upper'?'lower':'upper';
  return {station,visit,index:i,before,after:{...faces},swaps};
 });
 return calls;
})();
let curtain51=null,curtainStop51=-1;
function clockDeck51(s){
 const enabled=!liteMode&&sessionKind==='director'&&s.variant==='v3'&&!openingGatePose&&run38?.shot!=='voyage42'&&!walker?.active&&!window.ep07?.islandWalk?.active;
 const n=Math.floor(s.elapsed/180),leg=deckFaces51[n],u=s.elapsed-180*n;
 const travel=enabled&&leg?.swaps.length&&u>=65&&u<146;
 if(curtain51&&(!travel||curtainStop51!==n)){
  curtain51.dispose();curtain51=null;curtainStop51=-1;
 }
 if(!enabled||!leg)return null;
 const faces=u<146?leg.before:leg.after;
 if(!travel)return {faces};
 if(!curtain51){
  const gate=EP07ShipWaterSwap.createSubset(T,shipObj,ppl,{selected:leg.swaps,fromFaces:leg.before,height:id=>castFactory.profile(id).height});
  if(!gate?.ok||!gate.start())throw Error(gate?.reason||'无法启动蓝船水幕');
  curtain51=gate;curtainStop51=n;
 }
 // Keep the real duration where it fits. All movements use the same native
 // station path and real curtain. Stable holds flank shorter transits.
 const dt=Math.min(81,curtain51.duration),start=65+(81-dt)*.5;
 const clock=T.MathUtils.clamp((u-start)/dt,0,1)*curtain51.duration;
 const frame=curtain51.sample(clock);
 return {faces,clock,frame,gate:curtain51};
}
function crewWindow61(s,enabled){
 const t=s.elapsed||0,stop=Math.floor((t+34)/180),u=t-stop*180,station=stop%6+1;
 if(!enabled||s.variant!=='v3'){if(receivingStage61)receivingStage61.group.visible=false;return null;}
 const r=receivingStage61||(receivingStage61=installReceivingStage61());r.group.visible=true;
 if(walker?.nav&&window.EP07ReceiverLiveNavV41&&!receiverLiveNav61)receiverLiveNav61=EP07ReceiverLiveNavV41.bind(T,walker.nav,ship,r,shipReceiverTongue61);
 const active=stop<10&&u<65&&!(stop>=6&&[2,3].includes(station)&&s.solved?.[station-1]);
 const smooth=T.MathUtils.smoothstep;
 const wing=active?Math.max(smooth(u,-15,-13)-smooth(u,-2.5,-.5),smooth(u,30,31.5)-smooth(u,36,38)):0;
 for(const leaf of r.leaves)leaf.rotation.z=(1-wing)*Math.PI/2;
 const heel=T.MathUtils.smoothstep(wing,.98,.999);for(const flap of r.wingSeams||[])flap.rotation.x=(1-heel)*Math.PI/2;
 const shortActive=!!shipReceiverTongue61&&[1,5].includes(station);
 const through=active?smooth(u,3.8,4.25)-smooth(u,shortActive?28.9:26.14,shortActive?29.3:26.5):0;
 for(const tongue of r.sideTongues)tongue.rotation.z=-(1-through)*Math.PI/2;
 for(const guard of r.bars)guard.position.y=-1.055*through;
 if(wing>.999&&!window.ep07?.islandWalk?.watergateActive)shipObj.animation?.setPassengerGate?.(true);
 if(!active)return null;
 const [sender,receiver]=EP07Game.PAIRS[station-1];
 return {u,station,visit:stop>=6?2:1,sender,receiver,shortActive};
}
// Actual upper S6 rail path, sampled from the docked native bridge and
// supported side tongue. Each y is the real mesh support ray, in ship metres.
// The path belongs only to this first-visit director evidence fixture.
let chartRoute46=null;
const chartRoute46Data=[[1.96,1.258,8.05],[1.920965,1.258,8.055516],[1.881929,1.258,8.061032],[1.842894,1.258,8.066548],[1.803858,1.258,8.072064],[1.764823,1.258,8.077579],[1.725787,1.258,8.083095],[1.686752,1.258,8.088611],[1.647716,1.258,8.094127],[1.608681,1.258,8.099643],[1.569645,1.258,8.105159],[1.53061,1.258,8.110675],[1.491574,1.258,8.116191],[1.452539,1.258,8.121706],[1.413503,1.258,8.127222],[1.374468,1.258,8.132738],[1.335433,1.258,8.138254],[1.296397,1.258,8.14377],[1.257362,1.258,8.149286],[1.218077,1.264,8.155542],[1.179265,1.264,8.163142],[1.140925,1.264,8.172085],[1.103057,1.264,8.182372],[1.065661,1.264,8.194002],[1.028738,1.264,8.206976],[0.992286,1.264,8.221294],[0.956306,1.264,8.236955],[0.920799,1.264,8.25396],[0.885763,1.258,8.272308],[0.8512,1.232,8.292],[0.820857,1.258,8.31],[0.790514,1.258,8.328],[0.760171,1.258,8.346],[0.729829,1.258,8.364],[0.699486,1.258,8.382],[0.669143,1.258,8.4],[0.6388,1.258,8.418],[0.60456,1.258,8.438497],[0.570496,1.258,8.459262],[0.536606,1.258,8.480295],[0.502891,1.258,8.501595],[0.469352,1.258,8.523162],[0.435988,1.258,8.544997],[0.402798,1.258,8.5671],[0.369784,1.258,8.58947],[0.336945,1.258,8.612107],[0.304281,1.258,8.635012],[0.271792,1.258,8.658185],[0.24194,1.258,8.679657],[0.212088,1.258,8.701129],[0.182236,1.258,8.722602],[0.152385,1.258,8.744074],[0.122533,1.258,8.765547],[0.092681,1.258,8.787019],[0.062829,1.258,8.808491],[0.032977,1.258,8.829964],[0.002216,1.258,8.851692],[-0.028879,1.258,8.872862],[-0.060305,1.232,8.893474],[-0.092064,1.258,8.913528],[-0.124156,1.258,8.933024],[-0.15658,1.258,8.951962],[-0.189336,1.258,8.970342],[-0.222425,1.258,8.988164],[-0.255846,1.258,9.005428],[-0.2896,1.258,9.022133],[-0.322364,1.258,9.038],[-0.355127,1.258,9.053867],[-0.387891,1.258,9.069733],[-0.420655,1.258,9.0856],[-0.453418,1.258,9.101467],[-0.486182,1.258,9.117333],[-0.518945,1.258,9.1332],[-0.551709,1.258,9.149067],[-0.584473,1.258,9.164933],[-0.617236,1.258,9.1808],[-0.65,1.258,9.196667]];
// Both native hands work on the four already weighted chart corners before
// the first evidence callback. Reach and slide above the surface continuously.
function applyChartPress46(g,c,w,yaw,elapsed,visible){
 const native=castFactory.native(g),target={},overrides={},witnesses=[];
 const sides=['R','L'];
 for(let i=0;i<2;i++){
  const side=sides[i],from=c.from[i],to=c.to[i],idle=castFactory.handWorld(g,side),
   hand=side==='R'?native.handR:native.handL;
  const q=hand.parent.quaternion.clone().slerp(new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI*.5),c.reach);
  const point=from.touch.getWorldPosition(V()).lerp(to.touch.getWorldPosition(V()),c.mix).add(V(0,.001+.052*Math.sin(Math.PI*c.mix),0));
  target[side]=idle.clone().lerp(point,c.reach);overrides[side]={curl:.36*c.reach,quaternion:q};
  witnesses.push({index:c.mix<.5?from.index:to.index,side,point,reach:c.reach,transition:c.mix>0&&c.mix<1,nonScoring:true});
 }
 native.handPoseOverride=overrides;
 try{castFactory.update(g,{position:w,yaw,layer:'upper',kind:'idle',time:elapsed,amount:1,handTargetsWorld:target,force:true,visible});}
 finally{native.handPoseOverride=null;}
 const proof=witnesses.map(x=>({...x,point:undefined,error:castFactory.contactError(g,x.point,x.side)}));
 window.ep07.chartContactV46=proof;return proof;
}
// S6 lower route measured against the actual bridge/side tongue support.
const s6BeamRoutes47Data={"toObs":[[1.96,-2.458,8.05],[1.921669,-2.458,8.055476],[1.883338,-2.458,8.060952],[1.845008,-2.458,8.066427],[1.806677,-2.458,8.071903],[1.768346,-2.458,8.077379],[1.730015,-2.458,8.082855],[1.691684,-2.458,8.088331],[1.653353,-2.458,8.093807],[1.615023,-2.458,8.099282],[1.576692,-2.458,8.104758],[1.538361,-2.458,8.110234],[1.50003,-2.458,8.11571],[1.461699,-2.458,8.121186],[1.423368,-2.458,8.126662],[1.385038,-2.458,8.132137],[1.346707,-2.458,8.137613],[1.308376,-2.458,8.143089],[1.270045,-2.458,8.148565],[1.233566,-2.464,8.154364],[1.197476,-2.464,8.161281],[1.161775,-2.464,8.169318],[1.126464,-2.464,8.178473],[1.091543,-2.464,8.188748],[1.057011,-2.464,8.200141],[1.022869,-2.464,8.212654],[0.989116,-2.464,8.226285],[0.955753,-2.464,8.241035],[0.922779,-2.464,8.256905],[0.890195,-2.464,8.273893],[0.858,-2.432,8.292],[0.827143,-2.458,8.31],[0.796286,-2.458,8.328],[0.765429,-2.458,8.346],[0.734571,-2.458,8.364],[0.703714,-2.458,8.382],[0.672857,-2.458,8.4],[0.642,-2.458,8.418],[0.61008,-2.458,8.43679],[0.578321,-2.458,8.455828],[0.546722,-2.458,8.475112],[0.515284,-2.458,8.494644],[0.484006,-2.458,8.514423],[0.452888,-2.458,8.534449],[0.421931,-2.458,8.554722],[0.391135,-2.458,8.575242],[0.360498,-2.458,8.59601],[0.330023,-2.458,8.617025],[0.299708,-2.458,8.638286],[0.269553,-2.458,8.659795],[0.238659,-2.458,8.682017],[0.207764,-2.458,8.70424],[0.17687,-2.458,8.726462],[0.145976,-2.458,8.748684],[0.115082,-2.458,8.770906],[0.084187,-2.458,8.793128],[0.053293,-2.458,8.815351],[0.02208,-2.458,8.838333],[-0.008543,-2.458,8.861952],[-0.038576,-2.432,8.886209],[-0.068018,-2.458,8.911102],[-0.096871,-2.458,8.936633],[-0.125134,-2.458,8.962801],[-0.152808,-2.458,8.989607],[-0.179891,-2.458,9.017049],[-0.206384,-2.458,9.045129],[-0.232287,-2.458,9.073846],[-0.2576,-2.458,9.1032],[-0.279714,-2.458,9.129429],[-0.301829,-2.458,9.155657],[-0.323943,-2.458,9.181886],[-0.346057,-2.458,9.208114],[-0.368171,-2.458,9.234343],[-0.390286,-2.458,9.260571],[-0.4124,-2.458,9.2868],[-0.436053,-2.458,9.316873],[-0.456975,-2.458,9.347748],[-0.475166,-2.458,9.379424],[-0.490627,-2.458,9.411901],[-0.503357,-2.458,9.445179],[-0.513356,-2.458,9.479258],[-0.520624,-2.458,9.514139],[-0.525162,-2.458,9.549821],[-0.526969,-2.458,9.586304],[-0.526045,-2.458,9.623588],[-0.52239,-2.458,9.661674],[-0.51722,-2.458,9.701316],[-0.512049,-2.458,9.740958],[-0.506878,-2.458,9.780601],[-0.501707,-2.458,9.820243],[-0.496537,-2.458,9.859885],[-0.491366,-2.458,9.899528],[-0.486195,-2.458,9.93917],[-0.481024,-2.458,9.978812],[-0.475854,-2.458,10.018455],[-0.470683,-2.458,10.058097],[-0.465512,-2.458,10.09774],[-0.460341,-2.458,10.137382],[-0.455171,-2.458,10.177024],[-0.45,-2.458,10.216667]],"toGrip":[[-0.45,-2.458,10.216667],[-0.454857,-2.458,10.179429],[-0.459714,-2.458,10.14219],[-0.464571,-2.432,10.104952],[-0.469429,-2.458,10.067714],[-0.474286,-2.458,10.030476],[-0.479143,-2.458,9.993238],[-0.484,-2.458,9.956],[-0.488857,-2.458,9.918762],[-0.493714,-2.458,9.881524],[-0.498571,-2.458,9.844286],[-0.503429,-2.458,9.807048],[-0.508286,-2.458,9.76981],[-0.513143,-2.458,9.732571],[-0.518,-2.458,9.695333],[-0.522297,-2.458,9.657644],[-0.525342,-2.458,9.620064],[-0.527135,-2.458,9.582592],[-0.527676,-2.458,9.545228],[-0.526965,-2.432,9.507974],[-0.525002,-2.458,9.470828],[-0.521787,-2.458,9.433791],[-0.51732,-2.458,9.396863],[-0.5116,-2.458,9.360043],[-0.504629,-2.458,9.323332],[-0.496406,-2.458,9.286729],[-0.486931,-2.458,9.250236],[-0.476203,-2.458,9.213851],[-0.465242,-2.458,9.178774],[-0.454281,-2.458,9.143698],[-0.443319,-2.458,9.108622],[-0.432358,-2.458,9.073546],[-0.421397,-2.458,9.03847],[-0.410435,-2.458,9.003393],[-0.399474,-2.458,8.968317],[-0.388513,-2.458,8.933241],[-0.377551,-2.432,8.898165],[-0.366287,-2.458,8.85993],[-0.356357,-2.458,8.821583],[-0.347759,-2.458,8.783124],[-0.340496,-2.458,8.744553],[-0.334565,-2.458,8.705871],[-0.329969,-2.458,8.667076],[-0.326388,-2.458,8.628182],[-0.322371,-2.458,8.58924],[-0.317847,-2.458,8.550255],[-0.312949,-2.458,8.51122],[-0.30781,-2.458,8.472132],[-0.302568,-2.458,8.432984],[-0.297361,-2.458,8.393773],[-0.291892,-2.458,8.355876],[-0.285508,-2.458,8.318012],[-0.278349,-2.432,8.280177],[-0.270551,-2.458,8.242365],[-0.262253,-2.458,8.204572],[-0.253592,-2.458,8.166792],[-0.244706,-2.458,8.129021],[-0.235733,-2.458,8.091253],[-0.226808,-2.458,8.053482],[-0.218072,-2.458,8.015705],[-0.209662,-2.458,7.977916],[-0.201715,-2.458,7.940111],[-0.194368,-2.458,7.902283],[-0.18776,-2.458,7.864427],[-0.182028,-2.458,7.826539],[-0.17731,-2.458,7.788615],[-0.173743,-2.458,7.750648],[-0.171465,-2.458,7.712633],[-0.170615,-2.458,7.674567],[-0.171328,-2.458,7.636441],[-0.173745,-2.458,7.598254],[-0.178,-2.458,7.56]],"toStage":[[-0.178,-2.458,7.56],[-0.159231,-2.458,7.574485],[-0.140461,-2.458,7.58897],[-0.121692,-2.458,7.603455],[-0.102923,-2.458,7.61794],[-0.084153,-2.458,7.632425],[-0.065384,-2.458,7.64691],[-0.046615,-2.458,7.661395],[-0.027845,-2.432,7.67588],[-0.009076,-2.458,7.690365],[0.009693,-2.458,7.70485],[0.028463,-2.458,7.719335],[0.047232,-2.458,7.73382],[0.066001,-2.458,7.748305],[0.070237,-2.458,7.751264],[0.074716,-2.458,7.753794],[0.079438,-2.458,7.755892],[0.094876,-2.458,7.761896],[0.117579,-2.458,7.770725],[0.140282,-2.458,7.779554],[0.162985,-2.458,7.788383],[0.185688,-2.458,7.797212],[0.208391,-2.458,7.806041],[0.231095,-2.458,7.81487],[0.253798,-2.458,7.823699],[0.276501,-2.458,7.832528],[0.299204,-2.458,7.841357],[0.321907,-2.458,7.850186],[0.34461,-2.458,7.859015],[0.367314,-2.458,7.867844],[0.390017,-2.458,7.876673],[0.41272,-2.458,7.885502],[0.43153,-2.458,7.891845],[0.45068,-2.458,7.896376],[0.47017,-2.458,7.899094],[0.49,-2.458,7.9],[0.514655,-2.458,7.9],[0.53931,-2.458,7.9],[0.563966,-2.458,7.9],[0.588621,-2.458,7.9],[0.613276,-2.458,7.9],[0.637931,-2.458,7.9],[0.662586,-2.458,7.9],[0.687241,-2.458,7.9],[0.711897,-2.458,7.9],[0.736552,-2.458,7.9],[0.761207,-2.458,7.9],[0.785862,-2.458,7.9],[0.810517,-2.458,7.9],[0.835172,-2.458,7.9],[0.859828,-2.458,7.9],[0.884483,-2.458,7.9],[0.909138,-2.464,7.9],[0.933793,-2.464,7.9],[0.958448,-2.464,7.9],[0.983103,-2.464,7.9],[1.007759,-2.464,7.9],[1.032414,-2.464,7.9],[1.057069,-2.464,7.9],[1.081724,-2.464,7.9],[1.106379,-2.464,7.9],[1.131034,-2.464,7.9],[1.15569,-2.464,7.9],[1.180345,-2.464,7.9],[1.205,-2.464,7.9],[1.229655,-2.464,7.9],[1.25431,-2.458,7.9],[1.278966,-2.458,7.9],[1.303621,-2.458,7.9],[1.328276,-2.458,7.9],[1.352931,-2.458,7.9],[1.377586,-2.458,7.9],[1.402241,-2.458,7.9],[1.426897,-2.458,7.9],[1.451552,-2.458,7.9],[1.476207,-2.458,7.9],[1.500862,-2.458,7.9],[1.525517,-2.458,7.9],[1.550172,-2.458,7.9],[1.574828,-2.458,7.9],[1.599483,-2.458,7.9],[1.624138,-2.458,7.9],[1.648793,-2.458,7.9],[1.673448,-2.458,7.9],[1.698103,-2.458,7.9],[1.722759,-2.458,7.9],[1.747414,-2.458,7.9],[1.772069,-2.458,7.9],[1.796724,-2.458,7.9],[1.821379,-2.458,7.9],[1.846034,-2.458,7.9],[1.87069,-2.458,7.9],[1.895345,-2.458,7.9],[1.92,-2.458,7.9],[1.9375,-2.458,7.9025],[1.95,-2.458,7.91],[1.9575,-2.458,7.9225],[1.96,-2.458,7.94],[1.96,-2.458,7.962],[1.96,-2.458,7.984],[1.96,-2.458,8.006],[1.96,-2.458,8.028],[1.96,-2.458,8.05]]};let s6BeamRoutes47=null;
const s6BeamObserverYaw47=-1.2490457723982618;
function s6BeamEye47(){
 const actor=ppl.find(o=>o.name.endsWith(':lin')&&Math.abs(Math.abs(o.rotation.z)-Math.PI)<.1&&o.visible);
 const bank=st[5]?.m?.anchors?.s6BeamInspection47;
 if(!actor||!bank)return null;const rig=castFactory.native(actor),eye=rig.head.localToWorld(V(.032,.105,.093));
 return {actor,bank,eye};
}
function poseS6BeamEye47(){
 const q=s6BeamEye47();if(!q)return false;
 cam.position.copy(q.eye);target.set(0,0,0);for(const f of q.bank.facets)target.add(f.holder.getWorldPosition(V()));target.multiplyScalar(.25);
 cam.up.set(0,-1,0);cam.fov=40;cam.near=.08;cam.far=2600;cam.updateProjectionMatrix();cam.lookAt(target);cam.updateMatrixWorld(true);return true;
}
function actorBlocking61(c,k,role,mirror,s,cur){
 const {u,station,visit}=c,isRecv=role===c.receiver;
 if(!isRecv&&role!==c.sender)return null;
 const down=station===4&&visit===2?false:EP07Game.RULES.initialRoutes[station-1]==='down';
 const lo=isRecv?(mirror!==down):mirror,h=lo?-2.45:1.25;
 const a=shipObj.anchors,lane=(lo?a.candidatePathLower:a.candidatePathUpper)[k].map(x=>V(...x));
 const d=darkboxes[lo?1:0],desk=ship.worldToLocal(d.group.localToWorld(V(0,0,.67)));
 const P=(x,z)=>V(x,h,z),B=(x,z)=>V(x,h+(lo?-.008:.008),z);
 let target=null,targetHardware=null,foot,yaw,walking=false,crouch=false,observerStep=null;
 const points=lane.slice(0,4);
 // Separate corridor windows. Both receivers pass their actual passenger
 // door while ashore bridges are stowed. Senders enter the staggered lock.
 if(isRecv)points.push(P(3.77,2.25),P(3.77,5.48),P(3.85,6.53),B(3.85,8.05),B(1.96,8.05));
 else points.push(P(-3.09,2.25),P(-3.09,3.24),P(-2.86,3.84),P(-2.70,4.57),desk);
 const start=isRecv?-3:-20,stop=isRecv?30.65:48;
 // Non-scoring choreography along the verified true ship floor. Each corner
 // is arc-rounded and actual horizontal motion drives the original rig gait.
 const RM=window.EP07ActorRouteMotion;
 const route=RM.cached((isRecv?'receiver':'sender')+'-'+(lo?'B':'A')+'-'+k,points);
 const move=RM.approach(route,u,start,stop,1.4,points[0].z>shipOffset?Math.PI:0,isRecv?-Math.PI/2:0);
 foot=V(...move.position);yaw=move.yaw;walking=move.walking;
 let gaitTime=move.gaitTime,gaitAmount=move.amount;
 if(move.phase==='work'&&!isRecv){
  const side=mirror?'mirror':'original';
  if(s.docked&&(game.isPending(side,station)||s.events?.some(e=>e.station===station&&(e.side||'original')===side&&e.type==='submit'&&s.elapsed-e.time<1.45))){
   target=d.parts?.handles?.[1]?.getObjectByName('grip_1')?.getWorldPosition(V())||null;
  }
  crouch=(station===3&&u>=5&&u<14)||(station===1&&u>=9&&u<15)||(station===4&&visit===2&&u>=6&&u<16);
  // S2 direct native-eye stance, physically reached by two planted
  // short side-steps inside the same original booth, not a camera teleport.
  if(station===2&&visit===1&&!mirror&&role==='zhou'&&u>=6&&u<=10.60&&!target){
   const obs=ship.worldToLocal(d.group.localToWorld(V(-.20,0,.67))),aim=ship.worldToLocal(d.group.localToWorld(V(-.23,0,-.41)));
   const startYaw=yaw,viewYaw=Math.atan2(aim.x-obs.x,aim.z-obs.z),out=u<7.35,back=u>=10.25;
   const from=back?obs:desk,to=back?desk:obs,start=back?10.25:6,end=back?10.60:7.35,a=back?viewYaw:startYaw,b=back?startYaw:viewYaw;
   const f=T.MathUtils.clamp((u-start)/(end-start),0,1),e=f*f*(3-2*f),turn=Math.atan2(Math.sin(b-a),Math.cos(b-a));
   foot=from.clone().lerp(to,e);yaw=a+turn*e;walking=(out||back)&&f>0&&f<1;gaitTime=0;gaitAmount=0;
   if(walking)observerStep={from,to,a,b,e,f,yaw,foot:foot.clone()};
  }
 }else if(move.phase==='work'&&isRecv){
  const stage=points.at(-1);
  foot=stage.clone();yaw=-Math.PI/2;
  // V40: both physical receiving circuits stay distinct. The wrong fourth
  // stop actually presents the mirror recipient at the original output.
  // Director-only; this does not assert native transfer or change scoring.
  // Station 6 upper chart: actual receiving-side bridge path to the
  // weighted chart and back, never an instantaneous separate scene.
  // This is a director choreography fixture, not evidence of identity.
  if(station===6&&visit===1&&lo&&cur?.m?.anchors?.s6BeamInspection47&&u>4.25&&u<26.14){
   const A=cur.m.anchors,logical=mirror?'mirror':'original',circuit=game.physicalWindowCircuit(logical,station,visit)==='mirror'?'Mirror':'Original',anchor=recipientGrips41?.get('lower',circuit.toLowerCase())?.anchor,q=anchor?ship.worldToLocal(anchor.getWorldPosition(V())):V(Infinity,0,0);
   // This fixed fixture is valid only for its measured physical outlet.
   // If an authored route changes that, fail visibly rather than teleport.
   if(Math.hypot(q.x+.178,q.z+.44-7.56)>.002){window.ep07.beamMotionFault47='physical receipt endpoint changed';return {foot:stage.clone(),lo,yaw:ship.rotation.y-Math.PI/2,walking:false,crouch:false,target:null,gaitTime:0,gaitAmount:0};}
   window.ep07.beamMotionFault47=null;
   const paths=s6BeamRoutes47||(s6BeamRoutes47=Object.fromEntries(Object.entries(s6BeamRoutes47Data).map(([k,p])=>[k,RM.routeFromSamples(p)])));
   const a=RM.approach(paths.toObs,u,8.05,999,1.60,-Math.PI/2,s6BeamObserverYaw47),b=RM.approach(paths.toGrip,u,13.15,999,1.65,s6BeamObserverYaw47,Math.PI),r=RM.approach(paths.toStage,u,26.05,999,1.45,Math.PI,-Math.PI/2);
   const active=r.phase!=='room'?r:b.phase!=='room'?b:a;foot=V(...active.position);yaw=active.yaw;walking=active.walking;gaitTime=active.gaitTime;gaitAmount=active.amount;
   const beamLook=active===a&&a.phase==='work'?T.MathUtils.smoothstep(u,8.05,8.32)*(1-T.MathUtils.smoothstep(u,9.58,9.88)):0;
   if(active===b&&b.phase==='work'){
    const contact=s.events?.find(e=>e.type==='submit'&&e.station===station&&e.route==='down'&&(e.side||'original')===logical&&s.elapsed>=e.time&&s.elapsed<=Math.max(e.time+1.1,e.confirmAt||e.time));
    if(contact){targetHardware=recipientGrips41?.get('lower',circuit.toLowerCase())||null;target=targetHardware?.anchor.getWorldPosition(V())||anchor.getWorldPosition(V());}
   }
   return {foot,lo,yaw:ship.rotation.y+yaw,walking,crouch:false,target,targetHardware,gaitTime,gaitAmount,beamLook};
  }
  if(station===6&&visit===1&&!lo&&cur?.m?.anchors?.v61Chart&&u>4.25&&u<26.14){
   const chart=cur.m.anchors.v61Chart,q=ship.worldToLocal(chart.table.getWorldPosition(V())),RM=window.EP07ActorRouteMotion;
   // The preflight trajectory is invalid if the actual desk has been
   // moved to some other location; do not silently teleport the recipient.
   if(Math.hypot(q.x+1.105,q.z-9.196667)>.025){
    window.ep07.chartMotionFault='S6 physical chart desk position changed';
    return {foot:stage.clone(),lo,yaw:ship.rotation.y-Math.PI/2,walking:false,crouch:false,target:null,gaitTime:0,gaitAmount:0};
   }
   window.ep07.chartMotionFault=null;
   const path=chartRoute46||(chartRoute46=RM.routeFromSamples(chartRoute46Data));
   const motion=RM.approach(path,u,7.2,19.15,1.45,-Math.PI/2,-Math.PI/2);
   foot=V(...motion.position);yaw=motion.yaw;walking=motion.walking;gaitTime=motion.gaitTime;gaitAmount=motion.amount;
   let chartPress=null,chartLook=0;
   if(motion.phase==='work'){
    const smooth=x=>T.MathUtils.smoothstep(x,0,1);
    chartLook=smooth((u-7.2)/.32)*(1-smooth((u-18.75)/.4));
    // The far two corners, then the near two corners: each hand stays in its
    // own half of the actual chart. 08.88s release precedes 09s note,
    // 12s selection and 14s submission; this director gesture never scores.
    const reach=smooth((u-7.22)/.37)*(1-smooth((u-8.58)/.30));
    const mix=smooth((u-7.95)/.36);
    if(reach>0){const wt=(i)=>({...chart.weights[i],index:i});
     chartPress={from:[wt(0),wt(2)],to:[wt(1),wt(3)],reach,mix};
    }
   }
   return {foot,lo,yaw:ship.rotation.y+yaw,walking,crouch:false,target:null,targetHardware:null,gaitTime,gaitAmount,chartPress,chartLook};
  }
  if(([2,3,4].includes(station)||c.shortActive)&&window.EP07ReceiverRouteV40&&cur?.id===station&&u>4.25&&u<(c.shortActive?28.85:26.14)){
   const A=cur.m.anchors,layer=lo?'lower':'upper';
   const logical=(station===4&&visit===1)?(lo?'mirror':'original'):(mirror?'mirror':'original');
   const circuit=game.physicalWindowCircuit(logical,station,visit)==='mirror'?'Mirror':'Original';
   const anchor=A[layer+circuit+'Grip'],q=ship.worldToLocal(anchor.getWorldPosition(V()));
   const wet=station===2&&!lo&&visit===1?ship.worldToLocal((A.wetRailFar||A.wetRail).getWorldPosition(V())):null;
   const gr=B(q.x,q.z+.44),wetPoint=wet?B(wet.x+.42,wet.z+.16):null;
   let motion=EP07ReceiverRouteV40.sample({station,face:lo?'B':'A',visit,u,stage:stage.toArray(),grip:gr.toArray(),wet:wetPoint?.toArray(),circuit,short:c.shortActive,sidestep:station===4&&(visit===1?!lo:lo)});
   if(!motion?.ok){
    window.ep07.receiverMotionFault={station,visit,layer,code:motion?.code||'route_unavailable'};
   }else{
    foot=V(...motion.position);yaw=motion.yaw;walking=motion.walking;gaitTime=motion.gaitTime;gaitAmount=motion.gaitAmount;
    const contact=s.events?.find(e=>e.type==='submit'&&e.station===station&&e.route===(lo?'down':'up')&&(e.side||'original')===logical&&s.elapsed>=e.time&&s.elapsed<=Math.max(e.time+1.1,e.confirmAt||e.time));
    if(motion.wetContact)target=window.EP07WetRailV46.handTarget(T,ship,A.wetRailFar||A.wetRail,u);
    else if(!walking&&contact){targetHardware=recipientGrips41?.get(layer,circuit.toLowerCase())||null;target=targetHardware?.anchor.getWorldPosition(V())||anchor.getWorldPosition(V());}
    crouch=station===4&&visit===1&&lo&&u>=6.45&&u<22&&!target;
    return {foot,lo,yaw:ship.rotation.y+yaw,walking,crouch,target,targetHardware,gaitTime,gaitAmount,wetContact:!!motion.wetContact};
   }
  }else if(!c.shortActive&&u>4.25&&u<26.14){
   const A=cur.m.anchors,layer=lo?'lower':'upper',smooth=T.MathUtils.smoothstep;
   const anchor=A[layer+'OriginalGrip'],q=ship.worldToLocal(anchor.getWorldPosition(V()));
   let x=q.x,z=q.z+.44;
   if(station===1&&visit===2)z+=.47*(1-smooth(u,10.5,11.22));
   if(station===4){
    const sidestep=visit===1?!lo:lo;
    if(sidestep)x=.04+.56*smooth(u,8,9.3)-1.05*smooth(u,17.2,18.75);
    else if(visit===1)crouch=u>=6.45&&u<22;
   }
   if(station===2&&visit===1&&!lo){
    const R=A.wetRail.getWorldPosition(V()),r=ship.worldToLocal(R.clone()),f=1-smooth(u,11.6,13.4);
    x+=(r.x+.42-x)*f;z+=(r.z+.32-z)*f;
    if(u>=6.45&&u<=11.6)target=R;
   }
   const approach=B(x,z),dir=u<14?1:-1;
   const f=dir===1?smooth(u,4.25,6.45):1-smooth(u,24.9,26.14);
   foot.lerp(approach,f);walking=f<1;
   const heading=Math.atan2((x-stage.x)*dir,(z-stage.z)*dir);
   const yawMix=(a,b,v)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*T.MathUtils.clamp(v,0,1);
   // The 30-second handoff and exact prop movement remain unchanged; smooth
   // edge orientation and pose speed only, do not slide across a new route.
   const enter=T.MathUtils.smoothstep(u,4.25,4.75),leave=1-T.MathUtils.smoothstep(u,6.0,6.45);
   const back=T.MathUtils.smoothstep(u,24.9,25.30),park=T.MathUtils.smoothstep(u,25.75,26.14);
   yaw=walking?(dir===1?yawMix(Math.PI,yawMix(-Math.PI/2,heading,enter),leave):yawMix(yawMix(Math.PI,heading,back),-Math.PI/2,park)):Math.PI;
   gaitTime=(dir===1?f:1-f)*stage.distanceTo(approach)/1.1;
   gaitAmount=walking?T.MathUtils.smoothstep(dir===1?u:26.14-u,dir===1?4.25:0,dir===1?4.6:.3)*(dir===1?1-T.MathUtils.smoothstep(u,6.1,6.45):T.MathUtils.smoothstep(u,24.9,25.2)):0;
   if(!walking){
    const route=lo?'down':'up';
    const contact=s.events?.find(e=>e.type==='submit'&&e.station===station&&e.route===route&&
     (e.side||'original')==='original'&&s.elapsed>=e.time&&s.elapsed<=Math.max(e.time+1.1,e.confirmAt||e.time));
    if(contact){targetHardware=recipientGrips41?.get(layer,game.physicalWindowCircuit('original',station,visit))||null;target=targetHardware?.anchor.getWorldPosition(V())||anchor.getWorldPosition(V());}
    if(!target&&((station===1&&visit===2&&u>10.5&&u<11.22)||
      (station===4&&(visit===1?!lo:lo)&&((u>8&&u<9.3)||(u>17.2&&u<18.75)))||
      (station===2&&!lo&&u>11.6&&u<13.4))){walking=true;gaitTime=u;gaitAmount=1;}
   }
  }
 }
 return {foot,lo,yaw:ship.rotation.y+yaw,walking,crouch,target,targetHardware,gaitTime,gaitAmount,observerStep};
}

// V39: no virtual feed is allocated to or shown inside a physical darkbox.
const darkboxPhysical38=window.EP07DarkboxPhysicalV39?.build(T,{ship:shipObj,rooms:darkboxes,transfer:centralTransfer,cast:castFactory,scene});
darkboxPhysical38?.fitControlLabels();
const darkboxAction38=window.EP07DarkboxActionV39?.create(T,{ship:shipObj,rooms:darkboxes,cast:castFactory,actors:ppl,keys:tableKeys});
window.ep07.darkboxActionStatus=()=>darkboxAction38?.status()||{active:false,certified:false};
window.ep07.previewPhysicalOptics40=(station=2,side='original')=>{if(sessionKind!=='director'||!opticPorts40||![2,5].includes(station)||!['original','mirror'].includes(side)||walker?.active||window.ep07?.islandWalk?.active)return false;window.ep07.track38?.stop();playing=false;const elapsed=station===2?187:743;selectStation(station);game.seek(elapsed,{replay:true});state=readState();const face=game.senderWindowLayer(side,station,state.visit);syncMirrorSide(face);setCamera('darkbox');opticPreview40={station,side,face};syncWorld(state,performance.now()/1000);const role=EP07Game.PAIRS[station-1][0],actor=ppl.find(o=>o.name===(side==='mirror'?'mirror:':'orig:')+role),head=castFactory.native(actor)?.head;if(!head)return false;const eye=head.localToWorld(V(.032,.105,.093)),m=st[station-1].m,mesh=station===2?m.anchors.v61WetRail.wetTraces[2]:m.anchors.v61RedRail.paintFilms[2],a=mesh.geometry.attributes.position;let nearest=null,dist=Infinity;const aim=ship.localToWorld(V(-1.08,face==='lower'?-3.46:2.26,9.67));for(let i=0;i<a.count;i++){const p=mesh.localToWorld(V().fromBufferAttribute(a,i));if(p.distanceTo(aim)<dist){nearest=p;dist=p.distanceTo(aim);}}cam.position.copy(eye);target.copy(nearest);cam.up.set(0,face==='lower'?-1:1,0);cam.fov=28;cam.updateProjectionMatrix();cam.lookAt(target);cam.updateMatrixWorld(true);viewFree=true;lastInput=performance.now();return{face,side,station,eye:ship.worldToLocal(eye.clone()).toArray(),target:ship.worldToLocal(nearest.clone()).toArray(),certified:false};};
// QA-only passive optical relay candidate; not bound to a formal rule or button.
window.ep07.previewLensRelay41=()=>{const q=window.ep07.previewPhysicalOptics40(5,'original');if(!q||q.face!=='upper')return false;const actor=ppl.find(o=>o.name==='orig:cheng'),eye=castFactory.native(actor).head.localToWorld(V(.032,.105,.093));lensPreview41=EP07OpticalLensRelayV41.create(T,{ship:shipObj,room:darkboxes[0],scene,eye,excludeActor:actor});cam.position.copy(eye);target.copy(ship.localToWorld(lensPreview41.lenses.at(-1).position.clone()));cam.up.set(0,1,0);cam.fov=28;cam.updateProjectionMatrix();cam.lookAt(target);cam.updateMatrixWorld(true);viewFree=true;lastInput=performance.now();return{optics:lensPreview41.inspect(),formalCertified:false};};
window.ep07.lensRelay41Status=()=>lensPreview41?.lastRender||null;
window.ep07.previewScanPalm41=(options={})=>{if(sessionKind!=='director')return false;const chronological=options.chronological!==false;if(!options.preserveTrack)window.ep07.track38?.stop();playing=false;selectStation(5);game.seek(735.2,{replay:true});state=readState();syncWorld(state,performance.now()/1000);if(!window.ep07.previewStage5RealPalm())return false;const dir=stage5RealPalmRun.director;let palmPoint;if(chronological){if(!window.EP07DarkboxScanDataV41)return false;palmPoint=ship.localToWorld(V(...EP07DarkboxScanDataV41.palmTarget));}else{for(let i=0;i<95;i++){let q=dir.sample(.1);if(!q||q.blocked)return false;if(q.elapsed>=742)break;}palmPoint=dir.fx.palm.getWorldPosition(V());}syncMirrorSide('upper');const actor=ppl.find(o=>o.name==='orig:cheng'),room=darkboxes[0],eye=castFactory.native(actor).head.localToWorld(V(.032,.105,.093));room.parts.cell.setObservationSeal({observationOpen:true,communicationOpen:true});lensPreview41=EP07OpticalLensRelayV41.create(T,{ship:shipObj,room,scene,eye,excludeActor:actor});const scanOrigin=V(-4.31,-3.92,7.04),direction=point=>{const d=ship.worldToLocal(point.clone()).sub(scanOrigin),distance=d.length()+.24;d.normalize();return{yaw:Math.atan2(d.x,d.z),pitch:Math.asin(d.y),distance};},scanEnd=direction(palmPoint),stair=st[4].B.anchors.s5BackStairPigment.mesh,att=stair.geometry.attributes.position,scanMid=direction(stair.localToWorld(V().fromBufferAttribute(att,Math.floor(att.count*.8))));lensAction41=EP07DarkboxScanActionV41.create(T,{shipObj,room,cast:castFactory,actor,optics:lensPreview41,scanEnd,scanMid,audit:!chronological,contactTable:chronological?EP07DarkboxScanDataV41.contacts:null});if(!lensAction41)return false;lensPose41={t:0,shot:'outside',chronological};camKey='darkbox';return{palm:ship.worldToLocal(palmPoint.clone()).toArray(),scanEnd,scanMid,formalCertified:false};};
window.ep07.scanPalm41Seek=(t,shot='eye')=>{if(!lensAction41||!Number.isFinite(t))return false;if(lensPose41.chronological&&t<lensPose41.t-1e-6&&!window.ep07.previewScanPalm41({chronological:true,preserveTrack:true}))return false;lensPose41={...lensPose41,t,shot};return applyLensPose41();};
function applyLensPose41(){if(!lensAction41||!lensPose41)return false;if(lensPose41.chronological){const d=stage5RealPalmRun?.director;if(!d)return false;for(let j=0;j<150;j++){let left=735+lensPose41.t-d.snapshot().elapsed;if(left<1e-6)break;let q=d.sample(Math.min(.1,left));if(!q||q.blocked)return false;}const actual=d.snapshot().elapsed;if(lensPose41.lastDynamicTime!==actual){lensPreview41.invalidateDynamicFrame();lensPose41.lastDynamicTime=actual;}}darkboxes[0].parts.cell.setObservationSeal({communicationOpen:lensPose41.t>=1.7});const q=lensAction41.sample(lensPose41.t);if(!q)return false;if(lensPose41.shot==='eye'){cam.position.copy(ship.localToWorld(V(...q.eye)));target.copy(ship.localToWorld(lensPreview41.lenses.at(-1).position.clone()));cam.up.set(0,1,0);cam.fov=28;}else{const room=darkboxes[0];cam.position.copy(room.group.localToWorld(V(.75,1.94,1.25)));target.copy(room.group.localToWorld(V(.01,1.29,.30)));cam.up.set(0,1,0);cam.fov=49;}cam.updateProjectionMatrix();cam.lookAt(target);cam.updateMatrixWorld(true);viewFree=true;return q;}


window.ep07.keyCustodyStatus=()=>sessionKind==='director'?keyCustody38?.status()||{active:false,certified:false}:null;
function syncCustody38(s,r){
 if(!r||r.error||r.shot!=='keycustody'||sessionKind!=='director'||!automatic||walker?.active||window.ep07?.islandWalk?.active)return;
 if(!keyCustody38?.status().active){
  darkboxAction38.sample({state:s,track:{...r,shot:'send'},enabled:true,physicalFace:'upper'});
  shuttleDirector??=window.EP07V61PhysicalShuttle?.create(T,{ship:shipObj,transfer:centralTransfer});
  if(!shuttleDirector){r.error='实体输送架未能建立';r.playing=false;return;}
  keyCustody38??=window.EP07KeyCustodyV40?.create(T,{ship:shipObj,transfer:centralTransfer,rooms:darkboxes,cast:castFactory,actors:ppl,action:darkboxAction38,station:st[1],existingShuttle:shuttleDirector});
  if(!keyCustody38?.begin({state:s,track:{...r,shot:'send'},director:true})){r.error='原钥、双实物握具或运输架未通过初始化';r.playing=false;return;}
 }
 const x=keyCustody38,previous=x.status().elapsed;
 // Seek uses actual stage boundary poses, never introduces a substitute object.
 let v=previous;const boundaries=Object.values(x.stages);while(v<r.t-1e-8){let u=Math.min(r.t,v+1/60);const cut=boundaries.find(q=>q>v+1e-8&&q<u-1e-8);if(cut!==undefined)u=cut;const a=x.sample(u,{transportAllowed:true,acceptReceipt:true});v=u;if(a.phase==='blocked'){r.t=a.elapsed;r.playing=false;r.error=a.blocked||'原钥实体交接阻塞';r.guideHold=null;return;}}
 const result=x.sample(r.t,{transportAllowed:true,acceptReceipt:true});if(result.phase==='blocked'){r.t=result.elapsed;r.playing=false;r.error=result.blocked||'原钥实体交接阻塞';r.guideHold=null;return;}
 if(shuttleDirector.key)shuttleDirector.key.visible=true;
}
window.ep07.darkboxPhysicalStatus=()=>darkboxPhysical38?.status()||{certified:false};
let boothDetail38='controls';
window.ep07.darkboxDetail=shot=>{if(sessionKind!=='director'||!['entry','controls','selector','key','recorder','slit'].includes(shot)||walker?.active||window.ep07?.islandWalk?.active)return false;boothDetail38=shot;playing=false;setCamera('darkbox');refresh();return true;};
let eventIdentity='',visualStart=0,departureVisualStart=null;function syncWorld(s,t){window.ep07.chartContactV46=null;let p=shipPos(s);
 // Preserve the ship-relative pose when the vessel leaves a berth.
 const attached=playing&&sessionKind==='director'&&!viewFree&&!walker?.active&&['keys','helm','cabin','handoff','lock61','tape61','darkbox','relay38','corridor','darkboxtrack'].includes(camKey);
 if(attached){
  const next=V(p.x,0,p.z),yaw=p.yaw-ship.rotation.y;
  for(const v of [cam.position,target])v.sub(ship.position).applyAxisAngle(V(0,1,0),yaw).add(next);
  cam.lookAt(target);
 }
 ship.position.set(p.x,0,p.z);ship.rotation.y=p.yaw;shipFrame.position.copy(ship.position);shipFrame.rotation.copy(ship.rotation);if(camKey==='terminal'&&version==='text'&&!viewFree&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active)applyTerminalCamera();const current=getStation(s),elapsed=s.elapsed??0;inspectionCarrier?.setVariant(s.variant==='text');if(stage2Preview&&(!stage2Allowed()||current!==2||s.visit!==1||elapsed<180||elapsed>200.8+.001))stopStage2Preview();for(const q of waistClips)q.group.visible=stage2Preview&&stage2Allowed()&&current===2&&s.variant==='text';const localT=elapsed-Math.floor(elapsed/180)*180;const solved=s.solved||[],end=Array.isArray(solved)&&solved.filter(Boolean).length>=6;// White vessel is an independently rigid physical assembly, never moved
// by an answer/board event. The Game timer freezes on actual success;
// the departure visualization runs independently, not a rule-time seek.
whiteBoat.visible=false;
if(whiteBoarding){
 let vt=elapsed;
 if(s.variant==='v3'&&(s.complete||s.failed)&&sessionKind!=='director'){
   const key=sessionKind+'|'+navEpoch+'|'+elapsed;if(whiteVisualEpoch!==key){whiteVisualEpoch=key;whiteVisualAt=t;}vt=elapsed+Math.max(0,t-whiteVisualAt);
 }else if(s.variant==='v3'&&s.complete&&automatic&&whiteDirectorDeparture){
   const key='director|'+navEpoch+'|'+elapsed;if(whiteVisualEpoch!==key){whiteVisualEpoch=key;whiteVisualAt=t;}vt=elapsed+Math.max(0,t-whiteVisualAt);
 }else whiteVisualEpoch=null;
 if(exitFilm61!==null&&sessionKind==='director'&&s.complete&&whiteDirectorDeparture)vt=1795+(run38?.shot==="departure"?run38.t:Math.max(0,t-exitFilm61));
 whiteBoarding.tick(elapsed,{solved:end,sourceSelected:s.variant==='v3',visualElapsed:vt});whiteVisualMoving=s.variant==='v3'&&(s.complete||s.failed)&&vt>elapsed&&vt<1816;if(whiteVisualMoving)lastInput=performance.now();
}else shipObj.animation?.setReturnGate?.(false);
shipObj.animation?.setTerminalState?.(s);
boardRoute.visible=routeOn&&sessionKind==='director'&&!!whiteBoarding?.connected;
if(camKey==='terminal'&&version==='v3'&&!viewFree&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active&&whiteBoat.visible)applyTerminalCamera();
if(!shipReceiverTongue61&&window.EP07ShipReceiverShortTongue)shipReceiverTongue61=EP07ShipReceiverShortTongue.build(T,ship);
 shipReceiverTongue61?.update(s.variant,current,localT);
for(let j=0;j<6;j++){let a=st[j];if(!a.loaded)continue;a.mg.visible=(j+1===current||j+1===selected||ship.position.distanceToSquared(a.mg.position)<80*80)&&camKey!=='overview';if(a.guides)a.guides.visible=routeOn&&j+1===selected&&j+1===current&&!!s.docked&&localT>=4.25&&localT<26.14;let active=j+1===current&&!!s.docked;a.m.passenger?.setAuthorized?.(sessionKind!=='formal'&&automatic&&active&&!window.ep07?.walk?.active); if(!active&&j!==3&&a.mInactive&&!a.m.mirrorEgress?.needsUpdate?.(s)){continue}a.mInactive=!active;let rt=s.correctRoute||'down',route=rt==='up'?'upper':'lower',selectedRoute=s.selectedRoute==='up'?'upper':s.selectedRoute==='down'?'lower':null;let activeLock=(s.locks||[])[j]||0;let originalEvents=(s.events||[]).filter(e=>(e.side||'original')==='original'),event=originalEvents.at(-1),eventT=event?.time??event?.t??-100,eventName=String(event?.type||event?.kind||''),identity=String(eventT)+'|'+eventName+'|'+String(event?.station??'')+'|'+originalEvents.length;if(active&&identity!==eventIdentity){eventIdentity=identity;visualStart=t}let keyP=window.ep07?.walk?.active?(window.ep07.captureVisual||0):0,pending=s.pending?.find(q=>(q.side||'original')==='original');if(active&&pending)keyP=Math.max(.15,Math.min(1,1-(pending.confirmAt-elapsed)/Math.max(1,pending.confirmAt-(pending.acceptedAt??pending.startedAt??pending.time??elapsed))));else if(active&&eventT>=elapsed-2&&eventName.match(/submit|correct|accept|reject|success|wrong|pending|pass|key_/i)){let v=Math.max(0,Math.min(1,(t-visualStart)/1.5));keyP=eventName.match(/wrong|reject/i)?(v<.45?v/.45:(1-v)/.55):v;}a.m.update?.({...s,directorCutaway:automatic&&mode==="section"&&!window.ep07?.walk?.active,activeStation:current,station:current,dockProgress:active?Math.min(1,localT/3.8,(30-localT)/3.5):0,route,selected:selectedRoute,locked:activeLock>elapsed,solved:Array.isArray(s.solved)?s.solved[j]:false,keyProgress:keyP,evidence:active&&(j!==0||s.visit===2)?Math.min(1,Math.max(0,(localT-5)/8)):0,active},t)}
const wetSceneActive=sessionKind==='director'&&current===2&&s.variant==='v3'&&s.visit===1&&s.docked&&localT>=0&&localT<30&&peopleOn&&!openingGatePose&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active&&!walker?.hasWhiteRoster?.();
if(window.ep07.wetRailV46&&!wetSceneActive)window.ep07.wetRailV46.clear();
let cur=st[current-1];if(openingGatePose?.space!=='ship'&&!window.ep07?.islandWalk?.watergateActive)shipObj.animation?.setPassengerGate?.(sessionKind!=='formal'&&!!cur?.m?.passenger?.active?.()&&automatic&&!window.ep07?.walk?.active,current);if(cur.loaded){
 // Director staging only. Runtime true contact is handled by walkActors below.
 // The original/mirror use identical costume/face meshes, never color-coded by truth.
 const activeVisible=peopleOn&&!window.ep07?.walk?.active&&!walker?.hasWhiteRoster?.();
 const deck51=clockDeck51(s);
 const physical61=crewWindow61(s,!openingGatePose);
 const blocking61=sessionKind==='director'&&!window.ep07?.walk?.active?physical61:null;
 const k4=s.keys?.find(k=>k.id==='K4'),releaseBeat=automatic&&activeVisible&&s.variant==='text'&&current===4&&s.visit===2&&elapsed>=1620&&elapsed<=1624&&k4?.holder==='lin'&&k4.status==='held';
 if(!releaseBeat)restoreDirectorK4();
 const pendingSide=side=>game.isPending(side,current);
 const event=(s.events||[]).at(-1),recent=(kind,side)=>event?.type===kind&&(event.side||'original')===side&&event.station===current&&elapsed-(event.time??-999)<1.5;
 const contactSide=side=>s.docked&&(pendingSide(side)||recent('submit',side));
 const boardingCut=!openingGatePose&&sessionKind==='director'&&s.variant==='v3'&&end&&elapsed>=1684&&whiteBoat.visible&&!!whiteBoarding&&!walker?.active&&!walker?.hasWhiteRoster?.();
 if(boardingCut){
  const frame=stageBoard61(s);
  whiteSequence49.apply(frame,activeVisible);
 }
 for(let i=0;!boardingCut&&!openingGatePose&&i<ppl.length;i++){
  let mirror=i>=6,g=ppl[i],k=i%6,role=EP07Game.PLAYERS[k]?.id,side=mirror?'mirror':'original',receiving=s.docked&&!(s.visit===2&&[2,3].includes(current)&&s.solved[current-1])&&role===s.recipient,sending=s.docked&&!(s.visit===2&&[2,3].includes(current)&&s.solved[current-1])&&role===s.sender;
  if(stage5RealPalmRun&&stage5RealPalmRun.rig===g&&current===5)continue;
  if(deck51?.frame){
   const row=deck51.frame.rows.find(r=>r.id===g.name);
   if(row){deck51.gate.applyActor(castFactory,g,row,deck51.clock,activeVisible);continue;}
  }
  const roomLower=deck51?mirror!==(deck51.faces[role]==='lower'):mirror;
  let lo=receiving?(mirror?s.correctRoute==='up':s.correctRoute==='down'):sending?(game.senderWindowLayer(side,current,s.visit)==='lower'):roomLower,y=lo?-2.45:1.25,room=(lo?shipObj.anchors?.candidateLower:shipObj.anchors?.candidateUpper)?.[k];
  if(stage2Allowed()&&stage2Preview&&current===2&&s.variant==='text'&&window.EP07Stage2Blocking){
    let clip=waistClips.find(q=>{let o=q.group;while(o&&o!==g)o=o.parent;return o===g;});
    const pose=EP07Stage2Blocking.apply(T,castFactory,g,cur.mg,clip||null,{director:true,variant:'text',station:2,visit:s.visit,elapsed,visible:activeVisible,shipBasis:ship});if(pose){if(g.name==='orig:zhou'&&!stage2K2AtActualSlot(s,g,pose))restoreDirectorK2();continue;}
  }
  let x=room?.[0]??(-6+k*1.4),z=room?.[2]??(k<3?-1.4:1.4),yaw=p.yaw+(z>shipOffset?Math.PI:0),target=null;
  let localFoot=V(x,y,z),w=localFoot.clone().applyAxisAngle(V(0,1,0),p.yaw).add(ship.position);
  if(receiving){
   const layer=lo?'lower':'upper',route=lo?'down':'up';
   // Actual selected physical circuit, not whether this recipient is real or
   // mirror. In particular a wrong original submission contacts mirror Chen.
   const taking=['original','mirror'].find(w=>contactSide(w)&&(s.selections?.[w]?.route||(w==='original'?s.selectedRoute:null))===route);
   const physical=game.physicalWindowCircuit(taking||side,current,s.visit)==='mirror'?'Mirror':'Original';
   const anchor=cur.m?.anchors?.[layer+physical+'Grip'];
   if(anchor){const q=anchor.getWorldPosition(V(0,0,0)),qLocal=ship.worldToLocal(q.clone());localFoot.set(taking?qLocal.x:0,y,qLocal.z+.44);w=ship.localToWorld(localFoot.clone());}
   else{localFoot.set(0,y,7.55);w=ship.localToWorld(localFoot.clone());}
   if(!taking&&current===4&&s.variant==='v3'&&((!lo&&s.visit===1)||(lo&&s.visit===2))){
    let u=T.MathUtils.smoothstep(elapsed%180,8,10);localFoot.x+=.64*u;w=ship.localToWorld(localFoot.clone());
   }
   if(!taking&&current===2&&!lo&&s.visit===1&&s.variant==='v3'){
     let R=cur.m.anchors.wetRail.getWorldPosition(V()),q=ship.worldToLocal(R.clone());
     localFoot.x=q.x+.38;localFoot.z=q.z+.24;w=ship.localToWorld(localFoot.clone());target=R;
   }
   yaw=p.yaw+Math.PI;
   if(anchor&&taking)target=anchor.getWorldPosition(V(0,0,0));
  }else if(sending){
   // Stand on the original darkbox operator side, using its actual transform
   // and near independent handle, not the old unrelated handoff-wall coordinate.
   const d=darkboxes[lo?1:0];
   if(d?.group){w=d.group.localToWorld(V(0,0,.67));localFoot=ship.worldToLocal(w.clone());const q=d.group.localToWorld(V(0,0,0));yaw=Math.atan2(q.x-w.x,q.z-w.z);if(contactSide(side)){const hand=d.parts?.handles?.[1]?.getObjectByName('grip_1');if(hand)target=hand.getWorldPosition(V(0,0,0));}}
  }
  let dual=null;
  if(releaseBeat&&!mirror&&role==='lin'){
   const d=darkboxes[0];d.parts.setLadderRelease?.((elapsed-1620)/4);d.group.updateWorldMatrix(true,true);
   lo=false;w=d.parts.releaseStance.getWorldPosition(V(0,0,0));localFoot=ship.worldToLocal(w.clone());
   const face=d.group.getWorldQuaternion(new T.Quaternion());
   const gaz=V(Math.sin(2.92),0,Math.cos(2.92)).applyQuaternion(face);yaw=Math.atan2(gaz.x,gaz.z);
   dual={L:d.parts.ladderRelease.getWorldPosition(V(0,0,0)),R:d.parts.releaseKeyHold.getWorldPosition(V(0,0,0))};target=null;
  }
  let crossed=!mirror&&s.variant==='text'&&s.crossed?.includes(role);
  let onPath=false,crouch61=false;
  const mark61=blocking61&&actorBlocking61(blocking61,k,role,mirror,s,cur);
  if(mark61){
   localFoot=mark61.foot;w=ship.localToWorld(localFoot.clone());lo=mark61.lo;yaw=mark61.yaw;target=mark61.target;onPath=mark61.walking;crouch61=mark61.crouch;
  }
  const wetActive=wetSceneActive&&activeVisible&&receiving&&!lo&&role==='cheng';
  if(wetActive){
   const A=cur.m.anchors,anchor=A.wetRailFar||A.wetRail,rail=A.v61WetRail.wetTraces[2];
   const foot=ship.worldToLocal(anchor.getWorldPosition(V()));foot.set(foot.x+.42,1.258,foot.z+.16);
   if(!window.ep07.wetRailV46)window.ep07.wetRailV46=window.EP07WetRailV46.create(T,scene,ship,castFactory);
   window.ep07.wetRailV46.prepare({rig:g,anchor,rail,foot,yaw:ship.rotation.y+Math.PI,u:localT});
  }
  const nativeStep=mark61?.observerStep?castFactory.native(g):null;
  if(nativeStep){
   const q=mark61.observerStep,axis=V(0,1,0),delta=q.to.clone().sub(q.from).applyAxisAngle(axis,-q.a),firstSide=delta.x>=0?1:-1;
   nativeStep.stairFootOverride=({side,goal,scale,rotation})=>{
    const phase=T.MathUtils.clamp(q.f*2-(side===firstSide?0:1),0,1),k=phase*phase*(3-2*phase);
    const z=V(goal.x*scale,0,goal.z*scale),a=z.clone().applyAxisAngle(axis,q.a).add(q.from),b=z.clone().applyAxisAngle(axis,q.b).add(q.to),p=a.lerp(b,k).sub(q.foot).applyAxisAngle(axis,-q.yaw);
    const yawFoot=q.a+Math.atan2(Math.sin(q.b-q.a),Math.cos(q.b-q.a))*k-q.yaw;
    return{position:V(p.x/scale,goal.y+.025*Math.sin(Math.PI*phase)/scale,p.z/scale),rotation:rotation.clone().premultiply(new T.Quaternion().setFromAxisAngle(axis,yawFoot))};
   };
  }
  try{  castFactory.update(g,{position:w,yaw,layer:lo?'lower':'upper',motionPosition:localFoot,motionFrame:'ship',kind:dual||target?'hold':nativeStep?'idle':onPath?'walk':mark61?(crouch61?'crouch':'idle'):receiving&&lo&&current===4&&s.visit===1&&localT<22?'crouch':sending&&current===3&&localT>=5&&localT<14?'crouch':'idle',hand:'R',handTargetWorld:target,handTargetsWorld:dual,faceTarget:!!target,time:dual||mark61?.wetContact||mark61?.beamLook?elapsed:mark61?.walking&&!target&&elapsed<1684?mark61.gaitTime:onPath?elapsed:t,amount:mark61?.walking&&!target&&elapsed<1684?mark61.gaitAmount:1,force:!!dual||onPath||!!nativeStep||!!mark61?.chartLook||!!mark61?.beamLook,visible:activeVisible&&!crossed});}finally{if(nativeStep)nativeStep.stairFootOverride=null;}
  if(mark61?.chartPress)applyChartPress46(g,mark61.chartPress,w,yaw,elapsed,activeVisible&&!crossed);
  if(mark61?.chartLook){const rig=castFactory.native(g);rig.head.rotation.x+=.74*mark61.chartLook;g.updateWorldMatrix(true,true);}
  if(mark61?.beamLook){const rig=castFactory.native(g);rig.head.rotation.x+=.90*mark61.beamLook;g.updateWorldMatrix(true,true);}
  if(mark61?.targetHardware&&window.EP07NativeGraspV41){const zhouLow=lo;const L=EP07NativeGraspV41.cylinder(T,mark61.targetHardware.knob,{angle:zhouLow?60:0});if(L)EP07NativeGraspV41.solve(T,castFactory,g,{position:w,yaw,layer:lo?'lower':'upper',kind:'hold',hand:'L',handTargetWorld:L.point,faceTarget:!zhouLow,time:elapsed,force:true,visible:activeVisible&&!crossed},{L});}
  if(wetActive){const A=cur.m.anchors;window.ep07.wetRailV46.render({rig:g,anchor:A.wetRailFar||A.wetRail,rail:A.v61WetRail.wetTraces[2],u:localT});}
  if(dual){const key=tableKeys.find(k=>k.userData.keyIndex===4);if(key)directorHoldK4(key,castFactory.native(g));}
 }
}
drawCabinPhonePreview(s,current,t);drawStage3Preview(s,current,t);drawStage5Preview(s,current,t);if(paperDirector?.active)paperDirector.applyPose();if(inspectionLin){inspectionLinState=inspectionLin.apply({allowed:sessionKind==='director'&&automatic&&version==='text'&&selected===6&&current===6&&s.docked&&!playing&&!walker?.active&&!window.ep07?.islandWalk?.active,phase:inspectionDirector?.inspect().phase,dt:Math.min(.1,Math.max(0,t-lastLinFrame)),visible:peopleOn});lastLinFrame=t;if(inspectionLinState?.active&&inspectionLinState.stand<1){lastInput=performance.now();renderer.shadowMap.needsUpdate=true;}}
 const scanAuthorized=automatic&&elapsed===0&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;
 if(!scanAuthorized)scanIndex=null;
 preflight?.update({station:current,pregame:elapsed===0,director:automatic&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active,complete:!!s.complete&&s.variant==='text',showPrediction:predictionPreview,activeScan:scanIndex!==null&&scanAuthorized});
 if(scanIndex!==null&&scanAuthorized)preflight?.scan(scanIndex,{authorized:true,playerActive:false,time:t});
 for(let k of tableKeys)k.visible=(sessionKind==='director'&&shuttleDirector?.key===k&&!!shuttlePreview)||k===directorHeldK4||k===directorK2?.key||(camKey==='keys'&&automatic&&!s.solved?.[k.userData.keyIndex-1]&&k.parent===keyHomes.get(k)?.parent)||(s.elapsed??0)===0;figureGroup.visible=peopleOn&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;// Cap active local practicals at six on the relevant face. Their fixtures remain visible; selection depends on physical distance, not the shot name.
const localEye=ship.worldToLocal(cam.position.clone()),faceSign=mode==='lower'?-1:1;for(const {g,l,sign} of receiverTaskLights41){const d=localEye.distanceTo(g.position);l.intensity=22*(1-T.MathUtils.smoothstep(d,3.8,6.2));l.visible=(sign===faceSign||mode==='section')&&l.intensity>.025;}const nearLights=cabinLights.filter(l=>l.sign===faceSign||mode==='section').sort((a,b)=>a.light.position.distanceToSquared(localEye)-b.light.position.distanceToSquared(localEye)).slice(0,6);const lightSet=new Set(nearLights);for(let l of cabinLights)l.light.visible=lightSet.has(l);for(let i=0;i<darkboxes.length;i++){let ob=darkboxes[i],physicalLayer=i===0?'upper':'lower',side=game.senderWindowLayer('original',current,s.visit)===physicalLayer?'original':'mirror',sel=s.selections?.[side]?.route??null,lock=game.windowLockRemaining(side,current)>0,pending=game.isPending(side,current),recorded=(s.events||[]).findLast(e=>e.type==='record'&&e.station===current&&(e.side||'original')===side),recordActive=!!recorded&&s.docked&&elapsed-recorded.time>=0&&elapsed-recorded.time<=.7;
  // The lower mirrored sender desk is private. Render its own retained record, selection and locking.
  if(sessionKind==='director'&&s.variant==='v3'&&!stage5MemoryRun){
   const u=elapsed-180*Math.floor((elapsed+34)/180);
   const use=elapsed<1668&&!(s.visit===2&&[2,3].includes(current)&&s.solved[current-1]);
   const door=use?1-T.MathUtils.smoothstep(u,-19.6,-18.8)+T.MathUtils.smoothstep(u,46.8,47.8):1;
   if(ob.entry38!==door||Math.abs(ob.parts.cell.entryLeaf.position.x-(.4-.99*door))>.001){ob.parts.cell.setCellEntry(door);ob.entry38=door;}
  }
  let phase=lock?'locked':pending?'processing':side==='original'&&s.solved?.[current-1]?'sealed':s.docked?'docked':'sailing';
  ob.group.visible=true;if(s.visit===2&&[2,3].includes(current)&&s.solved[current-1])phase='sealed';
  ob.update?.({...s,phase,recordStation:sessionKind==='director'&&elapsed>=1260&&elapsed<1440?4:current,windowSide:side,selectedRoute:sel,locked:lock,recordActive},t);
  if(i===0&&sessionKind==='director'&&s.variant==='v3'&&s.docked&&current===2&&s.visit===1&&side==='original'&&!walker?.active&&!window.ep07?.islandWalk?.active){
   const p=T.MathUtils.smoothstep(localT,5.85,6.45)*(1-T.MathUtils.smoothstep(localT,10.25,10.6));ob.parts.cell.setObservationSeal({communicationProgress:p});
  }
 }if(opticPreview40&&!openingGatePose&&run38?.shot!=='keycustody'&&sessionKind==='director'&&s.docked&&current===opticPreview40.station&&!walker?.active&&!window.ep07?.islandWalk?.active){const ob=darkboxes[opticPreview40.face==='lower'?1:0];if(!opticPreview40.normalDirector)ob.parts.cell.setObservationSeal({communicationOpen:true});if(opticPreview40.station===2&&opticPreview40.side==='original'&&opticPreview40.face==='upper'){const a=ppl.find(o=>o.name==='orig:zhou'),foot=ob.group.localToWorld(V(-.20,0,.67)),aim=ob.group.localToWorld(V(-.23,0,-.41));if(!opticPreview40.normalDirector)castFactory.update(a,{position:foot,yaw:Math.atan2(aim.x-foot.x,aim.z-foot.z),layer:'upper',kind:'idle',force:true,time:elapsed});if(opticPreview40.followEye){const pupil=castFactory.native(a).head.localToWorld(V(.032,.105,.093));cam.position.copy(pupil);target.copy(ship.localToWorld(V(-1.08,2.26,9.67)));cam.up.set(0,1,0);cam.fov=28;cam.updateProjectionMatrix();cam.lookAt(target);cam.updateMatrixWorld(true);}}}
 if(run38?.shot!=='keycustody')darkboxAction38?.sample({state:s,track:run38,enabled:!openingGatePose&&sessionKind==='director'&&automatic&&!walker?.active&&!window.ep07?.islandWalk?.active,physicalFace:game.senderWindowLayer('original',current,s.visit)});let transferRows=(game.pending||[]).filter(q=>q.station===current).map(q=>({side:game.physicalWindowCircuit(q.side||'original',current,s.visit),logicalSide:q.side||'original',route:q.route,progress:Math.max(.02,Math.min(.98,1-(q.confirmAt-elapsed)/Math.max(1,q.confirmAt-(q.acceptedAt??q.startedAt??q.time??elapsed))))}));
 centralTransfer?.update({inspection:!openingGatePose&&automatic&&mode==='section'&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active,playerActive:!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active,docked:!!s.docked,station:current,transfers:transferRows});
 syncCustody38(s,run38);drawStage5Memory(s,current,t);drawStage5RealPalm(s,current,t);phoneBatches?.update(cam,!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active);if(performance.now()-lastLocalBatchCheck>750){lastLocalBatchCheck=performance.now();fixedLocalBatch?.update();for(const q of st)q.passengerLocalBatch?.update();}farStatic?.update(cam,!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active);for(let a of st)if(a.loaded)a.farMechanism?.update(cam,!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active);
 // V39: actual physical observation route is unresolved; do not display a remote camera as a window.
 // Fast reflection is an explicit stationary still operation, never an
 // automatic background pass at opening, idle, walking, or a moving shot.
 const calmOutdoor=window.ep07?.ready&&quality==='fast'&&mode!=='section'&&!playing&&!dive&&!run38&&!openingGateMoving()&&!drag&&!pinchPrev&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active&&!window.ep07?.islandWalk?.pending&&!walkMoving&&['dock','hero','horizon','aerial','shore','work','vessel','passenger'].includes(camKey);
 ctx.fastReflectionPermitted=!!(calmOutdoor&&ctx.sharpReflectionRequest);ctx.fastReflectionToken=[selected,mode,camKey,elapsed,showCast49,routeOn,window.ep07?.photoState].join('|');
 applyOpeningGateActors();cinema49?.prepare(quality,mode,selected,camKey,hdrHandle);
 sound49?.update(s,mode,showCast49,camKey,playing||!!run38?.playing,openingGatePose?.submersion??(dive?Math.max(0,1-Math.abs(cam.position.y)/.84):0));
 backdrop.userData.setViewerSide?.(cam.position.y,mode==='section'||dive?.phase==='cross'||run38?.transition||(openingGatePose?.phase==='cross'||openingGatePose?.cameraTransit));ctx.reflectionMotion=!!(playing||dive||run38?.transition||openingGateMoving());water.setWake?.(hullFrame.getWorldPosition(V(0,0,0)),V(1,0,0).applyAxisAngle(V(0,1,0),p.yaw),EP07VoyageView.speed(elapsed,s.variant,R),shipLength,shipBeam);water.update?.(t,cam,dive?.phase==='cross'||run38?.transition||openingGatePose?.cameraTransit||(openingGatePose?.space!=='ship'||openingGatePose?.cameraMode==='follow')&&openingGatePose?.phase==='cross'?'transit':mode);
}
$('tabLook').onclick=()=>{$('lookPanel').classList.remove('hide');$('gamePanel').classList.add('hide');$('tabLook').classList.add('active');$('tabRule').classList.remove('active')};$('tabRule').onclick=()=>{$('lookPanel').classList.add('hide');$('gamePanel').classList.remove('hide');$('tabRule').classList.add('active');$('tabLook').classList.remove('active')};$('overview').onclick=()=>{if(window.ep07?.walk?.active||window.ep07?.islandWalk?.active){toast('退出实走后查看总览');return}gradualOverview()};$('reset').onclick=()=>setCamera(camKey);$('interior').onclick=()=>setCamera('corridor');for(let b of document.querySelectorAll('[data-cam]'))b.onclick=()=>{if(window.ep07?.islandWalk?.active){window.ep07.walkToCamera(b.dataset.cam);return}if(window.ep07?.walk?.active){toast('退出规则实走后切换摄影机');return}if(b.dataset.cam==='cabin'&&camKey==='cabin'&&!cabinPhonePreview&&cabinPhoneAllowed()){window.ep07.previewCabinPhone();return;}if(b.dataset.cam==='terminal'&&version==='text'&&camKey==='terminal'&&!viewFree){window.ep07.setTerminalFraming(terminalFraming==='wide'?'slots':'wide');return;}if(b.dataset.cam==='terminal'&&automatic){game.seek(1668,{replay:true});selected=4;loadStation(4);state=readState();if(mode!=='upper')changeMode('upper');refresh()}if(b.dataset.cam==='passenger'&&camKey!=='passenger')passengerView='towardShore';if(b.dataset.cam==='overview')gradualOverview();else {setCamera(b.dataset.cam);if(b.dataset.cam==='cabin'&&cabinPhoneAllowed())toast('再次点击独立候验室，可检查原电话握取与归位。')}};for(let b of document.querySelectorAll('[data-mode]'))b.onclick=()=>window.ep07?.islandWalk?.active?window.ep07.walkToFace(b.dataset.mode):changeMode(b.dataset.mode);
let openingGate=null,openingGatePose=null,openingGateShadowAt=0;
let formalOpeningActive=false,formalOpeningCertificate=null,formalCustody=null,formalNativePreparation=null;
// The scripted three-second teaching film is an explicitly technical cut of
// the same built mechanism, not the player's window and not a remote screen.
// Keep all solids/colliders present, mask only the director camera for legibility.
let openingTeachingLayer38=false;
const teachingLayers52=new Map();
function setOpeningTeachingLayer38(on){
 if(on){
  const show=o=>{
   if(!teachingLayers52.has(o))teachingLayers52.set(o,o.layers.isEnabled(17));
   o.layers.enable(17);
  };
  if(!openingTeachingLayer38){
   technicalTrackBackground=scene.background;technicalTrackActive=true;openingTeachingLayer38=true;
   scene.traverse(o=>{if(o.isLight)show(o);});
   scene.background=new T.Color(0xbec9c9);
  }
  cam.layers.set(17);
  // Only the three-second director's cutaway looks inside the steel sleeve.
  // The working rails, jaws, physical stop and demonstration key stay visible.
  centralTransfer?.group.traverse(show);
  window.EP07V61CanonicalHost?.rail?.group.traverse(show);
  for(const name of ['fixed_structural_mounts','director_service_light_housing']){
   centralTransfer?.group.getObjectByName(name)?.traverse(o=>{if(o.isMesh)o.layers.disable(17);});
  }
 }else if(openingTeachingLayer38){
  for(const [o,prior] of teachingLayers52)if(!prior)o.layers.disable(17);else o.layers.enable(17);
  teachingLayers52.clear();cam.layers.set(0);if(technicalTrackActive)scene.background=technicalTrackBackground;
  technicalTrackBackground=null;technicalTrackActive=false;openingTeachingLayer38=false;
 }
}
function openingGateRunning(){return !!openingGate?.state().active;}
function openingGateMoving(){return openingGateRunning()&&(!run38?.special||run38.playing);}
function cancelOpeningGate(){setOpeningTeachingLayer38(false);if(!openingGateRunning()&&!openingGatePose)return false;openingGate?.cancel();if(['ship-swap','opening-sequence'].includes(openingGate?.kind)){openingGate.dispose();openingGate=null;}openingGatePose=null;const b=$('openingWaterGate');if(b)b.textContent='水门剧情演示';return true;}
function startOpeningGate(kind=null){
 if(sessionKind!=='director'||walker?.active||window.ep07?.islandWalk?.active){toast('水门是片头导演场面，不改写正式试炼');return false;}
 const s=readState();if(selected!==1||getStation(s)!==1||s.elapsed!==0||!s.docked){toast('请在一岛开赛前查看水门剧情');return false;}
 if(openingGateRunning()){cancelOpeningGate();return false;}
 if(!window.EP07OpeningWaterGate)return false;
 if(dive)cancelMirrorTour();stopEquipment(true);clearEvidencePlayback();playing=false;peopleOn=true;figureGroup.visible=true;displayCast49();$('play').textContent='▶ 剧情演示';
 loadStation(1);
 if(kind===null)kind='opening-sequence';
 {
  openingGate?.cancel();openingGate?.dispose?.();
  openingGate=kind==='opening-sequence'?EP07OpeningSequence.create(T,{station:st[0],shipObj,actors:ppl,castFactory,centralTransfer,carriages:()=>[formalNativeShuttle,shuttleDirector],setSampleHardware(on,u=-7,cell=1){crewWindow61({elapsed:u,variant:'v3',solved:[]},on);for(const d of darkboxes)d.parts.cell.setCellEntry(on?cell:1);}}):kind==='ship-swap'?EP07ShipWaterSwap.create(T,shipObj,ppl,{height:id=>castFactory.profile(id).height}):EP07OpeningWaterGate.create(T,st[0].mg,ppl);
 }
 if(!openingGate?.ok){toast(openingGate?.reason||'水幕候选不可用');openingGate=null;return false;}
 if(!openingGate.start())return false;openingGatePose=openingGate.sample(0);viewFree=true;lastInput=performance.now();$('openingWaterGate').textContent='停止水门演示';return true;
}
function startFormalOpening(){
 if(sessionKind!=='formal'||walker?.active||!EP07OpeningSequence?.create){return false;}
 const s=readState();if(selected!==1||getStation(s)!==1||s.elapsed!==0||!s.docked){toast('正式水门必须从一岛00:00开始。');return false;}
 if(openingGateRunning())return false;
 openingGate?.cancel?.();openingGate?.dispose?.();formalOpeningCertificate=null;formalOpeningActive=true;
 openingGate=EP07OpeningSequence.create(T,{station:st[0],shipObj,actors:ppl,castFactory,centralTransfer,carriages:()=>[formalNativeShuttle,shuttleDirector],formalCertification:true,setSampleHardware(on,u=-7,cell=1){crewWindow61({elapsed:u,variant:'v3',solved:[]},on);for(const d of darkboxes)d.parts.cell.setCellEntry(on?cell:1);}});
 if(!openingGate?.ok){formalOpeningActive=false;openingGate=null;toast(openingGate?.reason||'正式水门实体未构建');return false;}
 if(!openingGate.start()){formalOpeningActive=false;openingGate=null;return false;}
 openingGatePose=openingGate.sample(0);viewFree=true;lastInput=performance.now();$('openingWaterGate').textContent='正式水门进行中';return true;
}
function commitFormalOpening(){
 if(!formalOpeningActive||formalOpeningCertificate||!openingGate?.state)return false;
 const q=openingGate.state();if(q.physicalCertified!==true||q.prepared!==true||!Array.isArray(q.t0Roster)||q.t0Roster.length!==12||q.sameRigs!==true)return false;
 const actors=new Map(),rigs=new Map();
 try{
  for(const row of q.t0Roster){const id=row.id,rig=walkActors.getObjectByName(id)||ppl.find(o=>o.name===id),layer=row.face==='lower'?'lower':'upper';if(!rig||!Array.isArray(row.local)||row.local.length!==3)throw Error('formal opening actor missing '+id);if(rig.parent!==walkActors)walkActors.add(rig);
   const baseId=id.replace(/^(orig:|mirror:)/,'');const keyIndex=EP07Game.PAIRS.findIndex(pair=>pair[0]===baseId)+1;
   const a=walker.nav.actor(id,'ship',layer,{x:row.local[0],y:row.local[1],z:row.local[2]},{original:id.startsWith('orig:'),keyId:(id.startsWith('mirror:')?'MK':'K')+keyIndex,eye:castFactory.profile(id)?.eye});
   actors.set(id,a);rigs.set(id,rig);
  }
  walker.nav.actors=actors;walker.nav.refreshGeometry();
  for(const [id,a] of actors){const rig=rigs.get(id),p=walker.nav.world(a),r=rig.getWorldPosition(new T.Vector3());if(Math.hypot(p.x-r.x,p.y-r.y,p.z-r.z)>.02||!walker.nav.support(p,a.layer,a.frame)||walker.nav.obstructed(p,a.layer,a.radius,a.height))throw Error('formal opening pose is not supported '+id);}
  for(const id of ['aye','zhou','cheng','ji','chen','lin'])if(actors.get('orig:'+id)?.layer===actors.get('mirror:'+id)?.layer)throw Error('formal opening counterparts share layer '+id);
 }catch(e){console.warn('formal opening certificate rejected',e.message);formalOpeningActive=false;return false;}
 formalOpeningCertificate={token:`ep07-v742-opening:${navEpoch}`,physicallyCertified:true,prepared:true,actors,rigs,count:12,source:'opening-sequence',status:q};
 // Keep the certificate as the opening authorization while the six real
 // meshes are still seated. The native preparation stage consumes it one key
 // at a time and installs the formal custody registry only after all six rows
 // are actually held by their original rigs.
 if(!walker.startFormalRoster?.()){formalOpeningCertificate=null;formalCustody.disconnect();formalOpeningActive=false;return false;}
 formalOpeningActive=false;setOpeningTeachingLayer38(false);openingGatePose=null;last=performance.now();walker.enter('sender');$('openingWaterGate').textContent='再次查看片头';
 formalNativePreparation=null;
 const prepStarted=startFormalNativePreparation();
 const nativeReady=formalCustody?.connected?.()===true;
 playing=!prepStarted&&nativeReady;
 if(prepStarted){$('play').textContent='▶ 等待实体钥匙出架';toast('实体水门完成，正在沿真实甲板走到钥匙架，逐把出架并挂接原始手部。');}
 else if(nativeReady){$('play').textContent='⏸ 暂停规则时钟';toast('实体水门完成，12人 roster 与原始钥匙 custody 已锁定，正式时钟开始。');}
 else{$('play').textContent='▶ 推进时间';toast('实体水门完成，钥匙实体预备未启动，正式时钟等待真实接触。');}
 return true;
}
function applyOpeningGateFrame(now){
 if(!openingGateRunning())return;
 if((sessionKind!=='director'&&!formalOpeningActive)||selected!==1||getStation(readState())!==1||readState().elapsed!==0){cancelOpeningGate();formalOpeningActive=false;return;}
 const priorTime=openingGatePose?.time;const q=openingGatePose=run38?.special?openingGate.sample(Math.min(openingGate.duration,(run38.gateOffset||0)+run38.t),{focus:run38.focus===true}):openingGate.advance(now);
 cam.position.copy(q.eye);cam.quaternion.copy(q.quaternion);cam.up.copy(q.up);target.copy(q.aim);if(cam.fov!==q.fov){cam.fov=q.fov;cam.updateProjectionMatrix();}
 setOpeningTeachingLayer38(q.preflightStage==='three-second-instruction');
 const side=q.cameraMode==='section'?'section':cam.position.y<0?'lower':'upper';if(mode!==side)syncMirrorSide(side);
 // A shadow update for every RAF was redundant and expensive during the water crossing.
 if(priorTime!==q.time){if(now-openingGateShadowAt>=125&&quality!=='fast'){renderer.shadowMap.needsUpdate=true;openingGateShadowAt=now}lastInput=now;}
 if(q.phase==='complete'){openingGate.finish();if(formalOpeningActive)commitFormalOpening();else $('openingWaterGate').textContent=openingGate.kind==='shore-entry'?'蓝船验窗后的第二水幕':'再次查看片头';}
}
function applyOpeningGateActors(){
 if(!openingGatePose)return;if(openingGate?.kind==='opening-sequence'){openingGate.applyActors(openingGatePose,peopleOn);if(openingTeachingLayer38)setOpeningTeachingLayer38(true);return;}const rows=new Map(openingGatePose.rows.map(r=>[r.id,r])),worldYaw=st[0].yaw;
 if(openingGate?.kind==='ship-swap'){for(const rig of ppl){const q=rows.get(rig.name);if(!q){rig.visible=false;continue;}openingGate.applyActor(castFactory,rig,q,openingGatePose.time,peopleOn);}return;}
 for(const rig of ppl){const q=rows.get(rig.name);if(!q){rig.visible=false;continue;}EP07OpeningWaterGate.applyActor(T,castFactory,rig,q,openingGatePose.time,worldYaw,peopleOn);}
}
if($('openingWaterGate'))$('openingWaterGate').onclick=()=>{if(!openingGateRunning()&&readState().elapsed!==0){part61(0,0);return}startOpeningGate()};
window.ep07.startOpeningWaterGate=startOpeningGate;window.ep07.startFormalOpening=startFormalOpening;window.ep07.openingWaterGateState=()=>openingGate?{...openingGate.state(),pose:openingGatePose?{phase:openingGatePose.phase,time:openingGatePose.time,count:openingGatePose.count,space:openingGatePose.space||'shore',preflightStage:openingGatePose.preflightStage,caption:openingGatePose.sampleStatus?.caption,prepareElapsed:openingGatePose.prepareElapsed,physicalCertified:openingGate.state().physicalCertified===true,eye:openingGatePose.eye.toArray(),rows:openingGatePose.rows.map(r=>({id:r.id,foot:r.foot.toArray(),roll:r.roll}))}:null}:null;
function syncMirrorSide(side){mode=side;for(let b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);shipObj.animation?.setCutaway?.('none');water.setMode?.(mode);}
function resetMirrorButton(){const b=$('dive');if(b){b.textContent='连续穿水';b.classList.remove('active');b.removeAttribute('aria-pressed');}}
function cancelMirrorTour(){const opened=cancelOpeningGate();if(!dive)return opened;dive=null;syncMirrorSide(cam.position.y<0?'lower':'upper');resetMirrorButton();lastInput=performance.now();return true;}
function startMirrorTour(){
 if(sessionKind==='formal'){toast('正式试炼无摄影机换层；仅按角色实际路线行动。');return false;}
 if(dive){cancelMirrorTour();toast('穿水演示已停在当前实体空间；可自由勘景。');return false;}
 if(walker?.active||window.ep07?.islandWalk?.active){toast('退出实走后可进行穿水勘景');return false;}
 const s=readState();if(!s.docked||selected!==getStation(s)){toast('连续穿水需要当前真实靠泊船位；请先选择对应靠泊机位。');return false;}
 if(!window.EP07MirrorTour){toast('穿水摄影路径未加载。');return false;}
 // The selected station state may change before the next RAF; synchronize the physical ship at the unchanged clock before calculating the camera path.
 state=s;syncWorld(state,performance.now()/1000);ship.updateMatrixWorld(true);
 // Freeze only game evolution, never replace or reset the current game state.
 const plan=EP07MirrorTour.create(T,{camera:cam,ship:hullFrame,mode,target,waterCamPath:window.waterCamPath,length:shipLength,beam:shipBeam,shoreZ:20-shipOffset,aimZ:7-shipOffset});
 if(!plan.ok){toast(plan.reason);return false;}
 playing=false;$('play').textContent=automatic?'▶ 剧情演示':'▶ 推进时间';
 dive={plan,time:0,lastNow:null,phase:plan.approach>0?'approach':'cross',station:getStation(s),elapsed:s.elapsed??s.time??0};viewFree=true;
 $('dive').textContent='停止穿水';$('dive').setAttribute('aria-pressed','true');$('dive').classList.add('active');
 toast((plan.reverse?'倒面回到水上':'水上进入倒面')+' · 连续摄影 · 游戏时钟暂停');
 return true;
}
function applyMirrorFrame(now){if(openingGateRunning()){applyOpeningGateFrame(now);return;}if(!dive)return;const s=readState();if(getStation(s)!==dive.station||(s.elapsed??s.time??0)!==dive.elapsed){cancelMirrorTour();return;}
 const p=EP07MirrorTour.advance(dive,now);dive.phase=p.phase;cam.position.copy(p.position);cam.quaternion.copy(p.quaternion);cam.up.copy(p.up);target.copy(p.target);if(Math.abs(cam.fov-p.fov)>1e-4){cam.fov=p.fov;cam.updateProjectionMatrix();}
 const side=cam.position.y<0?'lower':'upper';if(mode!==side)syncMirrorSide(side);
 if(p.phase==='complete'){dive=null;syncMirrorSide(p.mode);resetMirrorButton();lastInput=now;toast('已抵达真实'+(mode==='lower'?'倒面':'水上')+'；再次触发可连续返程。');}
}
$('dive').onclick=startMirrorTour;
window.ep07.syncDirectorPreview=()=>{if(sessionKind!=='director'||walker?.active||window.ep07?.islandWalk?.active)return false;state=readState();syncWorld(state,performance.now()/1000);return true;};window.ep07.startMirrorTour=startMirrorTour;window.ep07.cancelMirrorTour=cancelMirrorTour;window.ep07.mirrorTourState=()=>dive?{active:true,time:dive.time,duration:dive.plan.total,phase:dive.phase,from:dive.plan.reverse?'lower':'upper',physicalSide:cam.position.y<0?'lower':'upper'}:{active:false,physicalSide:mode};
$('play').onclick=()=>{if(sessionKind==='director'&&version==='v3'&&readState().complete){whiteDirectorDeparture=!whiteDirectorDeparture;whiteVisualEpoch=null;lastInput=performance.now();toast(whiteDirectorDeparture?'仅导演视觉离港，赛钟不变。':'停止视觉离港预览，保留终局。');return;}if(window.ep07?.islandWalk?.active){toast('退出普通步行后再播放剧情');return;}cancelMirrorTour();if(automatic&&!playing){if(stage2Preview&&(readState().elapsed??0)<200.8-.001){stopStage5Preview();paperDirector?.stop();inspectionDirector?.reset();inspectionCarrier?.reset();}else clearEvidencePlayback();}game.setAuto?.(automatic);if(sessionKind==='formal'&&!formalPreflightCertified()){playing=false;toast('正式前置未完成：水门、领钥和跨场真实动线仍在验证。导演/独立实走可用。');refresh();return;}if(sessionKind==='formal'&&playing)formalActionAllowed();playing=!playing;if(sessionKind==='formal')last=Math.max(last,performance.now());$('play').textContent=playing?'Ⅱ 暂停':automatic?'▶ 剧情演示':'▶ 推进时间';refresh()};$('manual').onclick=()=>{if(sessionKind==='director'){$('campaign').click();return}const active=sessionKind==='formal'&&walker?.formalRosterSnapshot?.()&&!readState().complete&&!readState().failed;if(active&&!window.confirm('退出会放弃当前正式轮次（不能只恢复规则而重置人物），确定返回导演？'))return;enterScope('director',{abandonFormal:!!active});loadStation(selected);setCamera('dock');refresh()};$('timeline').oninput=e=>{whiteDirectorDeparture=false;whiteVisualEpoch=null;let tv=+e.target.value,old=state.elapsed??0;if(window.ep07?.islandWalk?.active){$('timeline').value=old;toast('退出普通步行后再拖动时间轴');return;}cancelMirrorTour();playing=false;if(!automatic){toast('实走试炼不使用时间轴跳转；请进入试玩。');$('timeline').value=old;return}if(stage2Preview&&tv>=180&&tv<=200.8){stage2Follow=false;}else clearEvidencePlayback();game.seek(tv,{replay:true});state=readState();let id=getStation(state);if(id!==selected){selected=id;loadStation(id);setCamera('dock')}refresh()};$('revisit').onclick=()=>{if(window.ep07?.walk?.active||window.ep07?.islandWalk?.active){toast('退出实走后使用导演回泊演示');return}if(!automatic){toast('回泊对照仅在自动剧情模式，手动需要实际推进时间。');return}if(selected>4){toast('在30分钟规则内五岛、六岛不再次靠泊。');return}clearEvidencePlayback();game.seek((selected-1)*180+1088,{replay:true});state=readState();setCamera('dock');refresh()};$('next').onclick=()=>{if(window.ep07?.islandWalk?.active){toast('退出普通步行后再推进靠泊班次');return;}clearEvidencePlayback();let t=state.elapsed??0;let nextT=Math.min(1800,180*(Math.floor(t/180)+1));if(automatic)game.seek(nextT,{replay:true});else{if(walker?.active){toast('先退出实走再推进靠泊班次');return}game.advance(Math.min(1800,nextT+8)-t)}selected=getStation(readState());loadStation(selected);setCamera('dock');refresh()};
function select(r){let s=readState(),id=getStation(s);try{let out=game.select(r,roles[id-1][0],$('actorSide').value);toast('选择 '+(r==='upper'?'上窗':'下窗')+(out?.ok===false?' · '+(out.message||out.reason||'未受理'):''))}catch(e){toast(e.message)}refresh()}
$('up').onclick=()=>window.ep07.walk?.select?.('up')??toast('需进入实走并到达交付台');$('down').onclick=()=>window.ep07.walk?.select?.('down')??toast('需进入实走并到达交付台');$('submit').onclick=()=>window.ep07.walk?.submit?.()??toast('请在实际交付窗完成双端操作');$('grip').onclick=()=>toast('双端各自握持，不能用单个按钮替代');$('actorSide').onchange=e=>{stopPrivateReplay();$('toast').classList.add('hide');if(sessionKind==='formal')return;if(window.ep07.walk?.active&&!window.ep07.walk.isTerminal?.()){window.ep07.walk.setSide(e.target.value);window.ep07.walk.enter('sender')}refresh()};$('record').onclick=()=>window.ep07.walk?.record?.()??toast('请到实际录音器前操作');
$('evidence').onclick=()=>{if(selected===5&&version==='v3'&&sessionKind==='director'){previewStage5Memory();return;}if(!automatic){toast('手动游戏不直接揭示正确路径；可用普通机位观察。');return}if(selected===2&&version==='text'){
 if(!stage2Preview){window.ep07.previewStage2('A');return;}
 if(stage2Face==='A'&&stage2Shot==='mirror'){window.ep07.previewStage2('B','context');return;}
 if(stage2Shot==='mirror-context'){window.ep07.previewStage2('B','clip');return;}
 if(stage2Shot==='mirror'&&stage2Face==='B'){window.ep07.previewStage2Contact('sender-context','B');return;}
 if(stage2Shot==='contact-sender-context'){window.ep07.previewStage2Contact('sender','B');return;}
 if(stage2Shot==='contact-sender'){window.ep07.previewStage2Contact('receiver','B');return;}
 window.ep07.previewStage2('A');return;}if(selected===3&&version==='text'){window.ep07.previewStage3Evidence(stage3Preview?.beat==='shoes'?'sleeve':'shoes');return;}if(selected===6&&version==='text'){window.ep07.previewPaper();return;}if(selected===5&&version==='text'){const beat=stage5Preview?.beat==='film'?'red':stage5Preview?.beat==='red'?'stamp':'film';window.ep07.previewStage5Evidence(beat);return;}changeMode(selected===2||selected===4?'upper':'lower');setCamera('detail');toast(hints[selected-1])};$('board').onclick=()=>{if(!$('board').disabled&&version==='text')$('walkTerminal').click();};function refreshRecordingStation(){const select=$('recordStation'),can=formalSenderSeat(),w=sessionKind==='formal'?'original':$('actorSide').value,own=can?game.actorState(w):null,ids=(own?.recordings||[]).filter(r=>r.sample).map(r=>r.station);const old=Number(select.value),key=ids.join(',');if(select.dataset.stations!==key){select.replaceChildren(...ids.map(i=>new Option('第'+i+'岛留存录音',String(i))));select.dataset.stations=key;if(ids.includes(old))select.value=String(old);}select.hidden=!can;select.disabled=!can||sessionKind==='formal'&&!playing||!ids.length;if(!can||!ids.length)$('listen').disabled=true;}
$('listen').onclick=()=>{if(!formalSenderSeat()||sessionKind==='formal'&&!playing)return;stopPrivateReplay();const w=sessionKind==='formal'?'original':$('actorSide').value,entry=game.actorState(w).recordings.find(r=>r.station===Number($('recordStation')?.value)),sample=entry?.sample;if(!sample){toast('本窗无留存录音。');return;}
 if(sessionKind==='director'&&entry.station===4&&sample.tag.includes('两下敲击')){hear61('tap');toast('四岛录音拟音 · 两响之后，末段已删除。');return}
 if(sessionKind==='director'&&entry.station===1){hear61('old');return}const segments=(sample.segments||[sample]).filter(q=>Array.isArray(q.waveform)&&q.waveform.length&&Number.isFinite(q.durationSeconds)&&q.durationSeconds>0);if(!segments.length){toast('保留片段记录；该样本没有可复听原声。');return;}try{const ac=new (window.AudioContext||window.webkitAudioContext)(),rate=ac.sampleRate,lengths=segments.map(x=>Math.max(1,Math.round(x.durationSeconds*rate))),buf=ac.createBuffer(1,lengths.reduce((a,b)=>a+b,0),rate),out=buf.getChannelData(0);let offset=0;for(let i=0;i<segments.length;i++){const w=segments[i].waveform,n=lengths[i];for(let j=0;j<n;j++){const k=j/Math.max(1,n-1)*(w.length-1),a=Math.floor(k),f=k-a;out[offset+j]=Math.max(-1,Math.min(1,w[a]*(1-f)+w[Math.min(w.length-1,a+1)]*f));}offset+=n;}const src=ac.createBufferSource();src.buffer=buf;src.connect(ac.destination);activePrivateReplay={src,ac};src.onended=()=>{if(activePrivateReplay?.src===src)activePrivateReplay=null;ac.close();};src.start();toast('播放本窗保留的机关拟音；录音不能验人。');}catch(e){toast('录音暂不可播：'+e.message)}};

$('retry').onclick=()=>{if(window.ep07?.islandWalk?.watergateActive){toast('先完成水幕换面。');return;}window.ep07?.s1EvidenceReset?.();if(walker?.active)walker.exit();if(window.ep07?.islandWalk?.active)window.ep07.islandWalk.exit();stopEquipment(true);clearEvidencePlayback();formalCustody?.disconnect?.();formalOpeningCertificate=null;formalOpeningActive=false;game.reset({auto:automatic,variant:version});navEpoch++;walker?.resetWorldScope?.();whiteVisualEpoch=null;whiteDirectorDeparture=false;state=readState();selected=1;loadStation(1);setCamera('dock');refresh()};$('route').onclick=()=>{if(sessionKind==='formal'){toast('正式试炼不显示内部路径标记');return;}routeOn=!routeOn;routeLayer.visible=routeOn;$('route').classList.toggle('active',routeOn)};$('figures').onclick=$('castQuick').onclick=()=>chooseCast49(!showCast49);
window.ep07.setCharactersVisible=chooseCast49;
window.ep07.cinema49={stats:()=>({...cinema49?.stats(),...castReport49,showCast:showCast49,air:airOn49,focusEnabled:focusOn49,audio:sound49?.stats()})};
document.addEventListener('keydown',e=>{
 if(e.code==='KeyV'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target?.isContentEditable&&!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName)){
  e.preventDefault();chooseCast49(!showCast49);
 }
});
function updateOptics49(){
 const ok=quality!=='fast'&&cinema49?.available&&!renderer.isSoftware38;
 for(const [id,on] of [['air49',airOn49],['focus49',focusOn49]]){
  const b=$(id);b.disabled=!ok;b.classList.toggle('active',!!ok&&on);b.setAttribute('aria-pressed',String(!!ok&&on));
 }
 $('lensNote').textContent=ok?'景深优先对焦近处眼睛，远景保持清晰。V 键切换人物。':'光束和景深需支持浮点缓冲的 WebGL 2 自适应或高画质。V 键切换人物。';
}
$('air49').onclick=()=>{airOn49=!airOn49;updateOptics49();lastInput=performance.now()};
$('focus49').onclick=()=>{focusOn49=!focusOn49;updateOptics49();lastInput=performance.now()};
$('sound49').onclick=async()=>{const on=await sound49?.toggle();$('sound49').classList.toggle('active',!!on);$('sound49').setAttribute('aria-pressed',String(!!on));if(on===undefined)toast('当前设备无法启用声音')};
displayCast49();updateOptics49();
$('quality').onchange=e=>{quality=e.target.value;if(quality!=='fast')setHarborProbe49();updateOptics49();adaptiveScale=1;resize();renderer.shadowMap.enabled=quality!=='fast';renderer.shadowMap.needsUpdate=true;ctx.waterOptions.reflectionScale=quality==='fast'?.43:quality==='high'?.90:.65;ctx.waterOptions.maxReflection=quality==='fast'?480:quality==='high'?1280:960;water.setReflection?.(quality!=='fast')};$('collapse').onclick=()=>{document.body.classList.remove('panelOpen');document.body.classList.add('collapsed');resize()};$('unfold').onclick=()=>{if(innerWidth<=720){document.body.classList.toggle('panelOpen');document.body.classList.remove('collapsed')}else document.body.classList.remove('collapsed');resize()};$('clean').onclick=()=>{document.body.classList.toggle('clean');$('clean').classList.toggle('active',document.body.classList.contains('clean'));lastInput=performance.now()};let hdrHandle=null,hdrBusy=false;$('hdr').onclick=async()=>{if(hdrBusy)return;if(window.ep07?.walk?.active||window.ep07?.islandWalk?.active||window.ep07?.islandWalk?.pending){toast('退出实走后切换光照对照');return}try{if(hdrHandle){hdrHandle.restore();hdrHandle=null;$('hdr').classList.remove('active');toast('恢复原本的导演光组')}else{if(!window.EP07HDR){hdrBusy=true;$('hdr').disabled=true;toast('正在载入实拍HDR对照资源');await window.EP07HDRDeferred?.load?.();}if(window.ep07?.walk?.active||window.ep07?.islandWalk?.active||window.ep07?.islandWalk?.pending){toast('HDR已载入；退出实走后可切换');return;}hdrHandle=window.EP07HDR.apply({T,renderer,scene,sky,lightingGain:.50,skyGain:.72,directionalScale:.60,hemisphereScale:.35});$('hdr').classList.add('active');toast('已启用真实摄影HDR环境光 · 与原导演光组独立对照')}lastInput=performance.now();renderer.shadowMap.needsUpdate=true;water.setReflection?.(quality!=='fast')}catch(e){toast('实拍HDR不可用，保留原光组：'+e.message)}finally{hdrBusy=false;$('hdr').disabled=false}};
$('variant').onchange=e=>{if(window.ep07?.islandWalk?.watergateActive){e.target.value=version;toast('先完成水幕换面。');return;}stopPrivateReplay();if(walker?.active)walker.exit();if(window.ep07?.islandWalk?.active)window.ep07.islandWalk.exit();stopEquipment(true);clearEvidencePlayback();sessionStore.set(sessionKey(),game.checkpoint());window.ep07?.s1EvidenceReset?.();version=e.target.value;let saved=sessionStore.get(sessionKey());if(saved)game.restoreCheckpoint(saved);else game.setVariant(version);game.setAuto(automatic);navEpoch++;walker?.resetWorldScope?.();whiteVisualEpoch=null;whiteDirectorDeparture=false;playing=false;state=readState();selected=getStation(state);loadStation(selected);$('board').textContent=version==='text'?'越界':'登白船';$('rules').textContent=version==='text'?'原舱本人交钥，双端握稳并推到底。每三分钟一站，靠泊30秒；离港同刻不收钥。六把钥匙齐后，归途门开放时由原六人亲自越过离场线。':'图册独立模式：双方真实握持后交钥，遵守靠泊窗口；原六人须实际抵达白船。';setCamera('dock');refresh()};// Local playable hand-off laboratory. Time may be paused explicitly while one person controls three actors.
const walkActors=new T.Group();scene.add(walkActors);let walker;
const povArms=new WeakMap();
function restorePOVArms(model){let prev=povArms.get(model);if(prev){for(const [o,v] of prev)o.visible=v;povArms.delete(model);}}
function showActualPOVArm(model,side='R'){let prev=new Map();model.traverse(o=>{if(!o.isMesh)return;prev.set(o,o.visible);let own=o.userData?.jointShell===true&&o.name.endsWith('/'+side+' articulated sleeve');for(let p=o;p;p=p.parent)if(['upper arm.'+side,'forearm.'+side,'hand.'+side].includes(p.name)){own=true;break;}if(!own)o.visible=false;});povArms.set(model,prev);}
function poses(){
 if(!walker?.active&&!walker?.hasWhiteRoster?.()){walkActors.visible=false;return}walkActors.visible=peopleOn;let ids=new Set();
 for(let [id,a] of walker.nav.actors){ids.add(id);if(formalNativePreparation?.stage==='swap'&&['orig:aye','mirror:aye','orig:ji','mirror:ji'].includes(id))continue;let model=walkActors.getObjectByName(id);if(!model){model=person(0,id);model.name=id;walkActors.add(model)}
  restorePOVArms(model);const own=walker.active&&walker.actor?.id===id,held=!!(own&&a.hold&&walker.nav.inReach(id,a.hold)),visible=peopleOn&&!a.exited;
  castFactory.updateFromNav(model,walker.nav,a,{time:performance.now()/1000,visible:visible&&(!own||held)});
  if(formalNativePreparation?.stage==='walk'&&formalNativePreparation.queue[formalNativePreparation.index]?.holder===id&&formalOpeningCertificate?.rigs?.get(id))poseFormalRackHand(id,formalOpeningCertificate.rigs.get(id),tableKeys.find(k=>k.name==='ship.key_'+formalNativePreparation.queue[formalNativePreparation.index].id.slice(1)));
  const match=typeof a.hold==='string'?a.hold.match(/station\d+:(upper|lower)(Original|Mirror)Grip/):null,hardware=match?recipientGrips41?.get(match[1],match[2].toLowerCase()):null;
  if(hardware&&window.EP07NativeGraspV41){const L=EP07NativeGraspV41.cylinder(T,hardware.knob,{angle:0});if(L)EP07NativeGraspV41.solve(T,castFactory,model,{position:model.position.clone(),yaw:model.rotation.y,layer:a.layer,kind:'hold',hand:'L',handTargetWorld:L.point,faceTarget:true,time:performance.now()/1000,force:true,visible:visible&&(!own||held)},{L});}
  if(held&&visible){const grip=castFactory.navAnchorWorld(walker.nav,a.hold),side=hardware?'L':'R';if(grip&&castFactory.contactError(model,grip,side)<.035)showActualPOVArm(model,side);else model.visible=false;}
 }
 for(let o of walkActors.children)if(!ids.has(o.name))o.visible=false;
}
if(window.EP07Walk?.mountProject){walker=EP07Walk.mountProject({T,shipObj,ship,st,darkboxes,recipientGrips:recipientGrips41,game,actorProfile:id=>castFactory.profile(id),getState:readState,getScope:()=>sessionKind,getEpoch:()=>navEpoch,isFormal:()=>sessionKind==='formal',formalRigFor(id){let r=walkActors.getObjectByName(id);if(!r){r=person(0,id);r.name=id;walkActors.add(r);}return r;},formalKeyHeld(a,cfg){return formalCustody?.held?.(a,cfg)===true;},consumeFormalOpening:()=>formalOpeningCertificate,formalBodyCertificate(a,rig){if(!a||!rig)return {collisionFree:false};const p=walker.nav.world(a),q=rig.getWorldPosition(new T.Vector3());return {collisionFree:Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<=.02&&!walker.nav.obstructed(p,a.layer,a.radius,a.height)};},camera:cam,renderer,toast,loadStation,allowPrivateFeedback:()=>formalSenderSeat(),allowMirrorSeat:()=>sessionKind!=='formal',allowAction:()=>sessionKind!=='formal'&&!(sessionKind==='lab'&&walker?.isWhiteTerminal?.())||formalActionAllowed(),onRoles(list){$('walkRole').replaceChildren(...list.map(r=>{let o=document.createElement('option');o.value=r.key;o.textContent=r.label;return o}));},onEnter(a){window.ep07.wetRailV46?.clear();cancelMirrorTour();playing=sessionKind==='formal';if(playing){last=performance.now();$('play').textContent='⏸ 暂停规则时钟';}lastInput=performance.now();$('walkControls').classList.remove('hide');$('walk').textContent='退出实走';$('walkNote').textContent=sessionKind==='formal'?'正式实走：1×时钟随行动，暂停时不能移动或操作。':'独立核验：可暂停定位，握持状态独立。';if(!walker?.isTerminal?.())document.querySelector('#walkRole').value='sender';},onExit(){stopPrivateReplay();playing=false;if(sessionKind==='formal')$('play').textContent='▶ 推进时间';$('walkControls').classList.add('hide');$('walk').textContent='进入实走';$('walkNote').textContent='自由勘景可穿实体；实走按门、地面、机关碰撞约束。';walkActors.visible=false;if(sessionKind==='formal')setCamera('dock',true);},onActorPose(a){const next=a.layer==='lower'?'lower':'upper';if(next!==mode)syncMirrorSide(next);else water.setMode?.(mode);poses();lastInput=performance.now();},onInput(){lastInput=performance.now()},onCapture(p,event,side='original'){(window.ep07.captureVisualBySide??={})[side]=p;if(side==='original')window.ep07.captureVisual=p;lastInput=performance.now();},onBlur(){playing=false;if(sessionKind==='formal')$('play').textContent='▶ 推进时间';},recordSample(cfg){let stn=st[cfg.station-1],a=walker.nav.actors.get(cfg.sender),src=stn?.m?.anchors?.[cfg.station===1?'looseRivet':'centralSlot'];if(!a||!src)return null;let q=src.getWorldPosition(V(0,0,0)),p=walker.nav.world(a),d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z),gain=Math.min(1,3/Math.max(3,d)),waveform=[];for(let k=0;k<384;k++){let t=k/384*1.2,signal=0;for(let tap of [.16,.47]){let z=t-tap-d/343;if(z>=0)signal+=Math.sin(z*2*Math.PI*21)*Math.exp(-z*31)*gain}let u=t-.78-d/343;if(u>=0&&u<.19)signal+=Math.sin(u*2*Math.PI*73+Math.sin(u*39))*Math.sin(u/.19*Math.PI)*gain*.48;waveform.push(Math.round(signal*10000)/10000)}return {tag:'机关拟音样本 · 非人物录音',waveform,description:'基于本站物理声源距离的可回放拟音，仅用于记录状态和声音证据机制验证，不代替剧本演员录音。'};}});window.ep07.walk=walker;
let formalNativeLedger=null,formalNativeRack=null,formalNativeTransfer=null,formalPhysicalCustody=null;
try{
 formalNativeLedger=window.EP07NativeKeyLedgerV42?.create(T,{keys:tableKeys,actors:ppl,cast:castFactory,Game:EP07Game,scene});
 formalNativeShuttle=window.EP07V61PhysicalShuttle?.create(T,{ship:shipObj,transfer:centralTransfer});
 const verifyNativeBody=(rig,hand,key)=>{
  const n=castFactory.native(rig),side=hand==='L'?'handL':'handR',mark=n?.[side],blade=key?.getObjectByName?.('Key.unique_cut_alloy');
  if(!mark||!blade)return false;
  const grip=key.getObjectByName?.('key.grip');if(!grip)return false;
  const c=window.EP07KeyContactV40?.create?.(T,blade)?.hand?.(n,hand);
  return !!(c?.ok&&mark.getWorldPosition(V()).distanceTo(grip.getWorldPosition(V()))<=.012);
 };
 formalNativeRack=window.EP07NativeRackV45?.create(T,{shipObj,actors:ppl,keys:tableKeys,cast:castFactory,ledger:formalNativeLedger,allowed:()=>sessionKind==='formal'&&!!formalOpeningCertificate?.physicallyCertified&&!!formalOpeningCertificate?.prepared,verifyBody:verifyNativeBody});
 formalNativeTransfer=window.EP07NativeKeyTransferV742?.create(T,{ledger:formalNativeLedger,rack:formalNativeRack,shuttle:formalNativeShuttle,actors:ppl,keys:tableKeys,cast:castFactory,scene,recipientFor:id=>{const n=Number(String(id).replace(/^K/i,''));return Number.isInteger(n)&&n>=1&&n<=6?'orig:'+EP07Game.PAIRS[n-1][1]:null},onEvent:e=>window.ep07.nativeKeyEvents=(window.ep07.nativeKeyEvents||[]).concat(e).slice(-120)});
 formalPhysicalCustody=window.EP07KeyCustodyV40?.create(T,{ship:shipObj,transfer:centralTransfer,rooms:darkboxes,cast:castFactory,actors:ppl,station:st[0],existingShuttle:formalNativeShuttle});
}catch(e){console.warn('formal native key mesh unavailable',e.message);}
window.ep07.formalNativeKeyTransfer=formalNativeTransfer;
window.ep07.nativeKeyRackStatus=()=>formalNativeRack?.snapshot?.()||[];
window.ep07.nativeKeyLedgerStatus=()=>formalNativeLedger?.rows?.()||[];
window.ep07.nativeKeyMeshStatus=()=>formalNativeTransfer?.inspect?.()||{unavailable:true};
window.ep07.formalNativePhysicalStatus=()=>formalPhysicalCustody?.status?.()||{unavailable:true};
window.ep07.issueNativeKey=(id,holder,hand='R')=>formalCustody?.nativeIssue?.(id,holder,hand)||{ok:false,code:'formal_custody_unavailable'};
window.ep07.stepNativeKey=(id,dt=.016)=>formalCustody?.nativeStep?.(id,dt)||{ok:false,code:'formal_custody_unavailable'};
window.ep07.startNativeKey=(id,cfg={})=>formalCustody?.nativeStart?.(id,cfg)||{ok:false,code:'formal_custody_unavailable'};
window.ep07.seatNativeKey=(id)=>formalCustody?.nativeSeat?.(id)||{ok:false,code:'formal_custody_unavailable'};
window.ep07.advanceNativeKey=(id,p)=>formalCustody?.nativeAdvance?.(id,p)||{ok:false,code:'formal_custody_unavailable'};
window.ep07.presentNativeKey=(id)=>formalCustody?.nativePresent?.(id)||{ok:false,code:'formal_custody_unavailable'};
window.ep07.receiveNativeKey=(id,actor,hand='R')=>formalCustody?.nativeReceive?.(id,actor,hand)||{ok:false,code:'formal_custody_unavailable'};
window.ep07.rollbackNativeKey=(id)=>formalCustody?.nativeRollback?.(id)||{ok:false,code:'formal_custody_unavailable'};
formalCustody=window.EP07FormalCustodyV742?.create({walker,game,canonical:EP07CanonicalV742,keyObjects:Array.from({length:6},(_,i)=>ship.getObjectByName?.('ship.key_'+(i+1))||null),nativeLedger:formalNativeLedger,nativeTransfer:formalNativeTransfer,nativeRack:formalNativeRack,physicalCustody:formalPhysicalCustody,rigFor:id=>ppl.find(o=>o.name===id)||null,nativeSelector:cfg=>({route:cfg.route,atDetent:true}),onNativeOutput:(value)=>centralTransfer?.setOutletPrivacyOpen?.(value),getState:readState,recordSample(cfg){let stn=st[cfg.station-1],a=walker.nav.actors.get(cfg.sender),src=stn?.m?.anchors?.[cfg.station===1?'looseRivet':'centralSlot'];if(!a||!src)return null;let q=src.getWorldPosition(V(0,0,0)),p=walker.nav.world(a),d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z);return {tag:'正式实体录音片段',waveform:null,durationSeconds:1.2,description:`本站录音器触点距 ${d.toFixed(3)}m，记录由当前实体走位触发。`};}});window.ep07.formalKeyRegistry=formalCustody;
walker.physical.choose=(cfg)=>formalCustody?.choose(cfg)||{ok:false,code:'formal_custody_unavailable'};walker.physical.record=(cfg)=>formalCustody?.record(cfg)||{ok:false,code:'formal_custody_unavailable'};walker.physical.begin=(cfg)=>formalCustody?.begin(cfg)||{ok:false,code:'formal_custody_unavailable'};walker.physical.update=(dt)=>formalCustody?.update(dt)||null;
// Formal opening consumes the same twelve rigs that crossed the water gate.
// Before the clock can start, the two originals that arrived on the lower face
// cross the existing ship water-swap, then each original walks the actual upper
// deck to its named key cradle. No actor or key is repositioned by assignment.
function startFormalNativePreparation(){
 if(!formalCustody||!formalNativeTransfer||!formalNativeRack||!formalOpeningCertificate)return false;
 const swap=window.EP07ShipWaterSwap?.createSubset?.(T,shipObj,ppl,{selected:['aye','ji'],fromFaces:{aye:'lower',ji:'lower'},height:id=>castFactory.profile(id)?.height||1.72});
 if(!swap?.ok)return false;
 if(!swap.start())return false;
 formalNativePreparation={stage:'swap',swap,elapsed:0,queue:EP07Game.PAIRS.map((p,i)=>({id:'K'+(i+1),holder:'orig:'+p[0],hand:'R',home:null,returning:false,issued:false})),index:0,frames:0,error:null,complete:false};
 return true;
}
function navWorldToLocal(v){const f=walker?.nav?.frames?.get('ship');if(!f)return null;const q=typeof f.pose==='function'?f.pose():f.pose||{},c=Math.cos(q.yaw||0),ss=Math.sin(q.yaw||0),x=v.x-(q.x||0),z=v.z-(q.z||0);return{x:c*x-ss*z,y:v.y-(q.y||0),z:ss*x+c*z};}
function poseFormalRackHand(actor,rig,key,offset=[0,0,0]){const a=walker.nav.actors.get(actor);if(!a||!rig||!key)return false;const grip=key.getObjectByName?.('key.grip');if(!grip)return false;castFactory.updateFromNav(rig,walker.nav,a,{time:performance.now()/1000,visible:true});const holder=ship.getObjectByName?.(key.userData?.holderName);if(!key.userData.nativeRackGripHomeWorld)key.userData.nativeRackGripHomeWorld=grip.getWorldPosition(V()).clone();let target=key.userData.nativeRackGripHomeWorld.clone();if(holder){const q=holder.getWorldQuaternion(new T.Quaternion());target.add(V(...offset).applyQuaternion(q));}else target.add(V(...offset));if(window.EP07NativeGraspV41){const L=window.EP07NativeGraspV41.solve(T,castFactory,rig,{position:rig.position.clone(),yaw:rig.rotation.y,layer:a.layer,kind:'hold',hand:'R',handTargetWorld:target,faceTarget:true,time:performance.now()/1000,force:true,visible:true});if(L)return castFactory.contactError(rig,target,'R')<=.035;}return castFactory.contactError(rig,target,'R')<=.035;}
function tickFormalNativePreparation(dt){
 const p=formalNativePreparation;if(!p||p.complete||p.error)return;
 if(p.stage==='swap'){
  p.elapsed=Math.min(p.swap.duration,p.elapsed+Math.max(0,Math.min(.25,dt||0)));
  const q=p.swap.sample(p.elapsed);for(const id of ['orig:aye','mirror:aye','orig:ji','mirror:ji']){const r=q.rows?.find(x=>x.id===id),rig=formalOpeningCertificate.rigs.get(id);if(r&&rig)p.swap.applyActor(castFactory,rig,r,p.elapsed,true);}
  if(p.elapsed>=p.swap.duration-1e-6){p.swap.finish();for(const id of ['orig:aye','orig:ji','mirror:aye','mirror:ji']){const r=q.rows?.find(x=>x.id===id),a=walker.nav.actors.get(id);if(r&&a){a.layer=r.face;a.foot={x:r.local[0],y:r.local[1],z:r.local[2]};a.yaw=r.yaw;}}walker.nav.refreshGeometry();for(const item of p.queue){const a=walker.nav.actors.get(item.holder);if(a)item.home={frame:a.frame,layer:a.layer,foot:{x:a.foot.x,y:a.foot.y,z:a.foot.z},yaw:a.yaw};}p.stage='walk';}
  return;
 }
 const item=p.queue[p.index];if(!item){
  if(!formalCustody?.installOpening?.(formalOpeningCertificate)){p.error='native ledger rows failed after rack release';return;}
  p.complete=true;playing=true;$('play').textContent='Ⅱ 暂停';toast('六把原始钥匙已完成实体出架与手部挂接，正式时钟开始。');return;}
 const a=walker.nav.actors.get(item.holder),rig=formalOpeningCertificate.rigs.get(item.holder),key=tableKeys.find(k=>k.name==='ship.key_'+item.id.slice(1));if(!a||!rig||!key){p.error='native rack actor/key missing';return;}
 const holder=ship.getObjectByName?.(key.userData?.holderName);if(!holder){p.error='native rack holder missing';return;}
 const target=key.getObjectByName('key.grip').getWorldPosition(V()),pos=walker.nav.world(a),dx=target.x-pos.x,dz=target.z-pos.z,dist=Math.hypot(dx,dz);
 if(item.returning){const hp=item.home,cur=walker.nav.world(a),hx=hp.foot.x-cur.x,hz=hp.foot.z-cur.z,hd=Math.hypot(hx,hz);if(hd>.08){walker.nav.move(a.id,hx,hz,Math.min(.25,Math.max(.016,dt||0)));castFactory.updateFromNav(rig,walker.nav,a,{time:performance.now()/1000,visible:true});return;}item.returning=false;p.issued=false;p.frames=0;p.index++;return;}
 if(dist>.76){walker.nav.move(a.id,dx,dz,Math.min(.25,Math.max(.016,dt||0)));return;}
 const lift=p.issued?Math.min(.075,p.frames*.006):0,pull=p.issued&&lift>.045?Math.min(.085,(lift-.045)*2.8):0;poseFormalRackHand(a.id,rig,key,[0,lift,-pull]);const held=formalNativeTransfer.held(item.id);if(!held){if(!p.issued){const r=formalCustody.nativeIssue(item.id,item.holder,item.hand);if(!r?.ok){if(r?.code==='actual_rack_home_or_body_missing'||r?.code==='actual_named_original_hand_contact_missing'){p.frames++;if(p.frames>240){p.error=r.code;return;}return;}p.error=r?.code||'native rack issue failed';return;}p.issued=true;p.frames=0;}const r=formalCustody.nativeStep(item.id,Math.min(.025,Math.max(.001,dt||.016)));p.frames=Math.max(p.frames+1,Number(r?.frames)||0);if(!r?.ok){p.error=r?.code||'native rack step failed';return;}if(r.phase!=='held'){p.frames++;return;}}
 item.returning=true;
}
window.ep07.formalNativePreparation=()=>formalNativePreparation?{stage:formalNativePreparation.stage,index:formalNativePreparation.index,total:formalNativePreparation.queue.length,complete:formalNativePreparation.complete,error:formalNativePreparation.error,mesh:formalNativeTransfer?.inspect?.()||null}:null;
window.ep07.retryFormalNativePreparation=()=>{if(formalNativePreparation?.complete)return true;try{formalNativeTransfer?.reset?.();formalNativeRack?.reset?.();formalNativeLedger?.reset?.();}catch(_){}formalNativePreparation=null;const ok=startFormalNativePreparation();if(ok){playing=false;toast('重新开始真实钥匙架出架动线。');}return ok;};
whiteBoarding=EP07WhiteBoarding.create(T,{blue:shipObj,white:whiteObj,nav:walker.nav,IslandNav:EP07IslandNav,game,onBoard(a,result){lastInput=performance.now();renderer.shadowMap.needsUpdate=true;}});
walker.attachWhiteBoarding(whiteBoarding);window.ep07.whiteBoardingStatus=()=>({physical:whiteBoarding.inspect(),roster:walker.whiteStatus(),currentWhite:walker.whiteAboardCount?.()??0});
$('walk').onclick=()=>{cancelMirrorTour();if(walker.active){walker.exit();setCamera('human');refresh();return}if(walker.hasWhiteRoster?.()){toast('终局原身位置仍保留，请用终局实走继续。');refresh();return}playing=false;if(automatic){const at=(selected-1)*180+8+(selected<=4&&readState().visit===2?1080:0);enterScope('lab',{fresh:true,at,replay:false});toast('独立分站核验样板，不写入正式试炼')}else{stopEquipment(true);selected=getStation(readState());loadStation(selected)}state=readState();if(!state.docked){toast('请推进到下一靠泊班次再进入实走');return}syncWorld(state,performance.now()/1000);walker.enter('sender');$('walkRole').value='sender';$('walkNote').textContent=sessionKind==='formal'?'正式实走：发件人/候验人各自到实际握柄，可交替角色但1×时钟继续。':'独立分站实走验证：可暂停时间定位。';refresh();};
$('campaign').onclick=()=>{cancelMirrorTour();if(walker.active)walker.exit();formalCustody?.disconnect?.();formalOpeningCertificate=null;playing=false;enterScope('formal',{fresh:true,at:0,replay:false});state=readState();selected=1;loadStation(1);syncWorld(state,performance.now()/1000);if(!startFormalOpening()){toast('正式水门实体未就绪，12人 roster 保持锁定。');refresh();return;}toast('正式水门已启动，12人必须完成实体过门与准备段后才开放赛钟。');refresh()};
$('walkTerminal').onclick=()=>{cancelMirrorTour();
 if(version!=='text'){
  if(sessionKind==='director'){enterScope('lab',{fresh:true,at:1684,replay:true});state=readState();selected=4;loadStation(4);syncWorld(state,performance.now()/1000);
   if(!walker.prepareWhiteLab?.()){toast('独立白船样板未满足真实支撑，禁止登船。');refresh();return;}
   toast('独立终局物理样板：已知六钥前置，仅该隔离游戏记录，不写入正式历史。');
  }else{state=readState();syncWorld(state,performance.now()/1000);}
  if(walker.enterWhiteTerminal?.()){let rs=walker.getRoles();if(rs.length)$('walkRole').value=rs[0].key;
   $('walkNote').textContent=sessionKind==='formal'?'V6.1正式原身·实际蓝侧门→实体跳板→白色承重甲板。':'独立终局样板·六原身从实际候验房步行，六站前史未连续。';
   if(sessionKind==='lab'){playing=true;last=performance.now();$('play').textContent='⏸ 暂停规则时钟';}
  }refresh();return;
 }
 if(walker.active)walker.exit();playing=false;if(automatic){enterScope('lab',{fresh:true,at:1650,replay:true});toast('独立导演置入前史；正文归途舷门终局样板不写入正式试炼')}state=readState();selected=4;loadStation(4);syncWorld(state,performance.now()/1000);if(walker.enterTerminal?.()){let roles=walker.getRoles();if(roles.length)$('walkRole').value=roles[0].key;$('walkNote').textContent='正文归途：六名原玩家分别实走离船舷门，实际跨边界才计分；闭门不可越界。';}refresh()};
$('walkRole').onchange=e=>{stopPrivateReplay();$('toast').classList.add('hide');walker.switchRole(e.target.value);e.target.blur();refresh()};$('walkInteract').onclick=()=>walker.interact();$('walkStep').onclick=()=>{if(!walker.active||sessionKind==='formal')return;walker.update(.016);game.advance(1);state=readState();if(!state.docked&&!walker.isTerminal?.()){walker.exit();toast('30秒靠泊结束；未完成的接触不计分。')}syncWorld(state,performance.now()/1000);lastInput=performance.now();refresh()};$('walkUp').onclick=()=>walker.select('up');$('walkDown').onclick=()=>walker.select('down');$('walkSubmit').onclick=()=>walker.submit();$('walkRecord').onclick=()=>walker.record();for(let b of document.querySelectorAll('[data-move]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);walker.setInput(b.dataset.move,true)};b.onpointerup=b.onpointercancel=()=>walker.setInput(b.dataset.move,false);}
}else{$('walk').disabled=true;$('walkNote').textContent='实走模块未加载。';}
// Independent island inspection; selected island may differ from the actual
// ship station. Never reset, seek or advance EP07Game from this adapter.
// Unified director walking: current native preset is the sole entry. Explicit
// scene selection may relocate to a validated foothold; WASD never teleports.
let walkOrdinaryKey='dock',walkMoving=false;
const shipViewKeys=new Set(['corridor','cabin','keys','darkbox','handoff','terminal','passenger','routechart','wristscan','vessel']);
function captureWalkView(){return {selected,mode,camKey,viewFree,playing,position:cam.position.clone(),quaternion:cam.quaternion.clone(),up:cam.up.clone(),fov:cam.fov,target:target.clone(),exposure:renderer.toneMappingExposure};}
function restoreWalkView(s){selected=s.selected;mode=s.mode;camKey=s.camKey;viewFree=s.viewFree;playing=s.playing;drag=null;fingers.clear();pinchPrev=null;cam.position.copy(s.position);cam.quaternion.copy(s.quaternion);cam.up.copy(s.up);cam.fov=s.fov;cam.updateProjectionMatrix();target.copy(s.target);renderer.toneMappingExposure=s.exposure;water.setMode?.(mode);shipObj.animation?.setCutaway?.(mode==='section'?'both':'none');for(let b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);$('play').textContent=playing?'Ⅱ 暂停':automatic?'▶ 剧情演示':'▶ 推进时间';lastInput=performance.now();renderer.shadowMap.needsUpdate=true;refresh();}
function getWalkSpec(key=camKey){
  const face=mode==='lower'?'B':'A',current=key==='islandwalk'?walkOrdinaryKey:key;let kind=shipViewKeys.has(current)?'ship':'island';
  if(viewFree&&current==='islandwalk')kind=window.ep07.islandWalkState()?.kind||kind;
  if(viewFree&&!shipViewKeys.has(current)){let q=ship.worldToLocal(cam.position.clone());if(Math.abs(q.x)<18.8&&q.z>-3&&q.z<8&&Math.abs(q.y)<6)kind='ship';}
  const p=current==='passenger'&&!viewFree?currentPassengerPose():null;if(p)kind=p.kind;
  const qEye=p?V(...p.eye):current==='passenger'&&!viewFree?ship.localToWorld(V(3.85,face==='B'?-4.11:2.91,5.38)):cam.position.clone();const qTarget=p?V(...p.target):current==='passenger'&&!viewFree?ship.localToWorld(V(3.85,face==='B'?-3.81:2.61,15.6)):target.clone();
  return {kind,station:selected,face,cameraKey:current,eye:qEye.toArray(),target:qTarget.toArray(),lookDirection:qTarget.clone().sub(qEye).normalize().toArray(),freeView:viewFree,ordinaryView:captureWalkView()};
}
function walkSpawnIsland(nav,group,spec){
 const localEye=group.worldToLocal(V(...spec.eye)),localTarget=group.worldToLocal(V(...spec.target)),p=V(localEye.x,localEye.y-1.66,localEye.z),anchors=group.userData.anchors||{},a=[];
 const push=q=>{if(Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))a.push(q);else if(Array.isArray(q))q.forEach(push);else if(q&&typeof q==='object')Object.values(q).forEach(push);};
 const nominated=window.EP07WalkSpawnMap?.[spec.station]?.[spec.face]?.[spec.cameraKey],special=nominated?.position||nominated;
 // For actual connected work districts use the dock-rooted path network
 // instead of arbitrary legal roof/inside-prop camera landing. The candidate
 // still ray-tests real surfaces; no collision rectangle or teleport by WASD.
 if(spec.station>=1&&window.EP07IslandRouteNetwork){
  const island=st[spec.station-1],lane=island?.m?.passenger?.[spec.face==='B'?'lower':'upper'];
  const foot=lane?.group&&island.m.passenger.active()?group.worldToLocal(lane.group.localToWorld(V(0,0,20.65+lane.extra))).toArray():[0,0,20.6];
  const paths=[{points:[foot,[foot[0],0,23.8],[foot[0],0,24.3],[0,0,24.3],[0,.10,34],[0,.10,35]]},...(anchors.servicePaths||[]).map(points=>({points})),...(anchors.walkWorkRoutes||[])];
  if(anchors.netFishingWorkflow?.paths)for(const points of Object.values(anchors.netFishingWorkflow.paths))paths.push({points});
  // A remote DOCK overview frames the entire village, not the location
  // where a person should begin on foot. Honor its original real dock
  // landmark (then prove the same connected path) rather than spawning on
  // the far composition target inside a house/stair. Explicit nearby and
  // manually moved cameras retain their exact legal-point preference.
  const farDock=!spec.freeView&&spec.cameraKey==='dock'&&Array.isArray(special)&&
   Math.hypot(localEye.x-localTarget.x,localEye.z-localTarget.z)>20;
  const aim=spec.freeView?p.toArray():farDock?special:localTarget.toArray(),found=EP07IslandRouteNetwork.connectedSpawn(nav,paths,aim,{limit:96});
  if(found.ok)return found;
  return {ok:false,code:'no_verified_connected_entrance'};
 }
 // At a manually positioned camera, preserve the actual feet if the ground is
 // immediately below. Otherwise use the verified location associated with shot.
 if(nav.legal(p.x,p.y,p.z,true).ok){const hit=nav.legal(p.x,p.y,p.z,true).position;if(Math.abs(hit[1]-p.y)<.23&&Math.hypot(hit[0]-p.x,hit[2]-p.z)<.01)return nav.findSpawn(p.toArray(),[hit]);}
 if(spec.freeView&&spec.station<=2&&window.EP07ConnectedSpawn12){const r=EP07ConnectedSpawn12.nearest(spec.station,spec.face,nav,p.toArray(),{limit:96,maxDistance:14});if(r?.ok)return r;}
 if(special){push(special);const r=nav.findSpawn(special,a);if(r.ok)return r;}
 const fallback=[anchors.servicePaths,anchors.upperWalkRoutes,anchors.walkSpawns,anchors.walkDoorSpawns,anchors.buildingDoors,anchors.dock,anchors.landing,anchors.pierV8?.routeEnd,anchors.factoryStairV8?.start,anchors.factoryStairV8?.end,anchors.compactRail?.stairStart,anchors.compactRail?.stairEnd,[[0,0,20.6],[0,0,24.5],[0,.10,29]]];fallback.forEach(push);return nav.findSpawn(localTarget.toArray(),a);
}
async function relocateWalk(key,station=null,face=null){
 const iw=window.ep07?.islandWalk;if(!iw?.active||walkMoving||!iw.relocate)return false;if(iw.watergateActive){toast('先完成真实水幕换面。');return false;}walkMoving=true;const old=captureWalkView(),oldElapsed=readState().elapsed,oldKey=walkOrdinaryKey;
 try{
   if(station!==null&&station!==selected)selectStation(station,true);
   if(key==='terminal'&&automatic){game.seek(1668,{replay:true});state=readState();selected=4;loadStation(4);face='upper';}
   if(key==='dock-lower'){face='lower';key='dock';}else if(key==='dock'&&face===null)face='upper';
   if(face&&face!=='section'&&face!==mode){mode=face;syncMirrorSide(face);}
   if(mode==='section'){mode='upper';syncMirrorSide('upper');}
   walkOrdinaryKey=key||oldKey;setCamera(walkOrdinaryKey,true);if(station!==null)loadStation(selected);syncWorld(readState(),performance.now()/1000);
   const spec=getWalkSpec(walkOrdinaryKey),ok=await iw.relocate(spec);
   if(!ok)throw Error('目的机位暂无经过验证的真实落脚点');if((station!==null&&station!==old.selected)||(face&&face!==old.mode))toast('勘景换岛／换面：这是机位定位，不是玩家跨岛动作。要验证真实路线请沿实际船岸、桥梁行走。');return true;
 }catch(e){walkOrdinaryKey=oldKey;if(automatic&&readState().elapsed!==oldElapsed){game.seek(oldElapsed,{replay:true});state=readState();}restoreWalkView(old);toast(e.message);return false;}finally{walkMoving=false;}
}
if(window.EP07IslandWalkUI&&window.EP07IslandNav){
 window.ep07.islandWalk=EP07IslandWalkUI.mount({
  T,camera:cam,canvas:renderer.domElement,Nav:EP07IslandNav,canInspect:()=>sessionKind!=='formal',getStation:()=>selected,getMode:()=>mode,getWalkSpec,findIslandSpawn:walkSpawnIsland,
  bindButtons:false,
  getShipGroup(face){return (face==='B'?shipObj.lower:shipObj.upper).layer;},
  canWatergate(selection){const s=readState();return sessionKind==='director'&&version==='v3'&&!!selection&&selection.kind==='ship'&&!s.docked&&!s.complete&&!s.failed&&getStation(s)===selection.station&&s.elapsed%180>=65&&s.elapsed%180<146&&!run38&&!openingGatePose&&!dive&&!st.some(q=>q.m?.passenger?.active?.());},
  prepareWatergate(selection,p,camera){if(!p?.position||!window.EP07InspectionWatergateV47||sessionKind!=='director'||version!=='v3'||readState().docked)return {ok:false};return EP07InspectionWatergateV47.create(T,{shipObj,actors:ppl,sourceFace:selection.face,sourceFoot:p.position,sourceCamera:camera.quaternion.clone()});},
  onWatergateView(face){const q=face==='B'?'lower':'upper';if(mode!==q)syncMirrorSide(q);lastInput=performance.now();},
  onWatergateComplete(){refresh();lastInput=performance.now();},
  createShipNav(face,spec){if(sessionKind==='formal')return null;const n=spec?.station||selected,a=st[n-1],passenger=automatic&&getStation(readState())===n&&a?.m?.passenger?.active?.()?a.m.passenger:null;return window.EP07FreeShipNav?.create(T,shipObj,face,{darkboxes,whiteObj,receiverStage:receivingStage61,receiverShort:shipReceiverTongue61,passenger,passengerFrame:a?.mg,passengerLane:passenger?.[face==='B'?'lower':'upper']});},
  getPassengerLink(selection){if(sessionKind==='formal')return null;const n=selection?.station||selected,a=st[n-1],p=a?.m?.passenger;if(!automatic||window.ep07?.walk?.active||getStation(readState())!==n||!p?.active?.()||!shipObj.anchors.passengerGateOpen)return null;return {station:n,face:selection?.face,frame:a.mg,provider:p,lane:p[selection?.face==='B'?'lower':'upper'],open:()=>p.active()&&shipObj.anchors.passengerGateOpen};},
  onContinuousCross(){walkOrdinaryKey='passenger';camKey='islandwalk';lastInput=performance.now();refresh();},
  getIsland(id,face){loadStation(id);return st[id-1][face]?.group||null;},
  getExtraGroups(id,face){
  let m=st[id-1]?.m,lane=m?.[face==='B'?'lower':'upper'],groups=lane?.bank?[lane.bank]:[];
  // Actual docking geometry only. No invisible bridge, no pass-through window.
  const fullyDocked=!!lane?.moving?.visible&&lane.pieces?.length===3&&lane.pieces.every((p,i)=>Math.abs(p.position.y)<.01&&Math.abs(p.position.z+(13/3)*(i+.5))<.025);
  if(fullyDocked){groups.push(...lane.pieces);if(m.shipHardware)groups.push(m.shipHardware);if(receivingStage61?.group.visible)groups.push(receivingStage61.group);if(shipReceiverTongue61?.group.visible)groups.push(shipReceiverTongue61.group);}
  const passenger=m?.passenger;if(automatic&&getStation(readState())===id&&passenger?.active?.()&&shipObj.anchors.passengerGateOpen){const q=passenger[face==='B'?'lower':'upper'];if(q?.group)groups.push(q.group);const plate=(id===4&&face==='B'?shipObj.alternatePassengerPlates:shipObj.passengerPlates)?.[face==='B'?1:0];if(plate)groups.push(plate);for(const g of shipObj.passengerGates||[])if(g.face===face&&g.g)groups.push(g.g);}
  // Other real solid mechanism groups at the shore: static gear/ladder,
  // real ice cart (only when docked), and the unique B-side sign.
  const separate=new Set(['bank_upper','bank_lower','bridge_upper','bridge_lower','dock_side_ship_hardware']);
  for(const o of m?.group?.children||[]){if(!o.isGroup||!o.visible||separate.has(o.name)||o===m.passenger?.group)continue;
   if(o===m.stationSign?.group&&face!=='B')continue;if(o===m.paperReturn?.group&&face!=='A')continue;if(/^A22.08_inspection_rail_B_/.test(o.name)&&face!=='B')continue;
   if(!fullyDocked&&/ice_cart|moving_route_tongue|telescoping mechanical linkage/.test(o.name))continue;
   if(!groups.includes(o))groups.push(o);
  }
  return groups;
 },
  shipActive:()=>!!walker?.active,tourActive:()=>!!dive,toast,
  captureView:captureWalkView,
  pauseView(){playing=false;$('play').textContent=automatic?'▶ 剧情演示':'▶ 推进时间';lastInput=performance.now();},
  beginView(face,kind,spec){playing=false;drag=null;fingers.clear();pinchPrev=null;walkOrdinaryKey=spec?.cameraKey||walkOrdinaryKey;camKey='islandwalk';viewFree=true;syncMirrorSide(face==='B'?'lower':'upper');lastInput=performance.now();refresh();},
  leaveWalkView(){playing=false;camKey=walkOrdinaryKey;viewFree=true;drag=null;fingers.clear();pinchPrev=null;lastInput=performance.now();refresh();},
  restoreView:restoreWalkView,
  setTarget(p){target.copy(p);},invalidate(){lastInput=performance.now();}
 });
window.ep07.openWalkAtCamera=(override={})=>{if(sessionKind==='formal'){toast('正式试炼使用规则交付实走；普通勘景不计分且不可绕过。');return false;}stopEquipment(true);clearEvidencePlayback();window.ep07.wetRailV46?.clear();const spec={...getWalkSpec(),...override};walkOrdinaryKey=spec.cameraKey;return window.ep07.islandWalk.enterAtCamera(spec);};
 window.ep07.closeWalk=()=>window.ep07.islandWalk.exit();
 window.ep07.walkToCamera=key=>relocateWalk(key);
 window.ep07.walkToStation=id=>relocateWalk(mode==='lower'?'dock-lower':'dock',Number(id),mode==='lower'?'lower':'upper');
 window.ep07.walkToFace=face=>{if(face==='section'){toast('剖视机位没有可站立的重力面，请选正面或倒面');return false;}return relocateWalk(walkOrdinaryKey,null,face);};
window.ep07.openIslandWalk=()=>window.ep07.openWalkAtCamera({kind:'island'});
window.ep07.openShipWalk=()=>window.ep07.openWalkAtCamera({kind:'ship'});
 window.ep07.closeShipWalk=()=>window.ep07.islandWalk.exit();
 window.ep07.closeIslandWalk=()=>window.ep07.islandWalk.exit();
 window.ep07.islandWalkState=()=>window.ep07.islandWalk.getState();
 // Keep the two visible launch buttons explicit. Their handlers live in the
 // page host so browser automation can target the intended physical frame.
 const bindWalkButton=(id,open,activeLabel,restLabel)=>{const el=$(id);if(!el)return;el.hidden=false;el.style.display='';el.onclick=()=>{if(window.ep07?.islandWalk?.active){window.ep07.closeWalk?.();return;}if(window.ep07?.islandWalk?.pending)return;void open();};el.dataset.walkRestLabel=restLabel;el.dataset.walkActiveLabel=activeLabel;};
 bindWalkButton('shipWalk',()=>window.ep07.openShipWalk(),'退出船内／甲板实走','船内／甲板实走');
 bindWalkButton('islandWalk',()=>window.ep07.openIslandWalk(),'退出岛岸实走','岛岸实走');
}else if($('islandWalk'))$('islandWalk').disabled=true;
// Both the main timeline and the bridge insert use measured deck paths.
// The optional role result keeps the per-actor inspection hook available.
let whiteSequence49=null;
function stageBoard61(s,role){
 whiteSequence49??=EP07Blocking49.create(T,{shipObj,whiteObj,actors:ppl,castFactory,boarding:whiteBoarding});
 const q=whiteSequence49.sample(s.elapsed,s.complete?whiteBoarding.inspect().visualElapsed:s.elapsed);
 if(!role)return q;
 const r=q.rows.find(row=>row.id==='orig:'+role);
 return {w:r.foot,foot:V(...r.local),yaw:(r.frame==='white'?whiteBoat:ship).rotation.y+r.yaw,walking:r.kind==='walk'};
}
function evidenceCam61(key,s,sign){
 if(key==='ice'&&selected===3&&sign<0){cam.position.copy(ship.localToWorld(V(-.89,-2.115,8.35)));target.copy(ship.localToWorld(V(-.94,-2.045,7.82)));cam.up.set(0,-1,0);cam.fov=55;cam.updateProjectionMatrix();return true;}
 const A=s.m.anchors;
 let [obj,delta,fov]=({
 wet:[A.wetRailFar||A.wetRail,[-.47,.25,.47],40],joint:[A.v61WetRail?.joints[1].w,[-.75,.42,-.6],40],
 cart:[A.iceCart,[-2.477,-1.191,-2.477],53],ice:[A.iceTrail,[-.033,-.224,.20],42],
 tooth:[A.routePin,[-.11,.098,-.49],46],dispatch:[A.dispatch61,[1.1,.45,-2.2],46],
 paint:[A.v61RedRail?.handContact,[-1.08,-.57,.95],46],map61:[A.map61,[-1.04,1.31,.73],47],
 brace:[A.dryBoard,[2.4,1.26,1.16],43]})[key];
 if(!obj)return false;
 if(key==='tooth'){
  technicalTrackBackground=scene.background;technicalTrackActive=true;scene.background=new T.Color(0x819395);cam.layers.set(18);
  for(const name of ['station4_upper_connection_socket','station4_lower_connection_socket','station4_moving_route_tongue','station4_selector_guide'])s.m.group.getObjectByName(name)?.traverse(q=>q.layers.enable(18));
  scene.traverse(q=>{if(q.isLight)q.layers.enable(18)});delta=[-.18,.24,-1.18];fov=47;
 }
 target.copy(obj.getWorldPosition(V()));if(key==='cart')target.y-=.5;
 if(key==='map61')target.add(V(.18,.18,0).applyAxisAngle(V(0,1,0),s.yaw));
 if(key==='wet')target.add(V(.02,.075,.25).applyAxisAngle(V(0,1,0),s.yaw));
 cam.position.copy(target).add(V(...delta).applyAxisAngle(V(0,1,0),s.yaw));cam.up.set(0,sign,0);cam.fov=fov;cam.updateProjectionMatrix();return true
}
// Short impacts from damped resonators. No score, speech or musical recording.
let foley61=null,s1Replay47=null;function stopS1Replay47(){if(s1Replay47){try{s1Replay47.stop()}catch(_){}s1Replay47=null;}}const s1Evidence47=window.EP07S1EvidenceLedgerV47?.create(window.EP07S1SoundContactV46.pcm);
window.ep07.s1EvidenceReset=()=>{stopS1Replay47();s1Evidence47?.reset();};
window.ep07.s1EvidenceStatus=()=>sessionKind==='director'&&version==='v3'?s1Evidence47?.status():null;
// Local director track: foot contacts sampled on existing toe surfaces.
// Do not start/reset the game clock, play on a scrub, or treat a synthetic
// material resonator as identity proof. Audio is enabled by explicit track start.
function startS1Sound46(r){if(r?.station!==1||r.shot!=='receive'||!window.EP07S1SoundContactV46||!shipReceiverTongue61)return;
 r.s1Sound=EP07S1SoundContactV46.create(T,{toe:shipReceiverTongue61,station:st[0].m,ship,cast:castFactory,actors:ppl});
 try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){const ac=foley61??=new AC();ac.resume().catch(()=>{});}}catch(_){}
}
function s1SoundFrame46(r){if(!r?.s1Sound)return;const u=state.elapsed-r.berth;if(u<4.25||u>=26.0){r.s1Sound.reset();r.s1Contact=null;return;}
 if(r.s1Last===u)return;const contiguous=r.playing&&r.s1Last!==undefined&&u>r.s1Last&&u-r.s1Last<=.18;
 const frame=r.s1Sound.sample(u,{continuous:contiguous});r.s1Last=u;
 if(sessionKind==='director'&&peopleOn)s1Evidence47?.observe(r.visit,u,contiguous,frame.hits);else s1Evidence47?.abort();
 const lastByFace={...(r.s1Contact?.lastByFace||{})};for(const hit of frame.hits)lastByFace[hit.face]=hit;
 r.s1Contact={seated:frame.joined.seated,contacts:frame.hits.length,last:frame.hits.at(-1)||r.s1Contact?.last||null,lastByFace,scope:'director-contact-foley'};
 if(contiguous&&foley61?.state==='running')for(const hit of frame.hits)try{EP07S1SoundContactV46.play(foley61,hit)}catch(_){}
}

function hear61(kind){
 if(kind==='old'||kind==='compare'){if(sessionKind!=='director'||version!=='v3'){toast('此规则版本没有本次 V6.1 实体拟声留存。');return false;}const clip=s1Evidence47?.read(kind);if(!clip){toast(kind==='old'?'未留存首班实体脚步。请从头播放一岛首班过桥动线，再来复听。':'未留存回泊同步脚步。请从头播放一岛回泊过桥动线。');return false;}
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;const ac=foley61??=new AC();ac.resume().catch(()=>{});stopS1Replay47();s1Replay47=EP07S1EvidenceLedgerV47.play(ac,clip);toast(kind==='old'?'复听实际留存的第一响拟声（非真实声学录音、不验身份）':'复听实际留存的上下桥拟声（非真实声学录音）');return true;}catch(e){return false;}}
 try{
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 const ac=foley61??=new AC();ac.resume();const rate=ac.sampleRate,b=ac.createBuffer(2,rate*2,rate);
 function hit(at,f,tau,amp,p){
  for(let k=0;k<2;k++){
   let x=b.getChannelData(k);for(let i=0;i<rate*tau*7;i++){
    let t=i/rate,j=i+Math.floor(at*rate);if(j>=x.length)break;
    x[j]+=amp*(k?p:1-p)*Math.exp(-t/tau)*(.45*Math.sin(6.283*f*t)+.21*Math.sin(6.283*f*2.73*t)+.34*(Math.random()*2-1)*Math.exp(-t*90))
   }
  }
 }
 if(kind==='tap'){hit(.1,365,.06,.82,.45);hit(.47,350,.052,.81,.49)}
 else return false;
 const src=ac.createBufferSource();src.buffer=b;src.connect(ac.destination);src.start()
 }catch{}
}

const scenes61=[
['水门','只复制一次','第一次岸边生成六个镜像；第二次在蓝船侧水幕换位。独立导演预演不等于正式开钟条件。',[
['陈默最后破水',0,'gate'],['蓝船第二道水幕',0,'swap'],['靠岸双面',8,'cross38','section'],['连续开局物理调度',0,'opening'],['3秒机关剖视教学',0,'opening-sample']]],
['蓝船','两间隔光舱','隔舱各有独立拨挡和钥槽。剖视只供检查传送结构。候验和开钟准备按场次切换。',[
['领钥台',0,'keys'],['候验室',0,'cabin'],['原舱暗箱',0,'darkbox'],['镜舱暗箱',0,'darkbox','lower'],['传送机构',0,'darkboxtrack','section']]],
['一岛','听不清就等下一班','先看岸上的双桥落稳，再看两人从船侧承台接近窗口。撤离后才收桥，空过会留下录音。',[
['上下落桥',1.85,'cross38','section'],['两桥靠岸',8,'bay38'],['被挡的下沿',16,'darkbox'],['保留录音',29,'darkbox'],['退回承台',25.65,'bay38','lower'],['收桥',28,'cross38','section'],['落帘离岸',30,'dock']]],
['二岛','沿扶手找水迹','看湿轨跨缝和实际袖肘接触/滴水；纸背挡光仍待核验。',[
['白屋与海岸',183,'work'],['周之之原眼 · 湿袖接触',188.8,'relay38'],['导演外视 · 真袖滴水',190.12,'wet'],['跨缝查看',191,'joint'],['第一格亮',200,'human']]],
['三岛','碎冰从哪儿来','先等桥落稳，依真实轨缘斜槽、排水沟、壳外终端查看冰屑；原人暗箱视线仍未认证。',[
['卸冰作业',365,'cart','lower'],['暗箱观察 · 窗端未认证',372.9,'relay38'],['导演外视 · 壳外终端与下窗',373,'ice','lower'],['下窗签收',380,'human','lower']]],
['四岛 · 首班','先看调度，再看动作','对照两人让位和蹲下的时机。错交后留意锁舌和铁盖，离岸时二者独立动作。',[
['调度牌',539.6,'dispatch'],['齿轮全景',549,'detail','lower'],['暗箱真实观察缝 · 导演',552,'relay38'],['下接剖视',552,'tooth','lower'],['误交退钥',561,'lock61'],['候验舱',570,'cabin'],['锁退盖闭',651,'lock61']]],
['五岛','放下挡片，再看扶手','记忆投影结束才恢复观察。沾漆和翻腕是单独的近景重演，可与舱内的双窗对照。',[
['玻璃记忆',720,'memory'],['背面石梯',735,'work','lower'],['漆痕与翻掌',735.2,'palm','lower'],['暗箱真实观察缝 · 导演',737,'relay38'],['扶手近景',744.5,'paint','lower'],['撤出下桥',745.8,'bay38','lower']]],
['六岛','等旗离开最后一根梁','用同一机位比较风起前后。检查梁、旗杆和桥底导轨的位置关系。',[
['四角压图',905,'map61'],['旗落',905,'detail','lower'],['旗起见梁',913,'detail','lower'],['暗箱真实观察缝 · 导演',911,'relay38'],['第四格亮',920,'human','lower']]],
['一岛 · 回泊','把两声脚步分开听','复听第一声，再看船腹支架与干木的接触面。音响是预演拟音。',[
['重听第一响',1085,'tape61'],['下桥支架',1095,'brace','lower'],['暗箱真实观察缝 · 导演',1095,'relay38'],['第五格亮',1106,'human','lower']]],
['二三岛 · 回泊','已验窗口保持关闭','复听时只留下前段敲击。经过已验站不开放第二次交接。下一站的调度牌先翻。',[
['封窗复听',1265,'tape61'],['三岛封窗',1446,'darkbox'],['调度先翻',1619.5,'dispatch']]],
['四岛 · 回泊','同一座桥，再看一次','比较两班的插销、豁口与让位方向。手动推进和延迟确认是两个时刻。',[
['先翻后伸',1619.8,'dispatch'],['两桥伸出',1622.1,'cross38','section'],['齿轮全景',1625,'detail'],['暗箱真实观察缝 · 导演',1627,'relay38'],['上接剖视',1628,'tooth'],['传送剖面',1638.5,'darkboxtrack','section'],['六格未赢',1644,'fleet']]],
['白船','登船与离港分开','跳板接稳后才可通行。阿野接应，陈默最后过桥。计时在全员登齐时停止，离港单独播放。',[
['白船靠拢',1665,'fleet'],['跳板落稳',1684,'boarding'],['六人过桥',1698.9,'procession'],['阿野接应',1777.82,'boarding'],['六人登齐',1782,'aboard'],['离港与尾声',1782,'departure']]]
];
const is61=(s)=>s.variant==='v3'&&sessionKind==='director'&&!walker?.active&&!window.ep07?.islandWalk?.active;
let exitFilm61=null, pauseEnd61=null;
function part61(index,step,go=true){
 if(go&&!is61(readState())){toast('请退出步行或试炼后再切场');return false}
 const row=scenes61[index],beat=row?.[3]?.[step];if(!beat)return false;if(!go)return;
 if(!is61(readState())){toast('先退出实走并返回导演勘景。');return}
 const [,scriptAt,shot,face='upper']=beat,at=shot==='map61'?907.05:scriptAt;
 if(shuttlePreview&&!restoreShuttleDirector()){toast('传送机构正在运行，待复位后再切场。');return}
 stopEquipment(true);cancelMirrorTour();clearEvidencePlayback();playing=false;pauseEnd61=null;exitFilm61=null;whiteDirectorDeparture=false;whiteVisualEpoch=null;game.seek(at,{replay:true});state=readState();selected=shot==='dispatch'?4:getStation(state);loadStation(selected);
 mode=face;for(const b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);
 water.setMode?.(face);shipObj.animation.setCutaway?.(face==='section'?'both':'none');peopleOn=true;figureGroup.visible=true;
 displayCast49();$('play').textContent='▶ 剧情演示';setCamera('dock');syncWorld(state,performance.now()/1000);
 if(shot==='tape61'||shot==='brace')hear61(shot==='brace'?'compare':at<1250?'old':'tap');
 if(['gate','swap','opening','opening-sample'].includes(shot)){
   if(!startOpeningGate(shot==='opening'||shot==='opening-sample'?'opening-sequence':shot==='swap'?'ship-swap':'shore-entry'))return false;
 }else if(shot==='memory'){if(!previewStage5Memory())setCamera('darkbox')}
 else if(shot==='palm'){if(!window.ep07.previewStage5RealPalm())setCamera('paint')}
 else if(['boarding','aboard','procession','departure'].includes(shot)){
  setCamera('terminal');terminalFraming=shot==='departure'?'wide':shot==='aboard'?'group61':'bridge61';applyTerminalCamera(true);
  if(shot==='procession'){pauseEnd61=1782;playing=true;$('speed').value='1';$('play').textContent='Ⅱ 暂停'}
  if(shot==='departure'){whiteDirectorDeparture=true;whiteVisualEpoch=null;exitFilm61=performance.now()/1000}
 }else setCamera(shot);
 lastInput=performance.now();refresh()
}
window.ep07.reviewScene=(index,step,go=true)=>{if(go&&scenes61[index]?.[3]?.[step]?.[2]==='opening-sample'){const p=paths38.find(r=>r.shot==='opening-sample');if(p)return start38(p.id);}return part61(index,step,go);};
window.ep07.sceneCuts=()=>scenes61.map(r=>r[3].length);
// Route playback lives in the existing director scene. All sampling uses the
// same cast, boat, state machine, contact targets and gravity as syncWorld.
let run38=null;
const paths38=[], names38=Object.fromEntries(EP07Game.PLAYERS.map(p=>[p.id,p.name]));
function path38(ch,title,action,at,end,shot,extra={}){
 paths38.push({id:paths38.length,ch,place:scenes61[ch][0],title,action,at,duration:end-at,shot,face:'upper',...extra});
}
path38(0,'陈默 · 最后破水','镜像伸手、两人回头、十二人上岸',0,18.4,'gate',{step:0});
path38(0,'蓝船 · 程希换面特写','验窗后的制作候选：程希与镜像在蓝船外侧水幕换位（局部连续镜头）',0,8.4,'swap',{step:1,focus:true});
path38(0,'蓝船 · 十二人连续换面','制作调度核验：同一12个身份从候验位置出发、外侧绕过船壳、返回另一面。非正片时长，不计主钟',0,EP07ShipWaterSwap.duration(T,shipObj),'swap',{step:1});
const cues38=['等录音，留钥','扶住湿轨，跨缝到窗','等碎冰冲到下窗','上桥让位，下桥蹲下','靠近下栏，留意红漆','等旗升起，露出横梁','先听两声，再向窗边靠','让位方向改变，重新核对'];
[0,180,360,540,720,900,1080,1620].forEach((at,i)=>{
 const station=at/180%6+1,ch=i===7?10:i+2,[sender,receiver]=EP07Game.PAIRS[station-1];
 const extra={station,visit:i<6?1:2,berth:at,receiver,sender};
 const face=[1,3,7].includes(i)?'upper':'lower';
 path38(ch,names38[receiver]+' · 过桥与撤回',cues38[i],at+3.8,at+26.5,'receive',{...extra,face});
 path38(ch,names38[sender]+' · 暗箱操作',i===0?'留钥等下一班':i===3?'拨挡误交，观察锁舌':'查看钥槽和拨挡',at+(i===4?15:9),at+25,'send',extra);
 if(i===4){
  path38(ch,'纪衡 · 沾漆与翻掌','下桥接触扶手 · 局部重演',735.2,747.2,'palm',{step:2,face:'lower'});
  path38(ch,'程希 · 放下挡片','投影结束后恢复观察',720,734.99,'memory',{step:0});
 }
});
path38(11,'六人 · 依次登白船','林序先行，阿野接应，陈默最后通过',1698.9,1782,'procession',{step:2});
for(const [ch,row] of scenes61.entries()){
 const list=row[3].map(([title,at,shot,face='upper'],step)=>({title,at,shot,face,step})).sort((a,b)=>a.at-b.at);
 for(const {title,at,shot,face,step} of list){
  if(['gate','swap','palm','memory','procession','opening','opening-sample'].includes(shot))continue;
  // The chart detail is now aligned with the actual actor work, without
  // renumbering existing route IDs (the list above keeps its legacy order).
  const start=shot==='map61'?907.05:at;
  const end=shot==='map61'?909.12:shot==='departure'?1799:shot==='dispatch'?at+1.7:Math.min(1782,at+8,at<1650&&at%180<30?at-at%180+30:Infinity);
  path38(ch,title,row[1],start,end,shot,{step,face,detail:true});
 }
}
// Added to tail to preserve every existing 0..78 track ID and portal mapping.
path38(0,'开局连续物理调度 · 十二人','岸门复制一次 · 同12实体过原跳板登蓝船 · 实际候验与3秒样片 · 回候验室 · 同12第二幕换位 · 原位准备10秒。非正式主钟，部分前置尚未认证。',0,EP07OpeningSequence.duration(T,shipObj),'opening',{step:3});
path38(0,'蓝船 · 3秒机关剖视教学','剖视教学：实心标接实体轨道，独立样例钥遇实际挡板退回；非玩家视野，不动正式钥、不计分。',0,3,'opening-sample',{step:4});
path38(3,'二岛 · 周之之的原钥交给程希','同一真钥实际从槽口到夹爪、轨道、伸缩出口与接收者。导演核验，不计分；双手实体握具和原钥实物预演；完整正式玩家与私窗观察仍未认证。',193.95,200.23,'keycustody',{station:2,visit:1,berth:180,sender:'zhou',receiver:'cheng',face:'upper'});
path38(6,'程希 · 真实目镜扫视与拨挡','导演核验，不计分：挡片后实际远轨、背梯与纪衡原生红掌；同一物理扫描轮、眼位、皮肤贴合与连续脚点，再回原拨挡。',735,746,'scanoptic41',{station:5,visit:1,berth:720,sender:'cheng',receiver:'ji',face:'upper'});
// The dock routes and interval solver still load on demand. The boarding
// path and its hand targets already belong to the main timeline.
let voyageRun42=null,voyageLoad42=null,voyageSerial42=0,voyageFrame42=null;
const voyageReady42=()=>!!(window.EP07VoyageSeriesV42&&window.EP07VoyageIntervalV42&&window.EP07VoyageWhiteV42&&window.EP07VoyageDockRouteData&&window.EP07VoyageWhiteRouteData);
function voyageLoadScripts42(){if(voyageReady42())return Promise.resolve();if(voyageLoad42)return voyageLoad42;
 const files=['voyage-dock-route-data-v42.js','voyage-interval-v42.js'];
 voyageLoad42=Promise.all(files.map(file=>new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='src/'+file+'?v=47.0-wip';sc.onload=res;sc.onerror=()=>rej(Error('加载 '+file+' 失败'));document.head.appendChild(sc);}))).then(()=>{if(!voyageReady42())throw Error('真实航段模块未完整载入');}).catch(e=>{voyageLoad42=null;throw e;});return voyageLoad42;
}
function voyageHardware42(h,q){
 const current=h.station,dock=!!h.dock&&q.stage!=='solved-dock-no-role-move',u=h.local??0;
 if(current){loadStation(current);const cur=st[current-1];cur.mg.visible=true;}
 for(const s of st){if(!s.loaded)continue;const active=dock&&s.id===current,vis=s.id===current||ship.position.distanceToSquared(s.mg.position)<100*100;
  s.mg.visible=vis;s.m.passenger?.setAuthorized(false);
  if(active||!s.mInactive||s.id===getStation(readState())){
   const progress=active?Math.max(0,Math.min(1,u/3.8,(30-u)/3.5)):0,route=s.id===4&&h.visit===2?'upper':EP07Game.RULES.initialRoutes[s.id-1]==='up'?'upper':'lower';
   s.m.update({...readState(),variant:'v3',station:s.id,activeStation:current,visit:h.visit,elapsed:h.elapsed,docked:active,dockProgress:progress,route,selected:null,locked:false,solved:false,keyProgress:0,evidence:active?Math.min(1,Math.max(0,(u-5)/8)):0,active},h.elapsed);s.mInactive=!active;
  }
 }
 const solved=h.visit===2?[true,true,true,false,true,true]:[];
 if(h.dock){crewWindow61({elapsed:h.elapsed,variant:'v3',solved},true);shipReceiverTongue61?.update('v3',current,u);shipObj.animation.setPassengerGateProgress(0);}
 else {crewWindow61({elapsed:-15+2*h.wing,variant:'v3',solved:[]},true);shipReceiverTongue61?.update('v3',0,30);if(!h.watergateOwnsDoor)shipObj.animation.setPassengerGateProgress(h.door);}
 for(const d of darkboxes)d.parts.cell.setCellEntry(h.cell);
}
function voyageDockView44(q){
 if(q?.stage!=='native-window-waiting'||!q.rows?.length)return null;
 const a=q.rows.find(x=>x.id?.startsWith('orig:')&&x.stationRole==='receiver');if(!a||!['upper','lower'].includes(a.face)||!Array.isArray(a.local))return null;
 const f=V(...a.local),sign=a.face==='lower'?-1:1;
 // Continuous exterior dolly between the existing real side-wide and bridge
 // camera positions. The old z=6.45 binary cut moved the eye 7m in one frame.
 // Both positions and the blend are evaluated in the same ship coordinates.
 const w=T.MathUtils.smoothstep(f.z,5.30,7.55)*(1-T.MathUtils.smoothstep(f.z,11.9,13.15));
 const localEye=V(7.6,sign>0?4.3:-5.5,19.4).lerp(V(5.27,f.y+sign*3.45,12.4),w);
 const localAim=V(0,sign>0?-.5:-.7,5.6).lerp(V(1.3+(f.x-1)*.49,f.y+sign*.78,7.9+(f.z-8)*.55),w);
 return{face:a.face,role:a.id,kind:w>=.999?'recipient-exterior':w<=.001?'recipient-side-wide':'recipient-side-transition',eye:ship.localToWorld(localEye),target:ship.localToWorld(localAim),up:V(0,sign,0),fov:T.MathUtils.lerp(55,cam.aspect<1?74:49,w)};
}
function voyageCamera42(q){
 const beforeMode=mode;
 if(q.stage==='white-native-walk'){
  // Known physically readable low boarding angle, followed by the existing
  // real interior lounge angle. Never remove the actual ship roof.
  if(mode!=='upper')syncMirrorSide('upper');
  const a=q.aboard?.length===6?WHITE_TERMINAL_FRAMES.lounge:WHITE_TERMINAL_FRAMES.boarding,b=a.basis==='white'?whiteBoat:ship;
  cam.position.copy(b.localToWorld(V(...a.eye)));target.copy(b.localToWorld(V(...a.target)));cam.up.set(0,1,0);cam.fov=a.fov;cam.lookAt(target);
 }else{const chosen=voyageDockView44(q),view=q.stage==='voyage-watergate'?'section':chosen?.face||'upper';if(mode!==view)syncMirrorSide(view);
  if(chosen){cam.position.copy(chosen.eye);target.copy(chosen.target);cam.up.copy(chosen.up);cam.fov=chosen.fov;cam.lookAt(target);q.cameraFocus44={role:chosen.role,face:chosen.face,kind:chosen.kind};}
  else{cam.position.copy(q.eye);cam.quaternion.copy(q.quaternion);cam.up.copy(q.up);target.copy(q.aim);cam.fov=q.fov;q.cameraFocus44=null;}
 }
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);viewFree=true;lastInput=performance.now();
 // Mode is chosen after syncWorld, so refresh the water shader in the same
 // first displayed frame instead of keeping the last section presentation.
 if(beforeMode!==mode){backdrop.userData.setViewerSide?.(cam.position.y,mode==='section');water.update?.(q.elapsed??performance.now()/1000,cam,mode);}
}
function voyagePose42(r=run38){if(!r||r.shot!=='voyage42'||r.loading||!voyageRun42)return false;try{
 const q=voyageRun42.sample(r.at+r.t);
 if(q?.nextStation&&q.t>=35&&q.t<90&&!st[q.nextStation-1]?.loaded&&r.prefetch48!==q.nextStation){
  const next=q.nextStation;r.prefetch48=next;
  prepare48(next,()=>run38===r&&r.prefetch48===next).catch(()=>{r.prefetch48=null});
 }
 if(q?.nextStation&&q.t>=90&&!st[q.nextStation-1]?.loaded)loadStation(q.nextStation);if(!q?.ok){r.playing=false;r.error=q?.blocked||'真实航段未通过';toast(r.error);return false;}
 if(!voyageRun42.apply(q))throw Error('实际航段／人物实体状态无法应用，停止本段');voyageFrame42=q;selected=q.station;figureGroup.visible=peopleOn=true;voyageCamera42(q);return true;
 }catch(e){r.playing=false;r.error=e.message;toast('真实航段已停止：'+e.message);return false;}}
function startVoyage42(p,actualOpeningRows=null){
 stopEquipment(true);cancelMirrorTour();clearEvidencePlayback();playing=false;pauseEnd61=null;exitFilm61=null;whiteDirectorDeparture=false;
 selected=p.station||1;loadStation(selected);syncMirrorSide('upper');peopleOn=true;figureGroup.visible=true;
 const r=run38={...p,t:0,speed:1,playing:false,loading:true,special:true,fixtureStart:!Array.isArray(actualOpeningRows),lastPresented:performance.now()},serial=++voyageSerial42;
 function install(){if(run38!==r||serial!==voyageSerial42)return;try{
 const c=EP07VoyageSeriesV42.create(T,{shipObj,whiteObj,actors:ppl,castFactory,poseAt:t=>shipPos({elapsed:t,variant:'v3'}),hardware:voyageHardware42,whiteTick:t=>whiteBoarding.tick(t,{solved:true,sourceSelected:true}),whiteConnected:()=>whiteBoarding.connected,whiteGrips:()=>whiteBoarding.grips,startRows:actualOpeningRows,explicitDirectorFixture:!actualOpeningRows});
 if(!c.ok)throw Error(c.reason);voyageRun42=c;c.start();r.loading=false;r.playing=true;r.lastPresented=performance.now();voyagePose42(r);refresh();
 }catch(e){r.loading=false;r.playing=false;r.error=e.message;toast('真实航段未启动：'+e.message);}}
 if(voyageReady42())install();else voyageLoadScripts42().then(install).catch(e=>{if(run38===r){r.loading=false;r.error=e.message;toast(e.message);}});
 lastInput=performance.now();return true;
}
// Same production stage and existing person-motion list. No side game page.
const namesVoyage42=['一岛','二岛','三岛','四岛','五岛','六岛','一岛复访','二岛已验','三岛已验','四岛复访'];
for(let i=0;i<9;i++){const at=i*180+30,station=i%6+1,ch=i<6?i+2:i===6?8:9;path38(ch,namesVoyage42[i]+' → '+namesVoyage42[i+1]+' · 同船真实航段','150秒导演物理调度：原房、真实窗口、上下换层及实际母船航行；不计分，不冒充完整交钥。',at,at+150,'voyage42',{station,visit:i<6?1:2,face:'upper',voyageKind:'flight'});}
path38(11,'六原身 · 实际从蓝船登白船','先四人，陈默真支撑蓝端、阿野真支撑白端，再陈默实际走完全桥；六钥为物理验收夹具，29:42真实脚点过界，不计分。',1650,1782,'voyage42',{station:4,visit:2,face:'upper',voyageKind:'white'});
path38(0,'同12身份 · 全班真实航行调度','十站物理候验、九航段真实同船换面、原/镜不重生，六原身连续走入白船；29:42技术时码。独立非计分导演轨。',0,1782,'voyage42',{station:1,visit:1,face:'upper',voyageKind:'complete'});
path38(7,'林序 · 下桥实物数梁','实际合法脚位、有限反射面和三段实心轨/末梁；导演观察，不计分。',908.4,909.35,'beam-eye47',{station:6,visit:1,berth:900,receiver:'lin',sender:'ji',face:'lower'});
function stop38(){
 if(!run38)return;
 s1Evidence47?.abort();stopS1Replay47();
 const r=run38;if(r.shot==='voyage42'){voyageSerial42++;voyageRun42?.dispose();voyageRun42=null;voyageFrame42=null;syncMirrorSide('upper');}if(r.transition){r.face=mode;r.transition=null;syncMirrorSide(r.face);pose38();}run38=null;
 if(r.shot==='scanoptic41'){lensAction41?.close();lensAction41=null;lensPose41=null;lensPreview41?.dispose();lensPreview41=null;syncMirrorSide('upper');setCamera('darkbox');}
 if(r.shot==='keycustody'){keyCustody38?.reset();if(shuttleDirector?.dispose()){keyCustody38=null;shuttleDirector=null;}centralTransfer?.setInspection(false);syncMirrorSide('upper');setCamera('darkbox');}
 playing=false;pauseEnd61=null;whiteDirectorDeparture=false;exitFilm61=null;
 stopStage5Memory();stopStage5RealPalm();cancelOpeningGate();
 if(r.trail){r.trail.removeFromParent();r.trail.geometry.dispose();r.trail.material.dispose()}
 if(r.special||r.shot==='departure')setCamera(r.shot==='departure'?'terminal':'dock');
 lastInput=performance.now();
}
function start38(id){
 const p=paths38[id];if(!p||!is61(readState())||(['keycustody','scanoptic41','voyage42'].includes(p.shot)&&sessionKind!=='director'))return false;
 const actualOpeningRows=p.shot==='voyage42'?openingGate?.state()?.t0Roster||null:null;stop38();
 if(p.shot==='voyage42')return startVoyage42(p,actualOpeningRows);
 if(p.shot==='scanoptic41'){if(!window.ep07.previewScanPalm41({chronological:true,preserveTrack:true}))return false;run38={...p,t:0,speed:1,playing:true,lastPresented:performance.now(),special:true};sample38(0);refresh();return true;}
 if(shuttlePreview&&!restoreShuttleDirector())return false;
 if(p.station){
  stopEquipment(true);cancelMirrorTour();clearEvidencePlayback();playing=false;
  pauseEnd61=null;exitFilm61=null;whiteDirectorDeparture=false;game.seek(p.at,{replay:true});state=readState();
  selected=p.station;loadStation(selected);syncMirrorSide(p.shot==='send'?game.senderWindowLayer('original',p.station,p.visit):p.face);peopleOn=true;figureGroup.visible=true;
  displayCast49();$('play').textContent='▶ 剧情演示';
  setCamera(p.shot==='beam-eye47'?'beam-eye47':p.shot==='receive'?'bay38':'darkbox');
 }else if(part61(p.ch,p.step)===false)return false;
 playing=false;pauseEnd61=null;
 run38={...p,face:p.shot==='send'?game.senderWindowLayer('original',p.station,p.visit):p.face,duration:p.shot==='opening'||p.shot==='swap'&&!p.focus?(openingGate?.duration||p.duration):p.duration,gateOffset:p.shot==='opening-sample'?(openingGate?.cuts?.sampleStart||0):p.focus?Math.max(0,(openingGate?.phases?.[0]?.entry||0)-2):0,t:0,speed:1,playing:p.duration>0,lastPresented:performance.now(),special:['gate','swap','palm','memory','opening','opening-sample'].includes(p.shot)};
 if(p.shot==='receive'){
  run38.trail=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffda83,dashSize:.14,gapSize:.09,depthWrite:false}));
  run38.trail.userData.path38=true;run38.trail.name='脚点轨迹';ship.add(run38.trail);startS1Sound46(run38);
 }
 sample38(0);if(p.shot==='keycustody')syncWorld(state,p.at);refresh();return true;
}
function sample38(sec){
 if(run38?.cutPending)return false;
 const r=run38;if(!r||r.transition||!Number.isFinite(sec))return;
 const t=sec>=r.duration-1e-6?r.duration:T.MathUtils.clamp(sec,0,r.duration),back=t<r.t-1e-6;if(r.shot==='voyage42'){if(r.loading||r.error)return false;r.t=t;if(t>=r.duration)r.playing=false;lastInput=performance.now();return true;}if(r.shot==='scanoptic41'){if(back&&!window.ep07.previewScanPalm41({chronological:true,preserveTrack:true}))return false;run38=r;r.t=t;lensPose41={...lensPose41,t,shot:t>=2.8&&t<=6.4&&!(t>=4.55&&t<4.95)?'eye':'outside'};if(!applyLensPose41()){r.playing=false;r.error='实体目镜／原人物动作未通过';r.guideHold=null;return false;}if(t>=r.duration)r.playing=false;lastInput=performance.now();return;}
 if(back&&r.shot==='keycustody'){keyCustody38?.reset();darkboxAction38?.restore();game.seek(r.at,{replay:true});state=readState();r.t=0;syncWorld(state,r.at);}
 if(back&&['gate','swap','palm','opening','opening-sample'].includes(r.shot)){
  // Their physical solvers only move forward. Rebuild from this cut, never
  // reuse a wet hand or a copied roster from a later instant.
  part61(r.ch,r.step);playing=false;pauseEnd61=null;
 }
 r.orbit=false;r.t=t;lastInput=performance.now();
 if(r.special){
  if(r.shot==='memory'&&stage5MemoryRun)stage5MemoryRun.time=t;
  if(r.shot==='palm'&&stage5RealPalmRun){
   const dir=stage5RealPalmRun.director;
   for(let i=0;i<122;i++){
    let left=734+t-dir.snapshot().elapsed;if(left<1e-6)break;
    let q=dir.sample(Math.min(.1,left));if(!q||q.blocked)break;
   }
  }
 }else if(r.shot!=='departure'&&r.shot!=='keycustody'){
  const at=r.at+t,delta=at-state.elapsed;
  if(delta<0||delta>.5)game.seek(at,{replay:true});else if(delta>0)game.advance(delta);
  state=readState();
 }
 if(t>=r.duration)r.playing=false;
}
function pose38(){
 const r=run38;if(r?.shot==='voyage42'){voyagePose42(r);return;}if(!r||!r.station||r.orbit||r.transition||r.shot==='scanoptic41')return;
 const sign=r.face==='lower'?-1:1;
 if(r.shot==='receive'&&r.station===1)s1SoundFrame46(r);
 cam.up.set(0,sign,0);
 if(r.shot==='keycustody'){
  const x=keyCustody38?.status(),carriage=r.t>=.80&&r.t<5.22,k=shuttleDirector?.key;
  if(carriage){
   if(!technicalTrackActive){technicalTrackBackground=scene.background;technicalTrackActive=true;scene.background=new T.Color(0xc0cccb);cam.layers.set(17);centralTransfer.group.traverse(o=>o.layers.enable(17));scene.traverse(o=>{if(o.isLight)o.layers.enable(17);});}
   centralTransfer.setInspection(true);shuttleDirector?.group.traverse(o=>o.layers.enable(17));k?.traverse(o=>o.layers.enable(17));
   if(k){target.copy(k.getWorldPosition(V()));cam.position.copy(target).add(V(-.72,.48,1.12).transformDirection(ship.matrixWorld).multiplyScalar(1.4));}
   // Keep the same world-space sight line, move from the transfer rail
   // overview to the clamping jaws, then widen before the receiving hand.
   const close=T.MathUtils.smoothstep(r.t,.8,1.22)*(1-T.MathUtils.smoothstep(r.t,4.77,5.22));
   cam.up.set(0,1,0);cam.fov=(cam.aspect<1?52:49)-close*24;
  }else{
   if(technicalTrackActive){cam.layers.set(0);scene.background=technicalTrackBackground;technicalTrackBackground=null;technicalTrackActive=false;}centralTransfer.setInspection(false);
   if(r.t>=5.22){
     const anchor=k?.getWorldPosition(V())||ship.localToWorld(V(-.45,2.26,7.03)),q=ship.worldToLocal(anchor.clone());
     // V45 receipt: same physical key and collar from the free side of the
     // receiver's working shoulder, instead of behind her left sleeve. Keep
     // a continuous restrained move at actual key depth; no actor or panel hides.
     const blend=T.MathUtils.smoothstep(r.t,5.60,5.93);
     cam.position.copy(ship.localToWorld(q.clone().add(V(.68-.06*blend,.43,.60-.04*blend))));
     target.copy(ship.localToWorld(q.clone().add(V(-.035,.10,.065))));cam.up.set(0,1,0);cam.fov=47;
   }
   else{const q=darkboxPhysical38?.cameraPose('upper','keyAction');if(q){cam.position.copy(q.eye);target.copy(q.target);cam.up.copy(q.up);cam.fov=q.fov;}}
  }
 }else if(r.shot==='beam-eye47'){poseS6BeamEye47();return;}else if(r.shot==='receive'){
  const down=r.station===4&&r.visit===2?false:EP07Game.RULES.initialRoutes[r.station-1]==='down';
  const mirror=(sign<0)!==down,k=EP07Game.PLAYERS.findIndex(p=>p.id===r.receiver);
  const mark=u=>actorBlocking61({...r,u},k,r.receiver,mirror,state,st[r.station-1]).foot;
  const u=state.elapsed-r.berth,f=mark(u);
  // A small lateral pan keeps both the landing and the window in frame.
  const aim=V(1.3+(f.x-1)*.49,f.y+sign*.78,7.9+(f.z-8)*.55);
  target.copy(ship.localToWorld(aim));cam.position.copy(ship.localToWorld(V(5.27,f.y+sign*3.45,12.4)));
  cam.fov=cam.aspect<1?74:49;
  r.trail.visible=u>=4.25&&u<=26.14;
  if(r.trail.visible&&r.trail.userData.side!==sign){
   r.trail.userData.side=sign;
   const marks=r.station===6&&r.visit===1&&sign>0?Array.from({length:89},(_,i)=>4.25+(26.14-4.25)*i/88):[4.25,6.45,9.3,11.6,13.4,18.75,24.9,26.14];
   const points=marks.map(v=>mark(v).add(V(0,sign*.036,0)));
   r.trail.geometry.dispose();r.trail.geometry=new T.BufferGeometry().setFromPoints(points);r.trail.computeLineDistances();
  }
 }else{
  // Director inserts reveal actual fixture/actuator geometry, never the solution.
  const trueFace=r.face,action=darkboxAction38?.status(),shot=r.station===2&&r.visit===1&&trueFace===game.senderWindowLayer('original',r.station,r.visit)&&action?.active?(r.t<1.0?'controls':r.t<3.25?'selector':'keyAction'):r.station===1&&r.visit===1?(r.t<4?'slit':'recorder'):(r.t<2?'entry':r.t<5?'slit':r.t<8?'selector':r.t<r.duration-1?'key':'controls');
  r.mechanismShot=shot;r.mechanismAction=r.station===2&&r.visit===1&&trueFace===game.senderWindowLayer('original',r.station,r.visit)&&action?.active?action.phase:null;
  const d=darkboxes[trueFace==='lower'?1:0].group,q=darkboxPhysical38?.cameraPose(trueFace,shot);
  if(q){cam.position.copy(q.eye);target.copy(q.target);cam.up.copy(q.up);cam.fov=cam.aspect<1?q.fov*1.20:q.fov;}else{cam.position.copy(d.localToWorld(V(.99,1.60,.98)));target.copy(d.localToWorld(V(.045,1.04,-.08)));cam.fov=cam.aspect<1?84:65;}
 }
 cam.updateProjectionMatrix();cam.lookAt(target);cam.updateMatrixWorld(true);
}
// Live one-world camera travel for exterior recipient shots. Interior darkbox
// walls/closed doors stay solid; opposing cabins are shown as a same-time cut.
function trackCameraPose38(){return {position:cam.position.clone(),quaternion:cam.quaternion.clone(),target:target.clone(),fov:cam.fov,up:cam.up.clone()}}
function applyTrackCamera38(p){cam.position.copy(p.position);cam.quaternion.copy(p.quaternion);cam.up.copy(p.up||V(0,1,0).applyQuaternion(p.quaternion));target.copy(p.target);cam.fov=p.fov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)}
function buildTrackFlip38(from,to,reverse){
 // Source and destination are already actual recipient camera poses, one
 // per physical face. The shared outside bay is between quay and hull.
 hullFrame.updateWorldMatrix(true,false);const matrix=hullFrame.matrixWorld.clone(),inverse=matrix.clone().invert();
 const begin=from.position.clone().applyMatrix4(inverse),end=to.position.clone().applyMatrix4(inverse),sg=reverse?-1:1;
 const minZ=shipBeam*.5+1,maxZ=20-shipOffset-1;
 if(begin.z<minZ||end.z<minZ||begin.z>maxZ||end.z>maxZ||sg*begin.y<2||-sg*end.y<2)return null;
 // A continuous exterior water-crossing path: same X/Z bay, actual water
 // plane Y=0, and real ship/island geometry remains in the scene.
 const duration=2.15,ease=u=>u*u*u*(10-15*u+6*u*u);
 // Four-island lower passenger bridge has a true diagonal deployment.
 // Bowward clearance keeps the camera outside that actual bridge.
 const sideClearance=run38?.station===4?3.0:0,sideAxis=V(1,0,0).transformDirection(matrix);
 return {duration,sample(t){if(t<=0)return from;if(t>=duration)return to;let u=ease(T.MathUtils.clamp(t/duration,0,1));const position=from.position.clone().lerp(to.position,u).addScaledVector(sideAxis,sideClearance*Math.sin(Math.PI*u));const quaternion=from.quaternion.clone().slerp(to.quaternion,u).normalize(),depth=T.MathUtils.lerp(from.position.distanceTo(from.target),to.position.distanceTo(to.target),u);return {position,quaternion,target:position.clone().add(V(0,0,-depth).applyQuaternion(quaternion)),up:V(0,1,0).applyQuaternion(quaternion),fov:T.MathUtils.lerp(from.fov,to.fov,u)}}};
}

function clearTrackFlip38(plan,r){
 const samples=r.station===4?12:1,points=Array.from({length:samples+1},(_,i)=>plan.sample(plan.duration*i/samples).position),sweep=new T.Box3().setFromPoints(points).expandByScalar(.13),rows=[];
 // Only real ship and current island solid geometry; the shared sea itself
 // must be traversable for this camera operation. No scene objects hidden.
 for(const root of [ship,st[r.station-1]?.mg,st[r.station-1]?.up,st[r.station-1]?.dn]){if(!root)continue;root.updateWorldMatrix(true,true);root.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry||o.userData?.visualOnly||/wake|spray|ghost|projection|screen|film|shadow|脚点轨迹/i.test(o.name))return;
  let b=o.isInstancedMesh?(o.boundingBox||(o.computeBoundingBox(),o.boundingBox)):(o.geometry.boundingBox||(o.geometry.computeBoundingBox(),o.geometry.boundingBox));
  if(b&&b.clone().applyMatrix4(o.matrixWorld).intersectsBox(sweep))rows.push(o);
 });}
 const ray=new T.Raycaster(),offsets=[V(0,0,0),V(.12,0,0),V(-.12,0,0),V(0,0,.12),V(0,0,-.12)];
 for(let i=1;i<points.length;i++)for(const off of offsets){const a=points[i-1].clone().add(off),b=points[i].clone().add(off),d=b.clone().sub(a),len=d.length();if(len<1e-6)continue;ray.set(a,d.normalize());ray.near=.0001;ray.far=len;if(ray.intersectObjects(rows,false).length)return false;ray.set(b,d.negate());if(ray.intersectObjects(rows,false).length)return false;}
 return true;
}

function startTrackFlip38(){
 const r=run38;if(!r?.station||r.transition)return false;if(r.orbit&&r.shot==='receive')return false;
 const fromFace=r.face,toFace=fromFace==='lower'?'upper':'lower';
 if(r.shot!=='receive'){r.orbit=false;syncMirrorSide(r.face=toFace);pose38();lastInput=performance.now();return true;}
 pose38();const from=trackCameraPose38();r.face=toFace;pose38();const to=trackCameraPose38();r.face=fromFace;pose38();applyTrackCamera38(from);
 const plan=buildTrackFlip38(from,to,fromFace==='lower');if(!plan||!clearTrackFlip38(plan,r))return false;
 const resume=r.playing;r.playing=false;r.transition={plan,t:0,fromFace,toFace,resume};r.lastPresented=performance.now();if(r.trail)r.trail.visible=false;lastInput=performance.now();return true;
}
// Automatic director review: make short physical stages readable on slow or
// quick display. Never teleport through a phase. Manual seeks are inspection,
// not continuous proof. K2 marker times come from actual mechanism stages.
function trackGuideMarkers44(r){
 if(r?.shot==='keycustody'&&keyCustody38?.status().active){const a=keyCustody38.stages,mid=(x,y)=>(x+y)*.5;return[
  {t:mid(a.align,a.held),label:'原钥仍由周之之握持，推进实体槽口'},
  {t:mid(a.held,a.drop),label:'原手放开，同一钥匙进入实体喉道'},
  {t:mid(a.seat,a.clampEnd),label:'原钥就座，实际夹爪正在闭合'},
  {t:mid(a.clampEnd,a.travelEnd),label:'同一原钥随实体载座沿轨运输'},
  {t:mid(a.travelEnd,a.extendEnd),label:'出口真实载座伸出'},
  {t:mid(a.extendEnd,a.orientEnd),label:'握环翻向接收者'},
  {t:mid(a.preReach,a.reachEnd),label:'程希手部接近原钥，另一手保持握具'},
  {t:mid(a.reachEnd,a.releaseEnd),label:'夹爪松开前核对真实手部接触'},
  {t:a.receive,label:'核对同一原钥是否实际到达原程希手中'}];}
 if(r?.shot==='scanoptic41')return [{t:1.7,label:'挡片落下，近身进入实体目镜'},{t:3.4,label:'实际光路：远轨物证'},{t:4.95,label:'实际光路：红掌出现'},{t:6.15,label:'物证仍在真实观察窗口'},{t:8,label:'离开目镜，回拨挡'}];
 return [];
}
function clearGuide44(r){if(r)r.guideHold=null;}
function guideHoldReady44(r,now=performance.now()){
 if(!r?.guideHold)return true;if(r.guideHold.phase!=='shown'||now<r.guideHold.until)return false;
 r.guideHold=null;return true;
}
function advanceGuide44(r,dt){
 if(!guideHoldReady44(r))return;
 if(r.shot==='keycustody'&&!keyCustody38?.status().active){r.playing=false;r.error='原钥实体交接尚未初始化，停止预演';return;}
 // The local S1 contact preview is allowed to run slower than requested
 // when the device cannot display frequent actual shoe-contact samples.
 // Do not extrapolate invented collisions to hide slow rendering.
 const dockU=r.s1Sound?r.at+r.t-r.berth:-Infinity,requested=dt*r.speed,contactWindow=(dockU<=6.70&&dockU+requested>=4.05)||(r.visit===2&&dockU<=11.55&&dockU+requested>=10.20);
 // V47: a slow renderer need not draw every 50ms physical contact sample.
 // Step actual scene/character/hardware at <=50ms, then RAF presents only the
 // last frame. Bounded at 5 samples; never extrapolate unseen foot contacts.
 if(r.s1Sound&&contactWindow&&requested>.050001){
  const budget=Math.min(.25,requested),end=Math.min(r.duration,r.t+budget);r.contactSlow46=requested>budget+1e-7;r.contactSubsteps47=0;
  while(r.playing&&r.t<end-1e-7&&r.contactSubsteps47<5){const next=Math.min(end,r.t+.05);sample38(next);syncWorld(state,performance.now()/1000);pose38();r.contactSubsteps47++;}
  return;
 }
 r.contactSlow46=false;r.contactSubsteps47=1;
 const advance=requested;
 const end=Math.min(r.duration,r.t+advance),marker=trackGuideMarkers44(r).find(q=>q.t>r.t+1e-6&&q.t<=end+1e-8);
 if(marker){sample38(marker.t);if(!r.error){r.guideHold={...marker,phase:'awaiting-frame',until:null};if(marker.t>=r.duration-1e-6)r.playing=false;}return;}
 sample38(end);
}
function tick38(dt){
 const r=run38;if(!r)return;
 if(!is61(readState())){stop38();return}
 if(r.transition){const q=r.transition;q.t=Math.min(q.plan.duration,q.t+Math.min(.12,Math.max(dt,0)));const p=q.plan.sample(q.t);applyTrackCamera38(p);const side=cam.position.y<0?'lower':'upper';if(mode!==side)syncMirrorSide(side);lastInput=performance.now();if(q.t>=q.plan.duration){r.face=q.toFace;r.transition=null;syncMirrorSide(r.face);pose38();r.playing=q.resume&&r.t<r.duration;}return;}
 if(r.playing&&!r.error)advanceGuide44(r,dt);
}
window.ep07.track38={
 list:()=>paths38.map(p=>({...p})),start:start38,stop:stop38,
 state:()=>{const r=run38;return r&&{id:r.id,t:r.t,playing:r.playing,speed:r.speed,face:r.shot==='voyage42'?(voyageFrame42?.cameraFocus44?.face||mode):r.face,booth:r.shot==='send'?(game.senderWindowLayer('original',r.station,r.visit)===r.face?'original':'mirror'):null,mechanismShot:r.shot==='send'&&!r.orbit?r.mechanismShot||null:null,mechanismAction:r.shot==='send'&&!r.orbit?r.mechanismAction||null:null,manualView:!!r.orbit,cutPending:r.cutPending||null,cutError:r.cutError||null,dual:!!r.station&&!['keycustody','scanoptic41','voyage42','beam-eye47'].includes(r.shot),slowDevice:bootStatus.device==='software-confirmed'&&Number(bootStatus.marks.firstRenderCPU)>700,duration:r.duration,voyageStage:r.shot==='voyage42'?voyageFrame42?.stage:null,voyageCameraFocus:r.shot==='voyage42'?voyageFrame42?.cameraFocus44||null:null,voyageFixture:r.shot==='voyage42'?!!r.fixtureStart:false,voyageElapsed:r.shot==='voyage42'?r.at+r.t:null,voyageAboard:r.shot==='voyage42'?voyageFrame42?.aboard?.length??0:null,voyageLoading:!!r.loading,voyageError:r.error||null,custodyPhase:r.shot==='keycustody'?keyCustody38?.status().phase:null,trackError:r.error||null,s1Contact:r.s1Contact||null,s1Evidence47:s1Evidence47?.status(),contactSlow46:!!r.contactSlow46,contactSubsteps47:r.contactSubsteps47||0,guideHold:r.guideHold?{label:r.guideHold.label,phase:r.guideHold.phase}:null,guideManual:!!r.guideManual,preflightStage:openingGatePose?.preflightStage||null,preflightCaption:openingGatePose?.preflightStage==='shore-watergate'?(r.t<2.6?'六人游向岸边':r.t<4.63?'陈默最后破水，镜像陈默伸手拉起他':r.t<5.44?'两个陈默对视':r.t<6.65?'阿野喊陈默，两人同时转头':r.t<9.4?'其余镜像从两侧陆续浮出':'十二人分两面上岸'):openingGatePose?.shotLabel||openingGatePose?.sampleStatus?.caption||null,prepareElapsed:openingGatePose?.prepareElapsed??null,transition:r.transition?{elapsed:r.transition.t,duration:r.transition.plan.duration,to:r.transition.toFace}:null}},
 seek(sec){const r=run38;if(!r||r.error||r.cutPending||r.transition)return false;if(r.guideHold?.phase==='gpu'||r.guideHold?.phase==='awaiting-frame')return false;clearGuide44(r);if(trackGuideMarkers44(r).length)r.guideManual=true;if(r.s1Sound){s1Evidence47?.abort();stopS1Replay47();r.s1Sound.reset();r.s1Last=undefined;r.s1Contact=null;}return sample38(sec);},
 toggle(){const r=run38;if(!r||r.transition||r.cutPending||r.loading||r.error)return;if(r.t>=r.duration){clearGuide44(r);r.guideManual=false;sample38(0);}r.playing=!r.playing;r.lastPresented=performance.now();lastInput=performance.now()},
 speed(n){if(run38&&!run38.transition&&[.5,1,1.5,2].includes(n))run38.speed=n},
 flip(continuous=false,waitForFrame=false){if(!run38?.station||run38.transition||run38.cutPending||['keycustody','scanoptic41','voyage42','beam-eye47'].includes(run38.shot))return false;if(continuous)return startTrackFlip38();run38.orbit=false;run38.cutError=null;syncMirrorSide(run38.face=run38.face==='lower'?'upper':'lower');pose38();if(waitForFrame)run38.cutPending='awaiting-frame';lastInput=performance.now();return true;}
};

fixedLocalBatch=window.EP07ExactLocalBatch?.fixed(T,centralTransfer);window.ep07.fixedLocalBatchStats=()=>fixedLocalBatch?.stats()||null;const boot=performance.now();bootStatus.phase='geometry';if(window.EP07ScanReady48&&!(await window.EP07ScanReady48))throw Error('岸岩资源未能载入，请重试');
if(!renderer.isSoftware38&&stream48){await stream48.prepare('coast');ctx.coast48=stream48.take('coast')?.tiles}
markBoot('stationBuildStart');await prepare48(1);delete ctx.coast48;markBoot('stationBuildDone');setCamera('dock');water.setReflection?.(false);syncWorld(state,0);refresh();window.ep07.photoReady=false;window.ep07.photoState='loading';await stage48('绘制实时首帧');
try{await presentInitialFrame()}catch(e){
 if(renderer.isSoftware38)throw e;
 useCanvas48();await stage48('转入兼容预览');await presentInitialFrame();
}
bootStatus.resizePending=false;setTimeout(()=>{water.setReflection?.(quality!=='fast');if(quality!=='fast')lastInput=performance.now()},500);$('loading').classList.add('hide');window.ep07.ready=true;progress48('');window.ep07.firstReady=performance.now()-appStart;window.ep07.photoReady=false;window.ep07.getBootStatus=()=>({...bootStatus,marks:{...bootStatus.marks},photo:window.ep07.photoState});
// Do not parse 10MB of photo scripts immediately after the "ready" signal
// while the operator is starting a route or crossing layers. While waiting,
// the same actual model remains usable with honest procedural materials.
function photoLoadBusy(){if(parked48||building48||document.hidden)return true;
 // A paused shot is a stable opportunity to finish materials. Treat actual
 // motion/pending presentation or live editing as busy, not the existence
 // of a route object or a merely open tools panel (which can persist forever).
 let choosingRoute=false;try{if(window.parent!==window){const d=window.parent.document,p=d.getElementById('studio-panel'),list=d.getElementById('pathList'),focus=d.activeElement;choosingRoute=!!(p&&!p.hidden&&list&&list.offsetParent!==null&&list.contains(focus)&&focus.matches('input,textarea,[contenteditable=true]'));}}catch(_){}
 const routeBusy=!!(run38&&(run38.playing||run38.transition||run38.cutPending||run38.loading||['awaiting-frame','gpu'].includes(run38.guideHold?.phase)));
 return !!(captureBufferTemporary38||ctx.photoCaptureBusy||choosingRoute||routeBusy||playing||dive||openingGateMoving()||drag||pinchPrev||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||window.ep07?.islandWalk?.pending||walkMoving||performance.now()-lastInput<2200);
}
// Yield a real input/event task before each decode/apply batch. Do not
// perform the next mutation if walking/route selection started during decode.
async function waitForPhotoIdle(){
 await new Promise(r=>setTimeout(r,0));
 while(!renderer.isSoftware38&&photoLoadBusy())await new Promise(r=>setTimeout(r,350));
 if(renderer.isSoftware38)throw Error('已切换兼容预览');
}
async function installPhotoBatches(){
 await waitForPhotoIdle();
 if(window.installEP07PhoneInstances&&!phoneBatches){try{phoneBatches=installEP07PhoneInstances(T,shipObj);window.ep07.phoneBatches=phoneBatches;}catch(e){console.warn('EP07 optional phone batching fallback',e.message);}}
 await waitForPhotoIdle();
 if(window.installEP07FarStatic&&!farStatic){try{farStatic=installEP07FarStatic(T,shipObj);}catch(e){console.warn('EP07 optional far batching fallback',e.message);}}
}
async function loadPhotographyWhenIdle(){
 if(renderer.isSoftware38)return;
 if(photoLoadBusy()){setTimeout(loadPhotographyWhenIdle,800);return;}
 try{
  await window.EP07DeferredPhoto?.load?.(waitForPhotoIdle);
  if(!window.EP07PhotoPBR||!window.EP07PhotoRock||!window.EP07PhotoPlanks)throw Error('摄影材质模块未完整加载');
  await waitForPhotoIdle();
  const r=await EP07PhotoPBR.apply(ship,{kinds:['wood','metal'],beforeApply:waitForPhotoIdle,select(m,o,k){if(k==='wood')return 'wood';if(m.name==='EP07 hull paint'||m.name==='EP07 exterior deck paint'||m.name==='EP07 hero painted steel')return 'metal';return null}});
  window.ep07.photoResult=r;
  window.ep07.cabinMaterialResult=await shipObj.cabinReady;
  await installPhotoBatches();
  // The queue already contains both first-island faces. Do not run a global
  // upper/lower apply in addition to the same per-face work.
  photoModulesReady=true;
  await drainPhotoFaces();
  photoInitialComplete=true;window.ep07.photoReady=true;
  markBoot('photoSetupComplete');$('materialStatus').textContent='实拍PBR · '+r.materials+' 个船体材质 / 一岛扫描岩壁 / 栈道木纹；二岛灰泥与石铺照片按需加载；其余程序材质';
  finishPhotoFaces();
 }catch(e){
  if(renderer.isSoftware38)return;
  window.ep07.cabinMaterialResult=await shipObj.cabinReady;
  await installPhotoBatches();
  photoHadFailure=true;photoInitialComplete=true;window.ep07.photoReady=true;window.ep07.photoState='fallback';markBoot('photoFallback');window.ep07.photoResult={ok:false,error:e.message};$('materialStatus').textContent='摄影材质未能加载，已保留程序材质';console.warn('EP07 photo material fallback',e.message);
  // Failed modules cannot drain a queue; leave geometry intact and label it.
 }
}
if(renderer.isSoftware38||liteMode){window.ep07.photoState='canvas';$('quality').disabled=true;photoFaceQueue.clear();if(liteMode)$('materialStatus').textContent='轻量验收模式 · 已跳过实拍纹理后台队列'}
else setTimeout(loadPhotographyWhenIdle,light38?9000:3000);window.ep07.pauseRender=false;window.ep07.opaqueSeaCullStats=()=>({...waterOcclusion38});if(query48.get('qa')==='1')window.ep07.setOpaqueSeaCullForQA=(enabled)=>{waterOcclusion38.enabled=!!enabled;};if(query48.get('qa')==='1')window.ep07.setSingleMatrixUpdateForQA=(enabled)=>{skipRedundantMatrixUpdate38=!!enabled;};window.ep07.lifecycleStats=()=>({loaded:st.filter(s=>s.loaded).map(s=>s.id),geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??null,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,heap:performance.memory?.usedJSHeapSize??null,reflection:water.stats?.(),queuedPhoto:photoFaceQueue.size,photoDrainBusy,lite:liteMode});
// Keep the original canvas as the input surface. The fallback shares all
// scene objects, the same camera and live game state. Never replay a run.
function useCanvas48(){
 if(renderer.isSoftware38)return;
 stream48?.graphicsLoss();
 const old=renderer,layer=window.EP07CanvasView(T);
 renderer=layer;ctx.renderer=layer;window.ep07.renderer=layer;quality='fast';
 const input=old.domElement;
 Object.assign(input.style,{position:'absolute',inset:'0',opacity:'0'});
 Object.assign(layer.domElement.style,{position:'absolute',inset:'0',pointerEvents:'none'});
 view.prepend(layer.domElement);
 bootStatus.device='canvas-cpu';bootStatus.error=null;bootStatus.phase='rendering';
 ctx.fastReflectionPermitted=false;ctx.sharpReflectionRequest=false;
 window.ep07.photoState='canvas';window.ep07.photoReady=false;updateOptics49();
 photoModulesReady=false;photoFaceQueue.clear();water.setReflection?.(false);
 $('quality').value='fast';$('quality').disabled=true;
 resizeFailedRevision=-1;resize();lastInput=performance.now();
 try{old.dispose()}catch{}
}
if(!renderer.isSoftware38)renderer.domElement.addEventListener('webglcontextlost',e=>{
 e.preventDefault();if(renderer.isSoftware38)return;
 try{
  fastFrameFence=null;useCanvas48();draw38(cam);markResizeFrame();
  bootStatus.phase='interactive';bootStatus.firstPresented=true;
  window.ep07.pauseRender=false;progress48('');
  toast('图形设备失去响应，已保留当前机位并切换兼容预览');
 }catch(err){bootStatus.phase='context-lost';bootStatus.error=err.message;window.ep07.pauseRender=true;}
},{once:true});

window.ep07.draw=()=>{state=readState();if(openingGateRunning()&&run38?.special)applyOpeningGateFrame(performance.now());sky.position.copy(cam.position);syncWorld(state,run38?state.elapsed:performance.now()/1000);pose38();renderer.shadowMap.needsUpdate=true;draw38(cam);if(!captureBufferTemporary38){markResizeFrame();markPhotoFrame();refresh();}return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}};
// A sharp software still is rendered at the former actual fast buffer
// limit, not an enlarged copy of the preview. Keep this temporary buffer
// outside the public display-resize lifecycle; the restored live frame owns
// a new revision and must really render/fence before reported presented.
function prepareCaptureBuffer38(sharp){
 if(captureBufferTemporary38||sharp!==true||quality!=='fast'||bootStatus.device!=='software-confirmed'||!window.ep07?.ready||initialFrameWaiting||bootStatus.resizePending||resizePresentFlight)return null;
 const size=renderer.getSize(new T.Vector2()),prior=renderer.getPixelRatio(),dpr=fastPreviewDPR38(size.x,size.y,bootStatus.device,true);
 if(dpr<=prior+1e-6)return null;
 const spec={prior,dpr,width:size.x,height:size.y};
 captureBufferTemporary38=true;bootStatus.captureBufferPending=true;
 try{renderer.setPixelRatio(dpr);return spec;}
 catch(e){captureBufferTemporary38=false;bootStatus.captureBufferPending=false;renderer.setPixelRatio(prior);throw e;}
}
function restoreCaptureBuffer38(spec){
 if(!spec)return;
 // Keep the real high-resolution frame on the canvas until the next
 // rendering opportunity. Restore the smaller backing store and submit
 // its actual render in the SAME task, rather than leave a cleared canvas
 // while the caller downloads the PNG. This is not a cached image overlay.
 const run=()=>{
  captureBufferTemporary38=false;bootStatus.captureBufferPending=false;
  try{
   // Existing resize owns DPR, projection, viewport revision and pending
   // lifecycle; it also observes any viewport/quality change during capture.
   resize();lastInput=performance.now();
   const gl=renderer.getContext();resizeGLCheck(gl);fastRenderBusy();draw38(cam);queueFastFence();submittedTrackCut38();submittedGuide44();markResizeFrame();markPhotoFrame();
  }catch(e){try{renderer.setPixelRatio(spec.prior);}catch(_){}resizeFailure(viewportRevision,e);console.warn('EP07 sharp preview restoration',e.message);}
 };
 try{requestAnimationFrame(run);}catch(_){run();}
}
window.ep07.capture=(sharp=true)=>{
 lastInput=performance.now();ctx.photoCaptureBusy=true;ctx.sharpReflectionRequest=sharp===true;water.setCaptureMode?.(sharp===true);let spec=null;
 try{spec=prepareCaptureBuffer38(sharp);window.ep07.draw();const png=renderer.domElement.toDataURL('image/png');if(quality==='fast')lastFastCompleted=performance.now();if(run38?.cutPending)clearTrackCut38();if(run38?.guideHold?.phase!=='shown')shownGuide44();window.ep07.lastCaptureBuffer={requestedSharp:sharp===true,actualWidth:renderer.getContext().drawingBufferWidth,actualHeight:renderer.getContext().drawingBufferHeight,temporarySharp:!!spec};return png;}
 finally{ctx.photoCaptureBusy=false;lastInput=performance.now();ctx.sharpReflectionRequest=false;ctx.fastReflectionPermitted=false;if(quality==='fast'&&water.sea?.material?.uniforms?.uHasReflection)water.sea.material.uniforms.uHasReflection.value=0;water.setCaptureMode?.(false);restoreCaptureBuffer38(spec);}
};

if($('scanWrist'))$('scanWrist').onclick=()=>{if(!automatic||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;stopEquipment(true);clearEvidencePlayback();playing=false;selected=1;loadStation(1);game.seek(0,{replay:true});state=readState();scanIndex=scanIndex===null?0:(scanIndex+1)%12;syncWorld(state,performance.now()/1000);setCamera('wristscan');toast('导演腕环触点检查 '+(scanIndex+1)+'/12 · 不参与身份判定');refresh();};
if($('predictionPreview'))$('predictionPreview').onclick=()=>{if(!automatic||!readState().complete||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;predictionPreview=!predictionPreview;setCamera('routechart');refresh();};
if($('equipmentDemo'))$('equipmentDemo').onclick=toggleEquipment;if($('inspectCarrier'))$('inspectCarrier').onclick=()=>window.ep07.previewInspection();
if($('capture'))$('capture').onclick=()=>{try{const a=document.createElement('a');a.href=window.ep07.capture();const stage=window.ep07?.photoState;const tag=stage==='complete'?'':stage==='fallback'?'_材质回退预览':'_摄影材质未完成快速预览';a.download='EP07_镜像群岛'+tag+'_'+Date.now()+'.png';a.click();if(tag)toast('已保存'+tag.slice(1)+' · 非完整摄影材质验收图')}catch(e){toast('截图失败：'+e.message)}};
// No background geometry builds during interaction; stations generated on demand.
let formalStepping=false;
function formalPreflightCertified(){
 const roster=walker?.formalRosterSnapshot?.();
 return sessionKind==='formal'&&!formalOpeningActive&&formalOpeningCertificate?.physicallyCertified===true&&formalOpeningCertificate?.prepared===true&&roster?.count===12&&roster?.allSame===true&&formalCustody?.connected?.()===true;
}
function formalActionAllowed(){
 if(!playing||sessionKind==='formal'&&(!formalPreflightCertified()||!walker?.formalRosterSnapshot?.()?.allSame))return false;
 // Discrete UI/keyboard actions between frames get their actual wall time.
 // No movement is inferred from a mouse click or a delayed/stalled frame.
 if(!formalStepping){let now=performance.now(),dt=Math.max(0,(now-last)/1000);last=now;
  formalStepping=true;try{const allowed=walker?.consumePreparation?.(dt)??dt;EP07Game.stepFormalFrame(game,allowed,{beforeTick:()=>walker?.physical?.update(0)});state=readState();}finally{formalStepping=false;}}
 return !(walker?.preparationRemaining?.()>0)&&!state.complete&&!state.failed&&(walker?.isWhiteTerminal?.()?whiteBoarding?.connected===true:walker?.isTerminal?.()?state.gateOpen:state.docked);
}
// Resolution adaptation uses actual motion, not the deliberately throttled
// idle presentation rate. A separate settle clock runs on every RAF, before
// render throttling, and never changes the formal rule clock.
const ADAPTIVE_SETTLE_MS=280;
// Software WebGL must not queue another whole scene while the preceding
// native frame is still executing. A non-blocking fence leaves portal clicks
// and the path scheduler free to respond; no change to the actual geometry.
let fastFrameFence=null,lastFastCompleted=performance.now();
function clearTrackCut38(error=null){const r=run38;if(!r?.cutPending)return;r.cutPending=null;r.cutError=error;}
function submittedTrackCut38(){const r=run38;if(r?.cutPending==='awaiting-frame'){if(quality==='fast'&&fastFrameFence)r.cutPending='gpu';else clearTrackCut38();}}
function shownGuide44(){const g=run38?.guideHold;if(!g)return;g.phase='shown';g.until=performance.now()+750;}
function submittedGuide44(){const g=run38?.guideHold;if(!g||g.phase!=='awaiting-frame')return;if(quality==='fast'&&fastFrameFence)g.phase='gpu';else shownGuide44();}
function failGuide44(msg){const r=run38;if(!r?.guideHold)return;r.guideHold=null;r.playing=false;r.error=msg;}
function fastRenderBusy(){if(!fastFrameFence)return false;const gl=renderer.getContext();let success=false;try{if(gl.isContextLost?.()){fastFrameFence=null;if(run38?.cutPending==='gpu')clearTrackCut38('图形上下文暂时失效');if(run38?.guideHold?.phase==='gpu')failGuide44('实际关键画面图形上下文失效');return false;}const result=gl.clientWaitSync(fastFrameFence,0,0);if(result===gl.TIMEOUT_EXPIRED)return true;success=result===gl.ALREADY_SIGNALED||result===gl.CONDITION_SATISFIED;if(success)lastFastCompleted=performance.now();gl.deleteSync(fastFrameFence);}catch(_){}fastFrameFence=null;if(run38?.cutPending==='gpu')clearTrackCut38(success?null:'本次换面未确认GPU完成，可重试');if(run38?.guideHold?.phase==='gpu'){if(success)shownGuide44();else failGuide44('实际关键画面未确认GPU完成');}return false;}
function queueFastFence(){if(renderer.isSoftware38||quality!=='fast'||fastFrameFence)return;const gl=renderer.getContext();if(!gl.fenceSync||!gl.clientWaitSync)return;try{fastFrameFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();}catch(_) {fastFrameFence=null;}}
let slowSamples=0,fastSamples=0;let fps=0,frames=0,lastFPS=performance.now(),nextHUD=0,last=performance.now(),renderEvery=0,lastRender=performance.now();
window.ep07.framePacingState=()=>({quality,lastRenderAge:Math.max(0,performance.now()-lastRender),lastGpuCompletionAge:Math.max(0,performance.now()-lastFastCompleted),fastFencePending:!!fastFrameFence});
let adaptivePose=null,adaptiveMoving=false,adaptiveLastMotion=performance.now(),adaptiveWindowStart=adaptiveLastMotion,adaptiveWindowFrames=0,adaptiveMovingFPS=null,adaptiveRestoreCount=0,adaptiveQuality=quality;
function resetAdaptiveWindow(now){adaptiveWindowStart=now;adaptiveWindowFrames=0;slowSamples=fastSamples=0;adaptiveMovingFPS=null;}
function adaptiveMotion(now){
 const p=cam.position,q=cam.quaternion,a=adaptivePose;
 const changed=!a||(p.x-a[0])**2+(p.y-a[1])**2+(p.z-a[2])**2>1e-8||1-Math.abs(q.x*a[3]+q.y*a[4]+q.z*a[5]+q.w*a[6])>1e-8||Math.abs(cam.fov-a[7])>1e-4;
 if(changed){if(!a)adaptivePose=[p.x,p.y,p.z,q.x,q.y,q.z,q.w,cam.fov];else{a[0]=p.x;a[1]=p.y;a[2]=p.z;a[3]=q.x;a[4]=q.y;a[5]=q.z;a[6]=q.w;a[7]=cam.fov;}}
 // A stationary formal clock on a moored ship is not camera motion. The
 // existing rule step still runs independently above this render policy.
 // Actual sailing or director play, physical inspection motion and active
 // drag/pinch require the moving budget. A stationary walker is not moving.
 const moving=!!(changed||drag||pinchPrev||dive||run38?.playing||run38?.transition||openingGateMoving()||!!shuttlePreview||playing&&(sessionKind!=='formal'||!state?.docked)||equipmentRun&&!equipmentRun.paused||inspectionDirector?.active||paperDirector?.active&&!paperDirector.finished||stage5MemoryRun||cabinPhonePreview||stage3Preview&&stage3Preview.clock<4||window.ep07?.islandWalk?.pending);
 if(moving)adaptiveLastMotion=now;
 if(moving!==adaptiveMoving||quality!==adaptiveQuality){
  adaptiveMoving=moving;adaptiveQuality=quality;resetAdaptiveWindow(now);
  // This is an explicit idle cadence, never an inference from idle FPS.
  // Existing long-idle render skipping remains below.
  renderEvery=moving?16:50;
 }
 return moving;
}
function adaptiveCanResize(){return !!(quality==='auto'&&window.ep07?.ready&&bootStatus.phase==='interactive'&&!initialFrameWaiting&&!bootStatus.resizePending);}
function recoverStoppedResolution(now,moving){
 if(moving||adaptiveScale===1||now-adaptiveLastMotion<ADAPTIVE_SETTLE_MS||!adaptiveCanResize())return false;
 // resize() owns the real drawing buffer revision and paused-redraw path.
 // Do not start another revision while a resize presentation fence is pending.
 const oldRevision=viewportRevision;adaptiveScale=1;resetAdaptiveWindow(now);resize();
 if(viewportRevision===oldRevision)return false;
 adaptiveRestoreCount++;markBoot('adaptiveRestored');return true;
}
function sampleAdaptiveMovingFrame(now,moving){
 if(!moving)return;
 adaptiveWindowFrames++;const elapsed=now-adaptiveWindowStart;if(elapsed<=1500)return;
 const movingFPS=Math.round(adaptiveWindowFrames*1000/elapsed);adaptiveMovingFPS=movingFPS;
 renderEvery=movingFPS<12?78:movingFPS<22?40:16;
 if(quality==='auto'){
  slowSamples=movingFPS<16?slowSamples+1:0;fastSamples=movingFPS>24?fastSamples+1:0;
  let desired=adaptiveScale;if(slowSamples>=2)desired=.72;if(fastSamples>=4)desired=1;
  if(desired!==adaptiveScale&&adaptiveCanResize()){
   adaptiveScale=desired;resize();slowSamples=fastSamples=0;
   // Let the next clean moving window measure the changed real buffer,
   // rather than remaining trapped in the previous slow cadence.
   renderEvery=16;
  }
 }
 adaptiveWindowFrames=0;adaptiveWindowStart=now;
}
window.ep07.getAdaptiveResolutionState=()=>({quality,scale:adaptiveScale,moving:adaptiveMoving,quietMs:Math.max(0,performance.now()-adaptiveLastMotion),restoreCount:adaptiveRestoreCount,movingFPS:adaptiveMovingFPS,dpr:renderer.getPixelRatio(),resizePending:bootStatus.resizePending});
// The portal may keep a single stationary director scene for a short return.
// Pausing here freezes simulation before the regular frame code consumes dt.
{
 for(const name of ['input','change','click','keydown','wheel','pointerup']){
  document.addEventListener(name,()=>{if(renderer.isSoftware38&&!parked48)lastInput=performance.now()},{capture:true,passive:true});
 }
}
function routeStation48(id){
 const p=paths38[id];if(!p)return 0;
 return p.station||(p.shot==='dispatch'?4:EP07Game.stationAt(p.at).station);
}
window.ep07.studio48={
 stats:()=>({...stream48?.stats,loaded:st.filter(s=>s.loaded).map(s=>s.id),parked:parked48,camera:camKey,figures:showCast49,building:!!building48}),
 canResume(){return window.ep07.ready&&bootStatus.firstPresented&&!bootStatus.error&&!window.ep07.pauseRender&&
  (renderer.isSoftware38||!renderer.getContext().isContextLost())},
 sleep(){
  if(!this.canResume()||sessionKind!=='director'||playing||run38||building48||drag||pinchPrev||walker?.active||
  window.ep07.islandWalk?.active||window.ep07.islandWalk?.pending||dive||openingGateMoving()||shuttlePreview||
  stage5MemoryRun||stage5RealPalmRun||equipmentRun||whiteDirectorDeparture||whiteVisualMoving||
  captureBufferTemporary38||ctx.photoCaptureBusy||bootStatus.resizePending||photoFrameWaiting)return false;
  parked48=true;sound49?.park(true);stream48?.pause(true);return true;
 },
 wake(){
  if(!parked48||!this.canResume())return false;
  parked48=false;sound49?.park(false);stream48?.pause(false);last=lastInput=performance.now();lastRender=-Infinity;
  resize();refresh();return true;
 },
 prepare:prepare48,
 hint(value,route){
  if(parked48||document.hidden||building48||navigator.connection?.saveData||navigator.deviceMemory<=2)return;
  const id=route?routeStation48(value):value;
  if(st[id-1]&&!st[id-1].loaded)stream48?.warm(id);
 },
 prepareRoute:(id,keep)=>prepare48(routeStation48(id),keep)
};

function frame(now){requestAnimationFrame(frame);if(parked48||captureBufferTemporary38)return;// RAF timestamp may lag an input handler's performance.now(); use one monotonic wall-clock sample for both.
let clockNow=Math.max(last,performance.now()),rawDt=(clockNow-last)/1000,dt=Math.min(.25,rawDt);last=clockNow;
if(cabinPhonePreview||stage3Preview&&stage3Preview.clock<4)lastInput=now;updateEquipment(dt);stepInspection(dt);updatePaperDirector(dt);if(formalNativePreparation&&!formalNativePreparation.complete&&!formalNativePreparation.error)tickFormalNativePreparation(dt);if(window.ep07?.islandWalk?.active){playing=false;window.ep07.islandWalk.update(dt)}if(sessionKind==='formal'||sessionKind==='lab'&&walker?.isWhiteTerminal?.()){
 if(playing&&(sessionKind!=='formal'||formalPreflightCertified()&&walker?.formalRosterSnapshot?.()?.allSame)){try{
  formalStepping=true;
  const active=!!walker?.active;
  const mainDt=walker?.consumePreparation?.(rawDt)??rawDt;const result=EP07Game.stepFormalFrame(game,mainDt,{
   beforeTick:()=>{if(walker?.active)walker.physical?.update(0)},
   move:active?((h,next)=>{state=next;if(walker?.active&&(walker.isWhiteTerminal?.()?whiteBoarding?.connected===true:walker.isTerminal?.()?next.gateOpen:next.docked))walker.update(h)}):undefined
  });
  state=result.state;if(walker?.active)poses();
  if(walker?.active&&!state.docked&&!walker.isTerminal?.()&&sessionKind!=='formal'){walker.exit();playing=true;$('play').textContent='Ⅱ 暂停';toast('离泊后局部实走结束；未完成的操作不计分。')}
 }catch(e){console.error(e);playing=false}finally{formalStepping=false}
 state=readState();let cur=getStation(state);if(cur!==selected){selected=cur;loadStation(cur);setCamera('dock')}
 if(state.complete||state.failed){playing=false;$('play').textContent='▶ 推进时间'}
 }
}else{if(walker?.active){if(!state.docked&&!walker.isTerminal?.()){walker.exit();toast('离泊后局部实走结束；未完成的操作不计分。')}else{walker.update(dt);poses()}}if(playing){try{let step=dt*(walker?.active||sessionKind==='formal'&&state.docked||stage2Preview&&stage2Allowed()?1:Number($('speed').value));if(stage2Preview&&stage2Allowed())step=Math.min(step,Math.max(0,200.8-(state.elapsed??0)));if(pauseEnd61!==null&&sessionKind==='director')step=Math.min(step,Math.max(0,pauseEnd61-state.elapsed));
 game.advance(step);
 if(pauseEnd61!==null&&sessionKind==='director'&&game.currentState().elapsed>=pauseEnd61-.001){playing=false;pauseEnd61=null;$('play').textContent='▶ 剧情演示';}
 }catch(e){console.error(e);playing=false}state=readState();if(stage2Preview&&stage2Allowed()){stage2DirectorBeat(state);if((state.elapsed??0)>=200.8-.001){playing=false;$('play').textContent='▶ 剧情演示';}}let cur=getStation(state);if(cur!==selected&&camKey!=='dispatch'){selected=cur;loadStation(cur);setCamera('dock')}if(state.complete||state.failed){playing=false;$('play').textContent='▶ 剧情演示'} }}

const adaptiveNow=performance.now(),moving=adaptiveMotion(adaptiveNow),restoredResolution=recoverStoppedResolution(adaptiveNow,moving);
if(window.ep07.pauseRender){resetAdaptiveWindow(adaptiveNow);return;}if(fastRenderBusy())return;if(!restoredResolution&&!drag&&!pinchPrev&&run38?.guideHold?.phase==='shown'&&performance.now()<run38.guideHold.until)return;if(!restoredResolution&&now-lastRender<(quality==='fast'?Math.max(65,renderEvery):renderEvery))return;if(!playing&&!equipmentRun?.paused&&equipmentRun){lastInput=now;}if(!restoredResolution&&!playing&&!whiteVisualMoving&&!whiteDirectorDeparture&&!dive&&!run38?.playing&&!run38?.transition&&!openingGateMoving()&&!shuttlePreview&&!stage5MemoryRun&&!stage5RealPalmRun&&!drag&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active&&now-lastInput>(renderer.isSoftware38?180:1500)&&(renderer.isSoftware38?lastRender>=lastInput:now-Math.max(lastRender,quality==='fast'?lastFastCompleted:0)<1800))return;lastRender=now;if(run38){const n=performance.now(),step=Math.min(.12,Math.max(0,(n-run38.lastPresented)/1000));run38.lastPresented=n;tick38(step);}applyMirrorFrame(now);sky.position.copy(cam.position);syncWorld(state,run38?state.elapsed:now/1000);pose38();tickShuttleDirector(now/1000);if(walker?.active||walker?.hasWhiteRoster?.()){poses();if(walker.active&&(sessionKind==='formal'&&!state.docked&&!walker.isTerminal?.()||whiteVisualMoving&&walker.isWhiteTerminal?.()&&walker.actor?.frame==='white'))walker.followActorCamera?.();}try{if(playing&&now-lastInput>200&&Math.floor(now/500)!==Math.floor((now-dt*1000)/500))renderer.shadowMap.needsUpdate=true;draw38(cam);queueFastFence();submittedTrackCut38();submittedGuide44();markResizeFrame();markPhotoFrame();}catch(e){if(run38?.cutPending)clearTrackCut38(e.message||'换面渲染失败，可重试');if(run38?.guideHold)failGuide44(e.message||'关键画面渲染失败');if(bootStatus.resizePending)resizeFailure(viewportRevision,e);console.error(e);return}frames++;sampleAdaptiveMovingFrame(performance.now(),moving);if(now-lastFPS>1500){fps=Math.round(frames*1000/(now-lastFPS));frames=0;lastFPS=now;$('perf').textContent='当前 '+fps+' FPS（设备实测） · '+st.filter(v=>v.loaded).length+'/6 站 · '+ renderer.info.render.calls+' draws';}
if(now>nextHUD){refresh();nextHUD=now+250}}
if(stream48&&!(navigator.connection?.saveData||navigator.deviceMemory<=2)){
 const lookAhead=()=>{if(!parked48&&!document.hidden&&!building48&&!run38&&!playing&&selected===1)stream48.warm(2)};
 if(window.requestIdleCallback)requestIdleCallback(lookAhead,{timeout:2800});else setTimeout(lookAhead,1800);
}
try{if(window.ep07?.ready&&window.parent!==window)window.parent.OWStudio?.refresh?.();}catch(_){}
requestAnimationFrame(frame);
})().catch(e=>{console.error(e);if(window.EP07BootStatus){window.EP07BootStatus.error=e.message;window.EP07BootStatus.phase='error'}let el=document.getElementById('loading');if(el)el.textContent='场景启动失败：'+e.message});
