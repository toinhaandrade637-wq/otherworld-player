import {clearance} from './clearance.js';
import {raster} from './raster.js';
import {speed} from './speed.js';
import * as T from 'three';
import {OrbitControls} from '../../assets/props/vendor/three-r170/controls/OrbitControls.js';
import {weather,litter} from './weather.js';
import {kit,prepareSurfaces} from './kit.js';
import {market} from './market.js';
import {props} from './props.js';
import {fleet} from './fleet.js';
import {river} from './river.js';
import {lanterns} from './lanterns.js';
import {finish} from './finish.js';
import {shots,focus} from './shots.js';
import {company} from './company.js';
export async function stage(canvas){
 // Give input and paint a turn between actual construction phases. No
 // simulated progress counter and no second copy of the town in memory.
 const loading=document.querySelector('#loading span'),boot=[],t0=performance.now();
 async function phase(label){
  boot.push([label,Math.round(performance.now()-t0)]);
  if(loading)loading.textContent=label;
  await new Promise(done=>setTimeout(done,18))
 }
 await phase('准备画布与镜头');
 const opts={antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true};
 let context=null;
 if(document.documentElement.dataset.compat!=='true'&&!new URLSearchParams(location.search).has('cpu')){
  try{context=canvas.getContext('webgl2',opts)}catch{}
 }
 const renderer=context?new T.WebGLRenderer({canvas,context,...opts}):raster(canvas);
 const cpu=!!renderer.cpu;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.026,290);
 const orbit=new OrbitControls(camera,canvas);orbit.maxDistance=61;orbit.minDistance=.18;orbit.maxPolarAngle=Math.PI*.599;
 const root=new T.Group();scene.add(root);
 await phase('准备木纹、石材和铜锈');
 const planes=await prepareSurfaces((n,total)=>{
  if(loading)loading.textContent='准备木纹、石材和铜锈　'+n+' / '+total
 });
 const k=kit(root,planes),builds=[];
 await phase('搭建水门、灯市与两岸街巷');
 builds.push(market(k));
 await phase('安放票簿、梦罐与铜秤');
 builds.push(props(k));
 await phase('铺设双舟、栈桥与三道闸门');
 builds.push(fleet(k));
 await phase('校准人物站位与手部动作');
 builds.push(company(k));
 await phase('检查通道与相机净空');
 k.batch();const scatter=litter(k);root.updateMatrixWorld(true);const sweep=clearance(k);scene.userData.lamps=k.lamps;
 await phase('准备河面与檐下光影');
 const water=cpu?{update(){},reflect(){},dispose(){}}:river(scene,k,renderer),gray=new T.MeshStandardMaterial({color:0x939393,roughness:.89});
 const webgl=context,ext=context&&webgl.getExtension('WEBGL_debug_renderer_info');
 const software=cpu||ext&&/swiftshader|llvmpipe/i.test(webgl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
 let shot=shots[0],fast=(innerWidth<690||software||location.search.includes('fast'))&&!location.search.includes('full'),mono=false,mode='orbit',dirty=true,last=-50,reflection=true,t=0,prior='',staticLens;
 const ageing=cpu?null:weather(root,k);
 const bounce=cpu?null:lanterns(scene,k.lamps.filter(p=>!k.floatLights.includes(p)));
 const finishPass=cpu?null:finish(renderer,bounce);
 const choose=cpu?()=>{}:speed(scene,bounce),hidden=[];
 scene.traverse(o=>{if(o.isSprite||o.isPoints||o.material?.alphaTest>0||o.material?.transparent)hidden.push(o)});
 const search=new URLSearchParams(location.search);
 const profiles=['fast','quality','native','4k'];
 let quality=profiles.includes(search.get('quality'))?search.get('quality'):fast?'fast':'quality';
 fast=quality==='fast';
 let gi=!cpu&&search.get('gi')!=='0',stats={},renders=0,metres=0;
 if(!cpu)renderer.info.autoReset=false;
 const lensProbe=new T.Vector3();
 // Geometry CPU-side byte lengths and decoded, uncompressed texture payloads.
 // Drivers own the allocation, padding, compression and private render targets.
 // Do not report this lower-level accounting as a VRAM measurement.
 const store=new Set(),texels=new Set();
 let bufferBytes=0,textureBytes=0;
 function track(a){
  const buf=a?.array?.buffer;
  if(buf&&!store.has(buf)){store.add(buf);bufferBytes+=buf.byteLength}
 }
 function account(value){
  if(!value?.isTexture||texels.has(value.source))return;
  const img=value.image;if(!img?.width)return;
  texels.add(value.source);
  const bytes=img.data?.byteLength||4*img.width*img.height;
  textureBytes+=Math.ceil(bytes*(value.generateMipmaps?4/3:1))
 }
 root.traverse(o=>{
  if(!o.geometry)return;
  for(const a of Object.values(o.geometry.attributes))track(a);
  track(o.geometry.index);track(o.instanceMatrix);track(o.instanceColor);
  for(const m of [].concat(o.material||[]))Object.values(m).forEach(account)
 });
 if(bounce)Object.values(bounce.uniforms).forEach(u=>account(u.value));
 // Measured time between real scene submissions. Exclude captures,
 // hidden tabs and quality transitions. This is not a GPU completion query.
 const intervals=[];
 let lastSubmit=null,displayStamp='';
 function recordSubmission(force){
  const signature=[quality,mode,canvas.width,canvas.height,mono].join('/');
  if(signature!==displayStamp){
   intervals.length=0;lastSubmit=null;displayStamp=signature
  }
  if(force){lastSubmit=null;return}
  const now=performance.now();
  if(lastSubmit!==null&&now>lastSubmit){
   intervals.push(now-lastSubmit);if(intervals.length>90)intervals.shift()
  }
  lastSubmit=now
 }
 function cadence(){
  if(intervals.length<3)return null;
  const sorted=intervals.slice().sort((a,b)=>a-b);
  return {samples:sorted.length,fps:1000*sorted.length/sorted.reduce((a,b)=>a+b,0),p95:sorted[Math.ceil(.95*sorted.length)-1]}
 }
 const resetClock=()=>{intervals.length=0;lastSubmit=null};
 document.addEventListener('visibilitychange',resetClock);
 function debug(){return {...stats,submissions:cadence(),boot:boot.slice(),quality,gi,width:canvas.width,height:canvas.height,cpu,software:!!software,
  hdr:!!finishPass?.hdr,renderer:cpu?'CPU raster':ext?webgl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL2',
  frames:renders,bufferBytes,textureBytes,stops,free:mode==='play'&&empty,manual,
  figural:castRoots.filter(o=>o.userData.figural&&o.visible&&o.parent.visible).length,actors:k.eyes.filter(v=>v.who.visible).length,focus:metres}}
 let initialSize=true;
 function layout(){
  // Profiles are invariant while the camera moves. Only the explicitly
  // labelled performance profile trades pixels for fill rate.
  const q=quality==='native'?devicePixelRatio:quality==='4k'?3840/Math.max(innerHeight,innerWidth):
   fast?Math.min(1,Math.sqrt(830000/(innerWidth*innerHeight))):1;
  const w=Math.max(1,Math.round(innerWidth*q)),h=Math.max(1,Math.round(innerHeight*q));
  if(initialSize||canvas.width!==w||canvas.height!==h){
   initialSize=false;
   renderer.setDrawingBufferSize(w,h,1);
   camera.aspect=w/h;camera.updateProjectionMatrix();dirty=reflection=true
  }
 }
 function setQuality(v){
  if(!profiles.includes(v))throw new RangeError('画质档位不存在');
  quality=v;fast=v==='fast';dirty=reflection=true;layout();return quality
 }
 function setGI(on){
  gi=!cpu&&!!on;dirty=reflection=true;return gi
 }
 const castRoots=k.eyes.map(e=>e.who);
 root.traverse(o=>{if(o.userData.figural)castRoots.push(o)});
 const safeEye=new T.Vector3(),look=new T.Vector3();
 let empty=false,manual=false,director=null,cut=false,stops=0,arm=null;
 function pure(v){
  empty=v;dirty=reflection=true;
  if(v)for(const actor of castRoots)actor.visible=false;renderer.shadowMap.needsUpdate=true;
  orbit.enabled=mode==='orbit'||mode==='play'&&v;
  if(mode!=='play')return;
  if(!v&&manual&&director){manual=false;aim(...director)}
  if(v){camera.getWorldDirection(look);orbit.target.copy(camera.position).addScaledVector(look,2.4)}
 }
 function follow(eye,at,fov,rig='street'){
  const reach=sweep.camera(at,eye,.10,true);
  if(reach<1)eye=eye.map((v,j)=>at[j]+(v-at[j])*Math.max(0,reach-.015));
  if(arm?.rig===rig)eye=sweep.slide(arm.eye,eye,.10,true);
  aim(eye,at,fov);arm={eye,rig}
 }
 function aim(eye,at,fov){
  arm=null;
  if(mode==='play'){
   director=[eye,at,fov];
   if(empty&&manual)return;
   orbit.target.fromArray(at)
  }
  safeEye.fromArray(eye);
  camera.position.fromArray(eye);camera.lookAt(...at);
  camera.fov=Math.max(fov,Math.min(82,2*180/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*1.21/camera.aspect)));
  camera.updateProjectionMatrix();dirty=reflection=true
 }
 function show(id){
  shot=shots.find(v=>v.id===id)||shots[0];mode='orbit';orbit.enabled=true;
  // A portrait crop needs a new optical axis or the subject can fall
  // outside the frame altogether. Keep the camera on the same physical mark.
  const centre={scale:[21,1.417,-4.704],dream:[14,1.267,-4.892],table:[7,1.206,-4.878]}[shot.id];
  const crop=centre?1-T.MathUtils.smoothstep(camera.aspect,.72,1.91):0;
  const target=crop?shot.aim.map((v,i)=>T.MathUtils.lerp(v,centre[i],crop)):shot.aim;
  aim(shot.eye,target,shot.fov);orbit.target.fromArray(target);cut=true;orbit.update();cut=false;safeEye.copy(camera.position);staticLens=true;return true
 }
 function resize(){layout();if(mode==='orbit'&&staticLens)show(shot.id)}
 window.addEventListener('resize',resize);
 orbit.addEventListener('start',()=>{if(mode==='play'&&empty)manual=true});
 orbit.addEventListener('change',()=>{
  if(!cut){
   const from=safeEye.toArray(),to=camera.position.toArray(),end=sweep.slide(from,to);
   if(end.some((v,i)=>Math.abs(v-to[i])>1e-6)){
    stops++;orbit.target.add(look.fromArray(end).sub(camera.position));camera.position.fromArray(end);
    camera.updateMatrixWorld()
   }
   safeEye.copy(camera.position)
  }
  staticLens=false;dirty=reflection=true
 });
 function updateWorld(s,t){
  for(const sync of builds)sync(s,t);
  if(s.hidePeople)for(const actor of castRoots)actor.visible=false;
  root.updateMatrixWorld(true)
 }
 function render(s,time,force=false,moving=false){
  if(!force&&!dirty&&time-last<(cpu?(s.started?.30:1.2):software&&!moving?.16:.015))return;
  if(!cpu){renderer.info.reset();bounce.uniforms.giEnabled.value=gi?1:0}
  t=time;layout();
  const flags=[s.hidePeople,s.figures,s.day,s.closed,s.chairs,s.pawn,s.redeemed,s.steam,s.index,s.watching,s.hoist,s.gate,mono,fast].join();
  if(flags!==prior){prior=flags;renderer.shadowMap.needsUpdate=true;reflection=true}
  ageing?.(s.tide);scatter(camera);bounce?.update(s);water.update(s,t,fast,quality);updateWorld(s,t);water.illuminate?.(camera);
  choose(fast,s.day);let edited;
  if(mono){
   edited=hidden.filter(v=>v.visible);edited.forEach(v=>v.visible=false);
   scene.overrideMaterial=gray
  }
  // The sun's orthographic volume belongs to the world. Translating the
  // eye in an empty static street does not move a single shadow caster.
  renderer.shadowMap.needsUpdate ||= !fast&&(s.figures||s.started||s.gate>0&&s.gate<3);
  camera.updateMatrixWorld();
  if(!mono&&(force||reflection||!fast||time-last>.09)){water.reflect(camera,fast);reflection=false}
  let lens=!mono&&mode==='orbit'&&staticLens?focus[shot.id]:null;
  // Biased to the actor nearest the centre. Offscreen eyes must not pull
  // focus away from close inserts of the torn slip, coin slots or timer.
  if(s.figures&&!s.hidePeople&&!mono&&(!moving||force)&&
    (mode==='play'&&(s.hand||s.touch||s.greeting!=null||s.watching&&!s.inspectTimer||s.action==='steam')||
     mode==='orbit'&&(!staticLens||['shore','roster','pawn','dream','table','scale'].includes(shot.id)))){
   let best=.72;
   const v=new T.Vector3();
   for(const {who,eyes} of k.eyes){
    if(!who.visible)continue;
    eyes.getWorldPosition(v);v.applyMatrix4(camera.matrixWorldInverse);const d=-v.z;
    if(d<.36||d>9)continue;
    v.applyMatrix4(camera.projectionMatrix);
    const score=Math.hypot(v.x,v.y-.16)+.025*d;
    if(score<best){best=score;lens=[d,s.hand?1.8:2.62]}
   }
  }
  if(!mono&&mode==='play'&&!moving&&s.moving===-1){
   if(s.inspectTimer||s.watchShot==='timer')lens=focus.timeglass;
   if(s.action==='redeem'&&!s.closed&&s.moving===-1&&s.pose===5)lens=[.95,2.27];
   if(s.hand&&s.touch)lens=[1.255,1.86]
  }
  if(!mono&&!lens&&!fast&&(!s.figures||mode==='walk'||manual)){
   // A small focusing spot follows the first physical surface along the
   // optical axis. This does not read back any private or previous frame.
   camera.getWorldDirection(lensProbe).multiplyScalar(17).add(camera.position);
   let d=17*sweep.camera(camera.position,lensProbe,.009);
   lens=[Math.max(.32,d),d<2?1.23:.56]
  }
  metres=lens?.[0]||0;
  if(cpu)renderer.render(scene,camera,s,time,moving&&!force,lens);
  else if(mono)renderer.render(scene,camera);
  else finishPass.render(scene,camera,s,lens,moving&&!force,fast);
  if(mono){scene.overrideMaterial=null;edited.forEach(v=>v.visible=true)}
  const info=renderer.info.render;
  stats={calls:info.calls,triangles:info.triangles,textures:renderer.info.memory?.textures,
   geometries:renderer.info.memory?.geometries,reflections:water.passes||0};
  if(!renders)boot.push(['首帧已提交',Math.round(performance.now()-t0)]);
  recordSubmission(force);renders++;last=time;dirty=false;
  canvas.dispatchEvent(new Event('ep06:stats'))
 }
 function dispose(){
  document.removeEventListener('visibilitychange',resetClock);window.removeEventListener('resize',resize);orbit.dispose();bounce?.dispose();water.dispose();finishPass?.dispose();
  const freed=new Set();
  function drop(o){if(o&&!freed.has(o)){freed.add(o);o.dispose?.()}}
  scene.traverse(o=>{drop(o.geometry);for(let m of [].concat(o.material||[])){Object.values(m).filter(v=>v?.isTexture).forEach(drop);drop(m)}if(o.isInstancedMesh)drop(o)});
  renderer.dispose();renderer.forceContextLoss()
 }
 layout();show(shot.id);
 await phase(cpu?'绘制首帧 · 兼容模式':'编译光影与反射 · '+(software?'软件 WebGL，耗时较长':'WebGL 2'));
 return {show,render,updateWorld,dispose,aim,pure,follow,sweep,debug,setQuality,setGI,get gi(){return gi},get quality(){return quality},orbit,camera,renderer,scene,get shot(){return shot},get fast(){return fast},get mono(){return mono},
 toggleFast(){setQuality(fast?'quality':'fast')},gray(){mono=!mono;dirty=true},
 drive(m){manual=false;arm=director=null;orbit.enabled=m==='orbit';mode=m;dirty=reflection=true},dirty(){dirty=reflection=true}};
}
