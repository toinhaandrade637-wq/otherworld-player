// 人间乐园 · 林序 R19. Use a still from the same camera until the first GPU frame.
const $ = id => document.getElementById(id)
const query = new URLSearchParams(location.search)
const modelViews = {full:'全身',half:'半身',face:'面部',eyes:'眼部',three:'三视图'}
const photos = {face:'面部',half:'半身',full:'全身',side:'侧面',back:'背面'}
const hands = {curl:'轻屈',spread:'张开',mixed:'半屈半张',rest:'手背',palm:'掌心'}
const angles = {front:'正面',oblique:'斜面',side:'左侧',reverse:'右侧',back:'背面'}
const handSides = {left:'左手',right:'右手'}
const yaw = {front:0,oblique:-.64,side:-1.53,reverse:1.57,back:3.03}
const zoom = {full:.194,half:.398,face:1.04,eyes:2.15}
const sets = {model:modelViews,photo:photos,hands}
const valid = (values,key,otherwise) => Object.hasOwn(values,key) ? key : otherwise
const clampView = (values,key) => valid(values,key,Object.keys(values)[0])
let mode = valid(sets,query.get('mode'),'model')
let view = valid(sets[mode],query.get('view'),mode==='hands'?'curl':'face')
let angle = query.get('angle') || 'front'
let tool = '', empty = /^[1-7]$/.test(query.get('cast')||''), clean = !empty && query.get('pureScene')==='1'
let gpu = null, host = null, loading = false, tried = false, blinking = false
let timer, observer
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
 mode=next;view=next==='hands'?'curl':'face'
 angle=next==='hands'?'left':'front'; tool=''
 render()
}
function changeView(next){
 if(view==='eyes'||next==='eyes'||view==='three')angle='front'
 if(mode==='hands'&&angle==='palm')angle=view==='curl'?'right':'left'
 view=next;tool='';render()
}
function changeAngle(next){angle=next;render()}
function choices(){
 if(mode==='hands'){
  if(view==='curl')return {...handSides,palm:'右掌心'}
  if(view==='spread')return {...handSides,palm:'左掌心'}
  return handSides
 }
 if(mode!=='model'||view==='three')return {}
 return view==='eyes'?{front:'正面',oblique:'斜面'}:angles
}
function photoView(){
 if(mode==='photo')return view
 if(angle==='back')return 'back'
 if(['side','reverse'].includes(angle))return 'side'
 return ['face','eyes'].includes(view)?'face':view
}
function file(){
 if(mode==='hands'){
  if(['rest','palm'].includes(view))return 'hands/'+angle+(view==='palm'?'_palm':'')+'_lit.png'
  return 'hands/'+view+'_'+angle+'.png'
 }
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
 $('status').textContent=mode==='photo'?'定妆原图':live?'实时三维':mode==='model'&&view!=='three'&&loading?'实渲 · 三维加载中':'实渲静帧'
 $('help').textContent=mode==='hands'?'单独显示插袋时被衣料遮住的双手。左右按林序本人的方向标注。':
  mode==='photo'?'选择角度查看林序的定妆图。点击图片可放大。':
  view==='three'?'选择正面、侧面或背面，查看全身。':
  live?'拖动旋转，滚轮或双指缩放。按住对照可查看定妆图。':
  loading?'正在载入三维模型。现在可以切换景别和角度。':'当前显示同机位实渲。左右滑动切换角度。'
 $('blink').hidden=!live
 press($('blink'),blinking)
}
function sync(){
 const show=mode==='model'&&!empty&&view!=='three'
 if(gpu){
  host.contentWindow.stageHidden=!show
  if(!show&&blinking){gpu.play(false);blinking=false}
  if(show){
   const tilt=angle==='back'?-.09:angle==='side'||angle==='reverse'||(view==='eyes'&&angle==='oblique')?-.16:-.11
   gpu.select(view==='eyes'&&angle==='oblique' ? .69:yaw[angle],tilt,zoom[view])
   gpu.wake()
  }
 }
 frame.classList.toggle('live',!!(gpu&&show))
 notice()
}
function fail(){
 clearTimeout(timer)
 observer?.disconnect()
 loading=false;blinking=false;gpu=null
 host?.remove();host=null
 frame.classList.remove('live')
 notice()
}
async function boot(){
 if(tried||empty||mode!=='model'||view==='three')return
 tried=true
 if(!navigator.gpu||!window.isSecureContext||navigator.connection?.saveData)return
 loading=true;notice()
 timer=setTimeout(fail,90000)
 try{
  const adapter=await navigator.gpu.requestAdapter()
  if(!adapter||!loading){fail();return}
  if(mode!=='model'){tried=false;fail();return}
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
     clearTimeout(timer);gpu=w.lin;loading=false;sync()
    }
    if(w.lin)ready()
    else w.addEventListener('lin-ready',ready,{once:true})
   }catch{fail()}
  }
  sub.onerror=fail
  sub.src='./r19/runtime/'
  host=sub
  $('interactive').append(sub)
 }catch{fail()}
}
function showThree(){
 if(triptych.children.length)return
 for(const k of ['front','side','back']){
  const button=document.createElement('button')
  const img=new Image()
  img.src='./r19/renders/full'+(k==='front'?'':'_'+k)+'.png'
  img.alt=''
  button.append(img,document.createTextNode(angles[k]))
  button.onclick=()=>{view='full';angle=k;render()}
  triptych.append(button)
 }
}
function render(){
 stopCompare()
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
 const kind=tool||(mode==='hands'?'hands':['face','eyes'].includes(view)?'face':'body')
 const titles={hands:'双手细节',face:'面部神态',body:'身体',coat:'服装造型'}
 $('panelTitle').textContent=mode==='photo'?'定妆图':titles[kind]
 for(const b of $('modes').children)press(b,mode===b.dataset.mode)
 for(const b of $('tools').children)press(b,kind===b.dataset.tool)
 group('views',sets[mode],'view',view,changeView)
 group('angles',options,'angle',angle,changeAngle)
 $('angleHeader').hidden=$('angles').hidden=!Object.keys(options).length
 $('angleLabel').textContent=mode==='hands'?'左右手':'角度'
 $('degrees').textContent=mode==='hands'?'':Math.round((view==='eyes'&&angle==='oblique' ? .69:yaw[angle])*180/Math.PI)+'°'
 $('compare').hidden=mode!=='model'||three
 $('save').hidden=three
 $('save').querySelector('span').textContent=mode==='photo'?'保存定妆图':'保存实渲'
 frame.hidden=three;triptych.hidden=!three
 frame.dataset.view=mode==='model'?view:mode
 $('problem').hidden=true
 const label=[sets[mode][view],options[angle]].filter(Boolean).join(' · ')
 $('caption').textContent=mode==='photo'?'翻领短袖':label
 if(three)showThree()
 else{
  const path='./r19/'+file()
  plate.alt='林序 · '+label+(mode==='photo'?'定妆图':'实渲')
  if(plate.getAttribute('src')!==path)plate.src=path
  $('save').href=path
  $('save').download='林序_'+file().split('/').pop()
 }
 sync();updateUrl()
 // Give the still and navigation priority on slow links.
 if(!three&&mode==='model'&&!tried)plate.decode().catch(()=>{}).then(boot)
}
function endPure(on){clean=on;render()}
$('pure').onclick=()=>endPure(true)
$('restore').onclick=()=>endPure(false)
$('reset').onclick=()=>{blinking=false;gpu?.play(false);changeMode(mode)}
$('lin').onclick=$('returnLin').onclick=()=>{empty=false;changeMode('model')}
for(const b of $('modes').children)b.onclick=()=>changeMode(b.dataset.mode)
for(const b of $('tools').children)b.onclick=()=>{
 tool=b.dataset.tool
 if(tool==='hands'){changeMode('hands');return}
 if(mode==='hands')mode='model'
 view=tool==='coat'?'half':tool==='face'?'face':'full'
 angle='front';render()
}
$('blink').onclick=()=>{if(gpu){blinking=!blinking;gpu.play(blinking);notice()}}
plate.onerror=()=>{$('problem').hidden=false}
plate.onload=()=>{$('problem').hidden=true}
$('retry').onclick=()=>{plate.src='./r19/'+file()+'?retry='+Date.now()}
function startCompare(){
 if($('compare').hidden)return
 $('reference').src='./r19/photos/p00'+photoView()+'.webp'
 $('reference').hidden=false
 frame.classList.add('comparing')
 press($('compare'),true)
}
function stopCompare(){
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
let touch
plate.onpointerdown=e=>{touch=e.clientX;plate.setPointerCapture(e.pointerId)}
plate.onpointercancel=()=>{touch=undefined}
plate.onpointerup=e=>{
 if(touch===undefined)return
 const dx=e.clientX-touch
 touch=undefined
 if(Math.abs(dx)>30)step(dx<0?1:-1)
 else if(mode==='photo')endPure(!clean)
}
function shortcuts(e){
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||empty)return
 if(e.key==='Escape'&&clean)endPure(false)
 if(e.code==='KeyH')endPure(!clean)
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
}
window.addEventListener('keydown',shortcuts)
render()
