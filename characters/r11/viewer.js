import * as T from '../r8/three.js'
import {createCharacter} from '../actors.js'
import {stage} from './studio.js'
import {createDiffusion} from './diffusion.js'
export function createViewer($,status){
 const holder=$('stage'),scene=new T.Scene(),cam=new T.PerspectiveCamera(18,1,.025,65)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 const studio=stage(scene,renderer),diffusion=createDiffusion(renderer)
 const target=new T.Vector3(),head=new T.Vector3(),seek=$('seek'),duration=Number(seek.max)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 holder.replaceChildren(renderer.domElement)
 const gray=new T.MeshStandardMaterial({color:0xb9b7af,side:T.DoubleSide,roughness:.78})
 const wire=new T.MeshBasicMaterial({color:0x333332,wireframe:true,side:T.DoubleSide})
 let actor,time=0,yaw=0,pitch=0,zoom=1,view=0,action='idle',spinning=false,play=false,token=0,last=0,frame=0,pure=false
 let person=0,bearing=0
 let gaze=false,fadeEnd=0,shot=null,travel=null
 const hiddenMeshes=[]
 function restoreHead(){
  for(const mesh of hiddenMeshes)mesh.visible=true
  hiddenMeshes.length=0
 }
 function surface(){
  restoreHead()
  const mode=$('surface').selectedIndex
  scene.overrideMaterial=[null,gray,wire,gray][mode]
  if(mode===3&&actor){
   // This mask is local to the preview. exportActor builds its own clean take.
   const keep=new Set(['Face_'+actor.id,'Globe','Lid margin','Cilia'])
   actor.head.getObjectByName('Cranium').traverse(mesh=>{
    if(!mesh.isMesh||!mesh.visible||keep.has(mesh.name))return
    hiddenMeshes.push(mesh);mesh.visible=false
   })
  }
 }
 function clock(seconds){
  seek.value=seconds.toFixed(2)
  $('elapsed').value=seconds.toFixed(2)+' s'
 }
 function pose(azimuth=yaw,elevation=pitch){
  if(!actor)return
  const angle=Math.atan2(Math.sin(azimuth),Math.cos(azimuth))
  const strength=gaze?.35*(1-T.MathUtils.smoothstep(Math.abs(angle),1.1,1.5)):0
  actor.pose(time,action,{gaze:angle*strength,tilt:-elevation*strength})
 }
 function size(){
  const w=holder.clientWidth,h=holder.clientHeight
  if(!w||!h)return
  const q=+$('quality').value
  const scale=[Math.min(1,900/Math.max(w,h)),Math.min(1.65,Math.max(1,devicePixelRatio)),devicePixelRatio,Math.min((w>=h?3840:2160)/w,(w>=h?2160:3840)/h)][q]
  if(renderer.getPixelRatio()!==scale)renderer.setPixelRatio(scale)
  if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h||
     renderer.domElement.width!==Math.floor(w*scale)||renderer.domElement.height!==Math.floor(h*scale))
   renderer.setSize(w,h)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  const {width,height}=renderer.domElement
  $('dimensions').textContent=width+' × '+height
  paint()
 }
 // Metres in the shared bind frame. Separate the crop from the cast member's
 // height so the second subject's shoes and eyes land on the same guide lines.
 function framing(scale){
  actor.head.getWorldPosition(head).divideScalar(scale)
  let h=Math.max(1.946,.82/cam.aspect),x=0,y=.883,z=0
  if(view===1){
   // Preserve crown clearance on portrait screens. When width is limited
   // keep the waist visible, allowing the outer elbows to leave the frame.
   h=T.MathUtils.clamp(.552/cam.aspect,.962,1.13)
   x=head.x*.45;y=1.866-h*.5;z=head.z*.65
  }else if(view===2){
   h=Math.max(.35,.286/cam.aspect)
   x=head.x;y=head.y+.02;z=head.z+.007
  }
  return {h:h*zoom,x,y,z}
 }
 function paint(){
  if(!actor)return
  const s=actor.height/1.76
  let az=yaw,el=pitch,t=1
  if(travel){
   const {from,start}=travel
   t=T.MathUtils.smoothstep(performance.now()-start,0,360)
   // Take the shorter arc around the model, even after a full turn.
   const delta=yaw-from.yaw
   az=from.yaw+t*Math.atan2(Math.sin(delta),Math.cos(delta))
   el=T.MathUtils.lerp(from.pitch,pitch,t)
   if(t>=1)travel=null
  }
  if(gaze)pose(az,el)
  shot=framing(s);shot.yaw=az;shot.pitch=el
  // Interpolate distance and subject together so a push to the face
  // never zooms through the torso.
  if(travel)for(const k of ['x','y','z','h'])shot[k]=T.MathUtils.lerp(travel.from[k],shot[k],t)
  const d=s*shot.h/2/Math.tan(cam.fov*Math.PI/360)
  target.set(shot.x,shot.y,shot.z).multiplyScalar(s)
  cam.position.set(d*Math.sin(az)*Math.cos(el),d*Math.sin(el),d*Math.cos(az)*Math.cos(el)).add(target)
  cam.lookAt(target)
  studio.target(actor,shot.h<.8&&shot.y>1.5,+$('light').value)
  if((shot.h<1.22||view===2)&&!scene.overrideMaterial)diffusion.render(scene,cam)
  else renderer.render(scene,cam)
 }
 function tick(now){
  frame=0
  if(!actor||document.hidden||pure||!(play||spinning||travel))return
  const delta=Math.min(.12,(now-(last||now))*.001);last=now
  if(spinning)yaw+=delta*.34
  if(play){time+=delta;clock(time%duration);if(!gaze)pose()}
  paint();schedule()
 }
 function schedule(){if(!frame&&actor&&(play||spinning||travel)&&!pure&&!document.hidden)frame=requestAnimationFrame(tick)}
 function buttons(){
  $('play').textContent=play?'暂停':'播放'
  $('spin').setAttribute('aria-pressed',String(spinning))
  $('gaze').setAttribute('aria-pressed',String(gaze))
  for(const [i,b] of [...$('cameras').children].entries())b.setAttribute('aria-pressed',String(i<3?i===view:i===bearing+3))
  schedule()
 }
 function stop(){
  ++token;cancelAnimationFrame(frame);frame=0
  travel=shot=null;touches.clear()
  restoreHead()
  actor?.dispose();actor=null;last=0
 }
 // Framing and azimuth are independent. Orbit around the cranium for
 // close-ups so the nape stays on-screen when switching from a profile.
 const facing=[1,1,2,1,2,1,2,1]
 function publish(){
  const index=bearing===3?4:bearing?3:view
  holder.dispatchEvent(new CustomEvent('framingchange',{detail:{index,view,bearing}}))
 }
 function preset(index,startYaw=0,crop=0,axis){
  if(!Number.isInteger(index)||index<0||index>4)throw RangeError('未知景别')
  view=index<3?index:crop;zoom=1;pitch=0;spinning=false
  bearing=axis??(index===3?facing[person]:index===4?3:0)
  yaw=(bearing?[0,90,-90,180][bearing]:Number.isFinite(startYaw)?startYaw:0)*Math.PI/180
  publish()
 }
 function selectFrame(index){
  travel=shot&&!reduced.matches&&!pure?{from:shot,start:performance.now()}:null
  if(index<3){view=index;zoom=1;spinning=false;publish()}
  else preset(view,0,view,index-3)
  buttons()
  if(!travel)paint()
 }
 async function load(id,hidden,startYaw=0,index,crop,axis){
  stop()
  const stamp=token
  pure=hidden;person=id
  time=0;action='idle';play=spinning=false
  $('action').value=action
  const watch=$('action').querySelector('[value="watch"]')
  watch.hidden=watch.disabled=id!==7
  if(index!==undefined||stamp===1)preset(index??0,startYaw,crop,axis)
  else publish()
  const a=createCharacter({id,pureScene:pure})
  try{await a.ready}catch(e){a.dispose();throw e}
  if(token!==stamp){a.dispose();return}
  actor=a;scene.add(actor.root);actor.setPureScene(pure)
  // The selected actor always enters in their own standing pose.
  fadeEnd=0;clock(time%duration)
  surface();if(!gaze)pose()
  buttons();size()
 }
 function setPure(value){pure=!!value;actor?.setPureScene(pure);paint();last=0;schedule()}
 new ResizeObserver(size).observe(holder)
 document.addEventListener('visibilitychange',()=>{last=0;schedule()})
 for(const [i,b] of [...$('cameras').children].entries())b.onclick=()=>selectFrame(i)
 $('play').onclick=()=>{play=!play;last=0;buttons()}
 $('spin').onclick=()=>{spinning=!spinning;last=0;buttons()}
 $('gaze').onclick=()=>{gaze=!gaze;if(!gaze)pose();buttons();paint()}
 // Keep the global cast-selection shortcuts off the native range control.
 seek.onkeydown=e=>{if(e.key.startsWith('Arrow'))e.stopPropagation()}
 seek.oninput=()=>{
  play=false;last=0
  // Rewinding clears a pending crossfade even if the new sample is later.
  if(actor&&time<fadeEnd)actor.pose(-.001,action)
  fadeEnd=0;time=Number(seek.value);clock(time)
  if(!gaze)pose()
  buttons();paint()
 }
 $('light').onchange=paint;$('quality').onchange=size
 $('action').onchange=()=>{
  action=$('action').value;actor?.crossfade(action,.24);fadeEnd=time+.24;play=true;last=0;buttons()
 }
 $('surface').onchange=()=>{
  surface()
  if($('surface').selectedIndex===3){
   travel=null;view=2;zoom=1;publish();buttons()
  }
  paint()
 }
 $('save').onclick=async()=>{
  if(!actor)return
  const a=actor,act='all',t=0
  $('save').disabled=true;status('正在打包模型和五段动作…')
  try{
   const {exportActor}=await import('./export.js')
   const data=await exportActor(a,act,t)
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}))
   link.download=a.c.name+'_'+act+'_R16.glb';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   status()
  }catch(e){console.error(e);status('模型导出失败',3500)}
  finally{$('save').disabled=false}
 }
 const touches=new Map(),dist=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 function magnify(r){zoom=T.MathUtils.clamp(zoom*r,.47,2.1);paint()}
 holder.onpointerdown=e=>{
  if(e.button!==0||touches.size>=2)return
  touches.set(e.pointerId,e);holder.setPointerCapture(e.pointerId)
  spinning=false;buttons()
 }
 holder.onpointerup=holder.onpointercancel=holder.onlostpointercapture=e=>touches.delete(e.pointerId)
 holder.onpointermove=e=>{
  const p=touches.get(e.pointerId);if(!p)return
  if(touches.size===2){
   const before=dist();touches.set(e.pointerId,e)
   const after=dist()
   if(Math.min(before,after)>6)magnify(before/after)
   return
  }
  const rate=Math.PI/T.MathUtils.clamp(holder.clientWidth*.81,255,485)
  yaw-=(e.clientX-p.clientX)*rate
  pitch=T.MathUtils.clamp(pitch+(e.clientY-p.clientY)*rate*.48,-.32,1.15)
  touches.set(e.pointerId,e);paint()
 }
 holder.addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!e.shiftKey&&!e.metaKey)return
  e.preventDefault()
  const dy=(e.deltaY||e.deltaX)*(e.deltaMode===1?16:e.deltaMode===2?holder.clientHeight:1)
  magnify(Math.exp(dy*(e.ctrlKey?.008:.001)))
 },{passive:false})
 holder.ondblclick=()=>selectFrame(3+bearing)
 holder.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   e.preventDefault();e.stopPropagation()
   yaw+=e.key==='ArrowRight'?.16:-.16;paint()
  }else if(e.key==='Home'){e.preventDefault();selectFrame(3+bearing)}
 }
 return {load,setPure,stop,frame:selectFrame,side:()=>selectFrame(3+facing[person]),get view(){return view},get actor(){return actor}}
}
