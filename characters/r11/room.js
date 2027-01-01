import {portrait} from './portrait.js'
import {cast,looks} from '../r8/design.js'
const $=id=>document.getElementById(id),param=new URLSearchParams(location.search)
const bounded=(k,m)=>Math.max(0,Math.min(m,parseInt(param.get(k))||0))
let id=bounded('cast',7),ep=id>5?0:bounded('ep',2),model=param.get('mode')==='3d'||param.get('pureScene')==='1'
let angle='face',ticket=0,view,fade,loading,hide=param.get('pureScene')==='1'
const names={full:'全身',half:'半身',face:'特写',side:'侧面',back:'背面'}
// Individual wardrobe and hair continuity from the original cast archive.
// The browser model currently wears the first look only.
const outfits=[
 ['翻领短袖','条纹开衫','粉色衬衫'],['薄荷罩衫','泡泡袖衫','藏蓝开衫'],
 ['格纹马甲','蓝色针织','荷叶边格裙'],['格纹衬衫','针织背心','黑领巾背心'],
 ['条纹球衣','红色卫衣','复古夹克'],['黄色运动装','珊瑚套衫','棒球夹克'],
 ['黑色西装'],['黑衬衫']
]
const styling=[
 ['侧分黑发 · 条纹翻领','侧分黑发 · 条纹开衫','自然短发 · 粉色衬衫'],
 ['针织报童帽 · 白色纱裙','中分长发 · 泡泡袖衫','蓬松长卷发 · 藏蓝开衫'],
 ['黑缎双马尾 · 格纹马甲','彩色蝴蝶结 · 蓝色针织','酒红缎带编发 · 荷叶边格裙'],
 ['层次狼尾 · 头戴耳机','层次狼尾 · 针织背心','层次狼尾 · 黑领巾背心'],
 ['深色棒球帽 · 蓝黄条纹','针织帽 · 红色卫衣','黑色卷发 · 复古夹克'],
 ['酒红短发 · 明黄运动服','酒红短发 · 珊瑚套衫','酒红短发 · 棒球夹克'],
 ['银丝低马尾 · 珍珠项链'],['黑衬衫 · 银色腕表']
]
const shots=Object.keys(names)
if(shots.includes(param.get('shot')))angle=param.get('shot')
else if(model)angle='full'
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let crop=bounded('crop',2),axis=model&&param.has('axis')?bounded('axis',3):undefined
let pendingFrame=true,lookPreference=ep
const num=i=>String(i+1).padStart(2,'0')
const selected=(n,b)=>n.setAttribute('aria-pressed',String(b))
const sets=['404b5758c84b','295c4d34f4c9','4ae8e5417e9e','592e72cb0448','ebf05104df32','b1b91939df46','733576c45db0','99d7b500e28c','a6fdfac93200']
const packs=[[0,0,0,1,1,[1,2],2,2],[[2,3],3,[3,4],4,[4,5],5],[6,6,7,[7,8],8,8]]
const cache=new Map(),stills=new Map()
// Reuse the authorized, cropped wardrobe plates in the archive. Read data only.
// No archive code, image editor or WebGL runtime executes on the stills page.
function source(file){
 if(!cache.has(file))cache.set(file,fetch(file).then(async r=>{
  if(!r.ok)throw Error('无法载入定妆资料')
  const data=await r.text()
  for(const match of data.matchAll(/(p[0-2][0-7](?:full|face|half|back|side))[^>]{0,35}[>"](data:image\/webp;base64,[A-Za-z0-9+/=]+)/g))stills.set(match[1],match[2])
 }).catch(e=>{cache.delete(file);throw e}))
 return cache.get(file)
}
function status(message='',ms=0){
 clearTimeout(fade);$('status').textContent=message
 if(ms)fade=setTimeout(()=>status(),ms)
}
// The source crops carry different amounts of transparent floor padding.
function floorContact(){
 const image=$('costume'),stage=image.parentElement
 if(!image.naturalWidth||!image.clientWidth||angle==='half')return
 const probe=document.createElement('canvas')
 probe.width=128;probe.height=256
 const ctx=probe.getContext('2d',{willReadFrequently:true})
 ctx.drawImage(image,0,0,128,256)
 const pixels=ctx.getImageData(0,0,128,256).data
 let y=255
 while(y>192&&!pixels.subarray(y*512,(y+1)*512).some((x,j)=>j%4===3&&x>80))y--
 const height=Math.min(image.clientHeight,image.clientWidth*image.naturalHeight/image.naturalWidth)
 stage.style.setProperty('--sole',(stage.clientHeight-height)*.5+(255-y)/256*height+'px')
}
new ResizeObserver(floorContact).observe($('costume'))
function sources(scene,person){
 const files=[packs[scene][person]].flat().map(j=>'photos-'+sets[j]+'.js')
 if(!scene)files.push('archive.html')
 return Promise.all(files.map(source))
}
// Only the actor's daily reference belongs next to their daily 3D wardrobe.
// This is a separate DOM pane. It never enters the scene or GLB.
let refTicket=0
async function syncMatch(){
 const rev=++refTicket,enabled=model&&document.body.classList.contains('compare')
 $('match').hidden=$('liveLabel').hidden=!enabled
 if(!enabled)return
 const image=$('reference'),missing=$('missing')
 const tag='p0'+id+angle
 const other=angle==='side'&&axis&&axis!==([2,4,6].includes(id)?2:1)
 $('matchTitle').textContent=cast[id][0]+(other?' · 另一侧定妆图':' · 定妆图')
 $('liveLabel').textContent=hide?'纯场景':'三维人物'
 image.hidden=missing.hidden=true
 image.removeAttribute('src')
 try{
  await sources(0,id)
  if(rev!==refTicket)return
  if(!stills.has(tag))throw Error('missing plate')
  image.src=stills.get(tag)
  await image.decode()
  if(rev!==refTicket)return
  image.alt=cast[id][0]+' · '+names[angle];image.dataset.tag=tag
  image.hidden=false
 }catch{if(rev===refTicket)missing.hidden=false}
}
$('compare').onclick=()=>{
 panels(false)
 selected($('compare'),document.body.classList.toggle('compare'))
 syncMatch()
}
function choices(){
 const list=$('looks')
 const owner=id,count=owner>5?1:3
 $('lookCount').textContent=num(ep)+' / 0'+count
 if(list.dataset.owner!==String(owner)){
  list.dataset.owner=owner;list.replaceChildren()
  for(let scene=0;scene<count;scene++){
   const b=document.createElement('button'),thumb=new Image(),copy=document.createElement('span'),hint=document.createElement('small')
   thumb.alt='';thumb.draggable=false
   copy.textContent=outfits[owner][scene];hint.textContent=looks[scene][0]
   copy.append(hint);b.append(thumb,copy)
   b.onclick=()=>{ep=lookPreference=scene;update()}
   list.append(b)
   sources(scene,owner).then(()=>{
    if(id===owner&&b.isConnected)thumb.src=stills.get('p'+scene+owner+'half')
   }).catch(()=>{})
  }
 }
 for(const [i,b] of [...list.children].entries())selected(b,i===ep)
}
function wardrobe(){
 const list=$('angles')
 if(!list.children.length)for(const k of shots){
  const button=document.createElement('button')
  button.textContent=names[k]
  button.onclick=()=>{angle=k;showPhoto()}
  list.append(button)
 }
 for(const [i,b] of [...list.children].entries()){
  selected(b,shots[i]===angle)
  b.disabled=!ep&&id===1&&shots[i]==='back'
  b.title=b.disabled?'此造型暂无背面定妆图':''
 }
}
async function showPhoto(){
 const n=++ticket,key='p'+ep+id
 if(id===1&&!ep&&angle==='back')angle='full'
 wardrobe();url()
 const portrait=$('platePhoto'),body=$('costume'),face=angle==='face'
 const targets=[[portrait,key+'face'],[body,key+(face?'full':angle)]]
 const wait=setTimeout(()=>{if(ticket===n)status('载入定妆图…')},400)
 try{
  await sources(ep,id)
  if(ticket!==n)return
  await Promise.all(targets.map(async([node,tag])=>{
   if(!stills.has(tag))throw Error('此角度尚未定妆')
   if(node.dataset.tag===tag)return
   const fresh=new Image();fresh.src=stills.get(tag);await fresh.decode()
  }))
  if(ticket!==n)return
  for(const [node,tag] of targets){
   if(node.dataset.tag!==tag)node.src=stills.get(tag)
   node.alt=cast[id][0]+' · '+(node===portrait?'肖像':names[face?'full':angle])
   node.dataset.tag=tag
   node.parentElement.hidden=face!==(node===portrait)
  }
  body.parentElement.dataset.angle=angle
  // These archive portraits start inside the crown. Feather their cut edge
  // separately from the intact silhouettes. Keep the downloadable file intact.
  portrait.classList.toggle('tight',['p04','p10','p11','p12','p13','p20','p22'].includes(key))
  const active=face?portrait:body
  if(!reduce.matches)active.animate([{opacity:.58,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:225,easing:'ease-out'})
  requestAnimationFrame(floorContact);status()
 }catch(e){if(ticket===n)status(e.message,3500)}
 finally{clearTimeout(wait)}
}
function url(){
 const u=new URL(location.href)
 u.searchParams.set('cast',id)
 u.searchParams.set('shot',angle)
 if(model&&axis){
  u.searchParams.set('crop',crop);u.searchParams.set('axis',axis)
 }else{
  u.searchParams.delete('crop');u.searchParams.delete('axis')
 }
 if(ep)u.searchParams.set('ep',ep);else u.searchParams.delete('ep')
 if(model)u.searchParams.set('mode','3d');else u.searchParams.delete('mode')
 if(hide&&model)u.searchParams.set('pureScene','1');else u.searchParams.delete('pureScene')
 history.replaceState(null,'',u)
 $('archive').href='archive.html?cast='+id+'&ep='+ep
}
function identity(){
 const [name,latin,cm]=cast[id]
 $('f-name').textContent=name;$('counter').textContent=num(id)+' / 08';$('latin').textContent=latin
 $('height').textContent=cm+' cm'
 $('note').textContent=styling[id][model?0:ep]
 for(const [j,b] of [...$('f-index').children].entries())selected(b,j===id)
 $('f-index').children[id].scrollIntoView({block:'nearest',inline:'nearest'})
 $('switchLook').value=String(ep);$('switchLook').disabled=id>5
 document.body.classList.toggle('three',model)
 selected($('photos'),!model);selected($('model'),model)
 url()
}
let useMotion=false
let supported=!!navigator.gpu
function fallback(){
 supported=false;useMotion=true;update().then(()=>status('WebGPU 暂不可用，已切换到动作模型',3600))
}
const native=portrait($,stepShot,fallback)
$('changeRig').onclick=()=>{useMotion=!useMotion;pendingFrame=true;update()}
async function update(){
 identity();syncMatch()
 $('changeRig').hidden=!model||id!==0||!supported
 $('changeRig').textContent=useMotion?'查看精修模型':'切换动作模型'
 if(!model){view?.stop();pendingFrame=true;crop=0;axis=undefined;showPhoto();choices();return}
 const n=++ticket
 const stage=$('stage');stage.setAttribute('aria-busy','true');$('save').disabled=true
 status('载入三维人物…')
 try{
  if(id===0&&!useMotion&&supported){
   if(view!==native)view?.stop()
   view=native
   await native.load(shots.indexOf(angle),crop,axis,hide)
   if(n!==ticket)return
   pendingFrame=false;stage.setAttribute('aria-busy','false');stage.style.visibility='visible';status()
   return
  }
  if(view===native){native.stop();pendingFrame=true}
  loading??=import('./viewer.js').then(m=>m.createViewer($,status))
  view=await loading
  if(ticket!==n)return
  const index=pendingFrame?shots.indexOf(angle):undefined
  await view.load(id,hide,Number(param.get('yaw')||0),index,crop,axis)
  if(ticket!==n)return
  pendingFrame=false;stage.setAttribute('aria-busy','false');stage.style.visibility='visible';$('save').disabled=false;status()
 }catch(e){
  if(n===ticket&&view===native&&supported){native.stop();fallback();return}
  if(n===ticket){stage.setAttribute('aria-busy','false');console.error(e);status('三维加载失败，请检查 WebGL 2 与网络，仍可切回定妆图。');loading=null}
 }
}
function choose(i){
 if(id===0&&view===native&&i!==id)pendingFrame=true
 id=(i+8)%8;ep=id>5?0:lookPreference;panels(false);update()
}
$('stage').addEventListener('framingchange',e=>{angle=shots[e.detail.index];crop=e.detail.view;axis=e.detail.bearing;url();syncMatch()})
function panels(on){
 document.body.classList.toggle('settings',on)
 $('settings').setAttribute('aria-expanded',String(on))
}
$('settings').onclick=()=>panels(!document.body.classList.contains('settings'))
$('stage').addEventListener('pointerdown',()=>panels(false))
for(const [key,style] of [['focus','focus'],['lightbox','light']]){
 $(key).onclick=()=>{
  panels(false);selected($(key),document.body.classList.toggle(style))
  $('focus').setAttribute('aria-label',document.body.classList.contains('focus')?'显示面板':'隐藏面板')
 }
}
// Both stages use the archive's full → half → close-up progression.
// A side / back plate has full-body framing. In 3D the lens and heading are independent.
function stepShot(step){
 const current=model?view?.view:angle==='half'?1:angle==='face'?2:0
 if(current==null)return
 const next=Math.min(2,Math.max(0,current+step))
 if(model){
  if(next!==current)view.frame(next)
 }else if(angle!==shots[next]){
  angle=shots[next];showPhoto()
 }
}
for(const stage of [$('board'),$('viewer')]){
 let last=0,delta=0,fired=false
 stage.addEventListener('wheel',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
  e.preventDefault()
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?stage.clientHeight:1)
  const t=performance.now()
  // A trackpad gesture emits a long decaying tail. Group it, but keep
  // distinct wheel notches responsive even when they arrive rapidly.
  if(t-last>170||dy*delta<0||Math.abs(dy)>=100){delta=0;fired=false}
  last=t;delta+=dy
  if(fired||Math.abs(delta)<20)return
  fired=true;stepShot(-Math.sign(delta))
 },{passive:false})
}
let swipe
const board=$('board')
board.addEventListener('pointerdown',e=>{
 const still=e.target.closest('.still')
 swipe=null
 if(!still||e.button!==0||!e.isPrimary)return
 still.setPointerCapture(e.pointerId)
 swipe=e
})
board.addEventListener('pointercancel',()=>{swipe=null})
board.addEventListener('pointerup',e=>{
 if(swipe?.pointerId!==e.pointerId)return
 const dx=e.clientX-swipe.clientX,dy=e.clientY-swipe.clientY
 swipe=null
 if(Math.abs(dx)>Math.max(44,1.35*Math.abs(dy)))choose(id+(dx<0?1:-1))
 else if(Math.abs(dy)>Math.max(44,1.35*Math.abs(dx)))stepShot(dy<0?1:-1)
 else return
 // Suppress only the synthetic click associated with this swipe.
 const cancel=event=>{event.stopImmediatePropagation();event.preventDefault()}
 board.addEventListener('click',cancel,{capture:true,once:true})
 const clear=()=>board.removeEventListener('click',cancel,true)
 board.addEventListener('pointerdown',clear,{capture:true,once:true})
 setTimeout(clear,400)
})
for(const [title] of looks.slice(3)){const o=new Option(title+" · 未定妆");o.disabled=true;$('switchLook').add(o)}
for(const [i,[name,latin]] of cast.entries()){
 const b=document.createElement('button'),em=document.createElement('em')
 const img=document.createElement('img');img.alt='';img.draggable=false
 const label=document.createElement('span'),sub=document.createElement('small')
 label.textContent=name;sub.textContent=latin;label.append(sub)
 em.textContent=num(i);b.setAttribute('aria-label',name);b.append(img,label,em);b.onclick=()=>choose(i);$('f-index').append(b)
}
source('archive.html').then(()=>{
 for(const [i,b] of [...$('f-index').children].entries()){
  const uri=stills.get('p0'+i+'face')
  if(uri)b.querySelector('img').src=uri
 }
}).catch(()=>{})
$('prev').onclick=()=>choose(id-1);$('next').onclick=()=>choose(id+1)
$('photos').onclick=()=>{if(model){panels(false);model=false;update()}}
$('model').onclick=()=>{if(!model||!view){model=true;update()}}
$('switchLook').onchange=e=>{ep=lookPreference=+e.target.value;update()}
function setPureScene(value){
 hide=!!value;$('liveLabel').textContent=hide?'纯场景':'三维人物';view?.setPure(hide);$('pure').textContent=hide?'显示人物':'纯场景';url()
}
window.__WORLD__={setPureScene,get actor(){return view?.actor},get ready(){return !!view?.actor&&$('stage').getAttribute('aria-busy')==='false'}}
$('pure').onclick=()=>setPureScene(!hide)
const dialog=$('detail'),large=dialog.querySelector('img')
function zoom(){
 const z=dialog.classList.toggle('large')
 $('zoom').textContent=z?'还原':'放大';dialog.scrollTop=z?dialog.clientHeight*.4:0
}
for(const img of [$('platePhoto'),$('costume')])img.parentElement.onclick=()=>{
 if(!img.dataset.tag)return
 large.src=img.src;large.alt=img.alt;dialog.classList.remove('large');$('zoom').textContent='放大'
 $('original').href=img.src;$('original').download=img.alt+'.webp'
 dialog.showModal();dialog.scrollTop=0
}
$('close').onclick=()=>dialog.close();$('zoom').onclick=large.onclick=zoom
window.addEventListener('keydown',e=>{
 if(dialog.open||e.target.matches('select,input'))return
 if(model&&e.key.toLowerCase()==='h')setPureScene(!hide)
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(model&&e.key.toLowerCase()==='c')$('compare').click()
 if(e.key.toLowerCase()==='f')$('focus').click()
 if(e.key==='Escape'){
  if(document.body.classList.contains('settings'))panels(false)
  else if(document.body.classList.contains('focus'))$('focus').click()
  else if(model&&document.body.classList.contains('compare'))$('compare').click()
  else if(model)$('photos').click()
 }
 if(/^[1-5]$/.test(e.key)){
  if(model&&e.key==='4')view?.side()
  else if(model&&e.key==='5')view?.frame(6)
  else $(model?'cameras':'angles').children[Number(e.key)-1].click()
 }
 if(['ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  if(e.target.closest('#f-index')){choose(id+(e.key==='ArrowUp'?-1:1));$('f-index').children[id].focus()}
  else stepShot(e.key==='ArrowUp'?1:-1)
 }
 if(e.target!==$('stage')&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  choose(id+(e.key==='ArrowLeft'?-1:1))
  if(e.target.closest('#f-index'))$('f-index').children[id].focus()
 }
})
setPureScene(hide);update()
