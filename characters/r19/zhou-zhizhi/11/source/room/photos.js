// Photo editor. Values remain in memory and never modify the 3D mesh.
import './retouch.js?v=19.2.r7'

const $=id=>document.getElementById(id)
const groups=[
 ['脸型',{faceWidth:'脸宽',shortFace:'短脸',hairline:'发际线',jaw:'下颌宽度',chin:'下巴长度'}],
 ['眉眼',{eyeSize:'眼睛大小',eyeSpace:'眼距',brow:'眉毛高度',browTilt:'眉弓角度',eyeTilt:'眼尾上扬'}],
 ['口鼻',{nose:'鼻翼宽度',noseLength:'鼻长',philtrum:'人中长度',lip:'唇厚',mouth:'唇宽',smile:'嘴角弧度'}],
 ['身体',{shoulder:'肩宽',arm:'上臂宽度',waist:'腰宽',rise:'腰线位置',thigh:'腿围',leg:'腿长',height:'身高'}]
]
const looks=[
 {scene:'万界骰庭',name:'荷叶边上衣',hair:'长发与报童帽',detail:'腰间系带',x:.50,y:.33,note:'浅绿色提花上衣配白色纱裙，叠穿水洗蓝牛仔裤和棕色皮鞋。'},
 {scene:'巨人住宅',name:'泡泡袖衬衫',hair:'中分长发',detail:'白色圆点',x:.54,y:.42,note:'淡粉色圆领衬衫，肩头和袖口抽褶，搭配浅绿色圆点裙。'},
 {scene:'重力倒置城市',name:'针织开衫',hair:'蓬松卷发',detail:'金色纽扣',x:.50,y:.35,note:'米白色高领内搭，深蓝针织开衫配格纹裙和双带搭扣。'}
]
const labels={face:'面部',half:'半身',full:'全身',side:'侧向',back:'背面'}
const source=(ep,view)=>asset('photos/p'+ep+'1'+view+'.webp')
const create=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text})
const select=(button,on)=>button.setAttribute('aria-pressed',String(on))
export function photoRoom({changeView,chooseLook,focusDetail}){
 const canvas=$('retouched'),plate=$('plate'),modal=$('comparison')
 const past=[],future=[]
 let section='face',ep=0,view='face',panel=0,lookTab=0,active=false
 let values={},before=null,comparing=false,pending=0
 const edited=()=>Object.values(values).some(n=>n!==0)
 const editable=()=>active&&['face','half','full'].includes(view)
 function buttons(){
  $('undo').disabled=!past.length
  $('redo').disabled=!future.length
  $('revert').disabled=!edited()
  $('original').disabled=!edited()||!editable()
  $('savePhoto').disabled=!plate.complete||!plate.naturalWidth
 }
 function commit(){
  if(before&&JSON.stringify(values)!==JSON.stringify(before)){
   past.push(before)
   if(past.length>80)past.shift()
   future.length=0
  }
  before=null
  buttons()
 }
 function history(from,to){
  commit()
  if(!from.length)return
  to.push(values)
  values=from.pop()
  sliders()
  paint()
 }
 function paint(){
  cancelAnimationFrame(pending)
  const ready=plate.complete&&plate.naturalWidth>0
  const on=editable()&&edited()&&ready&&!comparing&&window.editPhoto(plate,canvas,0,ep,view,values)
  canvas.hidden=!on
  $('frame').classList.toggle('editing',!!on)
  buttons()
 }
 function sliders(){
  const body=section==='body'
  $('editGroup').hidden=body
  Array.from($('editGroup').children).forEach((b,i)=>select(b,i===panel))
  $('sliders').replaceChildren(...Object.entries(groups[body?3:panel][1]).map(([key,name])=>{
   const row=create('label'),out=create('output'),input=create('input')
   input.setAttribute('aria-label',name)
   Object.assign(input,{type:'range',min:-100,max:100,value:Math.round((values[key]||0)*100)})
   input.dataset.k=key
   function mark(){
    out.value=(+input.value>0?'+':'')+input.value
    input.style.setProperty('--at',(+input.value+100)/2+'%')
   }
   input.oninput=()=>{
    before??={...values}
    values[key]=Number(input.value)/100
    mark()
    if(!editable()||(body&&view!=='full')||(!body&&view==='full')){
     changeView(body?'full':'face')
    }
    cancelAnimationFrame(pending)
    pending=requestAnimationFrame(paint)
    buttons()
   }
   input.onchange=input.onblur=commit
   input.ondblclick=()=>{input.value=0;input.oninput();commit()}
   mark()
   row.append(create('span',name),out,input)
   return row
  }))
  buttons()
 }
 groups.slice(0,3).forEach(([name],i)=>{
  const b=create('button',name)
  b.onclick=()=>{panel=i;sliders();if(view!=='face')changeView('face')}
  $('editGroup').append(b)
 })
 $('undo').onclick=()=>history(past,future)
 $('redo').onclick=()=>history(future,past)
 $('revert').onclick=()=>{commit();before=values;values={};commit();sliders();paint()}
 const press=on=>{comparing=on;select($('original'),on);paint()}
 $('original').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);press(true)}
 $('original').onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();press(true)}}
 for(const event of ['pointercancel','pointerup','lostpointercapture','keyup','blur']){
  $('original').addEventListener(event,()=>{if(comparing)press(false)})
 }
 window.addEventListener('blur',()=>{if(comparing)press(false)})
 $('savePhoto').onclick=()=>{
  if(!active||!plate.complete||!plate.naturalWidth)return
  paint()
  const a=create('a'),ext=canvas.hidden?'webp':'png'
  a.download=['周之之',looks[ep].scene,labels[view]].join('_')+'.'+ext
  a.href=canvas.hidden?plate.src:canvas.toDataURL('image/png')
  a.click()
 }
 function showLooks(){
  const current=looks[ep],field=['name','hair','detail'][lookTab]
  Array.from($('lookTabs').children).forEach((b,i)=>select(b,i===lookTab))
  $('f-titles').replaceChildren(...looks.map((look,i)=>{
   const b=create('button'),image=new Image()
   select(b,i===ep)
   image.alt=''
   image.src=source(i,lookTab===1?'face':'half')
   b.append(image,create('span',look[field]),create('small',look.scene))
   b.onclick=()=>{
    chooseLook(i,lookTab===1?'face':'full')
    if(lookTab===2)focusDetail(look)
   }
   return b
  }))
  $('theme').textContent=current[field]
  $('intro').textContent=lookTab===1?'发型随这套定妆一起切换。':current.note
  $('pin').textContent='查看细节 · '+current.detail
  $('pin').onclick=()=>{if(view!=='full')changeView('full');focusDetail(current)}
 }
 Array.from($('lookTabs').children).forEach((b,i)=>b.onclick=()=>{
  lookTab=i
  changeView(i===1?'face':'full')
 })
 function comparison(key){
  const rack=modal.querySelector('.rack')
  rack.replaceChildren(...looks.map((look,i)=>{
   const b=create('button'),im=new Image()
   im.src=source(i,key);im.alt=look.name
   b.append(im,create('span',look.scene))
   b.onclick=()=>{modal.close();chooseLook(i,key)}
   return b
  }))
  Array.from($('compareViews').children).forEach(b=>select(b,b.dataset.lens===key))
  if(!modal.open)modal.showModal()
 }
 for(const [key,label] of Object.entries(labels)){ if(key==='back')continue;
  const b=create('button',label)
  b.dataset.lens=key
  b.onclick=()=>comparison(key)
  $('compareViews').append(b)
 }
 $('dismiss').onclick=()=>modal.close()
 $('showPair').onclick=()=>comparison('full')
 modal.onclick=e=>{
  const box=modal.getBoundingClientRect()
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close()
 }
 return {
  paint,
  show(isPhoto,tab,world,lens){
   const changed=tab!==section||isPhoto!==active
   if(changed)commit()
   section=tab;ep=world;view=lens;active=isPhoto;comparing=false
   $('nowLook').textContent=looks[active?ep:0].scene
   $('editTools').hidden=!active||section==='looks'
   $('looksPane').hidden=!active||section!=='looks'
   $('editBar').hidden=!active
   if(active){
    if(section==='looks')showLooks()
    else if(changed||!$('sliders').childElementCount)sliders()
   }
   paint()
  }
 }
}
