import {inspection} from './inspection.js'
import {softbox} from './softbox.js'
import {preview} from './preview.js'
import {interaction} from './interaction.js'
import {fitting} from './field.js'
import * as T from './three.js'
import {performer,lights} from './ensemble.js'
import {cast,looks} from './design.js'
import {glb,clipName} from './export.js'
import {software} from './software.js'
const $=id=>document.getElementById(id)
const V=(...args)=>new T.Vector3(...args)
const canvas=$('view'),stage=$('stage'),portrait=$('portrait')
const labels=['私服 Ⅰ','住宅','复古','户外','校服','机械','古装','私服 Ⅱ','纯白']
const actions=['idle','walk','watch','point','grip']
const fittings=[
 '鹅黄绿条连帽衫，内搭尖领白衬衫与豆沙领带，浅色阔腿牛仔裤。',
 '粉色娃娃领泡泡袖，苹果绿圆点半裙，白袜与莓红搭扣鞋。',
 '彩点蝴蝶结，蓝色图案针织衫叠穿条纹内搭，层叠短裙、毛绒腿套和格纹鞋饰。',
 '烟褐色针织背心叠穿米白短袖，格纹阔腿裤落在棕色皮鞋上。',
 '橄榄色罗纹帽，砖红拉链卫衣，藏蓝工装裤与小麦色短靴。',
 '珊瑚色立领套衫，袖外一列蓝锥钉，格衫系腰，铆钉短裤与亮黄运动鞋。'
]
const vintage=[
 '粉白细条衬衫，宽尖领和反折袖口。藏蓝斜纹领带落在高腰西裤上。',
 '米白高领叠穿藏蓝针织开衫，格纹百褶裙两侧各有两道皮扣。黑靴露出白袜。',
 '两束编发扎酒红缎带。格裙肩口叠荷叶边，奶油色褶胸上别一枚丝绒领结。',
 '黑领巾系在米色背心上。浅灰绿短袖配格纹及膝裤，白袜掖进黑短靴。',
 '棕色夹克拼深色皮领。酒红领带上有细点纹，裤链从右腰垂下。',
 '酒红棒球衫配奶油色袖管，内搭蓝衬衫。藏青条纹短裤露出白袜和球鞋。'
]
const descriptions=[
 '炭灰短袖的领口和袖口翻出细条纹，银链贴着衬衫开口。',
 '奶油色报童帽，豆绿小碎花罩衫。白纱裙下露出浅蓝牛仔裤。',
 '黑蝴蝶结束住双马尾，酒红格纹叠穿束腰背心，裙摆分三层。',
 '银黑耳机挂在颈间。灰绿格衫敞开，米色细条纹裤露出一截粉袜。',
 '藏蓝棒球帽，黄蓝宽条纹球衣。白腰带下垂着一条星形裤链。',
 '酒红短发，眉尾擦伤和颊侧伤贴。柠黄运动衫露出浅蓝翻领。'
]
const scene=new T.Scene(),camera=new T.PerspectiveCamera(23,1,.007,20)
const key=lights(scene)
const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
const device=gl?.getExtension('WEBGL_debug_renderer_info')
const sw=!gl||/SwiftShader|llvmpipe|Software Renderer/i.test(device?gl.getParameter(device.UNMASKED_RENDERER_WEBGL):'')
const renderer=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):software(canvas)
if(gl){
 if(gl.getExtension("EXT_color_buffer_float"))softbox(scene,renderer)
 // Render in a filmic display space. The old linear output compressed skin
 // highlights into a plastic grey band, especially on the face and forearms.
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.08
 renderer.autoClear=false
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 key.shadow.intensity=.62
 renderer.shadowMap.autoUpdate=false
}
const pending=window.__WORLD__?.diagnostics?.()
const lightSettings={quality:pending?.tier||'quality',gi:pending?.gi??true}
let field,testing=false
function syncScene(){
 const pure=testing&&field.pureScene
 document.body.dataset.pureScene=String(pure)
 document.body.classList.toggle('pure-scene',pure)
 document.body.classList.toggle('pure',pure)
 for(const k of ['bare','pureScene','f-pure'])$(k)?.setAttribute('aria-pressed',String(pure))
 $('fieldMove').hidden=!pure
 $('nextModel').hidden=$('distance').hidden=pure
 $('bare').textContent=pure?(field.diagnostics().source==='trial'?'显示人物':'退出纯场景'):'纯场景'
 $('field').setAttribute('aria-label',pure?'时间循环森林 · 拖动环顾，WASD 行走':'林中试光')
 if(actor)actor.root.visible=!testing
 if(testing)acting.release()
 if(testing)document.title=(pure?'时间循环森林':'林中试光')+' | 人间乐园'
 window.dispatchEvent(new CustomEvent('purescenechange',{detail:{pureScene:pure}}))
}
function returnFromField(source,msg){
 testing=false
 if(source==='folio')window.openFolio(id,world)
 else{
  if(!actor)install()
  document.title=actor.c.name+' · '+(id<6?looks[world][0]:'专属造型')+' | 人间乐园'
  layout()
 }
 syncScene()
 if(msg)say(msg)
}
function enterField(source){
 review.close?.()
 if(testing)return
 if(!field)field=fitting(renderer,returnFromField,syncScene,lightSettings)
 testing=true;down=pinch=null
 field.open(id,source,world,equipment.has(id))
}
function setPureScene(on){
 const value=!!on
 if(document.body.classList.contains('photos'))return value?window.enterFolioScene():false
 if(testing)return field.setPureScene(value)
 if(value)enterField('studio')
 return value
}
$('wood').onclick=()=>{
 if(!gl){say('林中试光需要 WebGL 2，可在纯场景中勘景。');return}
 if(id<6)enterField('trial')
}
$('pureScene').onclick=()=>setPureScene(true)
let veiled=false,measuring=false
let id=0,world=1,actor,action='idle',view=0,time=0,ang=.18,pitch=.024,zoom=1,spin=false,dirty=true,down=null,last=0,stageR,portR,quiet=false
let play=false
const acting=interaction(stage,scene,key,()=>{dirty=true},sw)
const scrub=$('scrub'),sheet=$('sheet')
function range(){
 scrub.max=id===6&&action==='grip'?215/24:action==='idle'?10.22:4
}
function markTime(){
 const at=time===+scrub.max?time:time%(+scrub.max)
 scrub.value=at
 scrub.style.setProperty('--played',(at*100/scrub.max)+'%')
}
scrub.oninput=()=>{play=false;updatePlay();time=Number(scrub.value);dirty=true}
$('ruler').onclick=()=>{if(view!==0)angle(0);measuring=!measuring;$('ruler').setAttribute('aria-pressed',measuring);dirty=true}
let notice
function say(msg,ms=2600){
 clearTimeout(notice)
 $('toast').textContent=msg;$('toast').hidden=false
 notice=setTimeout(()=>$('toast').hidden=true,ms)
}
function buttons(el,strings,onSelect,active,offset=0,nums=false){
 const target=$(el),sx=target.scrollLeft;target.replaceChildren()
 strings.forEach((name,i)=>{
  const b=document.createElement('button')
  const k=i+offset;b.dataset.value=k
  if(nums){
   const em=document.createElement('em');em.textContent=el==='guests'?'0'+(i+1):'0'+(k+1);b.append(em)
  }
  b.append(document.createTextNode(name))
  if(el==='closet'&&id<6){
   const stripe=document.createElement('span')
   const colors=looks[k][2].split('|')[id].split(' ')
   stripe.style.background='linear-gradient(90deg,#'+colors[0]+' 45%,#'+colors[1]+' 45% 70%,#'+colors[2]+' 70%)'
   stripe.className='fabric';b.append(stripe)
  }
  if(el==='actors'||el==='guests'){
   const sample=document.createElement('i');sample.className='swatch';b.append(sample)
  }
  b.setAttribute('aria-pressed',k===active)
  if(el==='closet'&&id<6)b.title='EP0'+k+' · '+looks[k][0]
  b.onclick=()=>{onSelect(k)}
  target.append(b)
 })
 target.scrollLeft=sx
}
function setActive(el,val){
 for(const it of $(el).children)it.setAttribute('aria-pressed',it.dataset.value==val)
}
const equipment=new Set()
let portable=false
const propSwitch=$('costumeProp'),scaleSwitch=$('scaleMode')
const miniature=()=>id<6&&world===1&&portable
function props(){
 const can=world===1&&(id===0||id===3),enabled=can&&equipment.has(id)
 propSwitch.hidden=!can
 propSwitch.setAttribute('aria-pressed',enabled)
 if(can){
  const o=actor.root.getObjectByName(id===0?'银边眼镜':'住宅耳机')
  if(o)o.visible=enabled
  propSwitch.textContent=(enabled?'摘下':'戴上')+(id===0?'眼镜':'耳机')
 }
 scaleSwitch.hidden=world!==1||id>5
 scaleSwitch.setAttribute('aria-pressed',miniature())
 scaleSwitch.textContent=miniature()?'导出 · 3 cm':'导出 · 原高'
 $('save').title=miniature()?'按住宅局内身高 3 cm 输出':'按打版原高输出'
 dirty=true
}
propSwitch.onclick=()=>{if(equipment.has(id))equipment.delete(id);else equipment.add(id);props()}
scaleSwitch.onclick=()=>{
 portable=!portable;props()
 say(portable?'局内身高 3 cm，仅改变 GLB 导出尺寸':'按角色原高导出 GLB')
}
// Keep shader programs live across a change of outfit. Only the retired
// model's CPU and GPU resources are released once its replacement has drawn.
let retired=null
function install(){
 const same=actor?.c.id===id&&actor.c.episode===(id>=6?0:world)
 const next=same?actor:performer(id,world)
 if(!same){
  if(sw)preview(next)
  retired?.dispose()
  retired=actor
  retired?.root.removeFromParent()
 }

 $('wood').hidden=id>5

 actor=next;if(!same){scene.add(actor.root);acting.bind(actor)}else acting.release();props()
 clearTimeout(notice);$('toast').hidden=true
 $('mobileLook').textContent=id<6?(looks[world][0]+(world>2?' · 初稿':'')):'专属造型'
 
 const names=id===6?['站立','行走','核对','指向','点名']:['站立','行走','抬腕','指向','握持']
 buttons('actions',names,clip,actions.indexOf(action))
 const c=actor.c
 range()
 document.title=c.name+' · '+(id<6?looks[world][0]:'专属造型')+' | 人间乐园'
 for(const node of document.querySelectorAll('#actors button,#guests button')){
  const i=+node.dataset.value
  const palette=looks[i<6?world:0][2].split('|')[i].split(' ')
  node.querySelector('i').style.background='linear-gradient(110deg,#'+palette[0]+' 60%,#'+palette[1]+' 60%)'
 }
 
 $('name').textContent=c.name;$('name').classList.toggle('long',c.name.length>3)
 $('index').textContent=(id<6?'CAST  /  0'+(id+1):'GUEST  /  0'+(id-5))
 $('latin').textContent=c.latin+'   ·   '+Math.round(100*c.height)+' CM'
 $('features').textContent=id<6&&world===1?fittings[id]:id<6&&world===0?descriptions[id]:id<6&&world===2?vintage[id]:c.note
 setActive('actors',id);setActive('guests',id)
 buttons('closet',id<6?labels:['专属'],k=>{if(id<6&&k!==world){world=k;install()}},c.episode)
 $('episode').textContent=id<6?'EP0'+world+'  /  '+(world>2?'造型初稿':looks[world][1]):'SPECIAL'
 $('outfit').textContent=id<6?looks[world][0]:id===6?'黑西装与珍珠链':'黑衬衫与旧银表'
 const swatches=document.querySelector('.swatches')
 swatches.replaceChildren()
 for(const col of [c.base,c.trim,c.pants]){const a=document.createElement('i');a.style.background='#'+col.toString(16).padStart(6,0);swatches.append(a)}
 requestAnimationFrame(()=>{
   if(testing||document.body.classList.contains('photos')||document.body.classList.contains('model-view'))return
   layout()
   for(const el of [id<6?'actors':'guests','closet']){
    const b=$(el).querySelector('[aria-pressed=true]')
    if(b)b.scrollIntoView({block:'nearest',inline:'nearest'})
   }
 })
 dirty=true
}
function choose(k){
 if(k===id)return
 if(id===7&&veiled)ang=.18
 veiled=false;id=k;time=0;action='idle'
 install()
}
// Match portrait yaw to the corresponding shoot. The actual model remains in
// one metric frame. Only the camera moves, never the skeleton or face.
const portraitAngles=[[0,-.04,0,.035,0,.55,.48,.02],[.66,0,.6,.63,0,.025],[0,.02,0,.64,.02,-.78]]
window.aimRig=value=>{
 if(!Number.isFinite(value)||testing||!actor)return
 if(view!==2)angle(2)
 spin=false;$('spin').setAttribute('aria-pressed','false')
 pitch=.01;ang=T.MathUtils.clamp(value,-180,180)*Math.PI/180
 dirty=true
}
function angle(mode){
 document.querySelector('.lefthelp').textContent=mode===2?'拖动脸颊 · 空白处旋转':'拖动旋转 · 滚轮缩放' 
 view=mode;zoom=1;pitch=view===3?0:.024;ang=0;spin=false
 if(mode===2)ang=portraitAngles[world]?.[id]??.12
 if(mode===0&&window.fittingRequest?.photo==='side')ang=Math.PI*.5
 if(mode===0&&window.fittingRequest?.photo==='back')ang=Math.PI
 document.body.classList.toggle('triptych',mode===4)
 $('insetTag').textContent=mode===2?'全身':'面部'
 layout()
 setActive('cameras',mode);$('spin').setAttribute('aria-pressed',false)
 dirty=true
}
function clip(k){
 action=actions[k];time=0;play=k!==0;last=performance.now();updatePlay();range();setActive('actions',k);dirty=true
 if(action==='grip')say(id===6?'红笔点名':'握持检查 · 木柄直径 35 mm')
 if(id===6&&action==='watch')say('核对名册')
}
function updatePlay(){
 $('pause').innerHTML='<svg viewBox="0 0 18 18"><path d="'+(play?'M4 3h3.4v12H4zm6.6 0H14v12h-3.4z':'M5 2l11 7-11 7z')+'"/></svg>'
 $('pause').setAttribute('aria-label',play?'暂停':'播放')
}
function toggle(){play=!play;updatePlay();last=performance.now();dirty=true}
function show(){
 quiet=!quiet
 document.body.classList.toggle('clean',quiet);layout()
}
function reset(){acting.reset();angle(view);time=0}
let viewportKey=''
function layout(){
 stageR=stage.getBoundingClientRect()
 canvas.style.setProperty('--cast-left',stageR.left+'px')
 canvas.style.setProperty('--cast-right',stageR.right+'px')
 canvas.style.setProperty('--cast-fade',Math.min(stageR.width*.12,stageR.height*.112)+'px')
 portR=portrait.getBoundingClientRect()
 const p=$('plate')
 Object.assign(p.style,{display:quiet||!portR.width?'none':'block',left:portR.left+'px',top:portR.top+'px',width:portR.width+'px',height:portR.height+'px'})
 // Share the studio and forest tier. Always report the actual drawing buffer.
 const dpr=window.devicePixelRatio||1,tier=lightSettings.quality
 const fit=Math.min(3840/Math.max(innerWidth,innerHeight),2160/Math.min(innerWidth,innerHeight))
 const pixel=!gl?Math.min(1,1270/innerWidth):tier==='performance'?Math.min(dpr,fit/4):tier==='4k'?fit:tier==='native'?dpr:Math.min(dpr,Math.max(1,fit/2))
 const k=[innerWidth,innerHeight,pixel].join('/')
 if(k!==viewportKey||canvas.width!==Math.floor(innerWidth*pixel)||canvas.height!==Math.floor(innerHeight*pixel)){
  viewportKey=k
  if(gl)renderer.setDrawingBufferSize(innerWidth,innerHeight,pixel)
  else {renderer.setPixelRatio(pixel);renderer.setSize(innerWidth,innerHeight,false)}
 }
 if($('studioPixels')){
  $('studioTier').value=tier
  $('studioPixels').textContent=(gl?.drawingBufferWidth||canvas.width)+' × '+(gl?.drawingBufferHeight||canvas.height)
 }
 dirty=true
}
function applyLens(rect,size,center,yaw,up){
 camera.aspect=rect.width/rect.height
 // Keep the stable portrait preview lens while the measured identity plates
 // continue to drive geometry. The calibrated metadata remains available for
 // later export, but must not make the interactive angle switch unstable.
 camera.fov=size<.7?16:20
 const d=size/(2*Math.tan(camera.fov*Math.PI/360))
 camera.position.copy(center).add(V(Math.sin(yaw)*Math.cos(up)*d,Math.sin(up)*d,Math.cos(yaw)*Math.cos(up)*d))
 camera.lookAt(center)
}
const review=inspection(scene,()=>{dirty=true},()=>({id,world}),!!gl)
function renderRect(r){
 camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 const h=innerHeight-r.bottom
 renderer.setScissor(r.left,h,r.width,r.height);renderer.setViewport(r.left,h,r.width,r.height)
 review.draw(renderer,camera)
}
let lastShadow,frameStart,shotCount=0,pendingSync=null
function draw(){
 frameStart=performance.now()
 const r=stageR
 markTime()
 if(!r?.height||!r.width)return
 const a=actor,s=a.c.height/1.76
 if(gl){renderer.info.autoReset=false;renderer.info.reset()}
 dirty=false
 acting.tick((view===2||view===1)&&!spin,view)
 a.pose(time,action)
 const head=a.head.getWorldPosition(V())
 renderer.setScissorTest(false);renderer.clear()
 renderer.setScissorTest(true)
 if(gl){
  const state=[a.root.id,action,time,key.position.x,view,equipment.has(id)].join(':')
  if(state!==lastShadow){
   const close=view===2 && action!=='point', half=view===1
   key.target.position.y=close?head.y-.04:half?1.37:1.04
   key.target.updateMatrixWorld()
   const radius=close?.35:half?.77:1.32
   const shadow=key.shadow
   Object.assign(shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius})
   shadow.camera.updateProjectionMatrix()
   shadow.normalBias=close?.00055:.0013;shadow.bias=close?-.000135:-.00036
   shadow.radius=close?3.2:2.1
  }
  renderer.shadowMap.needsUpdate=state!==lastShadow||(!sw&&view===2&&!spin)
  lastShadow=state
 }
 const pov=view===3,floor=$('floor')
 floor.hidden=view!==0
 const line=$('measure')
 line.hidden=!measuring||view!==0||quiet||zoom>1.08
 sheet.hidden=view!==4||quiet
 if(view===4){
  const cw=r.width/3
  const h=Math.max(2.16,(action==='point'||id===6?.91:.73)*r.height/cw)/zoom
  const center=V(0,.86,0)
  for(let i=0;i<3;i++){
   const crop={left:r.left+i*cw,width:cw,height:r.height,bottom:r.bottom}
   applyLens(crop,h,center,[0,Math.PI/2,Math.PI][i]+ang,pitch*.21)
   renderRect(crop)
  }
  const space=r.height*(.5+.86/h)
  Object.assign(sheet.style,{left:r.left+'px',width:r.width+'px',top:(r.top+Math.min(r.height-22,space+13))+'px'})
  sheet.hidden=quiet||zoom>1.12
  const theta=Math.round(ang*180/Math.PI)
  for(let i=0;i<3;i++)sheet.children[i].textContent=theta%360===0?['正面','侧面','背面'][i]:(((theta+i*90)%360+360)%360)+'°'
 }else if(pov){
  a.head.visible=false
  const read=id===6&&(action==='watch'||action==='grip')
  camera.fov=Math.min(100,Math.max(read?55:action==='watch'?59:action==='grip'?64:76,45*r.height/r.width)/zoom)
  camera.aspect=r.width/r.height
  // When looking at the ground the viewer leans forward at the hips.
  const lean=action==='walk'||action==='idle'
  camera.position.copy(head).add(V(0,.01,(lean?.225:read?.121:.108)*s))
  const dest=read?a.book:action==='watch'?a.arms[0].wear?.band:action==='grip'?a.prop:action==='point'?a.arms[0].hand:null
  const target=dest?dest.getWorldPosition(V()):V(0,.1*s,.195*s)
  target.x+=ang*.32;target.z+=pitch*.62
  if(lean)camera.up.set(0,0,1)
  camera.lookAt(target);camera.up.set(0,1,0)
 }else{
  const full=view===0
  const extent=(full?(measuring?2.15:id===2&&world===1?2.054*s:1.987*s):view===1?1.07*s:(id===2&&world===1?.49:id===4&&world===0?.466:.409)*s)
  const safeW=(full?(action==='point'?.94:.79):view===1?.73:.32)*s
  const size=Math.max(extent,safeW*r.height/r.width)/zoom
  const target=full?V(0,measuring?.91:.884*s,0):view===1?V(0,1.305*s,.014):head.clone().add(V(0,(id===2&&world===1?-.012:-.036)*s,.012*s))
  applyLens(r,size,target,ang,pitch)
  if(full){
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   const p=V(0,0,0).project(camera)
   if(!line.hidden){
    const high=V(0,1.8,0).project(camera)
    const g=r.height*(1-high.y)*.5
    Object.assign(line.style,{left:(r.left+.09*r.width)+'px',top:(r.top+g)+'px',height:(.5*r.height*(high.y-p.y))+'px'})
   }
   Object.assign(floor.style,{left:r.left+r.width*(p.x+1)*.5+'px',top:r.top+r.height*(1-p.y)*.5+'px',width:(r.height*.83*s/size)+'px',height:(r.height*.12*s/size)+'px'})
  }
 }
 if(view!==4)renderRect(r);if(view===2||view===1)acting.capture(r,camera);a.head.visible=true
 if(!quiet&&portR?.width){
  const tight=view!==2
  const target=tight?head.clone().add(V(0,-.05*s,0)):V(0,.891*s,0)
  applyLens(portR,(tight?Math.max(.43,.31*portR.height/portR.width):1.968)*s,target,veiled?1.57:tight?-.29:.01,.01)
  renderRect(portR)
 }
 if(retired){retired.dispose();retired=null}
 if(sw&&gl){
  if(pendingSync)gl.deleteSync(pendingSync)
  pendingSync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  gl.flush()
 }
 if(gl)renderer.info.autoReset=true
 renderer.finish?.()
 shotCount++
 const heading=document.getElementById('heading')
 if(heading){
   const facing=Math.round((ang*180/Math.PI%360+540)%360-180)
   heading.textContent=facing+'°'
   for(const k of document.querySelectorAll('#turnFace button'))k.setAttribute('aria-pressed',+k.dataset.yaw===facing)
 }
 canvas.dataset.ms=String(Math.round(performance.now()-frameStart))
 canvas.dataset.frame=String((+canvas.dataset.frame||0)+1)
}
function frame(now){
 const dt=Math.min(.1,(now-last)/1000)
 if(actor&&!testing&&!document.hidden&&!document.body.classList.contains('photos')&&(dirty||((play||spin)&&dt>=(gl?.025:.095)))){
  // Never build a queue of old pointer positions on a software device.
  if(pendingSync){
   if(gl.clientWaitSync(pendingSync,0,0)===gl.TIMEOUT_EXPIRED){requestAnimationFrame(frame);return}
   gl.deleteSync(pendingSync);pendingSync=null
  }
  last=now
  if(play){time+=dt;if(time>+scrub.max)time%=+scrub.max}
  if(spin&&view!==3)ang+=dt*.51
  draw()
 }
 requestAnimationFrame(frame)
}
function turn(){
 if(view===3)angle(0)
 spin=!spin;$('spin').setAttribute('aria-pressed',spin);dirty=true
}
buttons('actors',cast.slice(0,6).map(r=>r[0]),choose,id,0,true)
buttons('guests',cast.slice(6).map(r=>r[0]),choose,id,6,true)
buttons('cameras',['全身','半身','面部','第一视角','三视图'],k=>{if(window.fittingRequest)window.fittingRequest.photo=null;angle(k)},0)
buttons('actions',['站立','行走','抬腕','指向','握持'],clip,0)
$('quiet').onclick=$('exit').onclick=show
$('spin').onclick=turn;$('pause').onclick=toggle;$('reset').onclick=reset
$('save').onclick=async()=>{
 const b=$('save');b.disabled=true
 try{
  say('正在写入模型与动作…',14000)
  await new Promise(r=>setTimeout(r,55))
  const original=sw?performer(id,world):actor
  if(sw&&world===1&&[0,3].includes(id)){
   const prop=original.root.getObjectByName(id===0?'银边眼镜':'住宅耳机')
   if(prop)prop.visible=equipment.has(id)
  }
  let bin
  try{bin=glb(original,action,true,miniature())}finally{if(sw)original.dispose()}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([bin],{type:'model/gltf-binary'}))
  link.download=actor.c.name+'_'+(id>5?'专属':'EP0'+world)+(miniature()?'_3cm':'')+'_'+clipName(id,action)+'.glb'
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  say(id===6&&action==='grip'?'已导出完整点名动作与造型':'已导出 4 秒关节动作与造型')
 }catch(e){say('导出失败，请重试');console.error(e)}
 finally{b.disabled=false;dirty=true}
}
portrait.onclick=()=>angle(view===2?0:2)
stage.onpointerdown=e=>{
 if(spin)turn()
 if(acting.press(e))return
 down=[e.clientX,e.clientY,ang,pitch];stage.setPointerCapture(e.pointerId)
}
stage.onpointermove=e=>{
 acting.drag(e)
 if(!down)return
 ang=down[2]+(down[0]-e.clientX)*.009;pitch=T.MathUtils.clamp(down[3]+(e.clientY-down[1])*.004,-.65,.74)
 if(view===3)ang=T.MathUtils.clamp(ang,-.98,.98)
 dirty=true
}
stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>{acting.release(e);down=null}
stage.ondblclick=reset
stage.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-.001*e.deltaY),.68,view===3?1.7:2.6);dirty=true}
stage.addEventListener('touchstart',e=>{
 if(e.touches.length===2){
  const [a,b]=e.touches
  acting.release();pinch=[zoom,Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))];down=null
 }
},{passive:true})
let pinch=null
stage.addEventListener('touchmove',e=>{
 if(pinch&&e.touches.length===2){
  const [a,b]=e.touches
  zoom=T.MathUtils.clamp(pinch[0]*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/pinch[1],.68,view===3?1.7:2.6)
  dirty=true
 }
},{passive:true})
stage.ontouchend=()=>{pinch=null}
addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.defaultPrevented||document.body.classList.contains('photos')||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.target.tagName==='SELECT'&&e.code!=='KeyH')return
 if(e.target.type==='range'&&['ArrowRight','ArrowLeft','Home','End','ArrowDown','ArrowUp'].includes(e.key))return
 if(e.code==='KeyH'||e.code==='KeyU'){
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='KeyH')setPureScene(!(testing&&field.pureScene))
  else if(testing)field.toggleHud()
  else show()
  return
 }
 if(testing){
  if(e.code==='KeyG'&&!e.repeat){e.preventDefault();bridge.setGI();return}
  if(e.key==='Escape'){
   if($('fieldLight').open)$('fieldLight').open=false
   else if(field.hud)field.close()
   else field.toggleHud()
  }
  else if(e.target.tagName==='SELECT')return
  else if(field.control(e.code,true))e.preventDefault()
  return
 }
 if(quiet&&e.key==='Escape')show()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){ang+=(e.key==='ArrowRight'?1:-1)*Math.PI/4;dirty=true}
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
 if(e.code==='KeyR')reset()
})
addEventListener('keyup',e=>{if(testing)field.control(e.code,false)})
addEventListener('resize',()=>{if(!testing)layout()})
const query=new URLSearchParams(location.search)
id=T.MathUtils.clamp(Math.floor(Number(query.get('cast'))||0),0,7)
if(query.has('ep'))world=T.MathUtils.clamp(Math.floor(Number(query.get('ep'))||0),0,8)
if(window.fittingRequest)({id,world}=window.fittingRequest)
window.exitToFolio=()=>{
 review.close?.()
 if(testing)field.close()
 if(quiet)show()
 play=spin=false;down=pinch=null;acting.release()
 $('spin').setAttribute('aria-pressed','false');updatePlay()
 if(!document.body.classList.contains('photos'))window.openFolio(id,world)
}
$('toAlbum')?.addEventListener('click',window.exitToFolio)
window.rigView=angle
window.rigLayout=()=>{if(stage.getBoundingClientRect().width!==stageR?.width)layout()}
window.syncRig=(who,ep,pure=false)=>{
 // Compare a complete fitted look in the same lens and pose. An orbit
 // chosen by the viewer must survive switching fabrics and accessories.
 const lens=window.fittingRequest?.focus??0
 const fitting=!!actor&&!pure&&!testing&&!document.body.classList.contains('mounting')&&actor.c.id===who&&actor.c.episode!==ep
 const prev=fitting&&lens===view?{ang,pitch,zoom,spin}:null
 id=who;world=ep;down=pinch=null
 if(!fitting){time=0;action='idle';play=false;veiled=false;measuring=false}
 $('ruler').setAttribute('aria-pressed',measuring)
 updatePlay()
 if(pure){enterField('folio');return}
 install();angle(lens)
 if(prev){
  ;({ang,pitch,zoom,spin}=prev)
  $('spin').setAttribute('aria-pressed',spin)
 }
 last=performance.now()
 syncScene();draw()
}
const bridge=window.__WORLD__??={}
Object.defineProperty(bridge,'pureScene',{configurable:true,get:()=>testing&&field.pureScene})
Object.defineProperty(bridge,'ready',{configurable:true,get:()=>testing?field.diagnostics().ready:!!actor||document.body.classList.contains('photos')})
bridge.setPureScene=setPureScene
bridge.setGI=(value=!lightSettings.gi)=>{
 lightSettings.gi=!!value
 field?.syncLighting()
 return lightSettings.gi
}
bridge.setQuality=value=>{
 if(!['performance','quality','native','4k'].includes(value))return false
 lightSettings.quality=value
 if(!testing){layout();lastShadow=null;dirty=true}
 field?.syncLighting()
 return value
}
// Deterministic review hook for fixed-camera evidence capture. It changes only
// the camera, never identity geometry or pose, so screenshots are comparable.
window.reviewCamera=(mode,yaw=0)=>{
 const next=T.MathUtils.clamp(Math.floor(Number(mode)||0),0,4)
 angle(next)
 if(Number.isFinite(Number(yaw)))ang=T.MathUtils.clamp(Number(yaw),-180,180)*Math.PI/180
 dirty=true;draw()
 return bridge.diagnostics?.()
}
bridge.diagnostics=()=>{
 if(testing)return field.diagnostics()
 const photos=document.body.classList.contains('photos')
 return {gi:lightSettings.gi,tier:lightSettings.quality,quality:lightSettings.quality!=='performance',
  id:photos?window.folioSelection?.id??id:id,ep:photos?window.folioSelection?.ep??world:world,voice:window.playingVoice?.()||false,mode:photos?'folio':'studio',ready:bridge.ready,pureScene:false,cameraMode:photos?'photo':view===3?'firstPerson':'orbit',
  reaction:actor&&!photos?acting.report():null,hero:actor?.root.userData.heroAudit||null,screen:view,yawDeg:Math.round(ang*180/Math.PI),clip:action,moment:time,surface:review.mode?.(),software:sw,draws:renderer.info?.render.calls,triangles:renderer.info?.render.triangles,pixels:[canvas.width,canvas.height],frames:shotCount,elapsed:+canvas.dataset.ms,actorVisible:!photos&&!!actor,visibleActors:photos?0:Number(!!actor),camera:photos?null:camera.position.toArray()}
}
if(!gl)document.body.classList.add('cpu')
else if($('inspection')){
 const quality=document.createElement('div')
 quality.id='studioQuality'
 quality.innerHTML='<label>画质 <select aria-label="试镜画质" id="studioTier"><option value="performance">性能</option><option value="quality">精细</option><option value="native">原生</option><option value="4k">4K</option></select></label><output id="studioPixels" aria-label="实际渲染尺寸"></output>'
 $('inspection').appendChild(quality)
 $('studioTier').onchange=e=>bridge.setQuality(e.currentTarget.value)
}
updatePlay()
// Neutral review mode shows the complete render target. The former CSS
// vignette clipped hair and torso, making a presentation mask look like a bad
// alpha matte during character review.
const reviewCanvas=$('view')
if(reviewCanvas){reviewCanvas.style.maskImage='none';reviewCanvas.style.webkitMaskImage='none'}
if(window.fittingRequest?.pureScene)enterField('folio')
else if(!window.fittingRequest&&query.get('pureScene')==='1')enterField('studio')
else{
 install()
 if(window.fittingRequest)angle(window.fittingRequest.focus??0)
 else if(query.has('camera'))angle(T.MathUtils.clamp(Math.floor(Number(query.get('camera'))||0),0,4))
 // A review link may specify a camera yaw. It never alters the rig.
 if(query.has('yaw')&&Number.isFinite(Number(query.get('yaw'))))window.aimRig(Number(query.get('yaw')))
 syncScene();if(!stageR)layout();draw()
}
requestAnimationFrame(frame)
