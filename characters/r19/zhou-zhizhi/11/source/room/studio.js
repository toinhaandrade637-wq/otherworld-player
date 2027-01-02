import {photoRoom} from './photos.js?v=19.4.r7'
import {expressionRig} from './expression.js?v=19.4.r7'
// 人间乐园 · 周之之 R19. Use a still from the same camera until the first GPU frame.
const $ = id => document.getElementById(id)
const query = new URLSearchParams(location.search)
const modelViews = {full:'全身',half:'半身',face:'面部',eyes:'眼部特写',three:'三视图'}
const photos = {face:'面部',half:'半身',full:'全身',side:'侧向',back:'背面'}
const angles = {front:'正面',oblique:'斜面',side:'左侧',reverse:'右侧',back:'背面'}
const yaw = {front:0,oblique:-.64,side:-1.53,reverse:1.57,back:3.03}
const zoom = {full:.218,half:.366,face:1.152,eyes:2.15}
const sets = {model:modelViews,photo:photos}
const valid = (values,key,otherwise) => Object.hasOwn(values,key) ? key : otherwise
const clampView = (values,key) => valid(values,key,Object.keys(values)[0])
// Keep the original links to R19 lenses. Enter the room on the portrait.
const initial=query.get('mode')||'3d'
let mode=initial==='photo'||(!initial&&!query.has('view')&&!query.has('angle'))?'photo':'model'
let view=valid(sets[mode],query.get('view'),initial==='photo'?'face':'half')
let tab=['full','half','three'].includes(view)&&mode==='model'?'body':'face'
let world=['1','2'].includes(query.get('ep'))?Number(query.get('ep')):0
let rig=null,following=true,soft=false,cheek=0,axis=.5,inspect=false
const editor=photoRoom({changeView,chooseLook,focusDetail})

let angle = query.get('angle') || 'front'
let empty = /^[2-7]$/.test(query.get('cast')||''), clean = !empty && query.get('pureScene')==='1'
let gpu = null, host = null, loading = false, tried = false, blinking = false
let timer, observer, currentShot=0, painted={scale:1,x:0,y:0}
// In a tall phone viewport the R19.4 turnbacks span about .545 of
// the half-length plate height. Fit both cuffs with a little clearance.
// Anchor the open bottom of the plate so a cut trouser leg never floats.
let fittedScale=1, fittedY=0
function followCrop(){
 if(!gpu||!host)return
 const ratio=fittedScale/painted.scale
 const x=(axis-.5+panX-painted.x*ratio)*frame.clientWidth
 const y=(fittedY-painted.y*ratio)*frame.clientHeight
 // Avoid introducing side seams. Use an interim transform only while
 // the previous frame covers this viewport. The GPU resolves all details.
 host.style.transform=ratio>1&&Math.abs(x)<=frame.clientWidth*(ratio-1)/2&&Math.abs(y)<=frame.clientHeight*(ratio-1)/2
   ? 'translate('+x+'px,'+y+'px) scale('+ratio+')':''
}
const plate=$('plate'), frame=$('frame'), triptych=$('triptych')
const press = (b,yes) => b.setAttribute('aria-pressed',String(yes))
function group(parent,entries,key,selected,click){
 const el=$(parent)
 const signature=Object.keys(entries).join(',')
 if(el.dataset.entries!==signature){
  el.dataset.entries=signature
  el.replaceChildren(...Object.entries(entries).map(([value,label])=>{
   const b=document.createElement('button')
   b.dataset[key]=value
   b.textContent=label
   b.onclick=()=>click(value)
   return b
  }))
 }
 for(const b of el.children)press(b,b.dataset[key]===selected)
}
function changeMode(next){
 if(mode===next&&!empty)return
 mode=next
 view=valid(sets[mode],view,'face')
 tab=view==='face'?'face':'body'
 angle='front'
 render()
}
function changeView(next){
 if(view==='eyes'||next==='eyes'||view==='three')angle='front'
 if(mode==='model')tab=['face','eyes'].includes(next)?'face':'body'
 view=next
 render()
}
function chooseLook(ep,lens){
 world=ep
 changeView(lens)
}
function focusDetail({x,y}){
 const zoomIn=()=>{
  if(mode!=='photo'||view!=='full')return
  const ratio=plate.naturalWidth/plate.naturalHeight
  mag=3.4
  panX=(.5-x)*mag*ratio*frame.clientHeight/frame.clientWidth
  panY=(.5-y)*mag
  positionImage()
 }
 endPure(true)
 plate.decode().then(zoomIn).catch(()=>{})
}
for(const b of $('species').children)b.onclick=()=>{
 tab=b.dataset.tab
 $('controls').scrollTop=0
 if(tab==='looks')mode='photo'
 view=tab==='face'?'face':'full'
 angle='front'
 render()
}

function changeAngle(next){angle=next;render(true)}
function choices(){
 if(mode!=='model'||view==='three')return {}
 return view==='eyes'?{front:'正面',oblique:'斜面'}:angles
}
function photoView(){
 if(mode==='photo')return view
 if(angle==='back')return 'back'
 if(['side','reverse'].includes(angle))return 'side'
 return ['face','eyes'].includes(view)?'face':'full'
}
// Match the fixed lenses with one uniform scale per reference.
// Use the full photograph for the half-length lens so the waistband and
// arms remain in view. The face and eye crops have a shared pupil datum.
// [height in stage units, top in stage units, horizontal anchor in photo]
function referenceCrop(){
 if(view==='full')return [.969,.011,.5]
 if(view==='half')return [1.625,.003,.5]
 if(view==='eyes')return [1.99,-.46,.501]
 if(photoView()==='back')return [5.18,-.178,.5]
 if(photoView()==='side')return [4.54,-.021,.481]
 return [1.015,.021,.501]
}
function alignReference(){
 const photo=$('reference')
 const [height,top,anchor]=referenceCrop()
 photo.style.height=100*height*fittedScale+'%'
 photo.style.top=(.5+(top-.5)*fittedScale+fittedY)*100+'%'
 photo.style.left=(axis+panX)*100+'%'
 photo.style.transform='translateX('+(-100*anchor)+'%)'
}
function file(){
 if(mode==='photo')return 'photos/p'+world+'1'+view+'.webp'
 if(view==='eyes')return 'renders/'+(angle==='front'?'frontal_eyes':'eye')+'.png'
 if(view==='three')return 'renders/full.png'
 return 'renders/'+(view==='face'?angle:view+(angle==='front'?'':'_'+angle))+'.png'
}
$('previous').onclick=document.querySelector('.prev').onclick=()=>{window.open('https://toinhaandrade637-wq.github.io/otherworld-player/characters/?mode=3d&cast=0&view=half&v=19.4.r7','_blank','noopener')}
function updateUrl(){
 const u=new URL(location.href)
 for(const key of ['mode','ep','view','angle','pureScene','cast'])u.searchParams.delete(key)
 if(empty)u.searchParams.set('cast',query.get('cast'))
 else{
  u.searchParams.set('cast','1')
  u.searchParams.set('mode',mode==='model'?'3d':mode)
  u.searchParams.set('view',view)
  if(mode==='photo'&&world)u.searchParams.set('ep',world)
  if(choices()[angle])u.searchParams.set('angle',angle)
  if(clean)u.searchParams.set('pureScene','1')
 }
 if(location.protocol!=='file:')history.replaceState(null,'',u)
}
function notice(){
 const live=mode==='model'&&view!=='three'&&gpu
 $('status').textContent=mode==='photo'?'定妆原图':live?'实时三维':mode==='model'&&view!=='three'&&loading?'载入三维中':'实渲静帧'
 $('help').textContent=view==='three'?'点击任一角度查看全身。':
  live&&tab==='face'&&view==='face'?'向上轻拖脸颊，松开后自然回弹。拖动空白处旋转。':
  live?'拖动旋转，滚轮或双指缩放。按住 Shift 拖动平移。':
  loading?'正在载入三维模型，可先查看各角度实渲。':'滑动切换角度，放大后拖动查看细节。'
 $('expression').hidden=!live||tab!=='face'
 $('soft').hidden=!gpu?.softLight
 // With a live camera, leave the face panel as in R7. Fixed renders
 // always show their angle choices, even before WebGPU is ready.
 const foldable=!!live&&tab==='face'
 $('cameraToggle').hidden=!foldable
 $('cameraToggle').setAttribute('aria-expanded',String(inspect))
 $('inspect').hidden=mode!=='model'||view==='three'||(foldable&&!inspect)
 $('blink').textContent=blinking?'神态 · 眨眼':'神态 · 自然'
 press($('blink'),blinking)
 press($('soft'),soft)
 press($('follow'),following)
}
function resetPose(){
 blinking=false
 rig?.reset()
 cheek=0
}

function tiltForView(){
 return angle==='back'?-.09:angle==='side'||angle==='reverse'||(view==='eyes'&&angle==='oblique')?-.16:-.11
}
function sync(){
 const show=mode==='model'&&!empty&&view!=='three'
 if(gpu){
  host.contentWindow.stageHidden=!show
  if(!show){resetPose();soft=false;gpu.softLight?.(false)}
  if(show){
   const tilt=tiltForView()
   frame.classList.add('waiting')
   currentShot=gpu.select(view==='eyes'&&angle==='oblique' ? .69:yaw[angle],tilt,zoom[view])
   gpu.wake()
  }
 }
 frame.classList.toggle('live',!!(gpu&&show))
 positionImage()
 notice()
}
function fail(){
 clearTimeout(timer)
 observer?.disconnect()
 rig?.dispose();rig=null;soft=false;loading=false;blinking=false;gpu=null
 host?.remove();host=null
 frame.classList.remove('live','waiting')
 notice()
}
async function boot(){
 if(tried||empty||mode!=='model'||view==='three')return
 tried=true
 if(!navigator.gpu||!window.isSecureContext||navigator.connection?.saveData)return
 loading=true;notice()
 timer=setTimeout(fail,180000)
 try{
  const adapter=await navigator.gpu.requestAdapter()
  if(!adapter||!loading){fail();return}
  if(mode!=='model'||view==='three'){tried=false;fail();return}
  const sub=document.createElement('iframe')
  sub.title='周之之 · 实时三维'
  sub.onload=()=>{
   if(host!==sub)return
   try{
    const w=sub.contentWindow
    const alert=w.document.querySelector('[role=alert]')
    if(!alert||alert.textContent.trim()){fail();return}
    const stop=()=>{if(host===sub)fail()}
    observer=new MutationObserver(()=>{if(alert.textContent.trim())stop()})
    observer.observe(alert,{subtree:true,childList:true,characterData:true})
    w.addEventListener('lin-error',stop)
    w.addEventListener('keydown',shortcuts)
    const ready=()=>{
     if(host!==sub||!w.lin)return
     if(!w.lin.crop){fail();return}
     w.addEventListener('lin-painted',({detail})=>{
      if(host!==sub||detail.presetId!==currentShot)return
      painted=detail
      followCrop()
      frame.classList.remove('waiting')
     })
     clearTimeout(timer);gpu=w.lin;rig=expressionRig(gpu);loading=false;sync()
    }
    if(w.lin)ready()
    else w.addEventListener('lin-ready',ready,{once:true})
   }catch{fail()}
  }
  sub.onerror=fail
  const opening = view==='eyes'&&angle==='oblique' ? .69:yaw[angle]
  sub.srcdoc=window.studioFrame('zoom='+zoom[view]+'&yaw='+opening+'&pitch='+tiltForView())
  host=sub
  $('interactive').append(sub)
 }catch{fail()}
}
function showThree(){
 if(triptych.children.length)return
 for(const k of ['front','side','back']){
  const button=document.createElement('button')
  const img=new Image()
  img.src=asset('renders/full'+(k==='front'?'':'_'+k)+'.png')
  img.alt=''
  button.append(img,document.createTextNode(angles[k]))
  button.onclick=()=>{view='full';angle=k;render()}
  triptych.append(button)
 }
}
function render(keepCrop=false){
 stopCompare()
 if(!keepCrop){mag=1;panX=panY=0;moving=false}
 document.body.classList.toggle('vacant',empty)
 document.body.classList.toggle('clean',clean)
 $('empty').hidden=!empty
 $('restore').hidden=!clean
 press($('lin'),!empty)
 if(empty)return
 document.body.dataset.mode=mode
 document.body.dataset.view=view
 const three=mode==='model'&&view==='three'
 const options=choices()
 angle=clampView(options,angle)||'front'
 for(const b of $('modes').children)press(b,mode===b.dataset.mode)
 if(mode==='photo'&&world===0&&view==='back')view='full'
 group('views',mode==='photo'&&!world?Object.fromEntries(Object.entries(photos).filter(([k])=>k!=='back')):sets[mode],'view',view,changeView)
 group('angles',options,'angle',angle,changeAngle)
 $('degrees').hidden=$('angles').hidden=!Object.keys(options).length
 $('degrees').textContent=Math.round((view==='eyes'&&angle==='oblique' ? .69:yaw[angle])*180/Math.PI)+'°'
 $('compare').hidden=mode!=='model'||three||angle==='back'
 $('save').hidden=three
 $('motionPane').hidden=mode!=='model'
 $('motionTitle').textContent=tab==='face'?'面部神态':'身形与比例'
 $('rigBar').hidden=mode!=='model'
 $('expand').hidden=mode!=='photo'
 $('species').querySelector('span').textContent=mode==='photo'?'面部精修':'面部神态'
 const lookButton=$('species').querySelector('[data-tab=looks]')
 lookButton.title=mode==='model'?'查看三套定妆图':''
 for(const button of $('species').children)press(button,button.dataset.tab===tab)
 if(mode==='photo')delete document.body.dataset.env
 frame.hidden=three;triptych.hidden=!three
 frame.dataset.view=mode==='model'?view:mode
 $('problem').hidden=true
 const label=[sets[mode][view],options[angle]].filter(Boolean).join(' · ')
 if(!three&&mode==='model'&&angle!=='back'){
  const key=photoView()
  const name=key==='side'?'左侧':key==='back'?'背面':'正面'
  const src=asset('photos/p01'+key+'.webp')
  if($('reference').getAttribute('src')!==src)$('reference').src=src
  $('reference').alt='周之之 · '+name+'定妆图'
  $('compare').title='按住查看'+name+'定妆图'
 }
 if(three)showThree()
 else{
  const path=asset(file())
  plate.alt='周之之 · '+label+(mode==='photo'?'定妆图':'实渲')
  if(plate.getAttribute('src')!==path)plate.src=path
  $('save').href=path
  $('save').download='周之之_'+file().split('/').pop()
 }
 editor.show(mode==='photo',tab,world,view)
 sync();updateUrl()
 // Give the still and navigation priority on slow links.
 if(!three&&mode==='model'&&!tried)plate.decode().catch(()=>{}).then(boot)
}
function endPure(on){
 if(!on&&mode==='photo'){mag=1;panX=panY=0}
 clean=on
 document.body.classList.toggle('clean',on)
 $('restore').hidden=!on
 layout()
 updateUrl()
}
$('pure').onclick=()=>endPure(true)
$('restore').onclick=()=>endPure(false)
$('expand').onclick=()=>endPure(true)
$('reset').onclick=()=>{
 resetPose()
 following=true;soft=false;gpu?.softLight?.(false)
 delete document.body.dataset.env
 angle='front'
 render()
}
$('lin').onclick=$('returnLin').onclick=()=>{
 if(!empty)return
 empty=false;mode='photo';view='face';tab='face';world=0;render()
}
for(const b of $('modes').children)b.onclick=()=>changeMode(b.dataset.mode)
$('blink').onclick=()=>{if(rig){blinking=!blinking;rig.blink(blinking);notice()}}
$('follow').onclick=()=>{following=!following;rig?.gaze(0,0);notice()}
$('soft').onclick=()=>{soft=!soft;gpu?.softLight?.(soft);notice()}
$('cameraToggle').onclick=()=>{
 inspect=!inspect
 notice()
 if(inspect)$('inspect').scrollIntoView({block:'nearest'})
}
$('environment').onclick=()=>{
 const d=document.body.dataset
 d.env=(Number(d.env||0)+1)%3
}

plate.onerror=()=>{$('problem').hidden=false}
plate.onload=()=>{$('problem').hidden=true;editor.paint();positionImage()}
$('retry').onclick=()=>{plate.src=asset(file())}
function displayReference(){
 if($('compare').getAttribute('aria-pressed')!=='true'||!$('reference').naturalWidth)return
 alignReference()
 $('reference').hidden=false
 frame.classList.add('comparing')
 $('status').textContent=$('reference').alt.split(' · ').pop()
}
$('reference').onload=displayReference
function startCompare(){
 if($('compare').hidden)return
 press($('compare'),true)
 if($('reference').complete)displayReference()
}
function stopCompare(){
 if(!$('reference').hidden)notice()
 $('reference').hidden=true
 frame.classList.remove('comparing')
 press($('compare'),false)
}
$('compare').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);startCompare()}
$('compare').onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();startCompare()}}
for(const name of ['blur','pointerup','lostpointercapture','pointercancel','keyup'])$('compare').addEventListener(name,stopCompare)
window.addEventListener('blur',stopCompare)
function step(dir){
 const keys=Object.keys(mode==='photo'?photos:choices()).filter(k=>!(mode==='photo'&&!world&&k==='back'))
 if(!keys.length)return
 const k=keys[(keys.indexOf(mode==='photo'?view:angle)+dir+keys.length)%keys.length]
 if(mode==='photo')changeView(k);else changeAngle(k)
}
// One continuous stage. The GPU crops the projection before rasterisation.
// The non-WebGPU plate uses the identical scale and offset, in viewport units.
let mag=1, panX=0, panY=0, moving=false
const surface=$('gestures')
const limit=(x,lo,hi)=>Math.max(lo,Math.min(hi,x))
const pointers=new Map()
function positionImage(){
 const w=frame.clientWidth, h=frame.clientHeight
 if(!w||!h)return
 // The lens bar shares its optical centre with the R7 portrait.
 const lens=document.querySelector('.lenses').getBoundingClientRect()
 axis=clean ? .5:(lens.left+lens.width/2)/w
 document.body.classList.toggle('zoomed',mag>1)
 frame.style.setProperty('--mag',mag)
 const fit = clean && mode==='model' && view==='half' ? Math.min(1,w/(.57*h)) : 1
 fittedScale=fit*mag
 const extent = (mag-1)*.5
 const subjectWidth = mode==='photo'? Math.min(w,h) : h*({face:.61,full:.34,half:.61,eyes:1.18}[view]||1)
 const reachX=Math.min(.42+subjectWidth*mag*.26/w,Math.max(.0,(mag*subjectWidth/w-1)*.5+.44))
 panX=limit(panX,-reachX,reachX)
 panY=limit(panY,-extent,extent)
 fittedY=panY+.5*(mag-fittedScale)
 frame.style.setProperty('--center',(axis+panX)*100+'%')
 frame.style.setProperty('--floor',(.5+.458*mag+panY)*100+'%')
 if(mode==='photo')frame.style.setProperty('--base',(plate.offsetTop+plate.offsetHeight*.46+panY*h)+'px')
 if(!$('reference').hidden)alignReference()
 const scale = fittedScale.toFixed(7)
 // Keep a still ready at the same crop if the GPU device is lost.
 plate.style.transform='translate(-50%,-50%) translate('+panX*w+'px,'+fittedY*h+'px) scale('+scale+')'
 $('retouched').style.transform=plate.style.transform
 if(gpu&&mode==='model'&&view!=='three'){
  followCrop()
  gpu.crop(fittedScale,panX+axis-.5,fittedY)
 }
 $('scale').textContent=Math.round(mag*100)+'%'
 $('smaller').disabled=mag<=1
 $('larger').disabled=mag>=4
 press($('move'),moving)
 surface.classList.toggle('panning',moving||mag>1&&(!gpu||mode==='photo'))
}
function magnify(factor,cx=axis,cy=.5){
 const prev=mag
 mag=limit(mag*factor,1,4)
 panX=(panX+axis-cx)*mag/prev+cx-axis
 panY=(panY+.5-cy)*mag/prev+cy-.5
 if(mag===1){panX=panY=0;moving=false}
 positionImage()
}
function layout(){positionImage()}
$('larger').onclick=()=>magnify(1.25)
$('smaller').onclick=()=>magnify(.8)
$('scale').onclick=()=>magnify(0)
$('move').onclick=()=>{moving=!moving;positionImage()}
const two=()=>{
 const [a,b]=pointers.values()
 return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.hypot(a.x-b.x,a.y-b.y)}
}
const point=e=>{const r=frame.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
let start=null, wheelAt=0
surface.addEventListener('wheel',e=>{
 e.preventDefault()
 if(mode==='photo'&&!clean&&!e.ctrlKey&&mag===1){
  if(Date.now()-wheelAt<260)return
  wheelAt=Date.now()
  const keys=['face','half','full']
  changeView(keys[limit(Math.max(0,keys.indexOf(view))+(e.deltaY>0?1:-1),0,2)])
  return
 }
 const p=point(e)
 magnify(Math.exp(-e.deltaY*(e.deltaMode===1 ? .06 : e.ctrlKey ? .009 : .0019)),p.x/frame.clientWidth,p.y/frame.clientHeight)
},{passive:false})
surface.oncontextmenu=e=>e.preventDefault()
surface.onpointerdown=e=>{
 if(pointers.size>=2)return
 surface.setPointerCapture(e.pointerId)
 const p=point(e)
 pointers.set(e.pointerId,p)
 start=pointers.size===1?p:null
 const faceX=(p.x-axis*frame.clientWidth)/frame.clientHeight,faceY=p.y/frame.clientHeight
 if(start&&mode==='model'&&view==='face'&&rig&&!moving&&mag===1&&!e.shiftKey&&e.button===0&&
    Math.abs(gpu.goal.yaw)<.15&&Math.abs(gpu.goal.pitch+.11)<.18&&Math.abs(faceX)>.058&&Math.abs(faceX)<.205&&faceY>.45&&faceY<.68){
  cheek=Math.sign(faceX)
 }else if(cheek){cheek=0;rig?.relax()}
}
surface.onpointermove=e=>{
 const last=pointers.get(e.pointerId)
 if(!last){
  if(mode==='model'&&view==='face'&&following&&rig&&e.pointerType==='mouse'){
   const p=point(e)
   rig.gaze((p.x/frame.clientWidth-axis)*3,(.43-p.y/frame.clientHeight)*2)
  }
  return
 }
 const pair=pointers.size===2?two():null
 const p=point(e), w=frame.clientWidth, h=frame.clientHeight
 pointers.set(e.pointerId,p)
 if(pair){
  const q=two()
  panX+=(q.x-pair.x)/w;panY+=(q.y-pair.y)/h
  if(pair.d>3)magnify(q.d/pair.d,q.x/w,q.y/h)
  return
 }
 const dx=p.x-last.x, dy=p.y-last.y
 const live=gpu&&mode==='model'
 if(cheek&&start){
  const amount=limit((start.y-p.y)*9/h,0,1)
  rig?.smile(cheek>0?amount:0,cheek<0?amount:0)
 }else if(moving||e.shiftKey||(e.buttons&2)||(!live&&mag>1)){
  panX+=dx/w;panY+=dy/h;positionImage()
 }else if(live){
  gpu.goal.yaw+=dx*.005/Math.sqrt(mag)
  gpu.goal.pitch=limit(gpu.goal.pitch+dy*.005/Math.sqrt(mag),-.55,.55)
  gpu.wake()
  $('degrees').textContent=Math.round(Math.atan2(Math.sin(gpu.goal.yaw),Math.cos(gpu.goal.yaw))*180/Math.PI)+'°'
 }
}
surface.onpointerup=e=>{
 if(!pointers.delete(e.pointerId)||!start)return
 if(cheek){cheek=0;rig?.relax();start=null;return}
 const dx=point(e).x-start.x,dy=point(e).y-start.y
 start=null
 if(mag>1||moving)return
 if(Math.abs(dx)>30&&(mode==='photo'||!gpu))step(dx<0?1:-1)
 else if(mode==='photo'&&Math.abs(dy)>45){
  const keys=['face','half','full']
  changeView(keys[limit(Math.max(0,keys.indexOf(view))+(dy<0?1:-1),0,2)])
 }
}
surface.onpointercancel=surface.onlostpointercapture=e=>{pointers.delete(e.pointerId);start=null;cheek=0;rig?.relax()}
surface.onpointerleave=()=>{if(!pointers.size)rig?.gaze(0,0)}
surface.ondblclick=e=>{
 if(mode==='photo'&&!clean){endPure(true);return}
 const p=point(e)
 magnify(mag>1?0:1.7,p.x/frame.clientWidth,p.y/frame.clientHeight)
}
window.addEventListener('resize',layout)
new ResizeObserver(positionImage).observe(frame)
layout()
function shortcuts(e){
 if($('comparison').open||e.isComposing||empty)return
 if((e.ctrlKey||e.metaKey)&&mode==='photo'&&e.key.toLowerCase()==='z'){
  e.preventDefault()
  $(e.shiftKey?'redo':'undo').click()
  return
 }
 if(e.ctrlKey||e.altKey||e.metaKey||(e.target.tagName==='INPUT'&&e.key!=='Escape'))return
 if(e.key==='Escape')clean?endPure(false):magnify(0)
 if(e.key==='+'||e.key==='=')magnify(1.25)
 if(e.key==='-')magnify(.8)
 if(e.key==='0')magnify(0)
 if(e.code==='KeyH')endPure(!clean)
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
}
window.addEventListener('keydown',shortcuts)
render()
