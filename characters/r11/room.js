import {cast,looks} from '../r8/design.js'
const $=id=>document.getElementById(id),param=new URLSearchParams(location.search)
const bounded=(k,m)=>Math.max(0,Math.min(m,parseInt(param.get(k))||0))
let id=bounded('cast',7),ep=id>5?0:bounded('ep',2),model=param.get('mode')==='3d'||param.get('pureScene')==='1'
let angle='full',ticket=0,view,fade,loading,hide=param.get('pureScene')==='1'
const names={full:'全身',half:'半身',side:'侧身',back:'背面'}
const note=['黑灰罩衫 · 条纹翻领','浅绿上衣 · 白色纱裙','格纹衬衫 · 双马尾','格纹外套 · 头戴耳机','蓝黄条纹 · 深色棒球帽','酒红短发 · 明黄运动服','银丝低马尾 · 珍珠项链','黑衬衫 · 银色腕表']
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
function wardrobe(){
 const list=$('angles');list.replaceChildren()
 for(const [k,v] of Object.entries(names)){
  if(!ep&&id===1&&k==='back')continue
  const button=document.createElement('button')
  button.textContent=v;selected(button,angle===k)
  button.onclick=()=>{angle=k;showPhoto()}
  list.append(button)
 }
}
async function showPhoto(){
 const n=++ticket,key='p'+ep+id
 if(id===1&&!ep&&angle==='back')angle='full'
 wardrobe()
 const portrait=$('platePhoto'),body=$('costume')
 const targets=[[portrait,key+'face'],[body,key+angle]]
 for(const [node,tag] of targets)if(node.dataset.tag!==tag){
  node.style.visibility='hidden';node.removeAttribute('src');delete node.dataset.tag
 }
 const wait=setTimeout(()=>{if(ticket===n)status('载入定妆图…')},400)
 try{
  const files=[packs[ep][id]].flat().map(j=>'photos-'+sets[j]+'.js')
  if(!ep)files.push('archive.html')
  await Promise.all(files.map(source))
  if(ticket!==n)return
  for(const [node,tag] of targets){
   if(!stills.has(tag))throw Error('此角度尚未定妆')
   node.src=stills.get(tag)
  }
  await Promise.all(targets.map(([n])=>n.decode()))
  if(ticket!==n)return
  body.parentElement.dataset.angle=angle;floorContact()
  for(const [node,tag] of targets){
   node.alt=cast[id][0]+' · '+(node===portrait?'肖像':names[angle])
   node.style.visibility='';node.dataset.tag=tag
  }
  status()
 }catch(e){if(ticket===n)status(e.message,3500)}
 finally{clearTimeout(wait)}
}
function url(){
 const u=new URL(location.href)
 u.searchParams.set('cast',id)
 if(ep)u.searchParams.set('ep',ep);else u.searchParams.delete('ep')
 if(model)u.searchParams.set('mode','3d');else u.searchParams.delete('mode')
 if(hide&&model)u.searchParams.set('pureScene','1');else u.searchParams.delete('pureScene')
 history.replaceState(null,'',u)
 $('archive').href='archive.html?cast='+id+'&ep='+ep
}
function identity(){
 const [name,latin,cm]=cast[id]
 $('f-name').textContent=name;$('counter').textContent=num(id)+' / 08';$('latin').textContent=latin
 $('note').textContent=model?'三维审看版  ·  日常造型  ·  '+cm+' cm  ·  拖动旋转，滚轮缩放':ep?looks[ep][0]+'  ·  '+looks[ep][1]:note[id]
 for(const [j,b] of [...$('f-index').children].entries())selected(b,j===id)
 $('f-index').children[id].scrollIntoView({block:'nearest',inline:'nearest'})
 $('switchLook').value=String(ep);$('switchLook').disabled=id>5
 document.body.classList.toggle('three',model)
 selected($('photos'),!model);selected($('model'),model)
 url()
}
async function update(){
 identity()
 if(!model){view?.stop();showPhoto();return}
 const n=++ticket
 $('stage').style.visibility='hidden';$('save').disabled=true
 status('载入三维人物…')
 try{
  loading??=import('./viewer.js').then(m=>m.createViewer($,status))
  view=await loading
  if(ticket!==n)return
  await view.load(id,hide,Number(param.get('yaw')||0))
  if(ticket!==n)return
  $('stage').style.visibility='visible';$('save').disabled=false;status()
 }catch(e){
  if(n===ticket){console.error(e);status('三维加载失败，请检查 WebGL 2 与网络，仍可切回定妆图。');loading=null}
 }
}
function choose(i){id=(i+8)%8;if(id>5)ep=0;update()}
for(const [title] of looks.slice(3)){const o=new Option(title+" · 未定妆");o.disabled=true;$('switchLook').add(o)}
for(const [i,[name]] of cast.entries()){
 const b=document.createElement('button'),em=document.createElement('em')
 em.textContent=num(i);b.append(em,name);b.onclick=()=>choose(i);$('f-index').append(b)
}
$('prev').onclick=()=>choose(id-1);$('next').onclick=()=>choose(id+1)
$('photos').onclick=()=>{if(model){model=false;update()}}
$('model').onclick=()=>{if(!model||!view){model=true;update()}}
$('switchLook').onchange=e=>{ep=+e.target.value;update()}
function setPureScene(value){
 hide=!!value;view?.setPure(hide);$('pure').textContent=hide?'显示人物':'纯场景';url()
}
window.__WORLD__={setPureScene,get actor(){return view?.actor},get ready(){return !!view?.actor&&$('stage').style.visibility==='visible'}}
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
 if(dialog.open||e.target.tagName==='SELECT')return
 if(model&&e.key.toLowerCase()==='h')setPureScene(!hide)
 if(e.key==='Escape'&&model)$('photos').click()
 if(e.target!==$('stage')&&['ArrowLeft','ArrowRight'].includes(e.key))choose(id+(e.key==='ArrowLeft'?-1:1))
})
setPureScene(hide);update()
