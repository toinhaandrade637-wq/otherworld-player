// The fitting room takes a read-only snapshot of the forest. The environment
// clock runs independently of the two fixed points on the dramatic clock.
import * as T from './three.js'
import {performer} from './ensemble.js'
import {looks} from './design.js'
import {grove} from './grove.js'
import {valley} from './valley.js'
import {structures} from './structures.js'
import {atmosphere} from './atmosphere.js'
import {makeRiverMirror} from './mirror.js'
import {makeLens} from './lens.js'
import {forestSound} from './forestSound.js'
import {state,footing} from './score.js'
import {clear,height,wet} from './layout.js'
import {safeCamera,eyeHeight} from './collision.js'
import {walkFloor,walkSlide} from './walk.js'
import {raster} from './raster.js'

const $=id=>document.getElementById(id),v=(...p)=>new T.Vector3(...p)
const sites=[[-88.55,101.64],[-54.4,-29.8]]
const reflectionTier={performance:0,quality:1,native:2,'4k':3}
const keys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
const {sin,cos,min,max,hypot}=Math
// Explicit 4K mode fills a UHD rectangle in the screen's orientation.
// Native uses the physical device ratio. Only the other modes cap cost.
export function fittingSize(w,h,dpr,quality,slow){
 const [long,short]=quality==='4k'?[3840,2160]:quality==='performance'?[960,540]:slow?[1280,720]:[1920,1080]
 const fit=min(long/max(w,h),short/min(w,h))
 const ratio=quality==='native'?dpr:quality==='4k'?fit:min(dpr,fit)
 return [max(1,Math.round(w*ratio)),max(1,Math.round(h*ratio))]
}
export function fitting(renderer,onLeave,change,look){
 const stage=$('field'),cam=new T.PerspectiveCamera(17,1,.042,140),sound=forestSound()
 const gl=renderer.getContext?.(),ex=gl?.getExtension('WEBGL_debug_renderer_info')
 const slow=!ex||/SwiftShader|llvmpipe|software/i.test(gl.getParameter(ex.UNMASKED_RENDERER_WEBGL))
 let lens=null,mirror=null,postTier='',cpu=null,skyReturn=null
 let focus=0,focusPick=null,focusLock=null,focusProbe=null,post=false,reflecting=false,resolution=''
 const oldShadow=renderer.shadowMap?.enabled
 const screen=$('fieldPixels')
 function clearPost(){
  mirror?.dispose();lens?.dispose()
  mirror=lens=null;postTier='';post=reflecting=false
 }
 function configure(w,h){
  const large=w*h>2304000
  const tier=look.quality==='performance'?'fast':large?'large':'standard'
  if(tier===postTier)return
  clearPost();postTier=tier
  if(!gl)return
  // Avoid a multisampled half-float framebuffer at full 4K.
  if(tier!=='fast')lens=makeLens(renderer,cam,slow||large)
  if(lens)mirror=makeRiverMirror(renderer,cam,slow)
 }
 function syncLighting(){
  $('fieldGI').setAttribute('aria-pressed',String(look.gi))
  $('fieldGI').textContent='反弹光　'+(look.gi?'开':'关')
  $('qualityField').value=look.quality
  if(env)env.userData.gi=look.gi
  if(skyReturn)skyReturn.intensity=look.gi?(season?1.45:1.18):0
  refresh()
 }
 const optics=renderer.toneMapping,scale=renderer.toneMappingExposure
 const center=v(),held=new Set(),pointers=new Map()
 let env,actor,air,river,riverSample,props,season=-1,requested=0,subject=0,site=0,tight=true,running=false
 let dirty=true,yaw=.28,pitch=.015,down,frameId=0,stamp=0,ambient=false
 let costume=0,accessory=false,original=-1
 let pure=false,foot=null,heading=0,tilt=0,previous=null,lastMove=0,hud=true,source='trial',gaps=[]
 const snapshot=()=>state(requested?480:62)
 function leaveSet(){
  mirror?.dispose();reflecting=false
  focusProbe=focusPick=focusLock=null;focus=0
  const seen=new Set()
  const free=o=>{if(o&&!seen.has(o)){seen.add(o);o.dispose?.()}}
  actor?.dispose();actor=null
  env?.traverse(o=>{
   if(o.isInstancedMesh||o.isLight)free(o)
   free(o.geometry)
   for(const m of [o.material].flat())if(m&&!seen.has(m)){
    Object.values(m).filter(t=>t?.isTexture).forEach(free);free(m)
   }
  })
  env=air=river=props=skyReturn=null;season=-1
 }
 function dress(st){
  actor?.dispose()
  actor=performer(subject,costume)
  if(costume===1&&[0,3].includes(subject)){
   const prop=actor.root.getObjectByName(subject===0?'银边眼镜':'住宅耳机')
   if(prop)prop.visible=original===subject&&accessory
  }
  const touched=new Set()
  actor.head.traverse(o=>{
   for(const m of [o.material].flat())if(m?.isMeshBasicMaterial&&!touched.has(m)){
    if(m.name.startsWith('眼表'))m.color.multiplyScalar(season?.29:.61)
    if(m.name.startsWith('角膜'))m.color.multiplyScalar(season?.47:.84)
    touched.add(m)
   }
  })
  actor.setCharges(st.skills[subject])
  env.add(actor.root)
  $('fieldName').textContent=actor.c.name+' · '+looks[costume][0]
 }
 function build(s){
  leaveSet()
  env=new T.Scene();season=s
  env.userData.gi=look.gi
  // Include the entire route to F04 and all reachable west-bank lanes.
  // Geometry is selected by position, never by camera or cast visibility.
  const nearSet=(x,z)=>sites.some(([a,b])=>hypot(x-a,z-b)<(slow?40:65))||
   (x<(slow?35:58)&&z> -52&&z<91&&clear(x,z)<(slow?24:39))
  const ctx={height,clear,wet,season:s,fitting:true,nearSet}
  river=valley(env,s)
  riverSample=env.getObjectByName('Upstream → falls → floodplain')?.userData.riverSample
  grove(env,ctx);props=structures(env,ctx);air=atmosphere(env,s)
  env.traverse(o=>{if(o.isDirectionalLight)o.shadow.mapSize.set(slow?1024:2048,slow?1024:2048)})
  skyReturn=new T.DirectionalLight(s?0xc5e4fe:0xfff2e1)
  skyReturn.position.set(-3,3,4);env.add(skyReturn)
  syncLighting()
 }
 function refresh(){dirty=true}
 function stop(){held.clear();pointers.clear();down=null;lastMove=0}
 function base(){
  const [x,z]=sites[site]
  return {x,z,y:footing(x,z,requested,false,false)}
 }
 // Detach at a reachable point along the orbit radius. Don't snap to the
 // far side of a column or a flooded lane when releasing the look-at target.
 function release(keep=false){
  const st=snapshot(),p=base()
  foot=p;stop();focusProbe=focusLock=focusPick=null
  const live=keep&&previous
  const dest=live?previous:site?v(-54.96,0,-26.38):v(-88.35,0,108.48)
  const n=Math.ceil(hypot(dest.x-p.x,dest.z-p.z)/.07)
  for(let k=1;k<=n;k++){
   const x=p.x+(dest.x-p.x)*k/n,z=p.z+(dest.z-p.z)*k/n
   const y=walkFloor(x,z,foot.y,st)
   if(!Number.isFinite(y)||Math.abs(y-foot.y)>.35)break
   foot={x,y,z}
  }
  if(live){
   const d=cam.getWorldDirection(v())
   heading=Math.atan2(-d.x,-d.z);tilt=Math.asin(T.MathUtils.clamp(d.y,-1,1))
  }else{
   heading=site?-.67:0;tilt=site?.13:.035
  }
  previous=null
 }
 function control(code,pressed){
  if(!running||!pure||!keys.includes(code))return false
  if(pressed)held.add(code);else held.delete(code)
  refresh();return true
 }
 function travel(ts,st){
  const has=k=>Number(held.has('Key'+k[0])||held.has('Arrow'+k.slice(1)))
  const x=has('DRight')-has('ALeft'),z=has('WUp')-has('SDown')
  let d=min(.34,lastMove?(ts-lastMove)*.001:.035)*1.75/max(1,hypot(x,z))
  lastMove=held.size?ts:0
  if(!x&&!z)return
  while(d>0){
   const step=min(d,.052)
   const p=walkSlide(foot.x,foot.z,foot.y,(cos(heading)*x-sin(heading)*z)*step,(-sin(heading)*x-cos(heading)*z)*step,st)
   if(!p||!Number.isFinite(p.y))break
   foot=p;d-=step
  }
 }
 function freeView(ts,st){
  if(!foot)release()
  travel(ts,st)
  cam.position.set(foot.x,foot.y+eyeHeight,foot.z)
  center.set(-sin(heading)*cos(tilt),sin(tilt),-cos(heading)*cos(tilt)).multiplyScalar(5).add(cam.position)
  cam.fov=cam.aspect<.86?76:57
 }
 // Focus the free lens on a collision surface under the centre ray, or
 // tap to hold an explicit point. Never reuse the hidden performer's eye.
 function landscapeFocus(st){
  if(focusLock){
   const depth=-focusLock.clone().applyMatrix4(cam.matrixWorldInverse).z
   if(depth>.4)return depth
   focusLock=null
  }
  if(!focusPick&&focusProbe?.equals(cam.matrixWorld))return focus
  const axis=cam.getWorldDirection(v())
  const d=focusPick?v(focusPick.x,focusPick.y,.5).unproject(cam).sub(cam.position).normalize():axis
  const hit=safeCamera(cam.position.clone().addScaledVector(d,24),cam.position,st)
  if(focusPick)focusLock=hit.clone()
  focusPick=null;focusProbe=cam.matrixWorld.clone()
  return max(.42,hit.sub(cam.position).dot(axis))
 }
 function portrait(t,st){
  if(actor?.c.id!==subject)dress(st)
  const {x,y,z}=base()
  actor.root.position.set(x,y,z);actor.root.rotation.y=site?-.65:-.16
  actor.pose(t,'idle')
  // Measure real soles (not ankle origins). Both marks are on level pads.
  const bounds=actor.legs.map(({foot})=>new T.Box3().setFromObject(foot,true))
  const delta=y-min(...bounds.map(box=>box.min.y))
  actor.root.position.y+=delta
  actor.root.updateMatrixWorld(true)
  gaps=bounds.map(b=>b.min.y+delta-y)
  const eye=actor.head.localToWorld(v(0,0,.077))
  const size=(tight?.59:2.24)*max(1,(tight?.99:.64)/cam.aspect)
  const distance=size/(2*Math.tan((tight?15:26)*Math.PI/360))
  const a=yaw+(site?-.47:0)
  center.copy(eye);center.y=tight?eye.y-.089:y+actor.c.height*.494
  if(tight)center.addScaledVector(v(cos(a),0,-sin(a)),-min(.184,.082*cam.aspect))
  const wish=v(sin(a)*cos(pitch),sin(pitch)+(tight?0:.115),cos(a)*cos(pitch)).multiplyScalar(distance).add(center)
  cam.position.copy(safeCamera(wish,center,st,previous))
  // If the boom retracts near a prop, widen the lens to preserve framing.
  const range=max(.26,cam.position.distanceTo(center))
  cam.fov=min(96,360/Math.PI*Math.atan(size/(2*range)))
  return eye
 }
 function slide(ts){
  if(!running)return
  if(!document.hidden&&(dirty||held.size||!slow&&ts-stamp>39)){
   try{if(draw(ts)===false){frameId=requestAnimationFrame(slide);return}}
   catch(err){console.error(err);close('无法启动林中试光，已回到原视图。');return}
   dirty=false;stamp=ts;stage.dataset.frame=String(1+Number(stage.dataset.frame||0))
   $('fieldLoad').hidden=true
  }
  frameId=requestAnimationFrame(slide)
 }
 function draw(ts){
  if(season>=0&&season!==requested){
   leaveSet();renderer.renderLists?.dispose();gl?.flush()
   return false
  }
  if(season!==requested)build(requested)
  const W=max(1,innerWidth),H=max(1,innerHeight)
  const [width,height]=fittingSize(W,H,devicePixelRatio,look.quality,slow)
  configure(width,height)
  if(cpu){
   cpu.setSize(width,height)
   cpu.shadowMap.enabled=look.quality!=='performance'
  }else{
   if(renderer.getPixelRatio()!==1)renderer.setPixelRatio(1)
   if(renderer.domElement.width!==width||renderer.domElement.height!==height)renderer.setSize(width,height,false)
   renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);renderer.autoClear=true
   renderer.shadowMap.enabled=look.quality!=='performance'
   renderer.toneMapping=T.ACESFilmicToneMapping
   renderer.toneMappingExposure=season?1.18:1.012
  }
  const pixels=cpu?cpu.domElement:gl
  const text=(cpu?pixels.width:gl.drawingBufferWidth)+' × '+(cpu?pixels.height:gl.drawingBufferHeight)
  if(text!==resolution){resolution=text;screen.textContent=text}
  const t=ts*.001,st=snapshot()
  cam.aspect=W/H
  const eye=pure?freeView(ts,st):portrait(t,st)
  cam.updateProjectionMatrix();cam.lookAt(center);cam.updateMatrixWorld()
  previous=cam.position.clone()
  env.userData.sunDirty=true
  env.userData.contacts=pure?[]:actor.legs.map(({foot})=>foot.localToWorld(v(0,-.088,.041)).applyMatrix4(cam.matrixWorldInverse))
  air(t,cam,st);river(t,st,cam,center);props(t,st)
  sound.tick(cam,season,st,t,!pure,[],pure,false,false,riverSample)
  focus=pure?landscapeFocus(st):-eye.clone().applyMatrix4(cam.matrixWorldInverse).z
  if(cpu){cpu.info.reset();cpu.shadowMap.needsUpdate=true;cpu.render(env,cam,season,t);return}
  renderer.shadowMap.needsUpdate=true
  post=!!lens
  if(mirror){
   const phase=Math.floor(t*(slow?4:12))
   mirror.draw(env,reflectionTier[look.quality],[season,site,st.lift,st.drop,look.gi,look.quality,pure?'empty':subject,phase].join(),st)
   reflecting=mirror.stats.active
  }
  if(lens)lens.draw(env,season,focus,pure?(focusLock?2.8:5.6):tight?3.62:4.5)
  else renderer.render(env,cam)
 }
 function toggleHud(){
  hud=!hud;stage.classList.toggle('immersive',!hud);$('fieldLight').open=false
  $('fieldQuiet').textContent=hud?'清屏':'显示界面'
 }
 function close(message){
  if(!running)return
  running=false;cancelAnimationFrame(frameId);stop()
  stage.hidden=true;document.body.classList.remove('testing');$('fieldLight').open=false
  if(gl){
   renderer.setRenderTarget(null);renderer.autoClear=false;renderer.shadowMap.enabled=oldShadow
   renderer.toneMapping=optics;renderer.toneMappingExposure=scale
  }else{cpu?.dispose();cpu=null}
  if(ambient){ambient=sound.toggle();$('atmo').setAttribute('aria-pressed',String(ambient))}
  if(!hud)toggleHud()
  leaveSet();clearPost();renderer.renderLists?.dispose()
  sound.setActive(false);previous=null;foot=null;pure=false
  onLeave(source,message)
 }
 function setPureScene(value){
  if(!running)return false
  if(!value&&source!=='trial'){close();return false}
  if(pure===value)return pure
  pure=value;sound.setPure(pure);focusLock=focusPick=focusProbe=null
  if(pure){
   release(true)
   actor?.dispose();actor=null;gaps=[]
   if(env)env.userData.contacts=[]
  }else{previous=null;foot=null;stop()}
  change();refresh()
  return pure
 }
 function diagnostics(){
  const active=!!actor?.root.parent&&actor.root.visible
  const mirrorStats=mirror?.stats||{active:false,width:0,height:0,plane:null,bytes:0}
  const width=cpu?.domElement.width??gl?.drawingBufferWidth??0,height=cpu?.domElement.height??gl?.drawingBufferHeight??0
  const shadow=env?.children.find(o=>o.isDirectionalLight)?.shadow.map
  const targetBytes=mirrorStats.bytes+(lens?.bytes||0)+(shadow?shadow.width*shadow.height*8:0)+width*height*8
  return {pureScene:pure,mode:'field',source,season:requested,site:site?'F05':'F02',time:snapshot().time,
   cast:active,following:!pure,walking:pure,eye:previous?.toArray()??null,aim:previous?center.toArray():null,
   cameraMode:pure?'free':'follow',camera:previous?.toArray()??null,eyeHeight:pure?eyeHeight:null,
   groundY:pure?foot?.y:base().y,actorVisible:active,visibleActors:active?1:0,actor:active?subject:null,ep:active?costume:null,
   tier:look.quality,quality:look.quality!=='performance',gi:look.gi,post,reflecting,mirror:{...mirrorStats},
   focus,focusDepth:focus,focusMode:pure?(focusLock?'point':'landscape'):'eye',
   width,height,memory:{targetBytes,...renderer.info?.memory},frames:Number(stage.dataset.frame||0),
   audio:sound.diagnostics(),footGaps:gaps,contacts:env?.userData.contacts?.length??0,ambient,renderer:gl?'webgl':'cpu',ready:!!previous&&!dirty}
 }
 $('fieldGI').onclick=()=>window.__WORLD__.setGI(!look.gi)
 $('qualityField').onchange=e=>window.__WORLD__.setQuality(e.target.value)
 $('leave').onclick=()=>close()
 $('fieldQuiet').onclick=toggleHud
 $('season').onclick=()=>{
  requested^=1;$('season').textContent=requested?'夏雨':'春光';$('fieldLoad').hidden=false
  if(pure){
   const py=walkFloor(foot.x,foot.z,foot.y,snapshot())
   if(!Number.isFinite(py))release()
   else foot.y=py
  }
  previous=null;refresh()
 }
 $('site').onclick=()=>{
  site^=1;$('site').textContent=site?'古水闸':'巨树营地'
  if(pure)release()
  previous=null;refresh()
 }
 $('distance').onclick=()=>{tight=!tight;previous=null;$('distance').textContent=tight?'看全身':'看眼神';refresh()}
 $('atmo').onclick=()=>{ambient=sound.toggle();$('atmo').setAttribute('aria-pressed',String(ambient));refresh()}
 $('bare').onclick=()=>setPureScene(!pure)
 $('nextModel').onclick=()=>{if(!pure){subject=(subject+1)%6;previous=null;refresh()}}
 stage.onpointerdown=e=>{
  if(e.target!==stage||down)return
  if($('fieldLight').open){$('fieldLight').open=false;return}
  down=[e.clientX,e.clientY,pure?heading:yaw,pure?tilt:pitch,e.pointerId]
  stage.setPointerCapture(e.pointerId)
 }
 stage.onpointermove=e=>{
  if(!down||e.pointerId!==down[4])return
  const a=down[2]+(down[0]-e.clientX)*.006,b=down[3]+(e.clientY-down[1])*.003
  if(pure){heading=a;tilt=T.MathUtils.clamp(b,-1.32,1.32);focusLock=null}
  else{yaw=a;pitch=T.MathUtils.clamp(b,-.165,.4)}
  refresh()
 }
 stage.onpointerup=e=>{
  if(down?.[4]!==e.pointerId)return
  if(pure&&lens&&hypot(e.clientX-down[0],e.clientY-down[1])<5){
   focusLock=null;focusPick={x:e.clientX*2/innerWidth-1,y:1-e.clientY*2/innerHeight};refresh()
  }
  down=null
 }
 stage.onpointercancel=stage.onlostpointercapture=e=>{if(down?.[4]===e.pointerId)down=null}
 for(const b of $('fieldMove').children){
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.key);control(b.dataset.key,true)}
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
   if(!pointers.has(e.pointerId))return
   pointers.delete(e.pointerId);control(b.dataset.key,false)
  }
 }
 addEventListener('blur',stop);addEventListener('resize',refresh)
 document.addEventListener('visibilitychange',stop)
 addEventListener('pagehide',e=>{if(!e.persisted){stop();sound.dispose();clearPost();cpu?.dispose()}})
 return {open(id,origin,lookId=0,hasProp=false){
  costume=lookId;accessory=hasProp;original=id
  if(!gl)cpu=raster($('fieldRaster'))
  syncLighting()
  source=origin;subject=id;running=true;pure=source!=='trial';sound.setPure(pure);sound.setActive(true);dirty=true;yaw=.28;pitch=.015;gaps=[]
  previous=null
  if(pure)release()
  stage.hidden=false;document.body.classList.add('testing')
  $('fieldRaster').hidden=!cpu
  $('leave').textContent=source==='folio'?'‹　返回画册':'‹　返回造型室'
  $('fieldLoad').hidden=false
  stage.focus({preventScroll:true})
  change()
  frameId=requestAnimationFrame(slide)
 },close,control,toggleHud,setPureScene,diagnostics,syncLighting,get pureScene(){return pure},get hud(){return hud}}
}
