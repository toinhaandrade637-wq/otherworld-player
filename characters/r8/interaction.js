import * as T from './three.js'
import {tissue} from './tissue.js'
// Elastic grab is entirely local to the actor's head, with a camera-space
// plane at the initial hit. The root transform and skin UVs never move.
export function interaction(stage,scene,key,redraw,software=false){
 const v=(...p)=>new T.Vector3(...p),cam=new T.PerspectiveCamera(),ray=new T.Raycaster()
 const strip=document.createElement('div')
 strip.id='react'
 strip.innerHTML='<button id="follow" aria-pressed="true">目光跟随</button><button id="mood">神态 · 自然</button><button id="illum">柔光</button>'
 stage.after(strip)
 const $=id=>document.getElementById(id)
 const clamp=T.MathUtils.clamp
 const lamps=scene.children.filter(o=>o.isDirectionalLight||o.isHemisphereLight)
 const presets=[
  ['柔光',0xfff5ec,[-3.24,3.95,3.85],[.913,1.71,.359,1.91]],
  ['斜阳',0xffd3a4,[4.1,3.2,1.7],[.78,2.17,.27,1.95]],
  ['冷光',0xc2deff,[-3.5,2.8,2.7],[.92,1.83,.4,2.22]]
 ]
 let response,actor,active=false,follow=true,held=null,released=null,aim,flash=0,flashEnd=0,goal=0,mood=0,light=0,last=0
 let blood=0,smile=0,frown=0,squeeze=0
 let filtered=null,lastPose=null
 const ease=x=>{const t=clamp(x,0,1);return t*t*(3-2*t)}
 let sx=0,sy=0,selected,move=0,open=false,scaled=1
 function reset(){
  held=released=null
  response?.update()
  blood=smile=frown=squeeze=0
  filtered=lastPose=null
  move=flash=flashEnd=goal=sx=sy=0
  aim={x:0,y:0,weight:0,blink:0}
  if(actor)actor.head.userData.eyeAim=aim
  redraw()
 }
 function setLight(index){
  light=index
  const [text,c,p,l]=presets[light]
  $('illum').textContent=text;key.color.set(c);key.position.set(...p)
  lamps.forEach((o,i)=>o.intensity=l[i])
  redraw()
 }
 $('illum').onclick=()=>setLight((light+1)%presets.length)
 $('mood').onclick=()=>{
  mood=(mood+1)%3
  $('mood').textContent='神态 · '+['自然','浅笑','凝神'][mood]
  redraw()
 }
 $('follow').onclick=()=>{follow=!follow;$('follow').setAttribute('aria-pressed',String(follow));reset()}
 function bind(a){
  actor=a;response=tissue(actor.head,actor.c.id)
  reset()
 }
 function capture(r,source){
  cam.copy(source)
  const eyes=response.skull.localToWorld(v(0,0,76))
  scaled=2*Math.tan(cam.fov*Math.PI/360)*source.position.distanceTo(eyes)*1000/r.height
 }
 function track(e){
  if(!active||!follow||held||e.buttons)return
  const rect=stage.getBoundingClientRect()
  if(!rect.width||!rect.height)return
  // Project the pointer onto a virtual screen in front of the camera.
  // Resolve that point in the current head basis, then limit ocular travel.
  const mx=clamp((e.clientX-rect.left)/rect.width*2-1,-1,1)
  const my=clamp(1-(e.clientY-rect.top)/rect.height*2,-1,1)
  const distance=cam.position.distanceTo(response.skull.localToWorld(v(0,0,76)))
  const target=v(mx*clamp(cam.aspect,.95,1.35)*.44,my*.32,.06)
   .multiplyScalar(distance).applyQuaternion(cam.quaternion).add(cam.position)
  response.skull.worldToLocal(target).sub(v(0,0,76)).normalize()
  goal=ease((target.z-.1)/.55)
  sx=clamp(target.x*2.25,-1,1)
  sy=clamp(target.y*3.3,-1,1)
  redraw()
 }
 stage.addEventListener('pointerleave',()=>{goal=0;redraw()})
 stage.addEventListener('pointermove',track)
 function press(e){
  if(held)return true
  if(!active||!open||e.button!==0)return false
  const rect=stage.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},cam)
  const o=response.skull,hit=ray.intersectObject(o,false)[0]
  if(!hit)return false
  const local=o.worldToLocal(hit.point.clone())
  if(local.z<26||local.y>45)return false
  const bx=v(1,0,0).applyQuaternion(cam.quaternion),by=v(0,1,0).applyQuaternion(cam.quaternion)
  const inv=o.getWorldQuaternion(new T.Quaternion()).invert()
  bx.applyQuaternion(inv);by.applyQuaternion(inv)
  const now=performance.now()
  flash=now;flashEnd=now+284
  squeeze=local.y> -16?1:.78
  if(follow){goal=1;sx=clamp(local.x/65,-.68,.68);sy=clamp(local.y/75,-.68,.32)}
  if(local.y< -10&&Math.abs(local.x)>12&&local.y> -82){
   held={x:local.x,y:local.y,dx:0,dy:0,depth:2.9,begin:now,ex:e.clientX,ey:e.clientY,bx,by,pid:e.pointerId}
   filtered={...held,depth:0}
   released=null
   stage.setPointerCapture(e.pointerId)
  }
  redraw()
  return !!held
 }
 function drag(e){
  if(!held||held.pid!==e.pointerId)return
  const d=held.bx.clone().multiplyScalar((e.clientX-held.ex)*scaled).addScaledVector(held.by,(held.ey-e.clientY)*scaled)
  const scale=8.75/Math.sqrt(d.lengthSq()+120)
  held.dx=d.x*scale;held.dy=d.y*scale
  // Tangential pull relaxes the initial compression. Oblique camera
  // movement can also pull the surface slightly outward.
  held.depth=clamp(2.9-.9*ease(d.length()/14)-.6*d.z*scale,-1.5,3.5)
  redraw()
 }
 function release(e){
  if(!held||e&&held.pid!==e.pointerId)return
  released={...filtered,start:performance.now(),blood}
  if(e?.pointerType==='touch'||!e)goal=0
  filtered=null
  held=null;redraw()
 }
 function tick(enabled,view){
  if(enabled!==active||selected!==view){selected=view;active=enabled;reset()}
  strip.hidden=!enabled;open=enabled&&view===2
  const now=performance.now(),dt=clamp((now-last)*.001,.001,.1)
  last=now
  if(!actor||!response||!enabled)return
  let more=false
  // Settle exactly; the paused turntable goes back to sleeping after each
  // interaction. Slow software previews use a single, deterministic step.
  function approach(a,b,speed){
   if(software)return b
   const rem=(a-b)*Math.exp(-dt*speed)
   if(Math.abs(rem)<.002)return b
   more=true
   return b+rem
  }
  const delta=Math.hypot(aim.x-sx,aim.y-sy)
  const speed=delta>.25?31:20
  aim.x=approach(aim.x,sx,speed);aim.y=approach(aim.y,sy,speed)
  aim.weight=approach(aim.weight,goal,goal>aim.weight?28:10)
  const elapsed=(now-flash)*.001
  const blink=now<flashEnd?ease(elapsed/.077)*ease((.284-elapsed)/.197)*squeeze:0
  smile=approach(smile,mood===1?.96:0,11)
  frown=approach(frown,mood===2?.94:0,14)
  let touch=null
  if(held){
   for(const k of ['dx','dy','depth'])filtered[k]=approach(filtered[k],held[k],39)
   touch=filtered
   blood=approach(blood,clamp(.69+filtered.depth*.095,.38,1),13)
  }else if(released){
   const s=(now-released.start)*.001
   if(!software&&s<.51){
    // Damped release, matched to zero starting velocity. Pressure and
    // colour recover at different rates from the same material point.
    const f=Math.exp(-s*15)*(Math.cos(16*s)+.9375*Math.sin(16*s))
    touch={...released,dx:released.dx*f,dy:released.dy*f,depth:released.depth*f}
   }
   if(!software&&s<.94){
    const hold=ease((released.start-released.begin)/.6)
    blood=released.blood*(Math.exp(-s*8.5)-hold*.34*ease(s/.24)*ease((.94-s)/.61))
   }else{
    released=null;blood=0
   }
  }
  const force=touch?Math.min(.29,Math.hypot(touch.dx,touch.dy,touch.depth)*.034):0
  aim.blink=Math.max(blink,.108*smile+.145*frown+.31*force+.092*Math.max(0,-aim.y)*aim.weight)
  const pose=[smile,frown,blood,touch?.x,touch?.y,touch?.dx,touch?.dy,touch?.depth]
  if(!lastPose||pose.some((v,i)=>v!==lastPose[i])){
   move=response.update({touch,blood,smile,press:frown+force})||0
   lastPose=pose
  }
  if(more||now<flashEnd||released)redraw()
 }
 return {bind,reset,release,drag,press,tick,capture,held:()=>!!held,
  report:()=>({actor:actor.c.id,active,follow,light,mood,hit:!!held,release:!!released,mm:Math.max(move,0),blood,smile,frown,...aim})}
}
