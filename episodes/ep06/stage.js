import {raster} from './raster.js';
import {speed} from './speed.js';
import * as T from 'three';
import {OrbitControls} from '../../assets/props/vendor/three-r170/controls/OrbitControls.js';
import {kit} from './kit.js';
import {market} from './market.js';
import {props} from './props.js';
import {fleet} from './fleet.js';
import {river} from './river.js';
import {lanterns} from './lanterns.js';
import {finish} from './finish.js';
import {shots,focus} from './shots.js';
import {company} from './company.js';
export function stage(canvas){
 const opts={antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true};
 let context=null;
 if(!new URLSearchParams(location.search).has('cpu')){
  try{context=canvas.getContext('webgl2',opts)}catch{}
 }
 const renderer=context?new T.WebGLRenderer({canvas,context,...opts}):raster(canvas);
 const cpu=!!renderer.cpu;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.026,290);
 const orbit=new OrbitControls(camera,canvas);orbit.maxDistance=61;orbit.minDistance=.18;orbit.maxPolarAngle=Math.PI*.599;
 const root=new T.Group();scene.add(root);
 const k=kit(root),builds=[market(k),props(k),fleet(k),company(k)];
 k.batch();scene.userData.lamps=k.lamps;
 const water=cpu?{update(){},reflect(){},dispose(){}}:river(scene,k,renderer),gray=new T.MeshStandardMaterial({color:0x939393,roughness:.89});
 const webgl=context,ext=context&&webgl.getExtension('WEBGL_debug_renderer_info');
 const software=cpu||ext&&/swiftshader|llvmpipe/i.test(webgl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
 let shot=shots[0],fast=(innerWidth<690||software||location.search.includes('fast'))&&!location.search.includes('full'),mono=false,mode='orbit',dirty=true,last=-50,reflection=true,t=0,prior='',staticLens;
 const bounce=cpu?null:lanterns(scene,k.lamps.filter(p=>!k.floatLights.includes(p)));
 const finishPass=cpu?null:finish(renderer,bounce);
 const choose=cpu?()=>{}:speed(scene,bounce),hidden=[];
 scene.traverse(o=>{if(o.isSprite||o.isPoints||o.material?.alphaTest>0||o.material?.transparent)hidden.push(o)});
 function layout(moving=false){
  const q=Math.min(devicePixelRatio,Math.sqrt((cpu?(fast?660000:1480000):fast?830000:2300000)/(innerWidth*innerHeight)))*(moving?(fast?(software?.51:.68):.85):1);
  if(renderer.getPixelRatio()!==q||canvas.width!==Math.floor(innerWidth*q)||canvas.height!==Math.floor(innerHeight*q)){
   renderer.setDrawingBufferSize(innerWidth,innerHeight,q);
   camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();dirty=reflection=true
  }
 }
 function aim(eye,at,fov){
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
  aim(shot.eye,target,shot.fov);orbit.target.fromArray(target);orbit.update();staticLens=true;return true
 }
 function resize(){layout();if(mode==='orbit'&&staticLens)show(shot.id)}
 window.addEventListener('resize',resize);orbit.addEventListener('change',()=>{staticLens=false;dirty=reflection=true});
 function render(s,time,force=false,moving=false){
  if(!force&&!dirty&&time-last<(moving?.025:cpu?(s.started?.3:1.2):software?1.1:fast?.19:.097))return;
  t=time;layout(moving&&!force);
  const flags=[s.hidePeople,s.figures,s.day,s.closed,s.chairs,s.pawn,s.redeemed,s.steam,s.index,s.watching,s.hoist,s.gate,mono,fast].join();
  if(flags!==prior){prior=flags;renderer.shadowMap.needsUpdate=true;reflection=true}
  bounce?.update(s);water.update(s,t,fast);for(let sync of builds)sync(s,t);water.illuminate?.(camera);
  choose(fast,s.day);let edited;
  if(mono){
   edited=hidden.filter(v=>v.visible);edited.forEach(v=>v.visible=false);
   scene.overrideMaterial=gray
  }
  renderer.shadowMap.needsUpdate ||= moving&&!fast;
  camera.updateMatrixWorld();
  if(!mono&&(force||reflection||time-last>.45)){water.reflect(camera,fast);reflection=false}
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
  if(cpu)renderer.render(scene,camera,s,time,moving&&!force,lens);
  else if(mono)renderer.render(scene,camera);
  else finishPass.render(scene,camera,s,lens,moving&&!force);
  if(mono){scene.overrideMaterial=null;edited.forEach(v=>v.visible=true)}
  last=time;dirty=false
 }
 function dispose(){
  window.removeEventListener('resize',resize);orbit.dispose();bounce?.dispose();water.dispose();finishPass?.dispose();
  const freed=new Set();
  function drop(o){if(o&&!freed.has(o)){freed.add(o);o.dispose?.()}}
  scene.traverse(o=>{drop(o.geometry);for(let m of [].concat(o.material||[])){Object.values(m).filter(v=>v?.isTexture).forEach(drop);drop(m)}if(o.isInstancedMesh)drop(o)});
  renderer.dispose();renderer.forceContextLoss()
 }
 layout();show(shot.id);
 return {show,render,dispose,aim,orbit,camera,renderer,scene,get shot(){return shot},get fast(){return fast},get mono(){return mono},
 toggleFast(){fast=!fast;dirty=true},gray(){mono=!mono;dirty=true},
 drive(m){orbit.enabled=m==='orbit';mode=m;dirty=reflection=true},dirty(){dirty=reflection=true}};
}
