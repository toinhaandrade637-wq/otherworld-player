// 人间乐园 · 林序 R19. Use a still from the same camera until the first GPU frame.
const $ = id => document.getElementById(id)
const query = new URLSearchParams(location.search)
const modelViews = {full:'全身',half:'半身',face:'面部',eyes:'眼部',three:'三视图'}
const photos = {face:'面部',half:'半身',full:'全身',side:'侧面',back:'背面'}
const angles = {front:'正面',oblique:'斜面',side:'左侧',reverse:'右侧',back:'背面'}
const yaw = {front:0,oblique:-.64,side:-1.53,reverse:1.57,back:3.03}
const zoom = {full:.218,half:.366,face:1.152,eyes:2.15}
const sets = {model:modelViews,photo:photos}
const valid = (values,key,otherwise) => Object.hasOwn(values,key) ? key : otherwise
const clampView = (values,key) => valid(values,key,Object.keys(values)[0])
let mode = valid(sets,query.get('mode'),'model')
let view = valid(sets[mode],query.get('view'),mode==='photo'?'face':'half')
let angle = query.get('angle') || 'front'
let empty = /^[1-7]$/.test(query.get('cast')||''), clean = !empty && query.get('pureScene')==='1'
let gpu = null, host = null, loading = false, tried = false, blinking = false
let timer, observer, currentShot=0, painted={scale:1,x:0,y:0}
function followCrop(){
 if(!gpu||!host)return
 const ratio=mag/painted.scale
 const x=(panX-painted.x*ratio)*frame.clientWidth
 const y=(panY-painted.y*ratio)*frame.clientHeight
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
 const old=view
 mode=next
 view=valid(sets[mode],old,next==='model'?'half':'face')
 angle='front'
 render()
}
function changeView(next){
 if(view==='eyes'||next==='eyes'||view==='three')angle='front'
 view=next;render()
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
 if(view==='full')return [1.009,-.009,.5]
 if(view==='half')return [1.708,-.036,.5]
 if(view==='eyes')return [2.018,-.517,.491]
 if(photoView()==='back')return [5.18,-.178,.5]
 if(photoView()==='side')return [5.27,-.187,.486]
 return [1.068,-.024,.491]
}
function alignReference(){
 const photo=$('reference')
 const [height,top,anchor]=referenceCrop()
 photo.style.height=100*height*mag+'%'
 photo.style.top=(.5+(top-.5)*mag+panY)*100+'%'
 photo.style.left=(.5+panX)*100+'%'
 photo.style.transform='translateX('+(-100*anchor)+'%)'
}
function file(){
 if(mode==='photo')return 'photos/p00'+view+'.webp'
 if(view==='eyes')return 'renders/'+(angle==='front'?'frontal_eyes':'eye')+'.png'
 if(view==='three')return 'renders/full.png'
 return 'renders/'+(view==='face'?angle:view+(angle==='front'?'':'_'+angle))+'.png'
}
function updateUrl(){
 const u=new URL(location.href)
 for(const key of ['mode','ep','view','angle','pureScene','cast'])u.searchParams.delete(key)
 if(empty)u.searchParams.set('cast',query.get('cast'))
 else{
  u.searchParams.set('cast','0')
  u.searchParams.set('mode',mode==='model'?'3d':mode)
  u.searchParams.set('view',view)
  if(choices()[angle])u.searchParams.set('angle',angle)
  if(clean)u.searchParams.set('pureScene','1')
 }
 history.replaceState(null,'',u)
}
function notice(){
 const live=mode==='model'&&view!=='three'&&gpu
 $('status').textContent=mode==='photo'?'定妆原图':live?'实时三维':mode==='model'&&view!=='three'&&loading?'载入三维中':'实渲静帧'
 $('help').textContent=mode==='photo'?'滚轮或双指放大，拖动查看细节。':
  view==='three'?'点击任一角度查看全身。':
  live?'拖动旋转，滚轮或双指缩放。平移可查看画面两侧。':
  loading?'正在载入三维模型，可先缩放实渲图或切换角度。':'滑动切换角度，放大后拖动查看细节。'
 $('blink').hidden=!live
 press($('blink'),blinking)
}
function tiltForView(){
 return angle==='back'?-.09:angle==='side'||angle==='reverse'||(view==='eyes'&&angle==='oblique')?-.16:-.11
}
function sync(){
 const show=mode==='model'&&!empty&&view!=='three'
 if(gpu){
  host.contentWindow.stageHidden=!show
  if(!show&&blinking){gpu.play(false);blinking=false}
  if(show){
   const tilt=tiltForView()
   if(currentShot!==0||gpu.view.zoom!==zoom[view]||angle!=='front'||mag!==1)frame.classList.add('waiting')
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
 loading=false;blinking=false;gpu=null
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
  sub.title='林序 · 实时三维'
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
     clearTimeout(timer);gpu=w.lin;loading=false;sync()
    }
    if(w.lin)ready()
    else w.addEventListener('lin-ready',ready,{once:true})
   }catch{fail()}
  }
  sub.onerror=fail
  const opening = view==='eyes'&&angle==='oblique' ? .69:yaw[angle]
  sub.src='./r19/runtime/?v=19.2&zoom='+zoom[view]+'&yaw='+opening+'&pitch='+tiltForView()
  host=sub
  $('interactive').append(sub)
 }catch{fail()}
}
function showThree(){
 if(triptych.children.length)return
 for(const k of ['front','side','back']){
  const button=document.createElement('button')
  const img=new Image()
  img.src='./r19/renders/full'+(k==='front'?'':'_'+k)+'.png?v=19.2'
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
 group('views',sets[mode],'view',view,changeView)
 group('angles',options,'angle',angle,changeAngle)
 $('degrees').hidden=$('angles').hidden=!Object.keys(options).length
 $('degrees').textContent=Math.round((view==='eyes'&&angle==='oblique' ? .69:yaw[angle])*180/Math.PI)+'°'
 $('compare').hidden=mode!=='model'||three
 $('save').hidden=three
 $('utility').hidden=three
 $('magnify').hidden=three
 $('move').hidden=mode==='photo'
 $('save').querySelector('span').textContent=mode==='photo'?'保存定妆图':'保存实渲'
 frame.hidden=three;triptych.hidden=!three
 frame.dataset.view=mode==='model'?view:mode
 $('problem').hidden=true
 const label=[sets[mode][view],options[angle]].filter(Boolean).join(' · ')
 if(!three&&mode==='model'){
  const key=photoView()
  const name=key==='side'?'侧面':key==='back'?'背面':'正面'
  const src='./r19/photos/p00'+key+'.webp'
  if($('reference').getAttribute('src')!==src)$('reference').src=src
  $('reference').alt='林序 · '+name+'定妆图'
  $('compare').title='按住查看'+name+'定妆图'
 }
 if(three)showThree()
 else{
  const path='./r19/'+file()+'?v=19.2'
  plate.alt='林序 · '+label+(mode==='photo'?'定妆图':'实渲')
  if(plate.getAttribute('src')!==path)plate.src=path
  $('save').href=path
  $('save').download='林序_'+file().split('/').pop()
 }
 sync();updateUrl()
 // Give the still and navigation priority on slow links.
 if(!three&&mode==='model'&&!tried)plate.decode().catch(()=>{}).then(boot)
}
function endPure(on){
 clean=on
 document.body.classList.toggle('clean',on)
 $('restore').hidden=!on
 layout()
 updateUrl()
}
$('pure').onclick=()=>endPure(true)
$('restore').onclick=()=>endPure(false)
$('reset').onclick=()=>{blinking=false;gpu?.play(false);angle='front';render()}
$('lin').onclick=$('returnLin').onclick=()=>{empty=false;view='half';changeMode('model')}
for(const b of $('modes').children)b.onclick=()=>changeMode(b.dataset.mode)
$('blink').onclick=()=>{if(gpu){blinking=!blinking;gpu.play(blinking);notice()}}
plate.onerror=()=>{$('problem').hidden=false}
plate.onload=()=>{$('problem').hidden=true}
$('retry').onclick=()=>{plate.src='./r19/'+file()+'?retry='+Date.now()}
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
 const keys=Object.keys(mode==='photo'?photos:choices())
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
 document.body.classList.toggle('zoomed',mag>1)
 frame.style.setProperty('--mag',mag)
 const extent = (mag-1)*.5
 const subjectWidth = mode==='photo'? Math.min(w,h) : h*({face:.61,full:.34,half:.61,eyes:1.18}[view]||1)
 const reachX=Math.min(.42+subjectWidth*mag*.26/w,Math.max(.0,(mag*subjectWidth/w-1)*.5+.44))
 panX=limit(panX,-reachX,reachX)
 panY=limit(panY,-extent,extent)
 frame.style.setProperty('--center',(.5+panX)*100+'%')
 frame.style.setProperty('--floor',(.5+.458*mag+panY)*100+'%')
 if(!$('reference').hidden)alignReference()
 const scale = mag.toFixed(5)
 // Keep a still ready at the same crop if the GPU device is lost.
 plate.style.transform='translate(-50%,-50%) translate('+panX*w+'px,'+panY*h+'px) scale('+scale+')'
 if(gpu&&mode==='model'&&view!=='three'){
  followCrop()
  gpu.crop(mag,panX,panY)
 }
 $('scale').textContent=Math.round(mag*100)+'%'
 $('smaller').disabled=mag<=1
 $('larger').disabled=mag>=4
 press($('move'),moving)
 surface.classList.toggle('panning',moving||mag>1&&(!gpu||mode==='photo'))
}
function magnify(factor,cx=.5,cy=.5){
 const prev=mag
 mag=limit(mag*factor,1,4)
 panX=(panX+.5-cx)*mag/prev+cx-.5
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
let start=null
surface.addEventListener('wheel',e=>{
 e.preventDefault()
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
}
surface.onpointermove=e=>{
 const last=pointers.get(e.pointerId)
 if(!last)return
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
 if(moving||e.shiftKey||(e.buttons&2)||(!live&&mag>1)){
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
 const dx=point(e).x-start.x
 start=null
 if(mag>1||moving)return
 if(Math.abs(dx)>30&&(mode==='photo'||!gpu))step(dx<0?1:-1)
 else if(mode==='photo'&&Math.abs(dx)<6)endPure(!clean)
}
surface.onpointercancel=surface.onlostpointercapture=e=>{pointers.delete(e.pointerId);start=null}
surface.ondblclick=e=>{
 if(mode==='photo')return
 const p=point(e)
 magnify(mag>1?0:1.7,p.x/frame.clientWidth,p.y/frame.clientHeight)
}
window.addEventListener('resize',layout)
new ResizeObserver(positionImage).observe(frame)
layout()
function shortcuts(e){
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||empty)return
 if(e.key==='Escape')clean?endPure(false):magnify(0)
 if(e.key==='+'||e.key==='=')magnify(1.25)
 if(e.key==='-')magnify(.8)
 if(e.key==='0')magnify(0)
 if(e.code==='KeyH')endPure(!clean)
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
}
window.addEventListener('keydown',shortcuts)
render()
