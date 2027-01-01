import * as T from '../r8/three.js'
import {createCharacter} from '../actors.js'
import {stage} from './studio.js'
export function createViewer($,status){
 const holder=$('stage'),scene=new T.Scene(),cam=new T.PerspectiveCamera(18,1,.025,65)
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 const studio=stage(scene,renderer)
 holder.replaceChildren(renderer.domElement)
 const gray=new T.MeshStandardMaterial({color:0xb9b7af,side:T.DoubleSide,roughness:.78})
 const wire=new T.MeshBasicMaterial({color:0x333332,wireframe:true,side:T.DoubleSide})
 let actor,time=0,yaw=0,pitch=0,zoom=1,view=0,action='idle',spinning=false,play=false,token=0,last=0,frame=0,pure=false
 function size(){
  const w=holder.clientWidth,h=holder.clientHeight
  if(!w||!h)return
  const q=+$('quality').value
  const scale=[Math.min(1,900/Math.max(w,h)),Math.min(1.65,Math.max(1,devicePixelRatio)),devicePixelRatio,Math.min((w>=h?3840:2160)/w,(w>=h?2160:3840)/h)][q]
  renderer.setPixelRatio(scale);renderer.setSize(w,h)
  cam.aspect=w/h;cam.updateProjectionMatrix()
  const {width,height}=renderer.domElement
  $('dimensions').textContent='R11  ·  日常审看   '+width+' × '+height
  paint()
 }
 function paint(){
  if(!actor)return
  const s=actor.height/1.76
  const wide=view===1?.88:view===2?.25:.84
  const h=Math.max([2.025,.97,.39,2.025,2.025][view],wide/cam.aspect)
  const d=s*h/2/Math.tan(cam.fov*Math.PI/360)*zoom
  const y=[.901,1.336,1.606,.901,.901][view]*s,z=(view===2?.023:0)*s
  cam.position.set(d*Math.sin(yaw)*Math.cos(pitch),y+d*Math.sin(pitch),z+d*Math.cos(yaw)*Math.cos(pitch))
  cam.lookAt(0,y,z)
  studio.target(actor,view===2,+$('light').value)
  renderer.render(scene,cam)
 }
 function tick(now){
  frame=0
  if(!actor||document.hidden||pure||!(play||spinning))return
  const delta=Math.min(.12,(now-(last||now))*.001);last=now
  if(spinning)yaw+=delta*.34
  if(play){time+=delta;actor.pose(time,action)}
  paint();schedule()
 }
 function schedule(){if(!frame&&actor&&(play||spinning)&&!pure&&!document.hidden)frame=requestAnimationFrame(tick)}
 function buttons(){
  $('play').textContent=play?'暂停':'播放'
  $('spin').setAttribute('aria-pressed',String(spinning))
  for(const [i,b] of [...$('cameras').children].entries())b.setAttribute('aria-pressed',String(i===view))
  schedule()
 }
 function stop(){
  ++token;cancelAnimationFrame(frame);frame=0
  actor?.dispose();actor=null;last=0
 }
 async function load(id,hidden,startYaw=0){
  stop()
  const stamp=token
  pure=hidden
  const a=createCharacter({id,pureScene:pure})
  try{await a.ready}catch(e){a.dispose();throw e}
  if(token!==stamp){a.dispose();return}
  actor=a;scene.add(actor.root)
  time=0;actor.pose(time,action)
  zoom=1;pitch=0;yaw=Number.isFinite(startYaw)&&startYaw?startYaw*Math.PI/180:view===3?Math.PI*.5:view===4?Math.PI:0
  buttons();size()
 }
 function setPure(value){pure=!!value;actor?.setPureScene(pure);paint();last=0;schedule()}
 new ResizeObserver(size).observe(holder)
 document.addEventListener('visibilitychange',()=>{last=0;schedule()})
 for(const [i,b] of [...$('cameras').children].entries())b.onclick=()=>{
  view=i;zoom=1;pitch=0;yaw=i===3?Math.PI*.5:i===4?Math.PI:0
  spinning=false;buttons();paint()
 }
 $('play').onclick=()=>{play=!play;last=0;buttons()}
 $('spin').onclick=()=>{spinning=!spinning;last=0;buttons()}
 $('light').onchange=paint;$('quality').onchange=size
 $('action').onchange=()=>{
  action=$('action').value;actor?.crossfade(action);play=true;last=0;buttons()
 }
 $('surface').onchange=()=>{scene.overrideMaterial=[null,gray,wire][$('surface').selectedIndex];paint()}
 $('save').onclick=async()=>{
  if(!actor)return
  const a=actor,act='all',t=0
  $('save').disabled=true;status('正在打包模型和五段动作…')
  try{
   const {exportActor}=await import('./export.js')
   const data=await exportActor(a,act,t)
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}))
   link.download=a.c.name+'_'+act+'_R11.glb';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   status()
  }catch(e){console.error(e);status('模型导出失败',3500)}
  finally{$('save').disabled=false}
 }
 const touches=new Map(),dist=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 function magnify(r){zoom=T.MathUtils.clamp(zoom*r,.47,2.1);paint()}
 holder.onpointerdown=e=>{touches.set(e.pointerId,e);holder.setPointerCapture(e.pointerId);spinning=false;buttons()}
 holder.onlostpointercapture=e=>touches.delete(e.pointerId)
 holder.onpointermove=e=>{
  const p=touches.get(e.pointerId);if(!p)return
  if(touches.size===2){const d=dist();touches.set(e.pointerId,e);magnify(d/Math.max(1,dist()));return}
  yaw-=(e.clientX-p.clientX)*.009;pitch=T.MathUtils.clamp(pitch+(e.clientY-p.clientY)*.006,-.32,1.15)
  touches.set(e.pointerId,e);paint()
 }
 holder.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(e.deltaY*.001))},{passive:false})
 holder.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){yaw+=e.key==='ArrowRight'?.16:-.16;paint()}}
 return {load,setPure,stop,get actor(){return actor}}
}
