import {traces} from './traces.js'
import * as T from './three.js'

// Only the studio renderer uses inspection materials. The actor, exported GLB,
// environment trial and the shared cast entry never inherit an override.
export function inspection(scene,request,selection,webgl){
 const get=id=>document.getElementById(id), controls=get('controls')
 let mode='real',clay,depth,lines
 const plain=(color,offset=false)=>new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.86,metalness:0,polygonOffset:offset,polygonOffsetUnits:2,polygonOffsetFactor:1})
 function draw(renderer,camera){
  if(mode==='real'||!webgl)return renderer.render(scene,camera)
  const original=scene.overrideMaterial
  try {
   if(mode==='clay')scene.overrideMaterial=clay??=plain(0xbbb7af)
   else{
    scene.overrideMaterial=depth??=plain(0x454e58,true)
    renderer.render(scene,camera)
    scene.overrideMaterial=lines??=new T.MeshBasicMaterial({color:0xc5dbe5,wireframe:true,depthWrite:false})
   }
   renderer.render(scene,camera)
  }finally{scene.overrideMaterial=original}
 }
 if(!controls)return {draw}
 const rack=document.createElement('div')
 rack.id='inspection'
 rack.innerHTML='<div class="seg" aria-label="显示材质"><button value="real" aria-pressed="true">材质</button><button value="clay" aria-pressed="false">白模</button><button value="wire" aria-pressed="false">线框</button></div><button id="outlineCheck" aria-haspopup="dialog">轮廓对照</button>'
 controls.append(rack)
 rack.firstChild.hidden=!webgl
 const buttons=[...rack.firstChild.children]
 for(const b of buttons)b.onclick=()=>{
  mode=b.value
  for(const i of buttons)i.setAttribute('aria-pressed',String(i===b))
  request()
 }
 const panel=document.createElement('dialog')
 panel.id='outlinePanel'
 panel.setAttribute('aria-label','定妆图与模型轮廓对照')
 panel.innerHTML=`<div class="plateArea">
  <svg viewBox="0 -24 700 1048" preserveAspectRatio="xMidYMid meet" aria-label="等身高正交投影">
   <path stroke="#fff3" stroke-dasharray="5 6" d="M35,0H665M35,1000H665" fill="none"/>
   <image id="fitReference"/>
   <path id="fitTrace" fill="#86f4df" fill-opacity=".09" fill-rule="evenodd" stroke="#98f5d9" stroke-width="1.45" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
  </svg>
 </div>
 <aside>
  <button id="closeTrace" aria-label="关闭轮廓对照" autofocus>×</button>
  <div id="fitLook"></div><h2 id="fitTitle"></h2>
  <div class="seg" id="fitDirection"><button>正面</button><button>侧面</button></div>
  <div class="seg" id="fitStage"><button>调整前</button><button>第一轮</button><button>第二轮</button></div>
  <div class="fitMetric" aria-live="polite"><div>轮廓重合度<strong id="fitValue"></strong></div><div>平均轮廓宽差<strong id="fitDistance"></strong></div></div>
  <label>定妆图透明度<input id="fitOpacity" type="range" min="0" max="100" value="87"></label>
  <p id="fitCaption"></p><p id="fitNote"></p>
 </aside>`
 get('folio').append(panel)
 let view=0,step=2
 const flip=(id,i)=>[...get(id).children].forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
 function show(){
  const {id,world}=selection(),k=''+world+id,angle=view?'side':'full'
  const record=traces[k+angle],db=window.folioData
  const asset=db.photos[world][id][angle],img=get('fitReference'),scale=1000/record.height
  const [iou,error,p]=record.changes[step]
  for(const [key,val] of Object.entries({x:350-asset.w*scale/2,y:-record.start*scale,width:asset.w*scale,height:asset.h*scale,href:get(asset.tag).textContent}))img.setAttribute(key,val)
  get('fitTrace').setAttribute('d',typeof p==='number'?record.changes[p][2]:p)
  get('fitTitle').textContent=db.cast[id][0]
  get('fitLook').textContent=(id>5?'专属造型':db.looks[world][0])+'  /  轮廓对照'
  get('fitValue').textContent=iou.toFixed(2)+'%'
  get('fitDistance').textContent=error.toFixed(1)+' px'
  get('fitCaption').textContent='绿色线条为站姿模型的正交投影。定妆图与模型等比对齐到 1,000 px 高，按行比较轮廓宽度。'
  get('fitNote').textContent=view&&['06','11','21'].includes(k)?'此图有转身角度，未计入侧面平均值。':
    k==='04'?'定妆图有扶帽动作，手臂姿势会影响重合度。':
    k==='06'?'提包位置和手臂姿势会影响重合度。':'姿势、焦距和遮挡都会影响重合度。此值只衡量轮廓。'
  flip('fitDirection',view);flip('fitStage',step)
 }
 ;[...get('fitDirection').children].forEach((b,k)=>b.onclick=()=>{view=k;show()})
 ;[...get('fitStage').children].forEach((b,k)=>b.onclick=()=>{step=k;show()})
 get('fitOpacity').oninput=e=>get('fitReference').style.opacity=e.target.value/100
 get('fitReference').style.opacity=.87
 get('closeTrace').onclick=()=>panel.close()
 panel.addEventListener('keydown',e=>e.stopPropagation())
 panel.onclick=e=>{if(e.target===panel)panel.close()}
 const open=get('outlineCheck')
 open.onclick=()=>{
  const {id,world}=selection()
  if(!traces[''+world+id+'full'])return
  step=2;show();panel.showModal()
 }
 return {draw,mode:()=>mode,close:()=>{if(panel.open)panel.close()}}
}
